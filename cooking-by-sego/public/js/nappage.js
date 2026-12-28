/* Le nappage vivant : un coulis brillant, des filets de crème, un peigne qui passe, et le doigt qui remue.
   Les filets sont calculés, donc nets à toute taille. Le mouvement du doigt déforme une grille légère. */

const SOMMETS = `#version 300 es
in vec2 place; in vec2 glisse; uniform vec2 taille; out vec2 px; out vec2 dep;
void main(){ px=place; dep=glisse; gl_Position=vec4(place.x/taille.x*2.-1.,1.-place.y/taille.y*2.,0.,1.); }`;

const COULEURS = `#version 300 es
precision highp float;
in vec2 px; in vec2 dep; out vec4 sortie;
uniform vec2 taille; uniform float bas,temps,peigne,verse,coule,pas,dents,creme; uniform vec2 lumiere;
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float bruit(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); float n=i.x+i.y*57.;
  return mix(mix(h1(n),h1(n+1.),f.x),mix(h1(n+57.),h1(n+58.),f.x),f.y); }
float mini(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }

/* Chaque dent du peigne tire les filets, une fois vers le bas, une fois vers le haut. */
float dent(float i,float y){ float bas_=mod(i,2.); float tete=mix(-.12,1.15,clamp(peigne*1.35-h1(i+3.)*.35,0.,1.))*bas;
  return bas_<.5 ? smoothstep(tete+70.,tete-90.,y) : smoothstep(bas-tete-70.,bas-tete+90.,y); }
float hauteur(vec2 p,out vec3 mel,out vec2 pente,out float fin){
  float lent=temps*.05;
  float ond=(bruit(p*.0032+vec2(lent,-lent*.7))-.5)*110.+(bruit(p*.009+7.)-.5)*22.;
  float u=p.x/dents+.18*sin(p.y*.0045+temps*.11), i=floor(u), f=fract(u), s=mod(i,2.)<.5?1.:-1.;
  float tire=s*(dent(i,p.y)*(exp(-3.1*f)-.045)-dent(i+1.,p.y)*(exp(-3.1*(1.-f))-.045))*1.047;
  float y=(p.y+ond-tire*pas*1.05+temps*5.)/pas, n=floor(y), v=fract(y);
  float verse_=smoothstep(0.,.16,verse*1.5-p.x/taille.x-h1(mod(n,61.))*.42);
  float grain=.75+.5*bruit(vec2(p.x*.006,n*3.7));
  float a=.27*grain*verse_, dr=abs(v-.4), dc=abs(v-.4-.02*sin(p.x*.01));
  vec2 dy=vec2(dFdx(y),dFdy(y))/max(fwidth(px.x),.001); float e=max(fwidth(y),.004)*1.1;
  float rouge=smoothstep(a+e,a-e,dr), blanc=smoothstep(a*.36+e,a*.36-e,dc)*step(.02,a);
  float fil=smoothstep(.028*verse_+e,.028*verse_-e,abs(v-.86));
  mel=vec3(rouge,blanc,fil);
  // Le relief d'un filet se déduit de sa courbe : la lumière glisse dessus sans pointillés.
  float cote=v-.4, ac=max(a*.36,.02), qr=clamp(cote/max(a,.02),-1.,1.), qc=clamp(cote/ac,-1.,1.);
  fin=1.-smoothstep(.05,.2,e);
  pente=-dy*2.*verse_*(5.2*qr/max(a,.02)*rouge+2.2*qc/ac*blanc);
  pente*=fin/(1.+.55*length(pente));
  return (bruit(p*.0062+vec2(3.,lent*2.))-.5)*40.;
}
/* Bord coulant : chaque goutte descend à sa vitesse. */
float bordure(vec2 p){
  float d=p.y-(bas-16.+7.*sin(p.x*.011)+5.*sin(p.x*.027+1.));
  if(coule<=0.) return p.y-bas;
  float L=taille.y-bas, c=floor(p.x/58.);
  for(float k=-1.;k<=1.;k++){ float i=c+k,r=h1(i*1.7+.3); if(r<.2) continue;
    float x=(i+.28+.44*h1(i+9.))*58., ray=6.+13.*h1(i+21.);
    float t=smoothstep(0.,1.,clamp(coule*1.5-h1(i+40.)*.5,0.,1.));
    float bout=bas-20.+(.16+.84*pow(h1(i+5.),1.4))*(L-46.)*t;
    vec2 q=vec2(p.x-x,p.y-clamp(p.y,bas-60.,bout)); float g=ray*(.62+.38*smoothstep(bout-70.,bout,p.y));
    d=mini(d,length(q)-g,20.); }
  return d;
}
void main(){
  float sd=bordure(px);
  if(sd>26.){ sortie=vec4(0.); return; }
  vec2 p=px-dep; vec3 m; vec2 pente; float fin; float ht=hauteur(p,m,pente,fin);
  float bord=clamp(-sd/15.,0.,1.); ht+=coule>0.?bord*(2.-bord)*15.:0.;
  vec2 g=vec2(dFdx(ht),dFdy(ht))/max(fwidth(px.x),.001)+pente; g.y=-g.y; g/=1.+.3*length(g);
  vec3 n=normalize(vec3(-g*1.15,1.));
  vec3 fond=mix(vec3(.155,.018,.045),vec3(.31,.04,.09),bruit(px*.0024+temps*.03));
  float ou=creme<0.?smoothstep(-creme-.2,-creme+.16,px.y/bas):smoothstep(creme-.14,creme+.3,px.x/taille.x+(px.y/bas-.5)*.25);
  vec3 c=mix(fond,mix(vec3(.285,.032,.07),vec3(.62,.075,.15),ou),m.x*.92);
  c=mix(c,mix(vec3(.345,.045,.09),vec3(.975,.915,.82),ou),m.y);
  c=mix(c,vec3(.79,.62,.35),m.z*(.12+.66*ou));
  vec3 lum=normalize(vec3((lumiere.x-.5)*1.3-.35,.75-(lumiere.y-.5)*.8,.95));
  float dif=max(dot(n,lum),0.); vec3 r=reflect(vec3(0.,0.,-1.),n);
  float sp=pow(max(dot(r,lum),0.),42.), sp2=pow(max(dot(r,normalize(vec3(.55,.35,.8))),0.),16.), reflet=smoothstep(.93,.975,dot(r,lum));
  c*=.55+.62*dif; c+=(vec3(1.,.93,.88)*(sp*.36+reflet*.15)+vec3(1.,.75,.72)*sp2*.10)*(.28+.72*ou);
  float a=smoothstep(.8,-.8,sd), o=coule>0.?.26*exp(-max(sd,0.)/8.)*smoothstep(26.,10.,sd):0.;
  sortie=vec4(c*a,a+o*(1.-a));
}`;

export function creerNappage(toile, { coulure = 0, creme = .45, cremePetit = creme, serre = 1 } = {}) {
  const gl = toile.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true }); // sans carte graphique : le motif simple
  if (!gl) return null;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, SOMMETS], [gl.FRAGMENT_SHADER, COULEURS]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn("Nappage indisponible"); return null; }
  gl.useProgram(prog);
  const U = Object.fromEntries(["taille", "bas", "temps", "peigne", "verse", "coule", "pas", "dents", "creme", "lumiere"].map((k) => [k, gl.getUniformLocation(prog, k)]));
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const tampon = (nom, donnees, usage) => { const b = gl.createBuffer(), i = gl.getAttribLocation(prog, nom); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, donnees, usage); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 2, gl.FLOAT, false, 0, 0); return b; };

  let L = 0, H = 0, nx = 0, ny = 0, cx = 1, cy = 1, D = null, T = null, tG, tI, nb = 0, qualite = Math.min(devicePixelRatio || 1, (navigator.hardwareConcurrency || 4) < 6 || (navigator.deviceMemory || 4) < 4 ? 1.1 : 1.75), cadence = 1;
  const lum = [.3, .3], vise = [.3, .3];

  function mesurer() {
    const l = toile.clientWidth, h = toile.clientHeight;
    if (!l || !h) return false;
    if (l !== L || h !== H) {
      L = l; H = h; nx = Math.ceil(l / 10) + 1; ny = Math.ceil(h / 10) + 1; cx = l / (nx - 1); cy = h / (ny - 1);
      const P = new Float32Array(nx * ny * 2); D = new Float32Array(nx * ny * 2); T = new Float32Array(nx * ny * 2);
      for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++) { P[k++] = i * cx; P[k++] = j * cy; }
      const X = new Uint32Array((nx - 1) * (ny - 1) * 6); let k = 0;
      for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; X[k++] = a; X[k++] = a + 1; X[k++] = a + nx; X[k++] = a + 1; X[k++] = a + nx + 1; X[k++] = a + nx; }
      nb = X.length;
      tampon("place", P, gl.STATIC_DRAW); tG = tampon("glisse", D, gl.DYNAMIC_DRAW);
      tI ??= gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, tI); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, X, gl.STATIC_DRAW);
    }
    const w = Math.round(L * qualite), v = Math.round(H * qualite);
    if (toile.width !== w || toile.height !== v) { toile.width = w; toile.height = v; }
    return true;
  }

  /** Déplace la matière autour de (x, y), comme une pointe traînée dans la crème. */
  function pousser(x, y, dx, dy, r = 46) {
    if (!D) return;
    const n = Math.min(12, Math.ceil(Math.hypot(dx, dy) / (r * .45)));
    for (let e = 0; e < n; e++) {
      const vx = dx / n, vy = dy / n, X = x - dx + vx * (e + 1), Y = y - dy + vy * (e + 1), R = r * 2.4;
      const i0 = Math.max(0, Math.floor((X - R) / cx)), i1 = Math.min(nx - 1, Math.ceil((X + R) / cx)), j0 = Math.max(0, Math.floor((Y - R) / cy)), j1 = Math.min(ny - 1, Math.ceil((Y + R) / cy));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const px = i * cx, py = j * cy, w = Math.exp(-((px - X) ** 2 + (py - Y) ** 2) / (r * r)), k = (j * nx + i) * 2, ax = vx * w, ay = vy * w;
        const fx = Math.min(nx - 1.001, Math.max(0, (px - ax) / cx)), fy = Math.min(ny - 1.001, Math.max(0, (py - ay) / cy)), a = fx | 0, b = fy | 0, u = fx - a, v = fy - b, q = (b * nx + a) * 2;
        for (const c of [0, 1]) T[k + c] = (c ? ay : ax) + (D[q + c] * (1 - u) + D[q + 2 + c] * u) * (1 - v) + (D[q + nx * 2 + c] * (1 - u) + D[q + nx * 2 + 2 + c] * u) * v;
      }
      for (let j = j0; j <= j1; j++) for (let k = (j * nx + i0) * 2, f = (j * nx + i1) * 2 + 1; k <= f; k++) D[k] = T[k];
    }
  }
  /** Une onde ronde, quand un pot se pose. */
  function poser(x, y, r, force = 26) {
    if (!D) return;
    for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k += 2) {
      const a = i * cx - x, b = j * cy - y, d = Math.hypot(a, b) || 1, w = force * Math.exp(-(((d - r) / (r * .55)) ** 2));
      D[k] += a / d * w; D[k + 1] += b / d * w;
    }
  }

  let temps = Math.random() * 40, vus = 0, dernier = 0, moyenne = .016, avant = 0, essais = 0, suite = 40, regle = false;
  function dessiner(dt, { peigne = 1, verse = 1, coule = 0 } = {}) {
    if (!mesurer()) return;
    // Trop lent sur ce téléphone : on allège l'image, puis on la redessine moins souvent. Les desserts, eux, bougent toujours.
    const t = performance.now(), ecart = (t - dernier) / 1000; dernier = t; vus++;
    if (ecart < .25) moyenne += (ecart - moyenne) * .05;
    if (!regle && vus > suite && moyenne > .026) {
      // Un téléphone en économie d'énergie plafonne à 30 images par seconde : inutile alors d'abîmer l'image.
      if (essais === 2 && Math.abs(moyenne - 1 / 30) < .003 && Math.abs(moyenne - avant) < .002) { qualite /= .6; regle = true; }
      else { if (!essais++) avant = moyenne; if (qualite > .6) qualite *= .78; else if (cadence < 4) cadence++; else regle = true; suite = vus + 40; }
    }
    temps += Math.min(dt, .05);
    const oubli = Math.exp(-Math.min(dt, .05) / 5.5);
    // La matière revient doucement, et ses plis s'adoucissent.
    const r = nx * 2;
    for (let k = r; k < D.length - r; k++) D[k] = (D[k] * .9 + (D[k - 2] + D[k + 2] + D[k - r] + D[k + r]) * .025) * oubli;
    if (vus % cadence) return;
    for (const i of [0, 1]) lum[i] += (vise[i] - lum[i]) * .05;
    gl.viewport(0, 0, toile.width, toile.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindBuffer(gl.ARRAY_BUFFER, tG); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D);
    gl.uniform2f(U.taille, L, H); gl.uniform1f(U.bas, H - coulure); gl.uniform1f(U.temps, temps);
    gl.uniform1f(U.peigne, peigne); gl.uniform1f(U.verse, verse); gl.uniform1f(U.coule, coulure ? Math.max(.001, coule) : 0);
    const petit = L < 700; gl.uniform1f(U.pas, (petit ? 70 : 100) * serre); gl.uniform1f(U.dents, (petit ? 84 : 138) * serre);
    gl.uniform1f(U.creme, petit ? cremePetit : creme); gl.uniform2f(U.lumiere, ...lum);
    gl.drawElements(gl.TRIANGLES, nb, gl.UNSIGNED_INT, 0);
  }
  return { dessiner, pousser, poser, eclairer: (x, y) => { vise[0] = x; vise[1] = y; }, qualite: () => qualite };
}
