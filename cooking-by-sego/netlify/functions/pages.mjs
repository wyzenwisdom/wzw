/* Sert les cinq pages avec le contenu publié. Gardées en cache par Netlify et vidées à chaque publication. */
import { rendrePage, PAGES } from "../../lib/rendu.mjs";
import { lire } from "../../lib/stockage.mjs";
import origine from "../../contenu/menu.json" with { type: "json" };

export default async (req, context) => {
  const chemin = new URL(req.url).pathname.replace(/^\/|\/$/g, "");
  const nom = Object.keys(PAGES).find((k) => PAGES[k].chemin === chemin) || "accueil";
  let contenu = origine, sur = true;
  try { ({ contenu } = await lire(context)); } catch (e) { sur = false; console.error("Stockage indisponible, contenu d’origine servi :", e); }
  const site = context?.site?.url || new URL(req.url).origin;
  return new Response(rendrePage(nom, contenu, { base: "/", liens: "propres", site }), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
      "Netlify-CDN-Cache-Control": sur ? "public, durable, s-maxage=600, stale-while-revalidate=604800" : "no-store",
      "Netlify-Cache-Tag": "contenu",
      "Netlify-Vary": "query=aucun",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Content-Security-Policy": "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; base-uri 'none'; frame-ancestors 'self'; form-action 'self'",
    },
  });
};

export const config = { path: ["/", "/menu", "/realisations", "/commande", "/demandes"], method: ["GET", "HEAD"] };
