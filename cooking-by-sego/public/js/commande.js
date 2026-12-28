/* Règles de commande : prix, totaux, contrôles et message WhatsApp.
   Aucun accès à la page ici : ce fichier sert au site, à l'espace de gestion et aux tests. */

const NB = "\u00a0";

export function prix(montant, devise) {
  return String(montant).replace(/\B(?=(\d{3})+(?!\d))/g, NB) + NB + devise;
}

/** Texte du prix d'un format : « 20 000 FC », « À partir de 52 $ » ou « Sur demande ». */
export function prixFormat(format) {
  if (format.prix == null) return "Sur demande";
  return (format.apartir ? "À partir de" + NB : "") + prix(format.prix, format.devise);
}

/** Saveurs proposées pour un format donné. */
export function saveursPour(produit, format) {
  return format.parmi?.length ? produit.saveurs.filter((s) => format.parmi.includes(s)) : produit.saveurs;
}

/** Relie une ligne enregistrée (identifiants seulement) au menu actuel : le prix est toujours celui du jour. */
export function resoudre(ligne, contenu) {
  const produit = contenu.produits.find((p) => p.id === ligne.produit && p.disponible !== false);
  const format = produit?.formats.find((f) => f.id === ligne.format);
  if (!format) return null;
  const parPiece = (produit.quantiteMin || 1) > 1;
  const quantite = Math.max(produit.quantiteMin || 1, Math.floor(ligne.quantite) || 1);
  const saveurs = (ligne.saveurs || []).map((id) => contenu.saveurs.find((s) => s.id === id)?.nom).filter(Boolean);
  const detail = parPiece ? [`${quantite} ${produit.unite || "pièces"}`] : [format.groupe, format.nom].filter(Boolean);
  return {
    ...ligne, quantite, parPiece,
    nom: produit.nom,
    detail: detail.join(", "),
    composition: format.detail || "",
    nomsSaveurs: saveurs,
    alcool: !!produit.alcool,
    personnes: ligne.personnes || 0,
    devise: format.devise,
    apartir: !!format.apartir,
    total: format.prix == null ? null : format.prix * (parPiece ? 1 : quantite),
  };
}

export function totaux(lignes) {
  const t = { FC: 0, $: 0, aConfirmer: false, minimum: false };
  for (const l of lignes) {
    if (l.total == null) t.aConfirmer = true;
    else t[l.devise] += l.total;
    if (l.apartir) t.minimum = true;
  }
  return t;
}

export function texteTotal(t) {
  const sommes = [t.FC && prix(t.FC, "FC"), t.$ && prix(t.$, "$")].filter(Boolean).join(" + ");
  if (!sommes) return t.aConfirmer ? "Tarif à confirmer" : prix(0, "FC");
  return (t.minimum ? "À partir de" + NB : "") + sommes + (t.aConfirmer ? " + tarif à confirmer" : "");
}

/** Version courte pour la barre du bas : « Dès » résume les minimums et les tarifs à confirmer. */
export function texteTotalCourt(t) {
  const complet = texteTotal({ ...t, aConfirmer: false, minimum: false });
  if (!t.FC && !t.$) return texteTotal(t);
  return (t.aConfirmer || t.minimum ? "Dès" + NB : "") + complet;
}

/** Renvoie un message à afficher, ou une chaîne vide si le choix est complet. */
export function controlerChoix(produit, format, { quantite, saveurs }) {
  const min = produit.quantiteMin || 1;
  if (!(quantite >= min)) return min > 1 ? `Le minimum est de ${min} ${produit.unite || "pièces"}.` : "Indiquez une quantité.";
  const sMin = format.saveursMin || 0, sMax = format.saveursMax || 0;
  const permises = saveursPour(produit, format);
  const n = saveurs.filter((s) => permises.includes(s)).length;
  if (sMin && n < sMin) return sMin === 1 ? "Choisissez au moins une saveur." : `Choisissez ${sMin} saveurs (il en manque ${sMin - n}).`;
  if (n > sMax) return `${sMax} saveur${sMax > 1 ? "s" : ""} au maximum pour ce format.`;
  return "";
}

export function premierCreneau(maintenant, heures) {
  return new Date(maintenant.getTime() + heures * 3600e3);
}

const jour = (d) => new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
const heure = (d) => `${d.getHours()}h${String(d.getMinutes()).padStart(2, "0")}`;
const lire = (date, h) => { const [a, m, j] = date.split("-").map(Number), [hh, mm] = h.split(":").map(Number); return new Date(a, m - 1, j, hh, mm); };

export function controlerDate(date, h, maintenant, heures) {
  if (!date) return "Indiquez la date souhaitée.";
  if (!h) return "Indiquez l’heure souhaitée.";
  const premier = premierCreneau(maintenant, heures);
  premier.setSeconds(0, 0);
  if (lire(date, h) < premier) return `Il nous faut au moins ${heures} heures. Premier créneau possible : ${jour(premier)} à ${heure(premier)}.`;
  return "";
}

function ligneTexte(l) {
  const debut = l.parPiece ? "" : `${l.quantite} x `;
  const saveurs = l.nomsSaveurs.length ? ` (${l.nomsSaveurs.join(", ")})` : "";
  const personnes = l.personnes ? `, pour ${l.personnes} personnes` : "";
  const montant = l.total == null ? "tarif à confirmer" : (l.apartir ? "à partir de " : "") + prix(l.total, l.devise);
  return `• ${debut}${l.nom}, ${l.detail}${saveurs}${personnes} : ${montant}` + (l.alcool ? "\n  Contient de l’alcool" : "");
}

export function messageCommande(lignes, infos) {
  const t = totaux(lignes), m = ["Bonjour Cooking by Sego, je souhaite passer commande :", ""];
  m.push(...lignes.map(ligneTexte), "", `*Total hors livraison : ${texteTotal(t)}*`, "");
  if (infos.date && infos.heure) { const d = lire(infos.date, infos.heure); m.push(`Pour le : ${jour(d)} à ${heure(d)}`); }
  if (infos.ville) m.push(`Ville : ${infos.ville}`);
  m.push(infos.mode === "livraison" ? `Livraison à : ${infos.adresse}` : "Retrait : lieu à convenir");
  m.push(`Nom : ${infos.nom}`);
  if (infos.remarque) m.push(`Remarque : ${infos.remarque}`);
  return m.join("\n");
}

export function messageDemande({ type, ville, date, personnes, details, nom }) {
  const m = ["Bonjour Cooking by Sego, j’ai une demande particulière.", "", `Type : ${type}`];
  if (ville) m.push(`Ville : ${ville}`);
  if (date) m.push(`Date : ${jour(lire(date, "12:00"))}`);
  if (personnes) m.push(`Nombre de personnes : ${personnes}`);
  m.push(`Demande : ${details}`, `Nom : ${nom}`);
  return m.join("\n");
}

export function lienWhatsapp(numero, texte) {
  const n = String(numero).replace(/\D/g, "");
  return `https://wa.me/${n}${texte ? "?text=" + encodeURIComponent(texte) : ""}`;
}
