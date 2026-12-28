/* Contenu publié depuis l'espace de gestion (Netlify Blobs), avec historique.
   Tant que rien n'a été publié, le site utilise contenu/menu.json. */
import { getStore } from "@netlify/blobs";
import origine from "../contenu/menu.json" with { type: "json" };

const GARDEES = 30;
/** Les aperçus de déploiement ont leur propre stockage : ils ne touchent pas au site en ligne. */
const magasin = (nom, context) => getStore({ name: context?.deploy?.context === "production" ? nom : `${nom}-essai`, consistency: "strong" });
const contenus = (context) => magasin("contenu", context);
export const photos = (context) => magasin("photos", context);
const cle = (n) => `historique/${String(n).padStart(6, "0")}`;

export async function lire(context) {
  const e = await contenus(context).getWithMetadata("actuel", { type: "json" });
  return e ? { ...e.data, etag: e.etag } : { version: 0, date: null, contenu: origine, etag: null };
}

export async function lireVersion(context, n) {
  if (n === 0) return { version: 0, date: null, contenu: origine };
  return contenus(context).get(cle(n), { type: "json" });
}

export async function versions(context) {
  const { blobs } = await contenus(context).list({ prefix: "historique/" });
  return blobs.map((b) => +b.key.split("/")[1]).sort((a, b) => b - a);
}

/** Publie si personne n'a publié entre-temps. Renvoie null en cas de conflit. */
export async function publier(context, contenu, base) {
  const s = contenus(context), actuel = await lire(context);
  if (actuel.version !== base) return null;
  const suivant = { version: base + 1, date: new Date().toISOString(), contenu };
  const { modified } = await s.setJSON("actuel", suivant, actuel.etag ? { onlyIfMatch: actuel.etag } : { onlyIfNew: true });
  if (!modified) return null;
  await s.setJSON(cle(suivant.version), suivant);
  for (const n of (await versions(context)).slice(GARDEES)) await s.delete(cle(n));
  return suivant;
}
