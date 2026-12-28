/* Construit le site dans dist/ (pages prêtes à servir). Option --apercu : une seule page, dans apercu/. */
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { rendrePage, PAGES } from "../lib/rendu.mjs";
import { page404 } from "../lib/erreur404.mjs";

const racine = new URL("..", import.meta.url);
const contenu = JSON.parse(readFileSync(new URL("contenu/menu.json", racine)));
const apercu = process.argv.includes("--apercu");
const sortie = new URL(apercu ? "apercu/" : "dist/", racine);

rmSync(sortie, { recursive: true, force: true });
mkdirSync(sortie, { recursive: true });
cpSync(new URL("public/", racine), sortie, { recursive: true });

if (apercu) {
  rmSync(new URL("gestion", sortie), { recursive: true, force: true });
  writeFileSync(new URL("index.html", sortie), rendrePage("accueil", contenu, { liens: "apercu" }));
} else {
  const site = process.env.URL || "";
  for (const [nom, p] of Object.entries(PAGES))
    writeFileSync(new URL(p.fichier, sortie), rendrePage(nom, contenu, { base: "/", liens: "propres", site }));
  writeFileSync(new URL("404.html", sortie), page404);
  writeFileSync(new URL("robots.txt", sortie), `User-agent: *\nAllow: /\nDisallow: /gestion\n${site ? `Sitemap: ${site}/sitemap.xml\n` : ""}`);
  if (site) writeFileSync(new URL("sitemap.xml", sortie), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${Object.values(PAGES).map((p) => `<url><loc>${site}/${p.chemin}</loc></url>`).join("")}</urlset>\n`);
}
console.log(`Site construit dans ${apercu ? "apercu" : "dist"}/`);
