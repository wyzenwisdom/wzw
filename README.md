# Wizdom School — École du potentiel

Site vitrine de **Wizdom School** : *une école du potentiel, de sagesse et de vie.*

Site statique (HTML, CSS, JavaScript), sans dépendance ni étape de compilation.

## Contenu

- **Accueil** : logo, accroche et accès direct à la chaîne WhatsApp
- **Présentation** : la mission, ce que nous partageons, les trois axes
- **Notre vision** : la vision, nos convictions et notre fondement
- **Nous contacter** : email, téléphone, Instagram et chaîne WhatsApp

## Structure

```
index.html            page unique du site
assets/css/style.css  styles (couleurs : bleu marine, marron, beige)
assets/js/main.js     menu mobile, animations, bouton « copier »
assets/img/           logo (original et version transparente), icône, favicons, image de partage
```

## Voir le site en local

Ouvrir `index.html` dans un navigateur, ou lancer un petit serveur :

```bash
python3 -m http.server 8000
# puis ouvrir http://localhost:8000
```

## Mettre en ligne

Le site peut être hébergé tel quel sur GitHub Pages, Netlify, Vercel ou tout hébergement web classique :
il suffit de publier le contenu du dossier.

## Modifier les coordonnées

Email, téléphone et liens des réseaux sont dans `index.html` (sections « Nous contacter » et pied de page).
Les couleurs se changent en haut de `assets/css/style.css` (variables `--navy`, `--brown`, `--beige`).
