/* Compare le menu du site aux tarifs du brief, recopiés ici à la main. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { valider } from "../lib/validation.mjs";
import { rendrePage, PAGES } from "../lib/rendu.mjs";

const c = JSON.parse(readFileSync(new URL("../contenu/menu.json", import.meta.url)));
const BRIEF = {
  "tiramisu-classique": [["Format moyen", "Saveur classique", 20000, "FC"], ["Format moyen", "Kinder Bueno", 22000, "FC"], ["Grand format", "Saveur classique", 35000, "FC"], ["Grand format", "Kinder Bueno", 37000, "FC"], ["Grand format", "Composition de 2 saveurs", 40000, "FC"], ["Grand format", "Composition de 3 saveurs", 42000, "FC"]],
  "tiramisu-liqueur": [["", "Spéculoos", 25000, "FC"], ["", "Kinder", 26000, "FC"], ["", "Nutella", 25000, "FC"], ["", "Oreo", 25000, "FC"], ["", "Café", 25000, "FC"], ["", "Grand format", 40000, "FC"]],
  verrines: [["", "À partir de 20 pièces", null, "$"]],
  "cinnamon-rolls": [["", "2 pièces", 22000, "FC"], ["", "4 pièces", 40000, "FC"], ["", "6 pièces", 57000, "FC"]],
  crepes: [["Nature", "10 pièces", 15000, "FC"], ["Nature", "15 pièces", 26000, "FC"], ["Nature", "20 pièces", 32000, "FC"], ["Nature", "30 pièces", 45000, "FC"], ["Avec garniture", "10 pièces", 20000, "FC"], ["Avec garniture", "15 pièces", 33000, "FC"], ["Avec garniture", "20 pièces", 40000, "FC"], ["Avec garniture", "30 pièces", 55000, "FC"]],
  beignets: [["", "80 pièces", 10, "$"], ["", "200 pièces", 20, "$"]],
  samoussas: [["", "15 pièces", 30000, "FC"], ["", "20 pièces", 45000, "FC"], ["", "30 pièces", 65000, "FC"], ["", "50 pièces", 105000, "FC"]],
  "mini-burgers": [["", "10 pièces", 25, "$"], ["", "20 pièces", 47, "$"], ["", "30 pièces", 68, "$"], ["", "50 pièces", 100, "$"], ["", "100 pièces", 180, "$"]],
  "mini-tacos": [["", "10 pièces", 25, "$"], ["", "20 pièces", 45, "$"], ["", "30 pièces", 65, "$"], ["", "50 pièces", 100, "$"]],
  "mini-pizzas": [["", "20 pièces", 30, "$"], ["", "30 pièces", 45, "$"], ["", "40 pièces", 60, "$"], ["", "50 pièces", 75, "$"], ["", "60 pièces", 90, "$"], ["", "80 pièces", 112, "$"], ["", "100 pièces", 135, "$"]],
  "boxes-gourmandes": [["", "Découverte, 10 pièces", 19, "$"], ["", "Gourmande, 20 pièces", 38, "$"], ["", "Prestige, 30 pièces", 56, "$"], ["", "Signature, 50 pièces", 93, "$"]],
  apero: [["", "Plateau", 52, "$"]],
  fruits: [["", "Petit ou moyen plateau", 30, "$"], ["", "Grand plateau", 43, "$"]],
};

test("tous les produits et tous les prix du brief, ni plus ni moins", () => {
  assert.deepEqual(c.produits.map((p) => p.id).sort(), Object.keys(BRIEF).sort());
  for (const p of c.produits) assert.deepEqual(p.formats.map((f) => [f.groupe, f.nom, f.prix, f.devise]), BRIEF[p.id], p.nom);
});

test("chaque box contient bien le nombre de pièces annoncé", () => {
  for (const f of c.produits.find((p) => p.id === "boxes-gourmandes").formats)
    assert.equal(f.detail.match(/\d+/g).reduce((a, b) => a + +b, 0), parseInt(f.nom.split(", ")[1]), f.nom);
});

test("le contenu livré est valide et ses photos existent", () => {
  assert.deepEqual(valider(c), []);
  const photos = [...c.produits.map((p) => p.photo), ...c.galerie.map((g) => g.photo)].filter(Boolean).flatMap((p) => [p.grande, p.petite]).concat(c.saveurs.map((s) => s.photo)).filter(Boolean);
  for (const p of photos) assert.ok(existsSync(new URL("../public/" + p, import.meta.url)), p);
});

test("la mention d’alcool est affichée, TikTok reste masqué tant qu’il n’est pas confirmé", () => {
  const menu = rendrePage("menu", c, { base: "/", liens: "propres" });
  assert.match(menu.slice(menu.indexOf('id="produit-tiramisu-liqueur"')), /^[^]*?Contient de l’alcool/);
  for (const n of Object.keys(PAGES)) assert.doesNotMatch(rendrePage(n, c), /tiktok\.com/i);
  const avec = structuredClone(c); avec.reglages.tiktok = "exemple";
  assert.match(rendrePage("accueil", avec), /tiktok\.com\/@exemple/);
});

test("chaque identifiant est unique et chaque lien interne mène quelque part", () => {
  const ids = (h) => [...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const pages = { "/": "accueil", "/menu": "menu", "/realisations": "realisations", "/commande": "commande", "/demandes": "demandes" };
  const html = Object.fromEntries(Object.entries(pages).map(([u, n]) => [u, rendrePage(n, c, { base: "/", liens: "propres" })]));
  const verifier = (nom, h, cibles) => {
    const l = ids(h);
    assert.deepEqual(l.filter((x, i) => l.indexOf(x) !== i), [], nom);
    for (const [, page, ancre] of h.matchAll(/href="([^"#:]*)#([^"]+)"/g)) assert.ok(cibles(page, l).includes(ancre), `${nom} : ${page}#${ancre}`);
  };
  for (const [u, h] of Object.entries(html)) verifier(u, h, (page, l) => (page ? ids(html[page]) : l));
  verifier("aperçu", rendrePage("accueil", c, { liens: "apercu" }), (_, l) => l);
});

test("on commande à Kinshasa et à Lubumbashi, et la liste des villes suit la gestion", () => {
  assert.deepEqual(c.reglages.villes, ["Kinshasa", "Lubumbashi"]);
  for (const n of ["commande", "demandes"]) for (const v of c.reglages.villes) assert.match(rendrePage(n, c), new RegExp(`name="ville"[^>]*value="${v}"`), n);
  for (const v of c.reglages.villes) assert.match(rendrePage("accueil", c), new RegExp(`data-ville="${v}"`));
  const une = structuredClone(c); une.reglages.villes = ["Kinshasa"]; une.accueil.texte = ""; une.accueil.phrases = {};
  assert.deepEqual(valider(une), []);
  for (const n of ["commande", "demandes", "accueil"]) assert.doesNotMatch(rendrePage(n, une).replace(/<meta[^>]*>/g, ""), /Lubumbashi|name="ville"/, n);
  delete une.reglages.villes; delete une.accueil.phrases;
  assert.deepEqual(valider(une), []); assert.match(rendrePage("accueil", une), /data-ville="Kinshasa"/);
});

test("l’accueil suit le menu : un produit indisponible en disparaît", () => {
  const x = structuredClone(c); for (const p of x.produits) if (["cinnamon-rolls", "verrines", "tiramisu-classique"].includes(p.id)) p.disponible = false;
  const h = rendrePage("accueil", x);
  for (const s of ["tournant", "defile", "rolls"]) assert.ok(!h.includes(`data-scene="${s}"`), s);
  assert.ok(!h.includes('data-produit="cinnamon-rolls"') && !h.includes('data-produit="tiramisu-classique"'));
});

test("un texte saisi dans la gestion ne peut pas injecter de code", () => {
  const x = structuredClone(c), mal = `"><img src=x onerror=alert(1)></script><script>alert(2)</script>`;
  x.produits[0].nom = x.produits[0].description = x.accueil.titre = x.galerie[0].legende = x.saveurs[0].nom = x.categories[0].nom = x.reglages.villes[1] = x.accueil.phrases.sale = x.accueil.phrases.fin = mal;
  for (const n of Object.keys(PAGES)) { const h = rendrePage(n, x); assert.ok(!h.includes("<img src=x"), n); assert.ok(!h.includes("<script>alert"), n); }
});

test("les erreurs de saisie sont expliquées", () => {
  const cas = (f) => { const x = structuredClone(c); f(x); return valider(x).join(" "); };
  assert.match(cas((x) => { x.produits[0].formats[0].prix = -5; }), /prix n’est pas valide/);
  assert.match(cas((x) => { x.produits[0].formats = []; }), /au moins un tarif/);
  assert.match(cas((x) => { x.reglages.whatsapp = "0823634232a"; }), /WhatsApp/);
  assert.match(cas((x) => { x.produits[0].photo.grande = "https://ailleurs.example/x.webp"; }), /photo non valide/);
  assert.match(cas((x) => { x.reglages.villes = []; }), /villes/);
  assert.match(cas((x) => { x.accueil.phrases.fin = "a".repeat(91); }), /phrase/);
  assert.match(cas((x) => { x.reglages.instagram = '"><script>'; }), /instagram/);
  assert.match(cas((x) => { x.saveurs[0].couleur = "red;background:url(x)"; }), /couleur/);
});
