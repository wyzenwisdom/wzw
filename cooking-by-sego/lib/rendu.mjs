/* Fabrique les pages à partir du contenu (contenu/menu.json ou version publiée depuis /gestion).
   Le même code sert à la construction du site et aux pages servies en ligne. */
import { toque, motSymbole, motSymboleBis, ico } from "./dessins.mjs";
import { prix, prixFormat, lienWhatsapp, resoudre, messageCommande, saveursPour } from "../public/js/commande.js";

export const PAGES = {
  accueil: { fichier: "index.html", chemin: "", nom: "Accueil", titre: "Cooking by Sego : tiramisus, verrines et petites pièces sur commande", description: "Tiramisus, verrines, cinnamon rolls, mini burgers et plateaux sur commande à {villes}. Composez votre commande et envoyez-la sur WhatsApp." },
  menu: { fichier: "menu.html", chemin: "menu", nom: "Notre menu", titre: "Notre menu, saveurs et tarifs | Cooking by Sego", description: "Tous les produits de Cooking by Sego avec leurs saveurs, leurs formats et leurs prix : tiramisus, verrines, rolls, crêpes, samoussas, mini burgers, boxes et plateaux." },
  realisations: { fichier: "realisations.html", chemin: "realisations", nom: "Nos réalisations", titre: "Nos réalisations en photos | Cooking by Sego", description: "Les vraies photos de nos tiramisus, verrines, cinnamon rolls, petites pièces salées et plateaux de fruits." },
  commande: { fichier: "commande.html", chemin: "commande", nom: "Commandes", titre: "Passer commande sur WhatsApp | Cooking by Sego", description: "Envoyez votre commande sur WhatsApp et consultez les conditions : délai, livraison, acompte et annulation." },
  demandes: { fichier: "demandes.html", chemin: "demandes", nom: "Demandes particulières", titre: "Demandes particulières et collaborations | Cooking by Sego", description: "Une commande spéciale, un devis ou une collaboration : décrivez votre demande à Cooking by Sego." },
};

const NB = "\u00a0";
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
/** Texte français : échappé, apostrophes courbes, espaces insécables avant la ponctuation double. */
const t = (s) => esc(String(s ?? "").replace(/'/g, "’").replace(/ ([:;!?»%])/g, NB + "$1").replace(/« /g, "«" + NB).replace(/(\d) (?=\d{3}\b|pièces|personnes|heures|saveurs)/g, "$1" + NB));


function outils(contenu, { base = "", liens = "fichiers" } = {}) {
  const url = (page, ancre = "") => {
    if (liens === "apercu") return "#" + (ancre || page);
    const p = PAGES[page];
    return (liens === "propres" ? base + p.chemin : base + p.fichier) + (ancre ? "#" + ancre : "");
  };
  const src = (chemin) => esc(chemin.startsWith("/") ? chemin : base + chemin);
  const img = (photo, { sizes = "100vw", prioritaire = false, classe = "" } = {}) => {
    const jeu = photo.petite ? ` srcset="${src(photo.petite)} 400w, ${src(photo.grande)} ${+photo.l}w" sizes="${sizes}"` : "";
    return `<img${classe ? ` class="${classe}"` : ""} src="${src(photo.grande)}"${jeu} width="${+photo.l}" height="${+photo.h}" alt="${t(photo.alt)}" ${prioritaire ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
  };
  const saveur = (id) => contenu.saveurs.find((s) => s.id === id);
  const disque = (s) => `<span class="disque" style="background-color:${esc(s.couleur)}">${s.photo ? `<img src="${src(s.photo)}" alt="" width="112" height="112" loading="lazy" decoding="async">` : ""}</span>`;
  const wa = (texte) => esc(lienWhatsapp(contenu.reglages.whatsapp, texte));
  return { url, src, img, saveur, disque, wa };
}

/* ---------- Tarifs ---------- */
function lienTarif(p, f, o, interieur, classe = "") {
  const quoi = [p.nom, f.groupe, f.nom].filter(Boolean).join(", ");
  return `<a class="${classe}" href="${o.wa(`Bonjour Cooking by Sego, je souhaite commander : ${quoi}`)}" data-produit="${esc(p.id)}" data-format="${esc(f.id)}"${classe === "bouton" ? "" : ` aria-label="${t(`Choisir ${quoi}, ${prixFormat(f).replace(/^À/, "à").replace(/^S/, "s")}`)}"`}>${interieur}</a>`;
}
const montant = (f) => `<span class="prix">${f.apartir ? `<small>À partir de</small> ` : ""}${esc(f.prix == null ? "Sur demande" : prix(f.prix, f.devise))}</span>`;
const rond = `<span class="rond">${ico.plus}</span>`;

const composition = (detail) => [...String(detail || "").matchAll(/(\d+)\s+([^,]+)/g)].map((m) => ({ n: +m[1], nom: m[2].trim() }));

function tarifs(p, o) {
  const groupes = [...new Set(p.formats.map((f) => f.groupe || ""))].map((g) => ({ nom: g, formats: p.formats.filter((f) => (f.groupe || "") === g) }));

  if (p.formats.length && p.formats.every((f) => composition(f.detail).length > 1)) {
    const formes = ["triangle", "cercle", "demi", "carre"];
    return `<ul class="boxes">${p.formats.map((f) => {
      const c = composition(f.detail), [nom, pieces] = f.nom.split(/,\s*/);
      return `<li>${lienTarif(p, f, o, `
        <span class="box-nom">${t(nom)}</span><span class="box-pieces">${t(pieces || "")}</span>
        <span class="jetons" aria-hidden="true">${c.map((x, i) => `<i class="${formes[i % 4]}"></i>`.repeat(Math.min(x.n, 60))).join("")}</span>
        <span class="box-compo">${c.map((x, i) => `<span><i class="${formes[i % 4]}" aria-hidden="true"></i>${t(`${x.n}${NB}${x.nom}`)}</span>`).join("")}</span>
        <span class="box-bas">${montant(f)}${rond}</span>`, "box")}</li>`;
    }).join("")}</ul>`;
  }

  const noms = groupes.map((g) => g.formats.map((f) => f.nom).join("|"));
  if (groupes.length > 1 && noms.every((n) => n === noms[0])) {
    return `<table class="grille-prix"><thead><tr><th scope="col">Quantité</th>${groupes.map((g) => `<th scope="col">${t(g.nom)}</th>`).join("")}</tr></thead><tbody>${groupes[0].formats.map((f, i) =>
      `<tr><th scope="row">${t(f.nom)}</th>${groupes.map((g) => `<td>${lienTarif(p, g.formats[i], o, montant(g.formats[i]), "case")}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  }

  if (enTuiles(p)) {
    return `<ul class="quantites">${p.formats.map((f) => `<li>${lienTarif(p, f, o, `<span class="qte"><b>${esc(parseInt(f.nom))}</b> pièces</span>${montant(f)}`, "tuile")}</li>`).join("")}</ul>`;
  }

  return groupes.map((g) => `${g.nom ? `<h4>${t(g.nom)}</h4>` : ""}<ul class="lignes">${g.formats.map((f) =>
    `<li>${lienTarif(p, f, o, `<span class="ligne-nom">${t(f.nom)}</span><span class="points"></span>${montant(f)}${rond}`, "ligne")}</li>`).join("")}</ul>`).join("");
}

/** Mise en page d'une rubrique selon ce qu'elle contient. */
const enTuiles = (p) => p.formats.length > 1 && p.formats.every((f) => /^\d+ pièces$/.test(f.nom) && !f.groupe);
function disposition(liste) {
  if (liste.length === 1) return "seul";
  if (liste.length > 2 && liste.every(enTuiles)) return "duo";
  if (liste.length === 2 && liste.every((p) => p.photo && p.formats.length <= 3)) return "paire";
  return "";
}

const mentionAlcool = `<p class="alcool">Contient de l’alcool</p>`;

function produit(p, o) {
  const boxes = p.formats.length && p.formats.every((f) => composition(f.detail).length > 1);
  const indispo = p.disponible === false;
  const s = p.saveurs.map(o.saveur).filter(Boolean);
  return `<article class="produit${p.photo ? "" : " sans-photo"}${boxes ? " large" : ""}${indispo ? " indisponible" : ""}" id="produit-${esc(p.id)}">
    ${p.photo ? `<div class="produit-photo" data-vue>${o.img(p.photo, { sizes: "(min-width:900px) 440px, 92vw" })}</div>` : ""}
    <div class="produit-texte">
      <h3>${t(p.nom)}</h3>
      ${p.alcool ? mentionAlcool : ""}
      <p>${t(p.description)}</p>
      ${s.length && p.saveursTitre ? `<div class="saveurs-produit"><h4>${t(p.saveursTitre)}</h4><ul class="pastilles">${s.map((x) => `<li>${o.disque(x)}${t(x.nom)}</li>`).join("")}</ul></div>` : ""}
      ${p.note ? `<p class="note">${t(p.note)}</p>` : ""}
    </div>
    <div class="produit-prix">${indispo ? `<p class="rupture">Indisponible pour le moment</p>` : tarifs(p, o)}</div>
  </article>`;
}

/* ---------- Pages ---------- */
function prixDepart(p) {
  const f = p.formats.filter((x) => x.prix != null);
  if (!f.length) return `Dès ${p.quantiteMin || 1}${NB}${p.unite || "pièces"}, tarif sur demande`;
  const m = f.reduce((a, b) => (b.prix < a.prix ? b : a));
  return `À partir de ${prix(m.prix, m.devise)}`;
}

/* Les vrais produits détourés, posés sur le nappage. Position et rayon : grand écran, puis téléphone. */
const POTS = [
  { img: "kinder", l: 760, h: 760, nom: "Tiramisu Kinder Bueno", produit: "tiramisu-classique", format: "moyen-kinder", g: [.755, .47, .245], p: [.68, .8, .3] },
  { img: "speculoos", l: 640, h: 640, nom: "Tiramisu spéculoos", produit: "tiramisu-classique", format: "moyen-classique", saveur: "speculoos", g: [.945, .79, .165], p: [.13, .93, .2] },
  { img: "mangue", l: 760, h: 623, nom: "Tiramisu mangue", produit: "tiramisu-classique", format: "moyen-classique", saveur: "mangue-passion", fixe: true, g: [.585, .83, .16], p: [.16, .7, .19] },
  { img: "v-passion2", l: 260, h: 260, nom: "Verrine fruit de la passion", produit: "verrines", format: "sur-mesure", saveur: "mangue-passion", g: [.6, .2, .075], p: [.95, .62, .1] },
  { img: "v-oreo2", l: 260, h: 260, nom: "Verrine Oreo", produit: "verrines", format: "sur-mesure", saveur: "oreo", g: [.925, .2, .085], p: [.43, .97, .105] },
  { img: "v-coulis", l: 260, h: 260, nom: "Verrine spéculoos", produit: "verrines", format: "sur-mesure", saveur: "speculoos", g: [.545, .53, .06], p: [.97, .96, .09] },
  { img: "v-copeaux", l: 260, h: 260, nom: "Verrine Kinder", produit: "verrines", format: "sur-mesure", saveur: "kinder", g: [.975, .48, .07] },
  { img: "v-caramel", l: 260, h: 260, nom: "Verrine au nappage caramel", produit: "verrines", format: "sur-mesure", g: [.79, .9, .062] },
];
const VERRINES = ["passion", "nutella", "coulis", "oreo", "caramel", "mangue", "copeaux", "speculoos", "lignes", "passion2", "oreo2", "jaune"];

/** Pour chaque saveur photographiée : son dessert détouré, sa couleur de scène, ce qu'on y voit. */
const SCENES = {
  "kinder-bueno": { img: "kinder", l: 760, h: 760, fond: "#7a1327", mot: "Une crème marbrée de chocolat, un morceau de Kinder Bueno posé dessus." },
  speculoos: { img: "speculoos", l: 640, h: 640, fond: "#81460f", mot: "Un nappage peigné au spéculoos, une couronne de miettes tout autour." },
  oreo: { img: "oreo", l: 620, h: 429, fond: "#1f1215", mot: "Du noir, du blanc, et un Oreo entier au milieu." },
  nutella: { img: "nutella", l: 640, h: 512, fond: "#43200f", mot: "Du Nutella peigné d’un bord à l’autre, sans oublier les coins." },
  "mangue-passion": { img: "mangue", l: 760, h: 623, fond: "#965407", mot: "Une demi-mangue fraîche, taillée en dés, sur son nappage doré." },
};

const objet = (o, nom, l, h, alt = "", plus = 'loading="lazy"') => `<img src="${o.src(`photos/objet-${nom}.webp`)}" width="${l}" height="${h}" alt="${t(alt)}" draggable="false" decoding="async" ${plus}>`;

function pots(c, o, choix) {
  return `<div class="pots">${choix.map((x, i) => {
    const p = c.produits.find((y) => y.id === x.produit && y.disponible !== false), f = p?.formats.find((y) => y.id === x.format);
    const place = `data-g="${x.g.join()}"${x.p ? ` data-p="${x.p.join()}"` : ""}${x.fixe ? " data-fixe" : ""}`;
    const image = objet(o, x.img, x.l, x.h, "", i ? "" : 'fetchpriority="high"');
    return f ? `<a class="pot" href="${o.wa(`Bonjour Cooking by Sego, je souhaite commander : ${x.nom}`)}" data-produit="${esc(p.id)}" data-format="${esc(f.id)}"${x.saveur ? ` data-saveur="${x.saveur}"` : ""} aria-label="${t(`${x.nom}, choisir`)}" draggable="false" ${place}>${image}</a>` : `<span class="pot" aria-hidden="true" ${place}>${image}</span>`;
  }).join("")}</div>`;
}

/** En-tête des pages intérieures : le nappage, et quelques desserts qui flottent. */
function enteteNappage(c, o, titre, texte, images, coulure) {
  return `<header class="entete-page nappe" data-nappage data-coulure="${coulure}" data-creme="0.55" data-creme-p="0.86"><div class="cadre"><h1>${titre}</h1><p>${texte}</p></div>
  <div class="pots" aria-hidden="true">${images.map((x) => `<span class="pot" data-g="${x.g.join()}"${x.p ? ` data-p="${x.p.join()}"` : ""}${x.fixe ? " data-fixe" : ""}>${objet(o, x.img, x.l, x.h)}</span>`).join("")}</div></header>`;
}

export const villesDe = (r) => (Array.isArray(r.villes) && r.villes.length ? r.villes : ["Kinshasa"]);
const decrire = (page, r) => page.description.replace("{villes}", enListe(villesDe(r)));
const enListe = (l) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} et à ${l.at(-1)}`);

function choixVille(r, prefixe) {
  const l = villesDe(r);
  return l.length < 2 ? "" : `<div role="group" aria-labelledby="${prefixe}-titre-ville" class="ville"><p id="${prefixe}-titre-ville">Dans quelle ville${NB}?</p><div class="choix">${l.map((v, i) => `<label><input type="radio" name="ville" id="${prefixe}-ville-${i}" value="${esc(v)}"${i ? "" : " checked"}><span>${t(v)}</span></label>`).join("")}</div></div>`;
}

const corps = {
  accueil(c, o) {
    const r = c.reglages, ph = c.accueil.phrases || {}, villes = villesDe(r);
    const dispo = c.produits.filter((p) => p.disponible !== false);
    const phare = dispo.find((p) => p.id === "tiramisu-classique");
    const trouve = (id) => dispo.find((p) => p.id === id);
    const parfums = phare ? phare.saveurs.map(o.saveur).filter((s) => s?.photo) : [];
    const autres = phare ? phare.saveurs.map(o.saveur).filter((s) => s && !s.photo) : [];
    // Le tarif le plus bas auquel on peut goûter cette saveur seule.
    const tarifSeul = (s) => phare.formats.filter((f) => f.prix != null && (f.saveursMax === 1 ? saveursPour(phare, f).includes(s.id) : !f.saveursMax && f.nom === s.nom)).sort((a, b) => a.prix - b.prix)[0];
    const lignesPrix = (p) => p.formats.map((f) => `<li>${lienTarif(p, f, o, `<span class="ligne-nom">${t(f.nom)}</span><span class="points"></span>${montant(f)}${rond}`, "ligne")}</li>`).join("");
    const verrines = trouve("verrines"), rolls = trouve("cinnamon-rolls"), fruits = trouve("fruits");
    const sales = dispo.filter((p) => p.categorie === "pieces-salees");
    const exemple = [phare && { produit: phare.id, format: "grand-2-saveurs", quantite: 1, saveurs: ["oreo", "speculoos"] }, { produit: "mini-burgers", format: "20", quantite: 1, saveurs: [] }].filter(Boolean).map((l) => resoudre(l, c)).filter(Boolean);
    const message = exemple.length ? messageCommande(exemple, { ville: villes[0], mode: "livraison", adresse: "votre quartier", nom: "vous" }) : "";
    return `
<section class="ouverture nappe" data-nappage data-coulure="190" data-creme="0.45" data-creme-p="-0.56">
  <div class="cadre"><div class="ouverture-texte">
    <h1>${t(c.accueil.titre)}</h1>
    <p>${t(c.accueil.texte)}</p>
    <div class="actions"><a class="bouton clair" href="${o.url("menu")}">Composer ma commande</a></div>
    <p class="invite" aria-hidden="true">Passez le doigt dans le nappage.</p>
  </div></div>
  ${pots(c, o, POTS)}
</section>

${parfums.length > 1 ? `<section class="tournant" data-scene="tournant" style="--n:${parfums.length}">
  <div class="plan">
    <h2>${t(ph.saveurs || "Nos saveurs")}</h2>
    <div class="tour" aria-hidden="true"><i class="assise"></i>${parfums.map((s) => {
      const d = s.photo.startsWith("photos/disque-") && SCENES[s.id];
      return d ? objet(o, d.img, d.l, d.h) : `<img class="rondelle" src="${o.src(s.photo)}" width="400" height="400" alt="" loading="lazy" draggable="false">`;
    }).join("")}</div>
    <ol class="parfums">${parfums.map((s) => {
      const f = tarifSeul(s), d = SCENES[s.id];
      return `<li data-fond="${esc(d?.fond || "#7a1327")}"><h3>${t(s.nom)}</h3>${d ? `<p>${t(d.mot)}</p>` : ""}${f ? `<a class="bouton clair" href="${o.wa(`Bonjour Cooking by Sego, je souhaite commander : ${phare.nom}, ${s.nom}`)}" data-produit="${esc(phare.id)}" data-format="${esc(f.id)}" data-saveur="${esc(s.id)}">J’en veux un, dès ${esc(prix(f.prix, f.devise))}</a>` : ""}</li>`;
    }).join("")}</ol>
    <div class="crans">${parfums.map((s) => `<button type="button">${t(s.nom)}</button>`).join("")}${autres.length ? `<p>Aussi en ${t(autres.map((s) => s.nom.toLowerCase()).join(", ").replace(/, ([^,]+)$/, " et $1"))}.</p>` : ""}</div>
  </div>
</section>` : ""}

${verrines ? `<section class="defile" data-scene="defile">
  <div class="cadre defile-tete"><h2 data-vue>${t(ph.verrines || verrines.nom)}</h2><div><p>Dès ${+verrines.quantiteMin || 1}${NB}${t(verrines.unite || "pièces")}, ${verrines.saveurs.length} saveurs à mélanger.</p>${lienTarif(verrines, verrines.formats[0], o, "Composer mes verrines", "bouton")}</div></div>
  <div class="rail" aria-hidden="true">${VERRINES.map((v) => objet(o, `v-${v}`, 260, 260)).join("")}</div>
</section>` : ""}

${rolls ? `<section class="rolls" data-scene="rolls"><div class="cadre rolls-grille">
  <div class="rolls-image">${objet(o, "rolls", 820, 814, "Trois cinnamon rolls nappés de crème, de chocolat et d’éclats d’Oreo")}</div>
  <div class="rolls-texte"><h2 data-vue>${t(ph.rolls || rolls.nom)}</h2><h3>${t(rolls.nom)}</h3><ul class="lignes">${lignesPrix(rolls)}</ul></div>
</div></section>` : ""}

${sales.length ? `<section class="sale" data-scene="sale"><div class="plan">
  <div class="sale-photo"><img src="${o.src("photos/burgers-large.webp")}" width="1600" height="714" alt="Des dizaines de mini burgers au sésame alignés sur une table" loading="lazy" draggable="false"></div>
  <div class="cadre"><h2>${t(ph.sale || "Petites pièces salées")}</h2>
  <ul class="sale-liste">${sales.map((p) => `<li>${lienTarif(p, p.formats[0], o, `<b>${t(p.nom)}</b><span>${t(p.formats[0].nom)}, ${esc(prixFormat(p.formats[0]))}</span>`)}</li>`).join("")}</ul></div>
</div></section>` : ""}

${fruits ? `<section class="fruits" data-scene="fruits"><div class="cadre fruits-grille">
  <div class="fruits-texte"><h2 data-vue>${t(ph.fruits || fruits.nom)}</h2><h3>${t(fruits.nom)}</h3><ul class="lignes">${lignesPrix(fruits)}</ul></div>
  <div class="fruits-image">${objet(o, "f-plateau", 650, 1160, "Grand plateau de fruits frais : ananas, mangues, raisins, pommes, oranges et mangoustans")}</div>
  </div>
  <div class="volants" aria-hidden="true">${[["f-orange", 300, 300], ["f-kiwi", 277, 282], ["f-mangue", 400, 375], ["f-raisin", 359, 360], ["f-orange", 300, 300], ["f-kiwi", 277, 282]].map(([n, l, h], i) => `<span class="v${i + 1}">${objet(o, n, l, h)}</span>`).join("")}</div>
</section>` : ""}

<section class="villes" data-scene="villes"><div class="cadre">
  <h2 data-vue>${t(ph.villes || "Où commander")}</h2>
  <ul>${villes.map((v) => `<li data-ville="${esc(v)}"><b>${t(v)}</b><p class="heure"></p><p class="demain">Commandes au moins ${+r.delaiHeures}${NB}heures à l’avance.</p><a class="bouton contour" href="${o.url("menu")}" data-choisir-ville="${esc(v)}">Commander à ${t(v)}</a></li>`).join("")}</ul>
</div></section>

<section class="envoi" data-scene="envoi"><div class="cadre envoi-grille">
  <div><h2 data-vue>${t(ph.whatsapp || "Comment commander")}</h2>
    <ol class="etapes">
      <li><b>Composez</b><p>Choisissez vos produits, vos saveurs et vos quantités. Le total s’affiche au fur et à mesure.</p></li>
      <li><b>Envoyez</b><p>Votre message est prêt. Il part au moins ${+r.delaiHeures}${NB}heures avant l’occasion.</p></li>
      <li><b>Recevez notre réponse</b><p>Nous confirmons la disponibilité, la livraison et l’acompte éventuel.</p></li>
    </ol></div>
  ${message ? `<figure class="bulle" data-vue><div>${message.split("\n").map((l, i) => (l ? `<p style="--i:${i}">${t(l).replace(/^\*(.+)\*$/, "<strong>$1</strong>")}</p>` : "<br>")).join("")}</div><figcaption>Un exemple de commande</figcaption></figure>` : ""}
</div></section>

<section class="finale nappe" data-nappage data-coulure="0" data-creme="0.66" data-creme-p="-1.1">
  <div class="bandeau"><p class="occasions" aria-hidden="true"><span>Anniversaire</span><span>Brunch</span><span>Réunion</span><span>Rencontre entre proches</span><span>Petite célébration</span><span>Événement privé</span></p></div>
  <div class="cadre"><h2 data-vue>${t(ph.fin || "Alors, laquelle en premier ?")}</h2>
    <ul class="tout">${dispo.map((p) => `<li><a href="${o.url("menu", `produit-${p.id}`)}">${t(p.nom)}</a></li>`).join("")}</ul>
    <div class="actions"><a class="bouton clair" href="${o.url("menu")}">Composer ma commande</a><a class="bouton contour" href="${o.url("demandes")}">Faire une demande particulière</a></div></div>
</section>`;
  },

  menu(c, o) {
    const cats = c.categories.map((k) => ({ ...k, produits: c.produits.filter((p) => p.categorie === k.id) })).filter((k) => k.produits.length);
    return `
${enteteNappage(c, o, "Notre menu", "Touchez un prix pour l’ajouter à votre commande.", [{ img: "v-passion", l: 260, h: 260, g: [.62, .54, .2], p: [.88, .82, .14] }, { img: "v-copeaux", l: 260, h: 260, g: [.775, .68, .25], p: [.63, 1, .085] }, { img: "v-coulis", l: 260, h: 260, g: [.93, .5, .21] }], 0)}
<nav class="rubriques" aria-label="Rubriques du menu"><div class="cadre">${cats.map((k) => `<a href="${o.url("menu", `rubrique-${k.id}`)}">${t(k.nom)}</a>`).join("")}</div></nav>
${cats.map((k) => `<section class="rubrique${k.id === "boxes" ? " bordeaux" : ""}" id="rubrique-${esc(k.id)}">
  <div class="cadre"><div class="rubrique-tete"><h2>${t(k.nom)}</h2><p>${t(k.texte)}</p></div>
  <div class="produits ${disposition(k.produits)}">${k.produits.map((p) => produit(p, o)).join("")}</div></div>
</section>`).join("")}
<section class="bande"><div class="cadre fin-menu"><h2>Vous ne trouvez pas la bonne quantité${NB}?</h2><p>Dites-nous ce qu’il vous faut, nous vous répondons avec un tarif.</p><a class="bouton" href="${o.url("demandes")}">Demander un devis</a></div></section>`;
  },

  realisations(c, o) {
    const themes = { desserts: "Desserts", sale: "Salé", fruits: "Fruits" };
    return `
${enteteNappage(c, o, "Nos réalisations", "Tout ce que vous voyez ici est sorti de notre cuisine.", [{ img: "v-mangue", l: 260, h: 260, g: [.66, .52, .22], p: [.88, .82, .14] }, { img: "v-oreo", l: 260, h: 260, g: [.81, .7, .24], p: [.63, 1, .085] }, { img: "v-caramel", l: 260, h: 260, g: [.945, .5, .2] }], 84)}
<section class="bande"><div class="cadre">
  <div class="filtres" role="group" aria-label="Filtrer les photos"><button type="button" aria-pressed="true" data-filtre="">Tout</button>${Object.entries(themes).filter(([k]) => c.galerie.some((g) => g.theme === k)).map(([k, n]) => `<button type="button" aria-pressed="false" data-filtre="${k}">${n}</button>`).join("")}</div>
  <ul class="galerie">${c.galerie.map((g, i) => `<li data-theme="${esc(g.theme)}" data-vue><button type="button" data-photo="${i}" aria-label="${t(`Agrandir : ${g.legende}`)}">${o.img(g.photo, { sizes: "(min-width:900px) 380px, 46vw" })}</button><p>${t(g.legende)}</p></li>`).join("")}</ul>
  <p class="insta"><a class="bouton" href="https://www.instagram.com/${esc(c.reglages.instagram)}/" target="_blank" rel="noopener">${ico.instagram}Suivre @${esc(c.reglages.instagram)}</a></p>
</div></section>`;
  },

  commande(c, o) {
    const r = c.reglages;
    return `
${enteteNappage(c, o, "Votre commande", "Vérifiez, complétez, puis envoyez le tout sur WhatsApp.", [{ img: "v-lignes", l: 260, h: 260, g: [.72, .58, .25], p: [.63, 1, .085] }, { img: "v-nutella", l: 260, h: 260, g: [.89, .56, .24], p: [.88, .82, .14] }], 84)}
<section class="bande"><div class="cadre commande-grille">
  <div>
    <div id="panier-vide" class="vide"><p>Votre commande est vide pour l’instant.</p><div class="actions"><a class="bouton" href="${o.url("menu")}">Choisir dans le menu</a><a class="bouton contour" href="${o.wa("Bonjour Cooking by Sego, je souhaite passer commande.")}" target="_blank" rel="noopener">${ico.whatsapp}Écrire sur WhatsApp</a></div></div>
    <form id="form-commande" novalidate hidden>
      <ul id="lignes" class="panier"></ul>
      <p class="total"><span>Total hors livraison</span><strong id="total"></strong></p>
      <p id="rappel-acompte" class="note" hidden></p>
      <fieldset><legend>Quand et où${NB}?</legend>
        <div class="deux"><label>Date<input type="date" id="c-date" required></label><label>Heure<input type="time" id="c-heure" step="900" required></label></div>
        <p class="aide">Au moins ${+r.delaiHeures}${NB}heures à l’avance, sous réserve de disponibilité.</p>
        ${choixVille(r, "c")}
        <div class="choix"><label><input type="radio" name="mode" value="livraison" id="c-livraison" checked><span>Livraison</span></label><label><input type="radio" name="mode" value="retrait" id="c-retrait"><span>Retrait, à convenir</span></label></div>
        <label id="bloc-adresse">Adresse ou quartier de livraison<input type="text" id="c-adresse" autocomplete="street-address"></label>
      </fieldset>
      <fieldset><legend>Vous</legend>
        <label>Votre nom<input type="text" id="c-nom" autocomplete="name" required></label>
        <label>Une précision${NB}? <span class="facultatif">facultatif</span><textarea id="c-remarque" rows="3"></textarea></label>
      </fieldset>
      <p class="erreur" id="erreur-commande" role="alert"></p>
      <a class="bouton grand" id="envoyer" href="${o.wa("")}" target="_blank" rel="noopener">${ico.whatsapp}Envoyer sur WhatsApp</a>
      <button type="button" class="lien" id="copier">Copier le message</button>
      <p class="aide">WhatsApp s’ouvre avec le message prêt à partir. La commande est validée après notre confirmation, selon les <a href="#conditions">conditions de commande</a>.</p>
    </form>
  </div>
  <aside class="conditions" id="conditions" aria-labelledby="titre-conditions">
    <h2 id="titre-conditions">Conditions de commande</h2>
    <dl>
      <dt>Villes</dt><dd>Nous sommes basés à${NB}${t(villesDe(r)[0])}.${villesDe(r).length > 1 ? ` Vous pouvez aussi commander à${NB}${t(enListe(villesDe(r).slice(1)))}.` : ""}</dd>
      <dt>Délai</dt><dd>Les commandes se passent au minimum ${+r.delaiHeures}${NB}heures à l’avance, sous réserve de disponibilité.</dd>
      <dt>Livraison</dt><dd>À${NB}${t(villesDe(r)[0])}, selon la zone, avec des frais compris entre ${esc(prix(r.livraisonMin, "FC"))} et ${esc(prix(r.livraisonMax, "FC"))}. Le montant exact est communiqué après réception de l’adresse.${villesDe(r).length > 1 ? ` À${NB}${t(enListe(villesDe(r).slice(1)))}, le délai et les frais sont confirmés avec vous sur WhatsApp.` : ""}</dd>
      <dt>Acompte</dt><dd>Demandé pour les commandes dépassant ${esc(prix(r.acompteSeuil, "$"))} et pour les réservations événementielles.</dd>
      <dt>Annulation</dt><dd>Après le début de la préparation ou une fois la commande réalisée, des frais équivalents à ${+r.annulationPourcent}${NB}% du montant peuvent être demandés pour couvrir les dépenses engagées. Nous privilégions toutefois le dialogue et les arrangements à l’amiable.</dd>
    </dl>
    <p class="contact-direct"><a href="tel:+${esc(String(r.whatsapp).replace(/\D/g, ""))}">${ico.telephone}${esc(r.telephone)}</a></p>
  </aside>
</div></section>`;
  },

  demandes(c, o) {
    const types = ["Anniversaire ou petite célébration", "Réunion ou rencontre", "Brunch", "Événement privé", "Commande spéciale", "Collaboration"];
    return `
${enteteNappage(c, o, "Demandes particulières", `Une commande spéciale, un devis ou une collaboration${NB}: décrivez-nous votre idée.`, [{ img: "v-speculoos", l: 260, h: 260, g: [.75, .46, .21], p: [.63, 1, .085] }, { img: "v-passion2", l: 260, h: 260, g: [.92, .66, .24], p: [.88, .82, .14] }], 84)}
<section class="bande"><div class="cadre demande-grille">
  <form id="form-demande" novalidate>
    <fieldset><legend>De quoi s’agit-il${NB}?</legend><div class="choix">${types.map((x, i) => `<label><input type="radio" name="type" id="d-type-${i}" value="${esc(x)}"${i ? "" : " checked"}><span>${t(x)}</span></label>`).join("")}</div></fieldset>
    ${choixVille(c.reglages, "d")}
    <div class="deux"><label>Date souhaitée <span class="facultatif">facultatif</span><input type="date" id="d-date"></label><label>Nombre de personnes <span class="facultatif">facultatif</span><input type="number" id="d-personnes" min="1" inputmode="numeric"></label></div>
    <label>Votre demande<textarea id="d-details" rows="5" required placeholder="Produits, quantités, saveurs, lieu…"></textarea></label>
    <label>Votre nom<input type="text" id="d-nom" autocomplete="name" required></label>
    <p class="erreur" id="erreur-demande" role="alert"></p>
    <a class="bouton grand" id="envoyer-demande" href="${o.wa("Bonjour Cooking by Sego, j’ai une demande particulière.")}" target="_blank" rel="noopener">${ico.whatsapp}Envoyer sur WhatsApp</a>
  </form>
  <aside class="demande-photo">${o.img({ grande: "photos/tiramisu-duo.webp", petite: "photos/tiramisu-duo-400.webp", l: 625, h: 950, alt: "Deux grands tiramisus ronds, au chocolat et à la mangue" }, { sizes: "(min-width:900px) 420px, 92vw" })}
    <p>Nous préparons de petites commandes, avec soin. Plus votre demande est précise, plus vite nous pouvons vous donner un tarif.</p></aside>
</div></section>`;
  },
};

function entete(nom, c, o) {
  const lien = (k) => `<a href="${o.url(k)}"${k === nom ? ' aria-current="page"' : ""} data-page="${k}">${PAGES[k].nom}</a>`;
  return `<a class="evitement" href="#contenu">Aller au contenu</a>
<header class="barre"><div class="cadre">
  <a class="logo" href="${o.url("accueil")}">${toque}${motSymbole}</a>
  <nav id="navigation" aria-label="Navigation principale">${Object.keys(PAGES).map(lien).join("")}</nav>
  <a class="sac" href="${o.url("commande")}" aria-label="Ma commande">${ico.panier}<span class="sac-nombre" hidden></span></a>
  <button class="ouvrir-menu" type="button" aria-expanded="false" aria-controls="navigation" aria-label="Menu">${ico.menu}</button>
</div></header>`;
}

function pied(c, o) {
  const r = c.reglages, num = esc(String(r.whatsapp).replace(/\D/g, ""));
  return `<footer class="pied"><div class="cadre">
  <div class="pied-marque">${toque}${motSymboleBis}<p>Bien plus qu’un dessert, toute une expérience.</p><p>${t(villesDe(r).join(" et "))}</p></div>
  <nav aria-label="Pied de page">${Object.keys(PAGES).map((k) => `<a href="${o.url(k)}">${PAGES[k].nom}</a>`).join("")}<a href="${o.url("commande", "conditions")}">Conditions de commande</a></nav>
  <div class="pied-contact">
    <a href="${o.wa("Bonjour Cooking by Sego, ")}" target="_blank" rel="noopener">${ico.whatsapp}WhatsApp</a>
    <a href="tel:+${num}">${ico.telephone}${esc(r.telephone)}</a>
    ${r.instagram ? `<a href="https://www.instagram.com/${esc(r.instagram)}/" target="_blank" rel="noopener">${ico.instagram}@${esc(r.instagram)}</a>` : ""}
    ${r.tiktok ? `<a href="https://www.tiktok.com/@${esc(r.tiktok)}" target="_blank" rel="noopener">${ico.tiktok}@${esc(r.tiktok)}</a>` : ""}
  </div>
  <p class="mentions">© ${new Date().getFullYear()} Cooking by Sego</p>
</div></footer>`;
}

/** Données utiles au navigateur, sans la galerie. */
function donnees(c, o) {
  const d = { base: o.base, liens: o.liens, reglages: c.reglages, saveurs: c.saveurs, produits: c.produits };
  return `<script type="application/json" id="donnees">${JSON.stringify(d).replace(/</g, "\\u003c")}</script>`;
}

export function rendrePage(nom, contenu, options = {}) {
  const { base = "", liens = "fichiers", site = "" } = options;
  const o = { ...outils(contenu, { base, liens }), base, liens };
  const p = PAGES[nom], apercu = liens === "apercu";
  const adresse = site ? new URL(p.chemin, site.replace(/\/?$/, "/")).href : "";
  const fiche = {
    "@context": "https://schema.org", "@type": "FoodEstablishment", name: "Cooking by Sego", description: decrire(PAGES.accueil, contenu.reglages),
    telephone: "+" + String(contenu.reglages.whatsapp).replace(/\D/g, ""), address: { "@type": "PostalAddress", addressLocality: villesDe(contenu.reglages)[0], addressCountry: "CD" }, areaServed: villesDe(contenu.reglages), url: site || undefined, hasMenu: site ? new URL("menu", site.replace(/\/?$/, "/")).href : undefined,
    sameAs: [contenu.reglages.instagram && `https://www.instagram.com/${contenu.reglages.instagram}/`, contenu.reglages.tiktok && `https://www.tiktok.com/@${contenu.reglages.tiktok}`].filter(Boolean),
  };
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8"><style>@media(prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}</style>
<title>${esc(apercu ? "Cooking by Sego" : p.titre)}</title>${apercu ? `
<meta name="claude:search" content="Site de commande de desserts et petites pièces salées pour Cooking by Sego. L’accueil s’ouvre sur un nappage marbré que l’on remue du doigt, avec de vrais desserts qui flottent. On y parcourt le menu avec saveurs et prix, on regarde les photos des réalisations, on compose une commande et on l’envoie sur WhatsApp. Style élégant en bordeaux, crème et doré. Site de pâtisserie, carte en ligne, bon de commande.">` : ""}
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${esc(decrire(p, contenu.reglages))}">
<meta name="theme-color" content="#4a0a17">
${adresse ? `<link rel="canonical" href="${esc(adresse)}">
<meta property="og:url" content="${esc(adresse)}">
<meta property="og:image" content="${esc(new URL("/partage.jpg", site).href)}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">` : ""}
<meta property="og:type" content="website"><meta property="og:locale" content="fr_FR"><meta property="og:site_name" content="Cooking by Sego">
<meta property="og:title" content="${esc(p.titre)}"><meta property="og:description" content="${esc(decrire(p, contenu.reglages))}">
<link rel="icon" href="${base}icone.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${base}icone-180.png">
<link rel="preload" href="${base}polices/bodoni-moda.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${base}polices/hanken-grotesk.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${base}css/site.css"><link rel="stylesheet" href="${base}css/scenes.css">
<script type="application/ld+json">${JSON.stringify(fiche).replace(/</g, "\\u003c")}</script>
</head>
<body>
${entete(nom, contenu, o)}
<main id="contenu">${apercu ? Object.keys(PAGES).map((k) => `<div class="vue" id="${k}"${k === "accueil" ? "" : " hidden"}>${corps[k](contenu, o)}</div>`).join("\n") : corps[nom](contenu, o)}</main>
${pied(contenu, o)}
<a class="barre-commande" href="${o.url("commande")}" hidden><span>Ma commande</span><strong></strong>${ico.fleche}</a>
<dialog id="fiche" aria-labelledby="fiche-titre"></dialog>
<dialog id="visionneuse" aria-label="Photo agrandie"></dialog>
<p class="annonce" role="status" aria-live="polite"></p>
${donnees(contenu, o)}
<script type="module" src="${base}js/site.js"></script>
<script type="module" src="${base}js/scenes.js"></script>
</body>
</html>`;
}

