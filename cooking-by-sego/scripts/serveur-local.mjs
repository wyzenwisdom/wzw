/* Petit serveur pour travailler en local : fichiers de dist/ + fonctions, avec un stockage temporaire.
   npm run dev, puis http://localhost:8888 (espace de gestion : /gestion). */
import { createServer } from "node:http";
import { readFile, readdir, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, extname, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const racine = fileURLToPath(new URL("../", import.meta.url));
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".txt": "text/plain", ".json": "application/json" };

/** « /photos-ajoutees/:fichier » : renvoie les paramètres, ou null si l'adresse ne correspond pas. */
const motif = (chemin) => {
  const re = new RegExp("^" + chemin.replace(/:(\w+)/g, "(?<$1>[^/]+)") + "$");
  return (p) => { const m = re.exec(p); return m && { ...m.groups }; };
};

export async function demarrer({ port = 8888, motDePasse = process.env.GESTION_MOT_DE_PASSE || "essai-local-2026" } = {}) {
  const { BlobsServer } = await import("@netlify/blobs/server");
  const { setEnvironmentContext } = await import("@netlify/blobs");
  const token = "local", stock = new BlobsServer({ directory: await mkdtemp(join(tmpdir(), "sego-")), token });
  const { port: p } = await stock.start();
  setEnvironmentContext({ siteID: "local", token, edgeURL: `http://localhost:${p}`, uncachedEdgeURL: `http://localhost:${p}` });
  process.env.GESTION_MOT_DE_PASSE = motDePasse;

  const fonctions = [];
  for (const f of await readdir(join(racine, "netlify/functions"))) {
    const m = await import(new URL(`../netlify/functions/${f}`, import.meta.url));
    for (const chemin of [m.config.path].flat()) fonctions.push({ motif: motif(chemin), methodes: [m.config.method || []].flat(), gerer: m.default });
  }

  const serveur = createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);
    try {
      const f = fonctions.find((x) => (!x.methodes.length || x.methodes.includes(req.method)) && x.motif(url.pathname));
      if (f) {
        const corps = ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(await Array.fromAsync(req));
        const r = await f.gerer(new Request(url, { method: req.method, headers: req.headers, body: corps }), { params: f.motif(url.pathname), site: { url: url.origin }, deploy: { context: "dev" } });
        res.writeHead(r.status, Object.fromEntries(r.headers));
        return res.end(Buffer.from(await r.arrayBuffer()));
      }
      let chemin = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, "");
      if (chemin.endsWith("/")) chemin += "index.html";
      const essais = extname(chemin) ? [chemin] : [chemin + ".html", chemin + "/index.html"];
      for (const e of essais) {
        const d = await readFile(join(racine, "dist", e)).catch(() => null);
        if (d) { res.writeHead(200, { "content-type": TYPES[extname(e)] || "application/octet-stream" }); return res.end(d); }
      }
      res.writeHead(404).end("Page introuvable");
    } catch (e) { console.error(e); res.writeHead(500).end("Erreur"); }
  });
  await new Promise((ok) => serveur.listen(port, ok));
  return { url: `http://localhost:${serveur.address().port}`, fermer: async () => { serveur.closeAllConnections(); serveur.close(); await stock.stop(); } };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(`Site local : ${(await demarrer()).url}`);
