# Cooking by Sego

Site de présentation et de commande de **Cooking by Sego** : menu avec saveurs et prix, photos des réalisations, commande préparée puis envoyée sur WhatsApp, et espace de gestion pour modifier le contenu sans toucher au code.

## Mettre en ligne (Netlify)

1. Créer un site Netlify à partir de ce dépôt. Si ce dossier est dans un dépôt partagé, régler **Base directory** sur `cooking-by-sego`.
2. Dans **Project configuration > Environment variables**, ajouter `GESTION_MOT_DE_PASSE` (au moins 10 caractères, portée *Functions* incluse).
3. Déployer. Le reste est dans `netlify.toml`.

Le site fonctionne aussi sans ce mot de passe : seul l'espace de gestion reste fermé.

## Modifier le contenu

Ouvrir `/gestion` sur le site, même depuis un téléphone. On y change les prix, les produits, les photos, les saveurs, le numéro WhatsApp, les comptes Instagram et TikTok, les villes desservies, les conditions et les phrases de l'accueil. Rien n'est visible avant **Publier**. Les 30 dernières versions sont gardées dans **Historique**.

Tant que rien n'a été publié depuis `/gestion`, le site affiche `contenu/menu.json`. Ensuite, c'est la version publiée qui compte.

## Travailler en local

```bash
npm install
npm test          # règles de commande, prix du brief, publication
npm run dev       # http://localhost:8888, gestion avec le mot de passe essai-local-2026
npm run apercu    # version en une seule page, dans apercu/
```

## Organisation

```
contenu/menu.json     contenu d'origine : produits, prix, saveurs, galerie, réglages
lib/                  fabrication des pages, contrôle du contenu, accès, stockage
netlify/functions/    pages, connexion, publication, photos
public/               styles, scripts, polices, photos, espace de gestion
scripts/              construction du site et serveur local
tests/                tests automatiques
```

## Le mouvement

- `public/js/nappage.js` dessine le nappage marbré (WebGL 2) : filets calculés, peigne, doigt, coulures. Il allège son image tout seul sur un appareil lent. Sans carte graphique, un motif simple le remplace.
- `public/js/scenes.js` anime le reste : desserts flottants, plateau tournant, verrines, ouverture du salé, fruits, heures des villes. Tout s'arrête hors de l'écran, et rien ne bouge si l'appareil demande moins d'animations.
- `public/css/scenes.css` contient les styles de ces scènes.
- Les desserts détourés (`public/photos/objet-*.webp`) viennent des photos de la marque.

## À savoir

- Les francs et les dollars ne sont jamais convertis ni additionnés entre eux.
- Les photos sont celles de la marque, recadrées et légèrement éclaircies. Aucune image générée ne représente un produit.
- Le compte TikTok reste masqué tant que le champ est vide.
- Polices Bodoni Moda et Hanken Grotesk, sous licence SIL Open Font License.
