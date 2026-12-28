import { toque, motSymbole } from "./dessins.mjs";
export const page404 = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><title>Page introuvable | Cooking by Sego</title><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><link rel="icon" href="/icone.svg" type="image/svg+xml"><link rel="stylesheet" href="/css/site.css"></head>
<body><header class="barre"><div class="cadre"><a class="logo" href="/">${toque}${motSymbole}</a></div></header>
<main class="entete-page bordeaux peigne" style="min-height:80vh"><div class="cadre"><h1>Cette page n’existe pas</h1><p>Le lien a peut-être changé. Le menu, lui, est toujours là.</p><p><a class="bouton clair" href="/menu">Voir le menu</a></p></div></main></body></html>`;
