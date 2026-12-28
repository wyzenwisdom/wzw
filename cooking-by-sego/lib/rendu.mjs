/* Fabrique les pages à partir du contenu (contenu/menu.json ou version publiée depuis /gestion).
   Le même code sert à la construction du site et aux pages servies en ligne. */
import { toque, motSymbole, motSymboleBis, ico } from "./dessins.mjs";
import { prix, prixFormat, lienWhatsapp } from "../public/js/commande.js";

export const PAGES = {
  accueil: { fichier: "index.html", chemin: "", nom: "Accueil", titre: "Cooking by Sego : tiramisus, verrines et petites pièces sur commande", description: "Tiramisus, verrines, cinnamon rolls, mini burgers et plateaux préparés sur commande. Composez votre commande et envoyez-la sur WhatsApp, 24 heures à l’avance." },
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
  return `<a class="${classe}" href="${o.wa(`Bonjour Cooking by Sego, je souhaite commander : ${quoi}`)}" data-produit="${esc(p.id)}" data-format="${esc(f.id)}" aria-label="${t(`Choisir ${quoi}, ${prixFormat(f).replace(/^À/, "à").replace(/^S/, "s")}`)}">${interieur}</a>`;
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
    ${p.photo ? `<div class="produit-photo">${o.img(p.photo, { sizes: "(min-width:900px) 440px, 92vw" })}</div>` : ""}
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

const corps = {
  accueil(c, o) {
    const vedettes = c.produits.filter((p) => p.vedette && p.photo && p.disponible !== false).slice(0, 6);
    const phare = c.produits.find((p) => p.saveursTitre && p.saveurs.length && p.disponible !== false);
    const saveurs = phare ? phare.saveurs.map(o.saveur).filter(Boolean) : [];
    const r = c.reglages;
    return `
<section class="heros peigne">
  <div class="cadre heros-grille">
    <div class="heros-texte">
      <h1>${t(c.accueil.titre)}</h1>
      <p>${t(c.accueil.texte)}</p>
      <div class="actions">
        <a class="bouton clair" href="${o.url("menu")}">Composer ma commande</a>
        <a class="bouton contour" href="${o.url("realisations")}">Voir nos réalisations</a>
      </div>
    </div>
    <div class="plateau">
      <figure class="d1"><img src="${o.src("photos/disque-kinder.webp")}" width="396" height="396" alt="Tiramisu marbré au chocolat, garni d’un Kinder Bueno" fetchpriority="high"></figure>
      <figure class="d2"><img src="${o.src("photos/disque-mangue.webp")}" width="250" height="250" alt="Tiramisu à la mangue, garni d’une demi-mangue fraîche"></figure>
      <figure class="d3"><img src="${o.src("photos/disque-speculoos.webp")}" width="226" height="226" alt="Tiramisu au nappage spéculoos peigné, bordé de miettes"></figure>
    </div>
  </div>
</section>

<section class="bande">
  <div class="cadre">
    <div class="tete"><h2>À découvrir en premier</h2><a class="suite" href="${o.url("menu")}">Tout le menu et les prix ${ico.fleche}</a></div>
    <ul class="vitrine v${vedettes.length}">${vedettes.map((p, i) => `<li><a href="${o.url("menu", `produit-${p.id}`)}">${o.img(p.photo, { sizes: i > 1 ? "(min-width:900px) 300px, 46vw" : "(min-width:900px) 590px, 92vw" })}<span><b>${t(p.nom)}</b><small>${t(prixDepart(p))}</small></span></a></li>`).join("")}</ul>
  </div>
</section>

${saveurs.length ? `<section class="bande rouge">
  <div class="cadre">
    <div class="tete"><h2>${saveurs.length === 8 ? "Huit" : saveurs.length} saveurs pour vos ${t(phare.nom.toLowerCase().replace(/^tiramisu classique$/, "tiramisus"))}</h2></div>
    <ul class="saveurs">${saveurs.map((s) => `<li>${o.disque(s)}<span>${t(s.nom)}</span></li>`).join("")}</ul>
    <a class="bouton clair" href="${o.url("menu", `produit-${phare.id}`)}">Choisir ma saveur</a>
  </div>
</section>` : ""}

<section class="bande">
  <div class="cadre etapes-grille">
    <h2>Comment commander</h2>
    <ol class="etapes">
      <li><b>Composez</b><p>Choisissez vos produits, vos saveurs et vos quantités dans le menu. Le total s’affiche au fur et à mesure.</p></li>
      <li><b>Envoyez</b><p>Votre commande part toute prête sur WhatsApp, au moins ${+r.delaiHeures}${NB}heures à l’avance.</p></li>
      <li><b>Recevez notre réponse</b><p>Nous vous confirmons la disponibilité, les frais de livraison et l’acompte éventuel.</p></li>
    </ol>
  </div>
</section>

<section class="occasion bordeaux peigne">
  <div class="cadre occasion-grille"><div class="occasions">
    <h2>Pour quelle occasion${NB}?</h2>
    <p class="liste-occasions">Un anniversaire, une petite célébration, une réunion, une rencontre entre proches, un brunch ou un événement privé.</p>
    <p>Une envie qui n’est pas au menu, une commande spéciale, une collaboration${NB}? Parlons-en.</p>
    <a class="bouton clair" href="${o.url("demandes")}">Faire une demande particulière</a>
  </div>
  <div class="occasion-photo">${o.img({ grande: "photos/verrines-atelier.webp", petite: "photos/verrines-atelier-400.webp", l: 720, h: 1000, alt: "Une trentaine de verrines aux nappages variés posées sur une table en bois" }, { sizes: "(min-width:900px) 600px, 100vw" })}</div></div>
</section>`;
  },

  menu(c, o) {
    const cats = c.categories.map((k) => ({ ...k, produits: c.produits.filter((p) => p.categorie === k.id) })).filter((k) => k.produits.length);
    return `
<header class="entete-page bordeaux peigne"><div class="cadre"><h1>Notre menu</h1><p>Touchez un prix pour l’ajouter à votre commande.</p></div></header>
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
<header class="entete-page bordeaux peigne"><div class="cadre"><h1>Nos réalisations</h1><p>Uniquement nos propres photos, sans banque d’images.</p></div></header>
<section class="bande"><div class="cadre">
  <div class="filtres" role="group" aria-label="Filtrer les photos"><button type="button" aria-pressed="true" data-filtre="">Tout</button>${Object.entries(themes).filter(([k]) => c.galerie.some((g) => g.theme === k)).map(([k, n]) => `<button type="button" aria-pressed="false" data-filtre="${k}">${n}</button>`).join("")}</div>
  <ul class="galerie">${c.galerie.map((g, i) => `<li data-theme="${esc(g.theme)}"><button type="button" data-photo="${i}" aria-label="${t(`Agrandir : ${g.legende}`)}">${o.img(g.photo, { sizes: "(min-width:900px) 380px, 46vw" })}</button><p>${t(g.legende)}</p></li>`).join("")}</ul>
  <p class="insta"><a class="bouton" href="https://www.instagram.com/${esc(c.reglages.instagram)}/" target="_blank" rel="noopener">${ico.instagram}Suivre @${esc(c.reglages.instagram)}</a></p>
</div></section>`;
  },

  commande(c, o) {
    const r = c.reglages;
    return `
<header class="entete-page bordeaux peigne"><div class="cadre"><h1>Votre commande</h1><p>Vérifiez, complétez, puis envoyez le tout sur WhatsApp.</p></div></header>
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
      <dt>Délai</dt><dd>Les commandes se passent au minimum ${+r.delaiHeures}${NB}heures à l’avance, sous réserve de disponibilité.</dd>
      <dt>Livraison</dt><dd>Proposée selon la zone, avec des frais compris entre ${esc(prix(r.livraisonMin, "FC"))} et ${esc(prix(r.livraisonMax, "FC"))}. Le montant exact est communiqué après réception de l’adresse.</dd>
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
<header class="entete-page bordeaux peigne"><div class="cadre"><h1>Demandes particulières</h1><p>Une commande spéciale, un devis ou une collaboration${NB}: décrivez-nous votre idée.</p></div></header>
<section class="bande"><div class="cadre demande-grille">
  <form id="form-demande" novalidate>
    <fieldset><legend>De quoi s’agit-il${NB}?</legend><div class="choix">${types.map((x, i) => `<label><input type="radio" name="type" id="d-type-${i}" value="${esc(x)}"${i ? "" : " checked"}><span>${t(x)}</span></label>`).join("")}</div></fieldset>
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
  <div class="pied-marque">${toque}${motSymboleBis}<p>Bien plus qu’un dessert, toute une expérience.</p></div>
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
    "@context": "https://schema.org", "@type": "FoodEstablishment", name: "Cooking by Sego", description: PAGES.accueil.description,
    telephone: "+" + String(contenu.reglages.whatsapp).replace(/\D/g, ""), url: site || undefined, hasMenu: site ? new URL("menu", site.replace(/\/?$/, "/")).href : undefined,
    sameAs: [contenu.reglages.instagram && `https://www.instagram.com/${contenu.reglages.instagram}/`, contenu.reglages.tiktok && `https://www.tiktok.com/@${contenu.reglages.tiktok}`].filter(Boolean),
  };
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>${esc(apercu ? "Cooking by Sego" : p.titre)}</title>${apercu ? `
<meta name="claude:search" content="Site de commande de desserts et petites pièces salées pour Cooking by Sego. On y parcourt le menu avec saveurs et prix, on regarde les photos des réalisations, on compose une commande et on l’envoie sur WhatsApp. Style élégant en bordeaux, crème et doré. Site de pâtisserie, carte en ligne, bon de commande.">` : ""}
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${esc(p.description)}">
<meta name="theme-color" content="#4a0a17">
${adresse ? `<link rel="canonical" href="${esc(adresse)}">
<meta property="og:url" content="${esc(adresse)}">
<meta property="og:image" content="${esc(new URL("/partage.jpg", site).href)}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">` : ""}
<meta property="og:type" content="website"><meta property="og:locale" content="fr_FR"><meta property="og:site_name" content="Cooking by Sego">
<meta property="og:title" content="${esc(p.titre)}"><meta property="og:description" content="${esc(p.description)}">
<link rel="icon" href="${base}icone.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${base}icone-180.png">
<link rel="preload" href="${base}polices/bodoni-moda.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${base}polices/hanken-grotesk.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${base}css/site.css">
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
</body>
</html>`;
}

