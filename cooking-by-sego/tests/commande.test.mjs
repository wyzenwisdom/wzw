import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as C from "../public/js/commande.js";

const contenu = JSON.parse(readFileSync(new URL("../contenu/menu.json", import.meta.url)));
const ligne = (produit, format, plus = {}) => ({ produit, format, quantite: 1, saveurs: [], ...plus });
const net = (s) => s.replace(/\u00a0/g, " ");

test("les prix sont écrits à la française, dans leur devise", () => {
  assert.equal(net(C.prix(105000, "FC")), "105 000 FC");
  assert.equal(net(C.prix(25, "$")), "25 $");
  assert.equal(net(C.prix(1250, "$")), "1 250 $");
});

test("les francs et les dollars ne sont jamais additionnés ensemble", () => {
  const l = [ligne("samoussas", "20"), ligne("mini-burgers", "20", { quantite: 2 })].map((x) => C.resoudre(x, contenu));
  const t = C.totaux(l);
  assert.equal(t.FC, 45000);
  assert.equal(t.$, 94);
  assert.equal(net(C.texteTotal(t)), "45 000 FC + 94 $");
});

test("une verrine reste à tarif à confirmer et ne compte pas pour zéro", () => {
  const l = [C.resoudre(ligne("verrines", "sur-mesure", { quantite: 30, saveurs: ["oreo"] }), contenu)];
  const t = C.totaux(l);
  assert.equal(t.aConfirmer, true);
  assert.equal(net(C.texteTotal(t)), "Tarif à confirmer");
  assert.equal(net(C.texteTotal(C.totaux([...l, C.resoudre(ligne("fruits", "grand"), contenu)]))), "43 $ + tarif à confirmer");
});

test("l’apéro affiche un minimum", () => {
  assert.equal(net(C.texteTotal(C.totaux([C.resoudre(ligne("apero", "apero"), contenu)]))), "À partir de 52 $");
});

test("le total court garde l’idée de minimum", () => {
  const l = [ligne("apero", "apero"), ligne("samoussas", "15"), ligne("verrines", "sur-mesure", { quantite: 20 })].map((x) => C.resoudre(x, contenu));
  assert.equal(net(C.texteTotalCourt(C.totaux(l))), "Dès 30 000 FC + 52 $");
  assert.equal(net(C.texteTotalCourt(C.totaux([l[1]]))), "30 000 FC");
  assert.equal(net(C.texteTotalCourt(C.totaux([l[2]]))), "Tarif à confirmer");
});

test("le nombre de saveurs est contrôlé", () => {
  const p = contenu.produits.find((x) => x.id === "tiramisu-classique");
  const f = p.formats.find((x) => x.id === "grand-2-saveurs");
  assert.match(C.controlerChoix(p, f, { quantite: 1, saveurs: ["oreo"] }), /2 saveurs/);
  assert.equal(C.controlerChoix(p, f, { quantite: 1, saveurs: ["oreo", "nutella"] }), "");
  const moyen = p.formats.find((x) => x.id === "moyen-classique");
  assert.notEqual(C.controlerChoix(p, moyen, { quantite: 1, saveurs: ["kinder-bueno"] }), "", "Kinder Bueno a son propre tarif");
});

test("les verrines commencent à 20 pièces", () => {
  const p = contenu.produits.find((x) => x.id === "verrines");
  assert.match(C.controlerChoix(p, p.formats[0], { quantite: 19, saveurs: ["oreo"] }), /20/);
  assert.equal(C.controlerChoix(p, p.formats[0], { quantite: 20, saveurs: ["oreo"] }), "");
});

test("un produit retiré ou indisponible disparaît de la commande", () => {
  assert.equal(C.resoudre(ligne("inconnu", "x"), contenu), null);
  const copie = structuredClone(contenu);
  copie.produits.find((x) => x.id === "samoussas").disponible = false;
  assert.equal(C.resoudre(ligne("samoussas", "15"), copie), null);
});

test("le délai de 24 heures est respecté, à la minute près", () => {
  const m = new Date(2027, 0, 5, 14, 30);
  assert.match(C.controlerDate("2027-01-06", "14:00", m, 24), /24 heures/);
  assert.equal(C.controlerDate("2027-01-06", "14:30", m, 24), "");
  assert.match(C.controlerDate("", "14:30", m, 24), /date/);
  assert.match(C.controlerDate("2027-01-07", "", m, 24), /heure/);
});

test("le message WhatsApp contient tout ce qu’il faut pour préparer la commande", () => {
  const lignes = [
    ligne("tiramisu-classique", "grand-2-saveurs", { saveurs: ["oreo", "nutella"] }),
    ligne("tiramisu-liqueur", "cafe", { quantite: 2 }),
    ligne("verrines", "sur-mesure", { quantite: 30, saveurs: ["pistache"] }),
    ligne("apero", "apero", { personnes: 12 }),
  ].map((x) => C.resoudre(x, contenu));
  const m = net(C.messageCommande(lignes, { nom: "Awa", ville: "Lubumbashi", date: "2027-01-08", heure: "15:00", mode: "livraison", adresse: "Gombe, avenue du Port", remarque: "Sans noix" }));
  for (const attendu of ["Tiramisu classique, Grand format, Composition de 2 saveurs (Oreo, Nutella) : 40 000 FC", "2 x Tiramisu Liqueur Edition, Café : 50 000 FC", "Contient de l’alcool", "Verrines, 30 pièces (Pistache) : tarif à confirmer", "12 personnes", "à partir de 52 $", "90 000 FC + 52 $", "vendredi 8 janvier 2027 à 15h00", "Ville : Lubumbashi", "Gombe, avenue du Port", "Awa", "Sans noix"])
    assert.ok(m.includes(attendu), `« ${attendu} » manque dans :\n${m}`);
});

test("le lien WhatsApp encode le texte et nettoie le numéro", () => {
  const u = C.lienWhatsapp("+243 82 363 42 32", "Bonjour & merci\n#1");
  assert.equal(u, "https://wa.me/243823634232?text=Bonjour%20%26%20merci%0A%231");
});
