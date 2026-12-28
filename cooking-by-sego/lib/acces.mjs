/* Accès à l'espace de gestion : un mot de passe (variable GESTION_MOT_DE_PASSE) et une session de 12 heures. */
import { createHash, createHmac, scryptSync, timingSafeEqual } from "node:crypto";

const DUREE = 12 * 3600;
const motDePasse = () => process.env.GESTION_MOT_DE_PASSE || "";
export const configure = () => motDePasse().length >= 10;

const egal = (a, b) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
let cache = {};
function cle() {
  // Changer le mot de passe change la clé : les sessions ouvertes tombent aussitôt.
  if (cache.mdp !== motDePasse()) cache = { mdp: motDePasse(), cle: scryptSync(motDePasse(), "cooking-by-sego/session", 32) };
  return cache.cle;
}
const signer = (fin) => createHmac("sha256", cle()).update(String(fin)).digest("base64url");

export const bonMotDePasse = (essai) => configure() && typeof essai === "string" && egal(essai, motDePasse());

export function cookieOuvert(maintenant = Date.now()) {
  const fin = Math.floor(maintenant / 1000) + DUREE;
  return `gestion=${fin}.${signer(fin)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${DUREE}`;
}
export const cookieFerme = "gestion=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0";

export function connecte(req, maintenant = Date.now()) {
  if (!configure()) return false;
  const jeton = /(?:^|;\s*)gestion=(\d+)\.([\w-]+)/.exec(req.headers.get("cookie") || "");
  return !!jeton && +jeton[1] > maintenant / 1000 && egal(jeton[2], signer(jeton[1]));
}

/** Une écriture doit venir du site lui-même. */
export function memeOrigine(req) {
  const o = req.headers.get("origin");
  return !!o && new URL(o).host === new URL(req.url).host;
}

export const json = (corps, status = 200, entetes = {}) => Response.json(corps, { status, headers: { "Cache-Control": "no-store", ...entetes } });
export function refuser(req, { ecriture = false } = {}) {
  if (!configure()) return json({ erreur: "L’espace de gestion n’est pas encore activé : ajoutez un mot de passe d’au moins 10 caractères dans la variable GESTION_MOT_DE_PASSE de Netlify, puis redéployez." }, 503);
  if (ecriture && !memeOrigine(req)) return json({ erreur: "Requête refusée." }, 403);
  if (!connecte(req)) return json({ erreur: "Votre session est terminée. Reconnectez-vous." }, 401);
  return null;
}
