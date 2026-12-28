/* Contrôle un contenu avant publication. Renvoie la liste des problèmes, en français clair. */
const ID = /^[a-z0-9][a-z0-9-]{0,60}$/;
const PHOTO = /^(photos\/|\/photos-ajoutees\/)[a-z0-9-]+\.(webp|jpg|png)$/;
const COULEUR = /^#[0-9a-f]{6}$/i;
const texte = (v, max) => typeof v === "string" && v.length <= max;
const entier = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;

export function valider(c) {
  const e = [], dit = (m) => { if (e.length < 20) e.push(m); };
  if (!c || typeof c !== "object") return ["Le contenu est illisible."];
  for (const k of ["saveurs", "categories", "produits", "galerie"]) if (!Array.isArray(c[k])) return [`La partie « ${k} » manque.`];
  if (!c.reglages || !c.accueil) return ["Les réglages ou l’accueil manquent."];

  const photo = (p, ou) => {
    if (p == null) return;
    if (!PHOTO.test(p.grande) || (p.petite && !PHOTO.test(p.petite))) return dit(`${ou} : photo non valide.`);
    if (!entier(p.l, 1, 10000) || !entier(p.h, 1, 10000)) dit(`${ou} : dimensions de photo non valides.`);
    if (!texte(p.alt, 300)) dit(`${ou} : description de photo trop longue.`);
  };
  const uniques = (liste, nom) => {
    const vus = new Set();
    for (const x of liste) {
      if (!ID.test(x?.id)) dit(`${nom} : identifiant non valide.`);
      else if (vus.has(x.id)) dit(`${nom} : « ${x.id} » existe deux fois.`);
      vus.add(x?.id);
    }
    return vus;
  };

  if (!texte(c.accueil.titre, 140) || !c.accueil.titre.trim()) dit("Accueil : le titre est vide ou trop long.");
  if (!texte(c.accueil.texte, 400)) dit("Accueil : le texte est trop long.");
  const phrases = c.accueil.phrases ?? {};
  if (typeof phrases !== "object" || Array.isArray(phrases) || Object.values(phrases).some((x) => !texte(x, 90))) dit("Accueil : une phrase dépasse 90 caractères.");

  const r = c.reglages;
  if (!/^\d{9,15}$/.test(r.whatsapp)) dit("Réglages : le numéro WhatsApp doit contenir l’indicatif du pays et uniquement des chiffres (exemple : 243823634232).");
  if (!texte(r.telephone, 30)) dit("Réglages : le téléphone affiché est trop long.");
  for (const k of ["instagram", "tiktok"]) if (!/^[A-Za-z0-9._]{0,40}$/.test(r[k] ?? "")) dit(`Réglages : le compte ${k} s’écrit sans @, sans espace et sans adresse web.`);
  const villes = r.villes ?? ["Kinshasa"];
  if (!Array.isArray(villes) || !villes.length || villes.length > 6 || villes.some((v) => !texte(v, 40) || !/^[\p{L}][\p{L}’' -]*$/u.test(v)) || new Set(villes).size !== villes.length) dit("Réglages : indiquez entre une et six villes, séparées par des virgules.");
  if (!entier(r.delaiHeures, 0, 720)) dit("Réglages : le délai doit être un nombre d’heures.");
  if (!entier(r.livraisonMin, 0, 1e7) || !entier(r.livraisonMax, 0, 1e7) || r.livraisonMin > r.livraisonMax) dit("Réglages : les frais de livraison ne sont pas cohérents.");
  if (!entier(r.acompteSeuil, 0, 1e6)) dit("Réglages : le seuil d’acompte doit être un nombre.");
  if (!entier(r.annulationPourcent, 0, 100)) dit("Réglages : les frais d’annulation sont un pourcentage entre 0 et 100.");

  const saveurs = uniques(c.saveurs, "Saveurs"), categories = uniques(c.categories, "Rubriques");
  for (const s of c.saveurs) {
    if (!texte(s.nom, 40) || !s.nom.trim()) dit("Saveurs : un nom est vide ou trop long.");
    if (!COULEUR.test(s.couleur)) dit(`Saveur « ${s.nom} » : couleur non valide.`);
    if (s.photo && !PHOTO.test(s.photo)) dit(`Saveur « ${s.nom} » : photo non valide.`);
  }
  for (const k of c.categories) if (!texte(k.nom, 60) || !k.nom.trim() || !texte(k.texte ?? "", 200)) dit("Rubriques : un nom ou un texte est vide ou trop long.");

  uniques(c.produits, "Produits");
  for (const p of c.produits) {
    const ou = `« ${p.nom || p.id} »`;
    if (!texte(p.nom, 80) || !p.nom.trim()) dit(`Produit ${p.id} : le nom est vide ou trop long.`);
    if (!categories.has(p.categorie)) dit(`${ou} : choisissez une rubrique.`);
    if (!texte(p.description ?? "", 500) || !texte(p.note ?? "", 500) || !texte(p.saveursTitre ?? "", 60)) dit(`${ou} : un texte est trop long.`);
    if (!Array.isArray(p.saveurs) || p.saveurs.some((s) => !saveurs.has(s))) dit(`${ou} : une saveur n’existe plus.`);
    photo(p.photo, ou);
    if (p.quantiteMin != null && !entier(p.quantiteMin, 1, 10000)) dit(`${ou} : la quantité minimum n’est pas valide.`);
    if (p.pas != null && !entier(p.pas, 1, 1000)) dit(`${ou} : le pas de quantité n’est pas valide.`);
    if (!texte(p.unite ?? "", 20)) dit(`${ou} : l’unité est trop longue.`);
    if (!Array.isArray(p.formats) || !p.formats.length) { dit(`${ou} : ajoutez au moins un tarif.`); continue; }
    uniques(p.formats, `Tarifs de ${ou}`);
    for (const f of p.formats) {
      if (!texte(f.nom, 80) || !f.nom.trim()) dit(`${ou} : un tarif n’a pas de nom.`);
      if (!texte(f.groupe ?? "", 60) || !texte(f.detail ?? "", 200)) dit(`${ou} : un texte de tarif est trop long.`);
      if (f.prix !== null && !(typeof f.prix === "number" && Number.isFinite(f.prix) && f.prix > 0 && f.prix < 1e9)) dit(`${ou}, ${f.nom} : le prix n’est pas valide.`);
      if (!["FC", "$"].includes(f.devise)) dit(`${ou}, ${f.nom} : la devise est FC ou $.`);
      const min = f.saveursMin ?? 0, max = f.saveursMax ?? 0;
      if (!entier(min, 0, 30) || !entier(max, 0, 30) || min > max) dit(`${ou}, ${f.nom} : le nombre de saveurs n’est pas cohérent.`);
      const permises = f.parmi?.length ? p.saveurs.filter((s) => f.parmi.includes(s)) : p.saveurs;
      if (min > permises.length) dit(`${ou}, ${f.nom} : il faut ${min} saveur${min > 1 ? "s" : ""} au choix, mais le produit n’en propose que ${permises.length}.`);
    }
  }
  for (const g of c.galerie) {
    if (!g.photo) dit("Galerie : une photo manque.");
    if (!["desserts", "sale", "fruits"].includes(g.theme) || !texte(g.legende, 120)) dit("Galerie : un thème ou une légende n’est pas valide.");
    photo(g.photo, "Galerie");
  }
  return e;
}
