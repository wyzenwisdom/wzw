/* Lecture, publication et historique du contenu (espace de gestion). */
import { purgeCache } from "@netlify/cache";
import { json, refuser } from "../../lib/acces.mjs";
import { lire, lireVersion, publier, versions } from "../../lib/stockage.mjs";
import { valider } from "../../lib/validation.mjs";

export default async (req, context) => {
  const refus = refuser(req, { ecriture: req.method === "PUT" });
  if (refus) return refus;

  if (req.method === "GET") {
    const n = new URL(req.url).searchParams.get("version");
    if (n != null) {
      const v = /^\d+$/.test(n) ? await lireVersion(context, +n) : null;
      return v ? json({ contenu: v.contenu }) : json({ erreur: "Cette version n’existe plus." }, 404);
    }
    const { etag, ...actuel } = await lire(context);
    return json({ ...actuel, versions: await versions(context) });
  }

  const corps = await req.json().catch(() => null);
  const erreurs = valider(corps?.contenu);
  if (erreurs.length) return json({ erreur: "Quelques points sont à corriger avant de publier.", erreurs }, 422);
  const suivant = await publier(context, corps.contenu, corps.version);
  if (!suivant) return json({ erreur: "Le contenu a été modifié depuis un autre appareil. Rechargez la page pour repartir de la dernière version." }, 409);
  let cacheVide = true;
  try { await purgeCache({ tags: ["contenu"] }); } catch (e) { cacheVide = false; console.error("Cache non vidé :", e?.message); }
  return json({ version: suivant.version, date: suivant.date, cacheVide });
};

export const config = { path: "/api/contenu", method: ["GET", "PUT"] };
