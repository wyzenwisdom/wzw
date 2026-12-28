/* Cooking by Sego : menu, fiche produit, commande et galerie.
   Sans JavaScript, chaque prix reste un lien WhatsApp direct. */
import { prix, prixFormat, resoudre, totaux, texteTotal, texteTotalCourt, controlerChoix, controlerDate, premierCreneau, messageCommande, messageDemande, lienWhatsapp, saveursPour } from "./commande.js";

const $ = (s, d = document) => d.querySelector(s);
const $$ = (s, d = document) => [...d.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const D = JSON.parse($("#donnees").textContent);
const src = (c) => esc(c.startsWith("/") ? c : D.base + c);
const icone = (d) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const I = { plus: icone("M12 5v14M5 12h14"), moins: icone("M5 12h14"), fermer: icone("m6 6 12 12M18 6 6 18"), fleche: icone("M4 12h16M14 6l6 6-6 6") };
const annoncer = (m) => { $(".annonce").textContent = m; };

/* ---------- Commande enregistrée dans le navigateur ---------- */
const CLE = "sego-commande";
const lire = (cle, defaut) => { try { return JSON.parse(localStorage.getItem(cle)) ?? defaut; } catch { return defaut; } };
const ecrire = (cle, v) => { try { localStorage.setItem(cle, JSON.stringify(v)); } catch { /* navigation privée : la commande vit le temps de la page */ } };
let lignes = lire(CLE, []);
if (!Array.isArray(lignes)) lignes = [];
lignes = lignes.filter((l) => resoudre(l, D));

function enregistrer() { ecrire(CLE, lignes); afficherCommande(); }
const detaillees = () => lignes.map((l) => resoudre(l, D));

function ajouter(l) {
  const meme = lignes.find((x) => x.produit === l.produit && x.format === l.format && (x.personnes || 0) === (l.personnes || 0) && [...x.saveurs].sort().join() === [...l.saveurs].sort().join());
  if (meme) meme.quantite += l.quantite; else lignes.push(l);
  enregistrer();
}

/* ---------- Barre du haut ---------- */
const nav = $("#navigation"), bouton = $(".ouvrir-menu");
const ouvrirMenu = (oui) => { nav.classList.toggle("ouvert", oui); bouton.setAttribute("aria-expanded", oui); };
bouton.addEventListener("click", () => ouvrirMenu(!nav.classList.contains("ouvert")));
nav.addEventListener("click", (e) => e.target.closest("a") && ouvrirMenu(false));
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("ouvert")) { ouvrirMenu(false); bouton.focus(); } });
document.addEventListener("click", (e) => { if (!e.target.closest(".barre")) ouvrirMenu(false); });

/* ---------- Fiche produit ---------- */
const fiche = $("#fiche");
let choix = null;

function vignette(p) {
  return p.photo ? `<img class="vignette" src="${src(p.photo.petite || p.photo.grande)}" alt="" width="64" height="64">` : `<span class="vignette" aria-hidden="true">${esc(p.nom[0])}</span>`;
}

function ouvrirFiche(produitId, formatId, saveur) {
  const p = D.produits.find((x) => x.id === produitId), f = p?.formats.find((x) => x.id === formatId);
  if (!f || p.disponible === false) return;
  choix = { p, f, saveurs: saveur && f.saveursMax && saveursPour(p, f).includes(saveur) ? [saveur] : [], quantite: p.quantiteMin || 1, personnes: 0 };
  const groupes = [...new Set(p.formats.map((x) => x.groupe || ""))];
  fiche.innerHTML = `
    <div class="fiche-tete">${p.photo ? vignette(p) : ""}<div><h2 id="fiche-titre">${esc(p.nom)}</h2>${p.alcool ? '<p class="alcool">Contient de l’alcool</p>' : ""}</div><button type="button" class="fermer" aria-label="Fermer">${I.fermer}</button></div>
    <div class="fiche-corps">
      ${p.formats.length > 1 ? `<details class="format-choisi"><summary></summary><div class="zone-formats">${groupes.map((g) => `<fieldset><legend>${esc(g || "Votre choix")}</legend><div class="formats">${p.formats.filter((x) => (x.groupe || "") === g).map((x) => `<label><input type="radio" name="format" value="${esc(x.id)}"${x === f ? " checked" : ""}><span>${esc(x.nom)}</span><span class="prix">${esc(prixFormat(x))}</span></label>`).join("")}</div></fieldset>`).join("")}</div></details>` : ""}
      <fieldset class="zone-saveurs"></fieldset>
      <div class="fiche-ligne">
        <div><p id="lib-quantite">${(p.quantiteMin || 1) > 1 ? "Nombre de pièces" : "Quantité"}</p>${compteur("f-quantite", choix.quantite, p.quantiteMin || 1, p.pas || 1, "lib-quantite")}</div>
        ${p.personnes ? `<div><p id="lib-personnes">Pour combien de personnes ?</p>${compteur("f-personnes", 10, 1, 1, "lib-personnes")}</div>` : ""}
      </div>
      ${p.note ? `<p class="note">${esc(p.note)}</p>` : ""}
    </div>
    <div class="fiche-pied"><p class="erreur" role="alert"></p><button type="button" class="bouton ajouter"><span>Ajouter</span><span class="sous-total"></span></button></div>`;
  if (p.personnes) choix.personnes = 10;
  dessinerSaveurs();
  majFiche();
  fiche.showModal();
  $(".fiche-corps").scrollTop = 0;
}

function compteur(id, valeur, min, pas, lib) {
  return `<span class="compteur" data-min="${min}" data-pas="${pas}"><button type="button" data-sens="-1" aria-label="Diminuer">${I.moins}</button><input id="${id}" type="number" inputmode="numeric" min="${min}" value="${valeur}" aria-labelledby="${lib}"><button type="button" data-sens="1" aria-label="Augmenter">${I.plus}</button></span>`;
}

function dessinerSaveurs() {
  const { p, f } = choix, zone = $(".zone-saveurs", fiche), max = f.saveursMax || 0, min = f.saveursMin || 0;
  zone.hidden = !max;
  if (!max) { choix.saveurs = []; return; }
  const permises = saveursPour(p, f);
  choix.saveurs = choix.saveurs.filter((s) => permises.includes(s)).slice(0, max);
  const consigne = max === 1 ? "Choisissez une saveur" : min === max ? `Choisissez ${max} saveurs` : max >= permises.length ? "Choisissez vos saveurs" : `Choisissez jusqu’à ${max} saveurs`;
  zone.innerHTML = `<legend>${consigne}</legend><div class="choix">${permises.map((id) => {
    const s = D.saveurs.find((x) => x.id === id);
    return s ? `<label><input type="${max === 1 ? "radio" : "checkbox"}" name="saveur" value="${esc(id)}"${choix.saveurs.includes(id) ? " checked" : ""}><span><span class="disque" style="background-color:${esc(s.couleur)}">${s.photo ? `<img src="${src(s.photo)}" alt="">` : ""}</span>${esc(s.nom)}</span></label>` : "";
  }).join("")}</div>`;
  bornerSaveurs();
}
function bornerSaveurs() {
  const max = choix.f.saveursMax || 0;
  if (max > 1) $$('[name="saveur"]', fiche).forEach((c) => { c.disabled = !c.checked && choix.saveurs.length >= max; });
}

function majFiche() {
  const resume = $(".format-choisi summary", fiche);
  if (resume) resume.innerHTML = `<b>${esc([choix.f.groupe, choix.f.nom].filter(Boolean).join(", "))}</b><span class="prix">${esc(prixFormat(choix.f))}</span><em>Changer</em>`;
  const l = resoudre({ produit: choix.p.id, format: choix.f.id, quantite: choix.quantite, saveurs: choix.saveurs }, D);
  $(".sous-total", fiche).textContent = l.total == null ? "Tarif à confirmer" : (l.apartir ? "Dès " : "") + prix(l.total, l.devise);
  $(".erreur", fiche).textContent = "";
}

fiche.addEventListener("change", (e) => {
  if (e.target.name === "format") { choix.f = choix.p.formats.find((x) => x.id === e.target.value); dessinerSaveurs(); }
  if (e.target.name === "saveur") { choix.saveurs = $$('[name="saveur"]:checked', fiche).map((x) => x.value); bornerSaveurs(); }
  majFiche();
});
// Un clic sur un format referme la liste ; les flèches du clavier la laissent ouverte.
fiche.addEventListener("click", (e) => { if (e.target.name === "format" && e.detail) $(".format-choisi", fiche).open = false; });
fiche.addEventListener("input", (e) => {
  if (e.target.id === "f-quantite") { choix.quantite = Math.floor(+e.target.value) || 0; if (choix.quantite >= (choix.p.quantiteMin || 1)) majFiche(); }
  if (e.target.id === "f-personnes") choix.personnes = Math.max(0, Math.floor(+e.target.value) || 0);
});
fiche.addEventListener("click", (e) => {
  if (e.target === fiche || e.target.closest(".fermer")) return fiche.close();
  if (!e.target.closest(".ajouter")) return;
  const erreur = controlerChoix(choix.p, choix.f, choix);
  if (erreur) {
    $(".erreur", fiche).textContent = erreur;
    $(".zone-saveurs:not([hidden])", fiche)?.scrollIntoView({ block: "nearest" });
    return;
  }
  ajouter({ produit: choix.p.id, format: choix.f.id, quantite: choix.quantite, saveurs: choix.saveurs, personnes: choix.personnes });
  annoncer(`${choix.p.nom} ajouté à votre commande.`);
  const im = $(".fiche-tete img", fiche);
  dispatchEvent(new CustomEvent("sego:ajout", { detail: { image: im?.src, depuis: e.target.closest(".ajouter").getBoundingClientRect() } }));
  fiche.close();
});

document.addEventListener("click", (e) => {
  const c = e.target.closest(".compteur button");
  if (c) {
    const boite = c.parentElement, champ = $("input", boite), min = +boite.dataset.min, pas = +boite.dataset.pas;
    champ.value = Math.max(min, (Math.floor(+champ.value) || min) + pas * c.dataset.sens);
    champ.dispatchEvent(new Event("input", { bubbles: true }));
    return;
  }
  const a = e.target.closest("a[data-format]");
  if (a && !e.metaKey && !e.ctrlKey) { e.preventDefault(); ouvrirFiche(a.dataset.produit, a.dataset.format, a.dataset.saveur); }
});

/* ---------- Ville choisie, gardée d'une page à l'autre ---------- */
const villeDe = (f) => $('[name="ville"]:checked', f)?.value || "";
const reprendreVille = (f) => { const v = lire("sego-coordonnees", {}).ville; $$('[name="ville"]', f).forEach((x) => { if (x.value === v) x.checked = true; }); };
document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-choisir-ville]");
  if (a) { ecrire("sego-coordonnees", { ...lire("sego-coordonnees", {}), ville: a.dataset.choisirVille }); $$("#form-commande, #form-demande").forEach(reprendreVille); }
});

/* ---------- Affichage de la commande ---------- */
const form = $("#form-commande");
function afficherCommande() {
  const d = detaillees(), n = d.length, t = texteTotal(totaux(d));
  const pastille = $(".sac-nombre");
  pastille.hidden = !n; pastille.textContent = n;
  $(".sac").setAttribute("aria-label", n ? `Ma commande, ${n} article${n > 1 ? "s" : ""}` : "Ma commande");
  const barre = $(".barre-commande");
  $("strong", barre).textContent = texteTotalCourt(totaux(d));
  $("span", barre).textContent = `Ma commande (${n})`;
  barre.hidden = !n || !!(form && form.offsetParent) || !!(form && !form.closest(".vue"));
  if (!form) return;
  form.hidden = !n; $("#panier-vide").hidden = !!n;
  $("#lignes").innerHTML = d.map((l, i) => {
    const p = D.produits.find((x) => x.id === l.produit);
    const details = [l.detail, l.composition, l.nomsSaveurs.join(", "), l.personnes ? `pour ${l.personnes} personnes` : ""].filter(Boolean);
    return `<li>${vignette(p)}<div><b>${esc(l.nom)}</b>${details.map((x) => `<span class="detail">${esc(x)}</span><br>`).join("")}${l.alcool ? '<span class="alcool">Contient de l’alcool</span>' : ""}</div>
      <span class="montant">${l.total == null ? "Tarif à confirmer" : (l.apartir ? "Dès " : "") + esc(prix(l.total, l.devise))}</span>
      <div class="reglage"><span id="q-${i}" class="annonce">Quantité de ${esc(l.nom)}</span>${compteur(`l-${i}`, l.quantite, p.quantiteMin || 1, p.pas || 1, `q-${i}`)}<button type="button" class="lien" data-retirer="${i}" aria-label="Retirer ${esc(l.nom)}">Retirer</button></div></li>`;
  }).join("");
  $("#total").textContent = t;
  const s = totaux(d), acompte = $("#rappel-acompte");
  acompte.hidden = !n;
  acompte.textContent = s.$ > D.reglages.acompteSeuil ? "Un acompte vous sera demandé pour valider cette commande." : `Un acompte est demandé au-delà de ${prix(D.reglages.acompteSeuil, "$")}.`;
}

if (form) {
  const champs = { date: $("#c-date"), heure: $("#c-heure"), adresse: $("#c-adresse"), nom: $("#c-nom"), remarque: $("#c-remarque") };
  const mode = () => $('[name="mode"]:checked', form).value;
  const local = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  champs.date.min = local(premierCreneau(new Date(), D.reglages.delaiHeures));

  const garde = lire("sego-coordonnees", {});
  for (const k of ["adresse", "nom"]) if (garde[k]) champs[k].value = garde[k];
  reprendreVille(form);

  const infos = () => ({ date: champs.date.value, heure: champs.heure.value, adresse: champs.adresse.value.trim(), nom: champs.nom.value.trim(), remarque: champs.remarque.value.trim(), mode: mode(), ville: villeDe(form) });
  const controler = () => {
    const i = infos();
    const date = controlerDate(i.date, i.heure, new Date(), D.reglages.delaiHeures);
    if (date) return [date, i.date ? champs.heure : champs.date];
    if (i.mode === "livraison" && !i.adresse) return ["Indiquez l’adresse ou le quartier de livraison.", champs.adresse];
    if (!i.nom) return ["Indiquez votre nom.", champs.nom];
    return null;
  };
  const verifier = () => {
    const e = controler();
    $("#erreur-commande").textContent = e ? e[0] : "";
    $$("[aria-invalid]", form).forEach((x) => x.removeAttribute("aria-invalid"));
    if (e) { e[1].setAttribute("aria-invalid", "true"); e[1].focus(); return false; }
    ecrire("sego-coordonnees", { nom: infos().nom, adresse: infos().adresse, ville: infos().ville });
    return true;
  };
  const texte = () => messageCommande(detaillees(), infos());

  form.addEventListener("submit", (e) => { e.preventDefault(); $("#envoyer").click(); });
  form.addEventListener("change", (e) => {
    if (e.target.name === "mode") $("#bloc-adresse").hidden = mode() !== "livraison";
    $("#erreur-commande").textContent = "";
  });
  $("#envoyer").addEventListener("click", (e) => {
    if (!verifier()) return e.preventDefault();
    e.currentTarget.href = lienWhatsapp(D.reglages.whatsapp, texte());
  });
  $("#copier").addEventListener("click", async () => {
    if (!verifier()) return;
    try { await navigator.clipboard.writeText(texte()); $("#copier").textContent = "Message copié"; }
    catch { $("#erreur-commande").textContent = "La copie n’est pas autorisée par ce navigateur."; }
    setTimeout(() => { $("#copier").textContent = "Copier le message"; }, 2500);
  });
  $("#lignes").addEventListener("click", (e) => {
    const b = e.target.closest("[data-retirer]");
    if (b) { lignes.splice(+b.dataset.retirer, 1); enregistrer(); annoncer("Article retiré."); }
  });
  $("#lignes").addEventListener("input", (e) => {
    const i = +e.target.id.slice(2), l = lignes[i], v = Math.floor(+e.target.value), min = +e.target.min;
    if (!l || !(v >= min)) return;
    l.quantite = v; ecrire(CLE, lignes);
    // On ne redessine pas le champ en cours de saisie, seulement les montants.
    const d = detaillees();
    e.target.closest("li").querySelector(".montant").textContent = d[i].total == null ? "Tarif à confirmer" : (d[i].apartir ? "Dès " : "") + prix(d[i].total, d[i].devise);
    if (d[i].parPiece) e.target.closest("li").querySelector(".detail").textContent = d[i].detail;
    $("#total").textContent = texteTotal(totaux(d));
  });
  $("#lignes").addEventListener("change", () => enregistrer());
}

/* ---------- Demandes particulières ---------- */
const demande = $("#form-demande");
if (demande) {
  reprendreVille(demande);
  demande.addEventListener("submit", (e) => { e.preventDefault(); $("#envoyer-demande").click(); });
  $("#envoyer-demande").addEventListener("click", (e) => {
    const i = { type: $('[name="type"]:checked', demande).value, ville: villeDe(demande), date: $("#d-date").value, personnes: $("#d-personnes").value, details: $("#d-details").value.trim(), nom: $("#d-nom").value.trim() };
    const manque = !i.details ? ["Décrivez votre demande en quelques mots.", "#d-details"] : !i.nom ? ["Indiquez votre nom.", "#d-nom"] : null;
    $("#erreur-demande").textContent = manque ? manque[0] : "";
    if (manque) { e.preventDefault(); $(manque[1]).focus(); return; }
    e.currentTarget.href = lienWhatsapp(D.reglages.whatsapp, messageDemande(i));
  });
}

/* ---------- Galerie ---------- */
const galerie = $(".galerie");
if (galerie) {
  const vue = $("#visionneuse");
  let i = 0;
  const visibles = () => $$("li:not([hidden]) button", galerie);
  const montrer = (n) => {
    const l = visibles(); i = (n + l.length) % l.length;
    const im = $("img", l[i]);
    vue.innerHTML = `<img src="${esc(im.getAttribute("src"))}" alt="${esc(im.alt)}"><div class="vision-bas"><p>${esc(l[i].nextElementSibling.textContent)}</p><div><button type="button" class="fermer precedent" aria-label="Photo précédente">${I.fleche}</button><button type="button" class="fermer suivant" aria-label="Photo suivante">${I.fleche}</button><button type="button" class="fermer quitter" aria-label="Fermer">${I.fermer}</button></div></div>`;
  };
  galerie.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { montrer(visibles().indexOf(b)); vue.showModal(); $(".suivant", vue).focus(); } });
  vue.addEventListener("click", (e) => {
    if (e.target.closest(".precedent")) { montrer(i - 1); $(".precedent", vue).focus(); }
    else if (e.target.closest(".suivant")) { montrer(i + 1); $(".suivant", vue).focus(); }
    else if (e.target.closest(".quitter") || e.target === vue) vue.close();
  });
  vue.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") montrer(i - 1); if (e.key === "ArrowRight") montrer(i + 1); });
  let x0 = null;
  vue.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  vue.addEventListener("touchend", (e) => { const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) montrer(i + (dx < 0 ? 1 : -1)); });
  $(".filtres").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    $$(".filtres button").forEach((x) => x.setAttribute("aria-pressed", x === b));
    $$("li", galerie).forEach((l) => { l.hidden = !!b.dataset.filtre && l.dataset.theme !== b.dataset.filtre; });
  });
}

/* ---------- Rubrique active du menu ---------- */
const rubriques = $$(".rubriques a");
if (rubriques.length) {
  const suivre = () => {
    if (!rubriques[0].offsetParent) return;
    let actif = null;
    for (const s of $$(".rubrique")) if (s.getBoundingClientRect().top < 190) actif = s.id;
    for (const a of rubriques) {
      const oui = a.hash.slice(1) === actif;
      if (oui && !a.classList.contains("actif")) a.parentElement.scrollTo({ left: a.offsetLeft - 60, behavior: "smooth" });
      a.classList.toggle("actif", oui);
    }
  };
  let attente = false;
  addEventListener("scroll", () => { if (!attente) { attente = true; requestAnimationFrame(() => { attente = false; suivre(); }); } }, { passive: true });
  suivre();
}

/* ---------- Aperçu en une seule page : les pages sont des vues ---------- */
const vues = $$(".vue");
if (vues.length) {
  const montrer = () => {
    let id = ""; try { id = decodeURIComponent(location.hash.slice(1)); } catch { /* adresse illisible */ }
    const cible = id ? document.getElementById(id) : null, vue = cible?.closest(".vue") || vues[0];
    vues.forEach((v) => { v.hidden = v !== vue; });
    $$("[data-page]").forEach((a) => (a.dataset.page === vue.id ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
    if (cible && cible !== vue) cible.scrollIntoView(); else scrollTo({ top: 0, behavior: "instant" });
    afficherCommande();
  };
  const sage = matchMedia("(prefers-reduced-motion: reduce)");
  addEventListener("hashchange", () => (document.startViewTransition && !sage.matches ? document.startViewTransition(montrer).ready.catch(() => {}) : montrer()));
  montrer();
}

afficherCommande();
addEventListener("storage", (e) => { if (e.key === CLE) { lignes = lire(CLE, []).filter((l) => resoudre(l, D)); afficherCommande(); } });
addEventListener("pageshow", (e) => { if (e.persisted) { lignes = lire(CLE, []).filter((l) => resoudre(l, D)); afficherCommande(); } });
