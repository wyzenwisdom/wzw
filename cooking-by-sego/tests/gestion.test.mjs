/* Parcours complet de publication, avec les vraies fonctions et un stockage local. */
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { demarrer } from "../scripts/serveur-local.mjs";

let s, cookie;
const MDP = "phrase-de-test-2026";
const appel = (chemin, o = {}) => fetch(s.url + chemin, { ...o, headers: { origin: s.url, ...(cookie ? { cookie } : {}), ...o.headers } });
const envoyer = (contenu, version) => appel("/api/contenu", { method: "PUT", body: JSON.stringify({ contenu, version }) });
before(async () => { s = await demarrer({ port: 0, motDePasse: MDP }); });
after(() => s.fermer());

test("sans connexion, rien n’est lisible ni modifiable", async () => {
  assert.equal((await appel("/api/contenu")).status, 401);
  assert.equal((await envoyer({}, 0)).status, 401);
  assert.equal((await appel("/api/photos", { method: "POST", body: new FormData() })).status, 401);
  assert.equal((await appel("/api/contenu", { headers: { cookie: "gestion=9999999999.faux" } })).status, 401);
});

test("le mot de passe ouvre une session protégée", async () => {
  const essai = (motDePasse, headers) => appel("/api/session", { method: "POST", body: JSON.stringify({ motDePasse }), headers });
  assert.equal((await essai("mauvais")).status, 401);
  assert.equal((await essai(MDP, { origin: "https://pirate.example" })).status, 403);
  const r = await essai(MDP);
  assert.equal(r.status, 200);
  assert.match(r.headers.get("set-cookie"), /HttpOnly; Secure; SameSite=Strict/);
  cookie = r.headers.get("set-cookie").split(";")[0];
});

test("un prix publié apparaît sur le site, puis l’ancienne version se reprend", async () => {
  const { contenu, version } = await (await appel("/api/contenu")).json();
  assert.equal(version, 0);
  contenu.produits.find((p) => p.id === "fruits").formats[1].prix = 47;
  const r = await envoyer(contenu, 0);
  assert.equal(r.status, 200);
  assert.match(await (await fetch(s.url + "/menu")).text(), /Choisir Assortiment de fruits, Grand plateau, 47\u00a0\$/);
  assert.equal((await envoyer(contenu, 0)).status, 409, "une publication faite ailleurs n’est pas écrasée");
  const v0 = await (await appel("/api/contenu?version=0")).json();
  assert.equal((await envoyer(v0.contenu, 1)).status, 200);
  assert.match(await (await fetch(s.url + "/menu")).text(), /Grand plateau, 43\u00a0\$/);
  assert.deepEqual((await (await appel("/api/contenu")).json()).versions, [2, 1]);
});

test("un contenu incorrect est refusé avec une explication", async () => {
  const { contenu, version } = await (await appel("/api/contenu")).json();
  contenu.produits[0].formats[0].prix = "gratuit";
  const r = await envoyer(contenu, version);
  assert.equal(r.status, 422);
  assert.match((await r.json()).erreurs[0], /prix/);
});

test("une photo s’ajoute et s’affiche, un faux fichier est refusé", async () => {
  const form = (o) => { const f = new FormData(); for (const t of ["grande", "petite"]) f.append(t, new Blob([o], { type: "image/webp" }), "x.webp"); return f; };
  const vraie = readFileSync(new URL("../public/photos/disque-oreo.webp", import.meta.url));
  const r = await appel("/api/photos", { method: "POST", body: form(vraie) });
  assert.equal(r.status, 201);
  const { grande } = await r.json(), lue = await fetch(s.url + grande);
  assert.equal(lue.headers.get("content-type"), "image/webp");
  assert.deepEqual(Buffer.from(await lue.arrayBuffer()), vraie);
  assert.equal((await appel("/api/photos", { method: "POST", body: form("<svg onload=alert(1)>") })).status, 415);
  assert.equal((await fetch(s.url + "/photos-ajoutees/absente.webp")).status, 404);
});
