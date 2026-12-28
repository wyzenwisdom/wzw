/* Photos ajoutées depuis l'espace de gestion : envoi (protégé) et lecture (publique). */
import { randomUUID } from "node:crypto";
import { json, refuser } from "../../lib/acces.mjs";
import { photos } from "../../lib/stockage.mjs";

const TYPES = { webp: "image/webp", jpg: "image/jpeg", png: "image/png" };
/** Le type vient du contenu du fichier, jamais de son nom. */
function reconnaitre(o) {
  const lit = (a, b) => String.fromCharCode(...o.subarray(a, b));
  if (lit(0, 4) === "RIFF" && lit(8, 12) === "WEBP") return "webp";
  if (o[0] === 0xff && o[1] === 0xd8 && o[2] === 0xff) return "jpg";
  if (o[0] === 0x89 && lit(1, 4) === "PNG") return "png";
  return null;
}

export default async (req, context) => {
  if (req.method !== "POST") {
    const nom = context.params.fichier || "";
    if (!/^[a-z0-9-]+\.(webp|jpg|png)$/.test(nom)) return new Response("Photo introuvable", { status: 404 });
    const d = await photos(context).get(nom, { type: "arrayBuffer" });
    if (!d) return new Response("Photo introuvable", { status: 404 });
    return new Response(d, { headers: { "Content-Type": TYPES[nom.split(".").pop()], "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=31536000, immutable", "Netlify-CDN-Cache-Control": "public, durable, max-age=31536000" } });
  }

  const refus = refuser(req, { ecriture: true });
  if (refus) return refus;
  const form = await req.formData().catch(() => null), id = randomUUID(), sortie = {};
  for (const taille of ["grande", "petite"]) {
    const f = form?.get(taille);
    if (!f || typeof f === "string") return json({ erreur: "La photo n’a pas été reçue. Réessayez." }, 400);
    if (f.size > 1.8e6) return json({ erreur: "Cette photo est trop lourde." }, 413);
    const octets = new Uint8Array(await f.arrayBuffer()), ext = reconnaitre(octets);
    if (!ext) return json({ erreur: "Ce fichier n’est pas une photo utilisable." }, 415);
    const nom = `${id}${taille === "petite" ? "-400" : ""}.${ext}`;
    await photos(context).set(nom, octets.buffer);
    sortie[taille] = `/photos-ajoutees/${nom}`;
  }
  return json(sortie, 201);
};

export const config = { path: ["/api/photos", "/photos-ajoutees/:fichier"], method: ["GET", "HEAD", "POST"] };
