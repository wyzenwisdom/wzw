/* Connexion et déconnexion de l'espace de gestion. */
import { bonMotDePasse, configure, cookieFerme, cookieOuvert, json, memeOrigine, refuser } from "../../lib/acces.mjs";

export default async (req) => {
  if (!memeOrigine(req)) return json({ erreur: "Requête refusée." }, 403);
  if (req.method === "DELETE") return json({ ok: true }, 200, { "Set-Cookie": cookieFerme });
  if (!configure()) return refuser(req);
  const { motDePasse } = await req.json().catch(() => ({}));
  if (!bonMotDePasse(motDePasse)) return json({ erreur: "Mot de passe incorrect." }, 401);
  return json({ ok: true }, 200, { "Set-Cookie": cookieOuvert() });
};

export const config = { path: "/api/session", method: ["POST", "DELETE"], rateLimit: { action: "rate_limit", aggregateBy: ["ip", "domain"], windowSize: 60, windowLimit: 8 } };
