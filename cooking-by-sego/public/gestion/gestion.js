/* Espace de gestion : on modifie une copie du contenu, puis on publie tout d'un coup. */
import { prix } from "../js/commande.js";

const $ = (s, d = document) => d.querySelector(s);
const $$ = (s, d = document) => [...d.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const src = (p) => esc(!p ? "" : p.startsWith("/") ? p : "/" + p);
const slug = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50);
const libre = (base, liste) => { const r = slug(base) || "nouveau"; let id = r, n = 2; while (liste.some((x) => x.id === id)) id = `${r}-${n++}`; return id; };

let etat = null, contenu = null, onglet = "produits", ouverts = new Set(), envois = 0;
const change = () => contenu && JSON.stringify(contenu) !== JSON.stringify(etat.contenu);

async function api(chemin, options = {}) {
  let r;
  try { r = await fetch(chemin, { credentials: "same-origin", ...options }); }
  catch { throw { message: "Pas de connexion internet. Vos changements sont toujours là, réessayez dans un instant." }; }
  const corps = await r.json().catch(() => ({}));
  if (r.status === 429) throw { message: "Trop d’essais. Attendez une minute." };
  if (!r.ok) throw { message: corps.erreur || "Une erreur est survenue. Réessayez.", details: corps.erreurs || [], statut: r.status };
  return corps;
}

/* ---------- Connexion ---------- */
async function demarrer() {
  try {
    etat = await api("/api/contenu");
    contenu = structuredClone(etat.contenu); contenu.accueil.phrases ??= {};
    $("#connexion").hidden = true; $("#atelier").hidden = false; $(".droite").hidden = false;
    dessiner();
  } catch (e) {
    $("#atelier").hidden = true; $(".droite").hidden = true; $("#connexion").hidden = false;
    $("#connexion .erreur").textContent = e.statut === 401 ? "" : e.message;
  }
  $("#chargement").hidden = true;
}
$("#connexion").addEventListener("submit", async (e) => {
  e.preventDefault();
  const b = $("#connexion button"); b.disabled = true;
  try {
    await api("/api/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ motDePasse: $("#mdp").value }) });
    $("#mdp").value = "";
    if (contenu && change()) { $("#connexion").hidden = true; $("#atelier").hidden = false; $(".droite").hidden = false; barre(); } else await demarrer();
  } catch (err) { $("#connexion .erreur").textContent = err.message; }
  b.disabled = false;
});
$("#sortir").addEventListener("click", async () => {
  if (change() && !confirm("Des changements ne sont pas publiés. Se déconnecter quand même ?")) return;
  await api("/api/session", { method: "DELETE" }).catch(() => {});
  contenu = null; location.reload();
});
addEventListener("beforeunload", (e) => { if (change()) e.preventDefault(); });

/* ---------- Champs reliés au contenu ---------- */
const acceder = (chemin) => { const k = chemin.split("."), fin = k.pop(); return [k.reduce((o, x) => o[x], contenu), fin]; };
const champ = (nom, chemin, valeur, { type = "text", aide = "", plus = "" } = {}) => `<label>${nom}${aide ? `<small>${aide}</small>` : ""}<input type="${type}" data-c="${chemin}" value="${esc(valeur)}" ${type === "number" ? 'inputmode="decimal" step="any" min="0"' : ""} ${plus}></label>`;
const zone = (nom, chemin, valeur, aide = "") => `<label>${nom}${aide ? `<small>${aide}</small>` : ""}<textarea rows="2" data-c="${chemin}">${esc(valeur)}</textarea></label>`;
const coche = (nom, chemin, valeur) => `<label class="coche"><input type="checkbox" data-c="${chemin}"${valeur ? " checked" : ""}>${nom}</label>`;
const actions = (chemin, i, n, dupliquer = true) => `<div class="outils"><button type="button" data-a="monter" data-l="${chemin}" data-i="${i}"${i ? "" : " disabled"}>Monter</button><button type="button" data-a="descendre" data-l="${chemin}" data-i="${i}"${i < n - 1 ? "" : " disabled"}>Descendre</button>${dupliquer ? `<button type="button" data-a="dupliquer" data-l="${chemin}" data-i="${i}">Dupliquer</button>` : ""}<button type="button" class="danger" data-a="retirer" data-l="${chemin}" data-i="${i}">Supprimer</button></div>`;
const editeurPhoto = (chemin, p, optionnelle) => `<div class="photo">${p ? `<img src="${src(p.petite || p.grande)}" alt="">` : ""}<div><span class="simple envoi">${p ? "Remplacer la photo" : "Ajouter une photo"}<input type="file" accept="image/*" data-photo="${chemin}" aria-label="${p ? "Remplacer la photo" : "Ajouter une photo"}"></span>${p ? champ("Description de la photo", `${chemin}.alt`, p.alt, { aide: "Lue aux personnes malvoyantes et par Google." }) : `<p class="aide">Utilisez une vraie photo de vos réalisations.</p>`}${p && optionnelle ? `<div class="outils"><button type="button" class="danger" data-a="sans-photo" data-l="${chemin}">Retirer la photo</button></div>` : ""}</div></div>`;

const PHRASES = [["saveurs", "Phrase des saveurs"], ["verrines", "Phrase des verrines"], ["rolls", "Phrase des cinnamon rolls"], ["sale", "Phrase du salé"], ["fruits", "Phrase des fruits"], ["villes", "Phrase des villes"], ["whatsapp", "Phrase WhatsApp"], ["fin", "Phrase de fin"]];

/* ---------- Écrans ---------- */
function resume(p) {
  const l = p.formats.filter((f) => f.prix != null);
  return `${p.formats.length} tarif${p.formats.length > 1 ? "s" : ""}${l.length ? `, dès ${prix(Math.min(...l.filter((f) => f.devise === l[0].devise).map((f) => f.prix)), l[0].devise)}` : ", sur demande"}${p.disponible === false ? " · indisponible" : ""}`;
}

const ecrans = {
  produits() {
    return `<p class="aide">Modifiez un prix, ajoutez un produit ou changez une photo. Rien n’est visible sur le site avant « Publier ».</p>${contenu.categories.map((k) => {
      const liste = contenu.produits.map((p, i) => [p, i]).filter(([p]) => p.categorie === k.id);
      return `<h2>${esc(k.nom)}</h2>${liste.map(([p, i]) => ficheProduit(p, i)).join("")}<button type="button" class="simple" data-a="nouveau-produit" data-k="${esc(k.id)}">Ajouter un produit ici</button>`;
    }).join("")}`;
  },
  galerie() {
    return `<p class="aide">Les photos de la page « Nos réalisations », dans l’ordre d’affichage.</p><p style="margin:1rem 0"><span class="plein envoi">Ajouter des photos<input type="file" accept="image/*" multiple data-photo="galerie" aria-label="Ajouter des photos"></span></p><div class="grille">${contenu.galerie.map((g, i) => `<div class="vue"><img src="${src(g.photo.petite || g.photo.grande)}" alt="" loading="lazy">${champ("Légende", `galerie.${i}.legende`, g.legende)}<label>Thème<select data-c="galerie.${i}.theme">${[["desserts", "Desserts"], ["sale", "Salé"], ["fruits", "Fruits"]].map(([v, n]) => `<option value="${v}"${g.theme === v ? " selected" : ""}>${n}</option>`).join("")}</select></label>${champ("Description", `galerie.${i}.photo.alt`, g.photo.alt)}${actions("galerie", i, contenu.galerie.length, false)}</div>`).join("")}</div>`;
  },
  saveurs() {
    return `<p class="aide">Renommer une saveur la renomme partout sur le site.</p>${contenu.saveurs.map((s, i) => `<div class="tarif"><div class="rang">${champ("Nom", `saveurs.${i}.nom`, s.nom)}${champ("Couleur, si pas de photo", `saveurs.${i}.couleur`, s.couleur, { type: "color" })}</div><div class="outils"><button type="button" class="danger" data-a="retirer-saveur" data-i="${i}">Supprimer</button></div></div>`).join("")}<button type="button" class="simple" data-a="nouvelle-saveur">Ajouter une saveur</button>`;
  },
  reglages() {
    const r = contenu.reglages;
    return `<h2>Contact</h2><div class="rang">${champ("Numéro WhatsApp", "reglages.whatsapp", r.whatsapp, { aide: "Avec l’indicatif, sans + ni espace", plus: 'inputmode="numeric"' })}${champ("Téléphone affiché", "reglages.telephone", r.telephone)}${champ("Instagram", "reglages.instagram", r.instagram, { aide: "Sans @" })}${champ("TikTok", "reglages.tiktok", r.tiktok, { aide: "Sans @. Vide : non affiché" })}</div>
    <h2>Villes</h2><div class="rang">${champ("Villes où l’on peut commander", "", (r.villes || ["Kinshasa"]).join(", "), { aide: "Séparées par des virgules. La première est la vôtre.", plus: "data-villes" })}</div>
    <h2>Conditions de commande</h2><div class="rang">${champ("Délai minimum, en heures", "reglages.delaiHeures", r.delaiHeures, { type: "number" })}${champ("Livraison, minimum en FC", "reglages.livraisonMin", r.livraisonMin, { type: "number" })}${champ("Livraison, maximum en FC", "reglages.livraisonMax", r.livraisonMax, { type: "number" })}${champ("Acompte au-delà de, en $", "reglages.acompteSeuil", r.acompteSeuil, { type: "number" })}${champ("Frais d’annulation, en %", "reglages.annulationPourcent", r.annulationPourcent, { type: "number" })}</div>
    <h2>Page d’accueil</h2><div class="corps" style="padding:0">${zone("Titre", "accueil.titre", contenu.accueil.titre)}${zone("Texte", "accueil.texte", contenu.accueil.texte)}<div class="rang">${PHRASES.map(([k, n]) => champ(n, `accueil.phrases.${k}`, contenu.accueil.phrases?.[k] ?? "")).join("")}</div></div>
    <h2>Rubriques du menu</h2>${contenu.categories.map((k, i) => `<div class="tarif"><div class="rang">${champ("Nom", `categories.${i}.nom`, k.nom)}${champ("Phrase d’introduction", `categories.${i}.texte`, k.texte)}</div></div>`).join("")}`;
  },
  historique() {
    return `<p class="aide">Une version est gardée à chaque publication. La reprendre la charge ici : vous pouvez la vérifier avant de la publier.</p><ul class="versions">${etat.versions.map((v) => `<li><span>Version ${v}${v === etat.version ? " (en ligne)" : ""}</span>${v === etat.version ? "" : `<button type="button" class="simple" data-a="reprendre" data-i="${v}">Reprendre</button>`}</li>`).join("")}<li><span>Contenu d’origine${etat.version === 0 ? " (en ligne)" : ""}</span>${etat.version === 0 ? "" : '<button type="button" class="simple" data-a="reprendre" data-i="0">Reprendre</button>'}</li></ul>`;
  },
};

function ficheProduit(p, i) {
  const c = `produits.${i}`;
  return `<details class="fiche" data-id="${esc(p.id)}"${ouverts.has(p.id) ? " open" : ""}><summary>${p.photo ? `<img class="mini" src="${src(p.photo.petite || p.photo.grande)}" alt="" loading="lazy">` : '<span class="mini"></span>'}<span><b>${esc(p.nom)}</b><small>${esc(resume(p))}</small></span></summary>
  ${ouverts.has(p.id) ? `<div class="corps">
    <div class="puces">${coche("Disponible", `${c}.disponible`, p.disponible !== false)}${coche("Contient de l’alcool", `${c}.alcool`, p.alcool)}</div>
    <div><h3>Tarifs</h3>${p.formats.map((f, j) => tarif(p, f, `${c}.formats`, j)).join("")}<button type="button" class="simple" data-a="nouveau-tarif" data-l="${c}.formats">Ajouter un tarif</button></div>
    <div class="rang">${champ("Nom", `${c}.nom`, p.nom)}<label>Rubrique<select data-c="${c}.categorie">${contenu.categories.map((k) => `<option value="${esc(k.id)}"${k.id === p.categorie ? " selected" : ""}>${esc(k.nom)}</option>`).join("")}</select></label></div>
    ${zone("Description", `${c}.description`, p.description)}${zone("Remarque sous le produit", `${c}.note`, p.note)}
    <div><h3>Photo</h3>${editeurPhoto(`${c}.photo`, p.photo, true)}</div>
    <div><h3>Saveurs ou garnitures proposées</h3><div class="puces">${contenu.saveurs.map((s) => `<label class="coche"><input type="checkbox" data-saveur="${esc(s.id)}" data-l="${c}"${p.saveurs.includes(s.id) ? " checked" : ""}>${esc(s.nom)}</label>`).join("")}</div></div>
    <div class="rang">${champ("Titre de la liste de saveurs", `${c}.saveursTitre`, p.saveursTitre)}${champ("Quantité minimum", `${c}.quantiteMin`, p.quantiteMin ?? 1, { type: "number" })}</div>
    ${actions("produits", i, contenu.produits.length)}
  </div>` : ""}</details>`;
}

function tarif(p, f, liste, j) {
  const c = `${liste}.${j}`;
  return `<div class="tarif"><div class="ligne">${champ("Libellé", `${c}.nom`, f.nom)}${champ("Prix", `${c}.prix`, f.prix ?? "", { type: "number", plus: 'placeholder="Sur demande"' })}<label>Devise<select data-c="${c}.devise">${["FC", "$"].map((d) => `<option${f.devise === d ? " selected" : ""}>${d}</option>`).join("")}</select></label></div>
  <details><summary>Options de ce tarif</summary><div class="corps" style="padding:.4rem 0 0"><div class="rang">${champ("Groupe", `${c}.groupe`, f.groupe, { aide: "Exemple : Grand format" })}${champ("Composition", `${c}.detail`, f.detail, { aide: "Exemple : 4 samoussas, 3 mini tacos" })}</div>
  <div class="rang">${champ("Saveurs à choisir, au moins", `${c}.saveursMin`, f.saveursMin ?? 0, { type: "number" })}${champ("Saveurs à choisir, au plus", `${c}.saveursMax`, f.saveursMax ?? 0, { type: "number" })}</div>
  ${coche("Afficher « À partir de »", `${c}.apartir`, f.apartir)}
  ${p.saveurs.length ? `<div><p class="aide">Saveurs possibles pour ce tarif</p><div class="puces">${p.saveurs.map((id) => `<label class="coche"><input type="checkbox" data-parmi="${esc(id)}" data-l="${c}" data-p="${liste.split(".").slice(0, 2).join(".")}"${!f.parmi?.length || f.parmi.includes(id) ? " checked" : ""}>${esc(contenu.saveurs.find((s) => s.id === id)?.nom)}</label>`).join("")}</div></div>` : ""}
  ${actions(liste, j, p.formats.length)}</div></details></div>`;
}

function dessiner() {
  $$(".onglets button").forEach((b) => b.setAttribute("aria-selected", b.dataset.onglet === onglet));
  $("#panneau").innerHTML = ecrans[onglet]();
  barre();
}
function barre(message = "", erreurs = []) {
  const boite = $(".publier"), modifie = change();
  boite.hidden = !modifie && !message && !envois;
  $("p", boite).textContent = envois ? "Envoi de la photo…" : message || (modifie ? "Changements prêts, pas encore visibles sur le site." : "");
  $("ul", boite).innerHTML = erreurs.map((x) => `<li>${esc(x)}</li>`).join("");
  $("div", boite).hidden = !modifie;
  $("#publier").disabled = envois > 0;
}

/* ---------- Modifications ---------- */
const NOMBRES = /\.(prix|saveursMin|saveursMax|quantiteMin|delaiHeures|livraisonMin|livraisonMax|acompteSeuil|annulationPourcent)$/;
$("#panneau").addEventListener("input", (e) => {
  const x = e.target;
  if ("villes" in x.dataset) contenu.reglages.villes = x.value.split(",").map((v) => v.trim()).filter(Boolean);
  else if (x.dataset.c) {
    const [o, k] = acceder(x.dataset.c);
    o[k] = x.type === "checkbox" ? x.checked : NOMBRES.test("." + k) ? (x.value === "" ? null : Number(x.value)) : x.value;
    if (k === "whatsapp") o[k] = x.value.replace(/\D/g, "");
    if (k === "quantiteMin" && o[k] == null) o[k] = 1;
  } else if (x.dataset.saveur) {
    const [o, k] = acceder(x.dataset.l), p = o[k], id = x.dataset.saveur;
    p.saveurs = x.checked ? [...p.saveurs, id] : p.saveurs.filter((s) => s !== id);
    for (const f of p.formats) if (f.parmi) { f.parmi = f.parmi.filter((s) => p.saveurs.includes(s)); if (!f.parmi.length) delete f.parmi; }
  } else if (x.dataset.parmi) {
    const [o, k] = acceder(x.dataset.l), [po, pk] = acceder(x.dataset.p), f = o[k], toutes = po[pk].saveurs;
    const garde = $$(`[data-parmi][data-l="${x.dataset.l}"]`).filter((c) => c.checked).map((c) => c.dataset.parmi);
    if (!garde.length) { x.checked = true; return; }
    if (garde.length === toutes.length) delete f.parmi; else f.parmi = garde;
  } else return;
  barre();
});
$("#panneau").addEventListener("change", (e) => {
  const x = e.target;
  if (x.type === "file") { recevoir([...x.files], x.dataset.photo); x.value = ""; return; }
  if (x.dataset.saveur || /\.categorie$/.test(x.dataset.c || "")) garderPosition(dessiner);
});
$("#panneau").addEventListener("click", (e) => {
  const s = e.target.closest("summary");
  if (s?.parentElement.matches(".fiche")) {
    e.preventDefault();
    const id = s.parentElement.dataset.id;
    ouverts.has(id) ? ouverts.delete(id) : ouverts.add(id);
    const i = contenu.produits.findIndex((p) => p.id === id);
    s.parentElement.outerHTML = ficheProduit(contenu.produits[i], i);
    $(`.fiche[data-id="${id}"] summary`).focus();
    return;
  }
  const b = e.target.closest("[data-a]");
  if (b) agir(b.dataset);
});
function garderPosition(f) { const y = scrollY; f(); scrollTo(0, y); }

async function agir({ a, l, i, k }) {
  i = +i;
  const liste = l && a !== "sans-photo" ? l.split(".").reduce((o, x) => o[x], contenu) : null;
  // Les produits se déplacent dans leur rubrique, pas dans la liste complète.
  const voisin = (sens) => { let j = i + sens; while (l === "produits" && liste[j] && liste[j].categorie !== liste[i].categorie) j += sens; return liste[j] ? j : i; };
  if (a === "monter" || a === "descendre") { const j = voisin(a === "monter" ? -1 : 1); [liste[i], liste[j]] = [liste[j], liste[i]]; }
  if (a === "retirer") {
    if (l.endsWith("formats") && liste.length === 1) return barre("Un produit garde au moins un tarif. Pour le masquer, décochez « Disponible ».");
    if (!confirm("Supprimer cet élément ?")) return;
    liste.splice(i, 1);
  }
  if (a === "dupliquer") { const x = structuredClone(liste[i]); x.nom += " (copie)"; x.id = libre(x.nom, liste); liste.splice(i + 1, 0, x); if (l === "produits") ouverts.add(x.id); }
  if (a === "nouveau-tarif") liste.push({ id: libre("tarif", liste), groupe: liste.at(-1)?.groupe || "", nom: "Nouveau tarif", prix: null, devise: liste.at(-1)?.devise || "FC" });
  if (a === "nouveau-produit") {
    const p = { id: libre("nouveau produit", contenu.produits), categorie: k, nom: "Nouveau produit", description: "", photo: null, alcool: false, disponible: false, saveursTitre: "", saveurs: [], note: "", formats: [{ id: "tarif", groupe: "", nom: "La pièce", prix: null, devise: "FC" }] };
    contenu.produits.push(p); ouverts.add(p.id); dessiner();
    const f = $(`.fiche[data-id="${p.id}"]`); f.scrollIntoView(); $('[data-c$=".nom"]:not([data-c*="formats"])', f).select();
    return barre("Le nouveau produit est masqué : cochez « Disponible » quand il est prêt.");
  }
  if (a === "sans-photo") { const [o, c] = acceder(l); o[c] = null; }
  if (a === "nouvelle-saveur") contenu.saveurs.push({ id: libre("saveur", contenu.saveurs), nom: "Nouvelle saveur", photo: "", couleur: "#c9a15a" });
  if (a === "retirer-saveur") {
    const s = contenu.saveurs[i], pris = contenu.produits.filter((p) => p.saveurs.includes(s.id)).map((p) => p.nom);
    if (pris.length) return barre(`« ${s.nom} » est encore proposée dans : ${pris.join(", ")}. Décochez-la d’abord dans ces produits.`);
    contenu.saveurs.splice(i, 1);
  }
  if (a === "reprendre") {
    if (change() && !confirm("Remplacer vos changements en cours par cette version ?")) return;
    try { contenu = (await api(`/api/contenu?version=${i}`)).contenu; onglet = "produits"; dessiner(); return barre(`Version ${i || "d’origine"} chargée. Vérifiez, puis publiez pour la remettre en ligne.`); } catch (e) { return barre(e.message); }
  }
  garderPosition(dessiner);
}

/* ---------- Photos : réduites dans le téléphone avant l'envoi ---------- */
async function reduire(image, largeur) {
  const k = Math.min(1, largeur / image.width), c = document.createElement("canvas");
  c.width = Math.round(image.width * k); c.height = Math.round(image.height * k);
  const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(image, 0, 0, c.width, c.height);
  const essai = (type, q) => new Promise((ok) => c.toBlob(ok, type, q));
  let b = await essai("image/webp", 0.8);
  if (b?.type !== "image/webp") b = await essai("image/jpeg", 0.82);
  return { fichier: b, l: c.width, h: c.height };
}
async function recevoir(fichiers, cible) {
  // On vise l'objet lui-même : sa place dans la liste peut changer pendant l'envoi.
  const [objet, cle] = cible === "galerie" ? [] : acceder(cible);
  for (const f of fichiers) {
    envois++; barre();
    let message = "";
    try {
      const image = await createImageBitmap(f, { imageOrientation: "from-image" }).catch(() => { throw { message: `« ${f.name} » n’a pas pu être ouverte. Essayez une photo JPG ou PNG.` }; });
      const g = await reduire(image, 1200), p = await reduire(image, 400), form = new FormData();
      form.append("grande", g.fichier); form.append("petite", p.fichier);
      const r = await api("/api/photos", { method: "POST", body: form });
      const photo = { grande: r.grande, petite: r.petite, l: g.l, h: g.h, alt: "" };
      if (cible === "galerie") contenu.galerie.unshift({ theme: "desserts", legende: "", photo });
      else { photo.alt = objet[cle]?.alt || ""; objet[cle] = photo; }
      message = "Photo ajoutée. Vérifiez sa description, puis publiez.";
    } catch (e) { message = e.message || "La photo n’a pas pu être envoyée."; if (e.statut === 401) reconnecter(e.message); }
    envois--; garderPosition(dessiner); barre(message);
  }
}
function reconnecter(m) { $("#atelier").hidden = true; $("#connexion").hidden = false; $("#connexion .erreur").textContent = m + " Vos changements sont conservés."; $("#mdp").focus(); }

/* ---------- Publication ---------- */
$("#publier").addEventListener("click", async () => {
  const b = $("#publier"); b.disabled = true;
  try {
    const envoye = structuredClone(contenu);
    const r = await api("/api/contenu", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contenu: envoye, version: etat.version }) });
    etat = { version: r.version, date: r.date, contenu: envoye, versions: [r.version, ...etat.versions].slice(0, 30) };
    garderPosition(dessiner);
    barre(r.cacheVide ? "C’est en ligne." : "C’est publié. Le site se met à jour dans les dix prochaines minutes.");
  } catch (e) { barre(e.message, e.details); if (e.statut === 401) reconnecter(e.message); }
  b.disabled = false;
});
$("#annuler").addEventListener("click", () => { if (confirm("Revenir au contenu en ligne et perdre ces changements ?")) { contenu = structuredClone(etat.contenu); garderPosition(dessiner); } });
$(".onglets").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { onglet = b.dataset.onglet; dessiner(); } });

demarrer();
