/* Le mouvement du site. Sans ce fichier, ou si la personne a demandé moins d'animations, tout reste lisible et immobile. */
import { creerNappage } from "./nappage.js";

const $ = (s, d = document) => d.querySelector(s);
const $$ = (s, d = document) => [...d.querySelectorAll(s)];
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const doux = (x) => { x = borne(x); return x * x * (3 - 2 * x); };
const mele = (a, b, k) => a + (b - a) * k;
const scenes = [];
let defil = scrollY, vite = 0, large = innerWidth, haut = innerHeight;

/* ---------- Apparitions ---------- */
const vus = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("vu"); vus.unobserve(e.target); } }), { rootMargin: "0px 0px -12% 0px" });
if (!calme) {
  // Les titres montent mot par mot ; le texte lu par les lecteurs d'écran reste entier.
  for (const h of $$("h2[data-vue]")) {
    const texte = h.textContent; let i = 0;
    h.innerHTML = `<span class="lu">${h.innerHTML}</span><span aria-hidden="true">${texte.split(/ /).map((m) => `<span class="mot-monte"><i style="--i:${i++}"></i></span>`).join(" ")}</span>`;
    $$("i", h).forEach((x, k) => { x.textContent = texte.split(/ /)[k]; });
  }
  document.documentElement.classList.add("anime");
}
$$("[data-vue]").forEach((e) => vus.observe(e));

/* ---------- Nappages et desserts flottants ---------- */
class Nappe {
  constructor(el) {
    this.el = el; this.coulure = +el.dataset.coulure || 0; this.ouverture = el.classList.contains("ouverture");
    this.pots = $$(".pot", el).map((e) => ({ e, x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, r: 40, fixe: "fixe" in e.dataset, phase: Math.random() * 6 }));
    this.age = 0; this.actif = false; this.dernier = 0; this.main = { t: 0 };
    this.mesurer(); this.pots.forEach((p) => { p.x = p.hx; p.y = p.hy; }); this.ecrire(); $(".pots", el)?.classList.add("places");
    this.gestes();
  }
  mesurer() {
    const w = this.w = this.el.clientWidth, h = this.h = this.el.clientHeight, petit = w < 820;
    for (const p of this.pots) {
      const v = (petit ? p.e.dataset.p : p.e.dataset.g)?.split(",").map(Number);
      p.e.hidden = !v || !w; if (!v) continue;
      p.r = v[2] * (petit ? w : this.ouverture ? Math.min(h, w * .62) : h * 1.05);
      p.hx = v[0] * w; p.hy = v[1] * h; p.e.style.width = p.r * 2 + "px";
      const im = p.e.firstElementChild; p.ry = p.r * im.height / im.width || p.r;
      p.ry = p.r * (im.getAttribute("height") / im.getAttribute("width"));
    }
  }
  toile() {
    if (this.g !== undefined) return;
    const c = document.createElement("canvas"); c.className = "toile"; c.setAttribute("aria-hidden", "true");
    c.style.height = `calc(100% + ${this.coulure}px)`; this.el.prepend(c);
    this.g = creerNappage(c, { coulure: this.coulure, creme: +this.el.dataset.creme, cremePetit: +this.el.dataset.cremeP, serre: this.ouverture ? 1 : .8 });
    if (!this.g) { c.remove(); return; }
    this.el.classList.add("vivante");
    if (calme) { this.g.dessiner(.001, { coule: .8 }); addEventListener("resize", () => this.g.dessiner(.001, { coule: .8 })); }
  }
  gestes() {
    if (calme) return;
    let av = null, pris = null, bouge = 0;
    const lieu = (e) => { const r = this.el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    this.el.addEventListener("pointermove", (e) => {
      const [x, y] = lieu(e); this.g?.eclairer(x / this.w, y / this.h);
      if (pris) {
        const dx = x - av[0], dy = y - av[1]; bouge += Math.hypot(dx, dy);
        if (bouge > 6) { pris.tenu = true; pris.x += dx; pris.y += dy; pris.vx = dx * 55; pris.vy = dy * 55; this.g?.pousser(pris.x, pris.y, dx, dy, pris.r * .85); }
      } else if (av) {
        const dx = x - av[0], dy = y - av[1], d = Math.hypot(dx, dy);
        if (d && d < 260) { this.g?.pousser(x, y, dx, dy, e.pointerType === "touch" ? 40 : 46); this.dernier = performance.now(); if ((this.trace = (this.trace || 0) + d) > 240) this.el.classList.add("remuee"); }
        for (const p of this.pots) { const a = p.x - x, b = p.y - y, q = Math.hypot(a, b); if (q < p.r + 14 && d > 3) { p.vx += dx * 5; p.vy += dy * 5; p.va += (a * dy - b * dx) / (p.r * p.r) * 26; } }
      }
      av = [x, y];
    });
    this.el.addEventListener("pointerdown", (e) => {
      av = lieu(e); bouge = 0; const a = e.target.closest(".pot"); pris = a ? this.pots.find((p) => p.e === a) : null;
      if (!a) this.g?.poser(av[0], av[1], 30, 16);
    });
    const lacher = () => { if (pris) { const p = pris; setTimeout(() => { p.tenu = false; }); } pris = null; av = null; };
    addEventListener("pointerup", lacher); addEventListener("pointercancel", lacher);
    this.el.addEventListener("pointerleave", () => { if (!pris) av = null; });
    // Un pot que l'on fait glisser n'ouvre pas sa fiche.
    this.el.addEventListener("click", (e) => { if (bouge > 6 && e.target.closest(".pot")) { e.preventDefault(); e.stopPropagation(); } }, true);
    this.el.addEventListener("dragstart", (e) => e.preventDefault());
  }
  avancer(dt, t) {
    const { g, pots } = this; this.age += dt;
    const haut_ = this.el.getBoundingClientRect().top, sorti = borne(-haut_ / this.h);
    // Une main invisible remue doucement quand personne ne touche.
    if (g && this.age > 3.4 && performance.now() - this.dernier > 2600) {
      const m = this.main; m.t += dt; const cycle = m.t % 5.2;
      if (cycle < 1.9) {
        const k = cycle / 1.9, n = Math.floor(m.t / 5.2), s = n % 2 ? 1 : -1, x = this.w * (.5 + .46 * Math.sin(n * 2.4 + k * 1.7 * s)), y = this.h * (.52 + .36 * Math.cos(n * 1.7 + k * 2.6));
        if (m.x !== undefined && cycle > .05) g.pousser(x, y, x - m.x, y - m.y, 40); m.x = x; m.y = y;
      } else m.x = undefined;
    }
    for (const p of pots) {
      if (p.e.hidden) continue;
      if (!p.pose) { const k = this.age - .25 - pots.indexOf(p) * .11; if (k > 0) { p.pose = true; p.e.classList.add("pose"); g?.poser(p.x, p.y, p.r, 30); p.va = (Math.random() - .5) * 1.6; } }
      if (p.tenu) { p.vx *= .8; p.vy *= .8; continue; }
      const cx = p.hx + Math.sin(t * .42 + p.phase) * p.r * .11, cy = p.hy + Math.cos(t * .35 + p.phase * 1.7) * p.r * .11 - sorti * p.r * .55;
      p.vx += (cx - p.x) * 5 * dt; p.vy += (cy - p.y) * 5 * dt;
    }
    for (let i = 0; i < pots.length; i++) for (let j = i + 1; j < pots.length; j++) {
      const a = pots[i], b = pots[j]; if (a.e.hidden || b.e.hidden) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, manque = (a.r + b.r) * .97 - d; if (manque <= 0) continue;
      const m = b.r * b.r / (a.r * a.r + b.r * b.r), ux = dx / d, uy = dy / d, f = manque * 14 * dt * 3;
      if (!a.tenu) { a.vx -= ux * f * m * 6; a.vy -= uy * f * m * 6; a.x -= ux * manque * m * .2; a.y -= uy * manque * m * .2; }
      if (!b.tenu) { b.vx += ux * f * (1 - m) * 6; b.vy += uy * f * (1 - m) * 6; b.x += ux * manque * (1 - m) * .2; b.y += uy * manque * (1 - m) * .2; }
    }
    const frein = Math.exp(-dt * 1.7);
    for (const p of pots) {
      if (p.e.hidden) continue;
      if (!p.tenu) {
        p.vx *= frein; p.vy *= frein; const mx = p.vx * dt, my = p.vy * dt; p.x += mx; p.y += my;
        if (g && Math.hypot(mx, my) > .22) g.pousser(p.x, p.y, mx, my, p.r * .92);
      }
      p.va += ((p.fixe ? 1 : .15) * -p.a + Math.sin(t * .2 + p.phase) * .06) * dt; p.va *= Math.exp(-dt * .9); p.a += p.va * dt;
    }
    this.ecrire();
    if (g) g.dessiner(dt, { verse: borne(this.ouverture ? this.age / 1.1 : 1), peigne: this.ouverture ? doux((this.age - .55) / 2.1) : doux((this.age + .35) / 1.4), coule: borne(this.ouverture ? this.age / 7 * .35 + sorti * 1.5 : this.age / 3.5) });
  }
  ecrire() { for (const p of this.pots) p.e.style.transform = `translate3d(${(p.x - p.r).toFixed(1)}px,${(p.y - p.ry).toFixed(1)}px,0) rotate(${(p.fixe ? borne(p.a, -.16, .16) : p.a).toFixed(3)}rad)`; }
}
const nappes = $$("[data-nappage]").map((el) => {
  const n = new Nappe(el); el.nappe = n;
  new IntersectionObserver(([e]) => { n.actif = e.isIntersecting; if (n.actif) { n.mesurer(); if (!n.vue) { n.vue = true; n.pots.forEach((p) => { p.x = p.hx; p.y = p.hy; }); n.ecrire(); } n.toile(); if (calme) n.pots.forEach((p) => p.e.classList.add("pose")); reveiller(); } }, { rootMargin: "60px" }).observe(el);
  return n;
});

/* ---------- Scènes liées au défilement ---------- */
function scene(nom, f) { const el = $(`[data-scene="${nom}"]`); if (el && !calme) { const s = Object.assign(f(el), { el, vue: false, y: 0, h: 1 }); scenes.push(s); new IntersectionObserver(([e]) => { s.vue = e.isIntersecting; if (s.vue) { mesurer(s); reveiller(); } }, { rootMargin: "80px" }).observe(el); } }
function mesurer(s) { const r = s.el.getBoundingClientRect(); s.y = r.top + scrollY; s.h = r.height; s.taille?.(); }
/** 0 quand la scène se fige en haut de l'écran, 1 quand elle repart. */
const fige = (s) => borne((defil - s.y) / Math.max(1, s.h - haut));
/** 0 quand la scène entre par le bas, 1 quand elle sort par le haut. */
const passe = (s) => borne((defil + haut - s.y) / (s.h + haut));

scene("tournant", (el) => {
  const mets = $$(".tour img", el), noms = $$(".parfums li", el), crans = $$(".crans button", el), assise = $(".assise", el), n = mets.length;
  const fonds = noms.map((l) => l.dataset.fond.match(/\w\w/g).map((h) => parseInt(h, 16)));
  let R = 0, cx = 0, cy = 0, petit = false, actif = -1;
  const aller = (i, s) => scrollTo({ top: s.y + (s.h - haut) * i / (n - 1), behavior: "smooth" });
  const s = {
    taille() {
      petit = large < 820; const w = el.clientWidth;
      if (petit) { R = Math.max(w * 1.15, 430); cx = w / 2; cy = haut * .36 + R; } else { R = Math.max(w * .5, 620); cx = w * .735 + R; cy = haut * .53; }
      Object.assign(assise.style, { width: R * 2.42 + "px", height: R * 2.42 + "px", left: cx - R * 1.21 + "px", top: cy - R * 1.21 + "px" });
    },
    pas(t) {
      const brut = fige(s) * (n - 1), i0 = Math.min(n - 2, Math.floor(brut)), q = i0 + doux((brut - i0 - .27) / .46), pasA = petit ? .66 : .74;
      mets.forEach((m, i) => {
        const e = i - q, a = e * pasA, k = Math.abs(e), z = 1 - .3 * borne(k), x = petit ? cx + R * Math.sin(a) : cx - R * Math.cos(a), y = petit ? cy - R * Math.cos(a) : cy + R * Math.sin(a);
        m.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%) rotate(${(a * (petit ? .8 : -.8) + Math.sin(t * .5 + i) * .018).toFixed(3)}rad) scale(${z.toFixed(3)})`;
        m.style.visibility = k > 2.2 ? "hidden" : "visible";
      });
      assise.style.transform = `rotate(${(petit ? -1 : 1) * q * pasA}rad)`;
      noms.forEach((l, i) => { const e = i - q, k = Math.abs(e); l.style.opacity = borne(1 - k * 2.4); l.style.transform = `translate3d(0,${(e * (petit ? 60 : 130)).toFixed(1)}px,0)`; l.style.visibility = k > .45 ? "hidden" : "visible"; });
      const a = Math.floor(q), f = fonds[a], g = fonds[Math.min(n - 1, a + 1)], k = q - a;
      el.style.backgroundColor = `rgb(${f.map((c, i) => Math.round(mele(c, g[i], k))).join()})`;
      const pres = Math.round(q); if (pres !== actif) { actif = pres; crans.forEach((b, i) => b.setAttribute("aria-current", i === pres)); }
    },
  };
  crans.forEach((b, i) => b.addEventListener("click", () => aller(i, s)));
  // Faire tourner le plateau à la main.
  const tour = $(".tour", el); let p0 = null;
  tour.addEventListener("pointerdown", (e) => { p0 = [e.clientX, e.clientY]; });
  addEventListener("pointerup", (e) => { if (!p0) return; const d = petit ? p0[0] - e.clientX : p0[1] - e.clientY; p0 = null; if (Math.abs(d) > 36) aller(borne(actif + Math.sign(d), 0, n - 1), s); });
  addEventListener("pointercancel", () => { p0 = null; });
  return s;
});

scene("defile", (el) => {
  const l = $$(".rail img", el), rail = $(".rail", el); let d = 0, pas = 0, total = 0, x = 0, pris = null, elan = 0;
  rail.addEventListener("pointerdown", (e) => { pris = e.clientX; elan = 0; });
  addEventListener("pointermove", (e) => { if (pris !== null) { elan = e.clientX - pris; x += elan; pris = e.clientX; } });
  addEventListener("pointerup", () => { pris = null; }); addEventListener("pointercancel", () => { pris = null; });
  return {
    taille() { d = l[0].offsetWidth; pas = d * 1.13; total = pas * l.length; },
    pas(t, dt) {
      if (pris === null) { x += elan; elan *= .94; x -= dt * 34 + vite * .42; }
      l.forEach((m, i) => { const p = (((i * pas + x) % total) + total) % total - pas; m.style.transform = `translate3d(${p.toFixed(1)}px,0,0) rotate(${((x + i * 97) / (d / 2)).toFixed(3)}rad)`; });
    },
  };
});

scene("rolls", (el) => { const m = $(".rolls-image img", el); const s = { pas(t) { const p = passe(s); m.style.transform = `rotate(${mele(-17, 13, p) + Math.sin(t * .6) * 1.2}deg) scale(${mele(.86, 1.06, doux(p * 1.6))})`; } }; return s; });

scene("sale", (el) => {
  const photo = $(".sale-photo", el), im = $("img", photo), l = $$(".sale-liste li", el);
  const s = {
    pas() {
      const petit = large < 820, p = fige(s), entre = borne((defil + haut - s.y) / haut), k = doux(p / .52), r0 = Math.min(large, haut) * .27 * doux(entre * 1.2), fin = Math.hypot(large, haut) * .62;
      photo.style.clipPath = petit ? `circle(${(mele(26, 50, k) * doux(entre * 1.2)).toFixed(2)}% at 50% 50%)` : `circle(${mele(r0, fin, k).toFixed(1)}px at 50% ${mele(68, 50, k).toFixed(2)}%)`;
      im.style.transform = `scale(${mele(1.16, 1.01, doux(p)).toFixed(4)})`;
      photo.style.setProperty("--ombre", (petit ? 0 : doux(p / .34) * .88).toFixed(3));
      l.forEach((e, i) => { const q = doux((p - .46 - i * .06) / .2); e.style.opacity = q; e.style.transform = `translate3d(0,${(1 - q) * 70}px,0)`; e.style.pointerEvents = q > .6 ? "" : "none"; });
    },
  };
  return s;
});

scene("fruits", (el) => {
  const plateau = $(".fruits-image img", el), v = $$(".volants span", el), prof = [-260, 210, 420, -190, 330, -340];
  const s = { pas(t) { const p = passe(s); plateau.style.transform = `rotate(${mele(-26, 22, p).toFixed(2)}deg) scale(${mele(.9, 1.05, p).toFixed(3)})`; v.forEach((e, i) => { e.style.transform = `translate3d(${Math.sin(t * .5 + i * 2) * 9}px,${((.5 - p) * prof[i] * 1.5 + Math.cos(t * .4 + i) * 10).toFixed(1)}px,0) rotate(${((p - .5) * prof[i] * .5 + t * (i % 2 ? 5 : -5)).toFixed(1)}deg)`; }); } };
  return s;
});

const occasions = $(".occasions");
if (occasions && !calme) { const s = { el: occasions, y: 0, h: 1, pas() { occasions.style.transform = `translate3d(${mele(8, -46, passe(s)).toFixed(2)}%,0,0)`; } }; scenes.push(s); new IntersectionObserver(([e]) => { s.vue = e.isIntersecting; if (s.vue) { mesurer(s); reveiller(); } }).observe(occasions); }

/* ---------- L'heure dans chaque ville ---------- */
const FUSEAUX = { kinshasa: "Africa/Kinshasa", matadi: "Africa/Kinshasa", lubumbashi: "Africa/Lubumbashi", kolwezi: "Africa/Lubumbashi", goma: "Africa/Lubumbashi", bukavu: "Africa/Lubumbashi" };
const donnees = JSON.parse($("#donnees").textContent), delai = donnees.reglages.delaiHeures;
function heures() {
  for (const li of $$("[data-ville]")) {
    const tz = FUSEAUX[li.dataset.ville.toLowerCase()]; if (!tz) continue;
    const dire = (d, o) => new Intl.DateTimeFormat("fr-FR", { timeZone: tz, ...o }).format(d), H = { hour: "2-digit", minute: "2-digit" };
    const la = new Date(), alors = new Date(+la + delai * 36e5), h = dire(la, H).split(":");
    $(".heure", li).innerHTML = `<span>${h[0]}</span><i>h</i><span>${h[1]}</span>`;
const n = +dire(alors, { hour: "numeric", hourCycle: "h23" }).replace(/\D/g, "");
    $(".demain", li).textContent = `En commandant maintenant, ce peut être prêt dès ${dire(alors, { weekday: "long" })} ${n < 12 ? "matin" : n < 18 ? "après-midi" : "soir"}, selon nos disponibilités.`;
  }
}
if ($("[data-ville]")) { heures(); setInterval(heures, 15000); }

/* ---------- Une seule boucle, qui s'arrête quand rien ne bouge à l'écran ---------- */
let tourne = false, avant = 0;
function boucle(t) {
  const dt = Math.min(.05, (t - avant) / 1000 || .016); avant = t;
  const d = defil; defil += (scrollY - defil) * (1 - Math.exp(-dt * 11)); if (Math.abs(scrollY - defil) < .3) defil = scrollY; vite = defil - d;
  let reste = false;
  if (!document.hidden) {
    for (const n of nappes) if (n.actif) { n.avancer(dt, t / 1000); reste = true; }
    for (const s of scenes) if (s.vue) { s.pas(t / 1000, dt); reste = true; }
  }
  if (reste) requestAnimationFrame(boucle); else tourne = false;
}
function reveiller() { if (!tourne && !calme) { tourne = true; avant = performance.now(); defil = scrollY; requestAnimationFrame(boucle); } }
document.addEventListener("visibilitychange", () => { if (!document.hidden) reveiller(); });
let att; addEventListener("resize", () => { clearTimeout(att); att = setTimeout(() => { large = innerWidth; haut = innerHeight; nappes.forEach((n) => n.actif && n.mesurer()); scenes.forEach((s) => s.vue && mesurer(s)); }, 120); });
addEventListener("load", () => scenes.forEach((s) => s.vue && mesurer(s)));

/* ---------- Barre du haut : posée sur le nappage, puis pleine ---------- */
const barre = $(".barre"), poser = () => barre.classList.toggle("dessus", scrollY <= 60 && !!$("main .nappe"));
addEventListener("scroll", poser, { passive: true }); poser();

/* ---------- Le dessert choisi saute dans le sac ---------- */
addEventListener("sego:ajout", (e) => {
  const sac = $(".sac"), { image, depuis } = e.detail; if (calme || !image) return;
  const a = depuis, b = sac.getBoundingClientRect(), v = document.createElement("img"); v.src = image; v.alt = ""; v.className = "vole"; document.body.append(v);
  const x0 = a.left + a.width / 2 - 45, y0 = a.top - 45, x1 = b.left + b.width / 2 - 45, y1 = b.top + b.height / 2 - 45;
  v.animate([{ transform: `translate(${x0}px,${y0}px) scale(1.25)` }, { transform: `translate(${mele(x0, x1, .45)}px,${Math.min(y0, y1) - 40 + (y0 - y1) * .18}px) rotate(200deg) scale(1)`, offset: .5 }, { transform: `translate(${x1}px,${y1}px) rotate(380deg) scale(.2)` }], { duration: 850, easing: "cubic-bezier(.45,.05,.4,1)" }).finished.then(() => { v.remove(); sac.classList.remove("recu"); void sac.offsetWidth; sac.classList.add("recu"); });
});
