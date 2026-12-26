/* 127IL : l'image du live, et tout ce qu'il y a derrière.
   L'écran d'accueil est l'image elle-même, faite de blocs comme une vidéo compressée : plus il y a de débit, plus elle
   est fine. La souris apporte le débit. En défilant, on recule : la régie, les deux sorties, le chat, puis le public.
   Quand Tom est en direct, la vraie vidéo remplace l'image partout, et le chat s'affiche à côté. */
const $ = (i) => document.getElementById(i), toile = $('image'), live = $('live'), PI = Math.PI;
const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mel = (a, b, u) => a + (b - a) * u, doux = (u) => { u = borne(u); return u * u * (3 - 2 * u); };

/* ---------- Le logo, lu une fois : on demande ensuite « combien d'encre dans ce carré ? » ---------- */
const N = 1024, svg = document.querySelector('.marque svg'), VB = svg.viewBox.baseVal, somme = new Float64Array((N + 1) * (N + 1));
{
  const c = document.createElement('canvas'), q = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = N;
  q.scale(N / VB.width, N / VB.height); q.translate(-VB.x, -VB.y); q.fill(new Path2D(svg.querySelector('path').getAttribute('d')), 'evenodd');
  const d = q.getImageData(0, 0, N, N).data;
  for (let y = 0; y < N; y++) { let l = 0; for (let x = 0; x < N; x++) { l += d[(y * N + x) * 4 + 3] / 255; somme[(y + 1) * (N + 1) + x + 1] = somme[y * (N + 1) + x + 1] + l; } }
}
const encre = (x0, y0, x1, y1) => { // part d'encre du carré, en coordonnées du logo (0 à 1)
  const a = borne(Math.round(x0 * N), 0, N), b = borne(Math.round(y0 * N), 0, N), c = borne(Math.round(x1 * N), 0, N), d = borne(Math.round(y1 * N), 0, N);
  const c1 = Math.min(N, Math.max(c, a + 1)), d1 = Math.min(N, Math.max(d, b + 1)); if (c1 <= a || d1 <= b || x1 <= 0 || y1 <= 0) return 0;
  const dedans = (Math.min(1, x1) - Math.max(0, x0)) * (Math.min(1, y1) - Math.max(0, y0)) / ((x1 - x0) * (y1 - y0)); // le carré peut dépasser du logo
  return (somme[d1 * (N + 1) + c1] - somme[b * (N + 1) + c1] - somme[d1 * (N + 1) + a] + somme[b * (N + 1) + a]) / ((c1 - a) * (d1 - b)) * dedans;
};

/* ---------- L'image en blocs ---------- */
const hexa = (h) => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map((x) => x + x).join(''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
const nuance = (a, b, u) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * u)).join(',')})`;
let palettes = null, cle = '';
const teinter = (T) => { const k = T.fond + T.encre; if (k === cle) return; cle = k; const f = hexa(T.fond), b = hexa(T.bloc), e = hexa(T.encre), v = hexa(T.touche), n = [12, 12, 14];
  const gamme = (p, q, r) => Array.from({ length: 12 }, (_, i) => (i < 3 ? nuance(p, q, i / 2) : nuance(i < 4 ? q : p, r, (i - 2) / 9)));
  palettes = [gamme(f, b, e), gamme(v, hexa('#ffa3b3'), n)]; };
/* cadre : { x, y, l, h } en pixels ; vue : { x, y, c } la place du logo ; fin : finesse de base ; foyer : là où le débit est fort */
function blocs(c, k, vue, fin, foyer, t, gamme, d) {
  const B = k.h / 4.5, nx = Math.ceil(k.l / B / 2 + .001), x0 = k.x + k.l / 2 - nx * B, tas = Array.from({ length: 12 }, () => []), X1 = k.x + k.l, Y1 = k.y + k.h, R = foyer ? foyer.r * foyer.r : 1;
  const r = (v) => Math.round(v * d + 1e-3) / d;
  const bloc = (x, y, b, n) => {
    if (x >= X1 || x + b <= k.x || y >= Y1) return;
    const u0 = (x - vue.x) / vue.c + .5, w0 = (y - vue.y) / vue.c + .5, p = encre(u0, w0, u0 + b / vue.c, w0 + b / vue.c), mi = x + b / 2, mj = y + b / 2;
    let f = fin; if (foyer) { const q = ((mi - foyer.x) ** 2 + (mj - foyer.y) ** 2) / R; f += foyer.f * Math.exp(-q); }
    const melange = p > .015 && p < .985;
    if (n < 7 && b > 2.4 && (melange ? n < f - ((n * 7 + Math.round(x * 3 + y * 5)) % 5) * .11 : n < 1)) { const m = b / 2; bloc(x, y, m, n + 1); bloc(x + m, y, m, n + 1); bloc(x, y + m, m, n + 1); bloc(x + m, y + m, m, n + 1); return; }
    // Le fond respire : trois tons voisins qui glissent, comme un aplat compressé
    const g = p > .015 ? 2 + Math.round(Math.min(1, p) * 9) : Math.floor(borne(1.5 + 1.2 * Math.sin(mi / k.h * 3.1 + t * .5) * Math.cos(mj / k.h * 4.3 - t * .37) + .5 * Math.sin(mi / k.h * 9 - t * .3), 0, 2.9));
    tas[g].push(Math.max(k.x, x), Math.max(k.y, y), Math.min(X1, x + b), Math.min(Y1, y + b));
  };
  for (let i = 0; i < nx * 2; i++) for (let j = 0; j < 5; j++) bloc(x0 + i * B, k.y + j * B, B, 0);
  tas.forEach((l, i) => { if (!l.length) return; c.fillStyle = gamme[i]; c.beginPath(); for (let j = 0; j < l.length; j += 4) { const a = r(l[j]), b = r(l[j + 1]); c.rect(a, b, r(l[j + 2]) - a, r(l[j + 3]) - b); } c.fill(); });
}
/* Les quatre plans. dec : décalage de l'image pour laisser la place au texte. */
const OEIL = [.735, .415]; // l'œil du renard dans le logo
function plan(n, c, k, fin, foyer, t, d, dec = [0, 0], ech = 1) {
  const [P, V] = palettes, cx = k.x + k.l * (.5 + dec[0]), cy = k.y + k.h * (.5 + dec[1]), a = Math.sin(t * .4), b = Math.cos(t * .31), sur = (x, y, l, h) => ({ x: k.x + k.l * x, y: k.y + k.h * y, l: k.l * l, h: k.h * h });
  if (n === 0) blocs(c, k, { x: cx + a * k.h * .02, y: cy + b * k.h * .015, c: k.h * ech * (.8 + .03 * Math.sin(t * .5)) }, fin, foyer, t, P, d);
  else if (n === 1) { const z = k.h * ech * (2.1 + .12 * a); blocs(c, k, { x: cx - (OEIL[0] - .5) * z + b * k.h * .03, y: cy - (OEIL[1] - .5) * z, c: z }, fin, foyer, t, V, d); }
  else if (n === 2) {
    const z = k.h * 1.5; blocs(c, k, { x: cx + k.l * .06 + t * 4 % 1, y: cy + z * .1 + a * k.h * .02, c: z }, fin, foyer, t, P, d);
    const p = sur(.655, .56, .31, .37); c.save(); c.beginPath(); c.roundRect(p.x, p.y, p.l, p.h, k.h * .025); c.clip(); blocs(c, p, { x: p.x + p.l / 2, y: p.y + p.h / 2 + b * p.h * .02, c: p.h * .8 }, fin - 1, foyer, t, V, d); c.restore();
  } else {
    const g = sur(0, 0, .5, 1), r = sur(.5, 0, .5, 1), z = k.h * 1.25;
    c.save(); c.beginPath(); c.rect(g.x, g.y, g.l, g.h); c.clip(); blocs(c, g, { x: g.x + g.l / 2 + z * .26, y: cy + a * k.h * .02, c: z }, fin, foyer, t, V, d); c.restore();
    c.save(); c.beginPath(); c.rect(r.x, r.y, r.l, r.h); c.clip(); blocs(c, r, { x: r.x + r.l / 2 - (OEIL[0] - .5) * z * 1.1, y: cy - (OEIL[1] - .5) * z + b * k.h * .02, c: z * 1.1 }, fin, foyer, t, P, d); c.restore();
  }
}

/* ---------- Ce qui passe à l'antenne ---------- */
let antenne = 0, coupes = [[-99, 0]], prochain = 6, main = -99, T0 = 0, video = null, prete = false;
const boutons = [...document.querySelectorAll('.plans button')];
const couper = (n) => { if (n === antenne) return; antenne = n; coupes.push([T0, n]); if (coupes.length > 12) coupes.shift(); boutons.forEach((b, i) => b.setAttribute('aria-pressed', i === n)); s?.repeindre(); };
boutons.forEach((b, i) => { b.setAttribute('aria-pressed', i === 0); b.addEventListener('click', () => { main = T0; couper(i); }); });
const vuA = (t) => { let p = coupes[0]; for (const c of coupes) if (c[0] <= t) p = c; return p; }; // le plan affiché à un instant donné : le public le reçoit un peu après
const vignettes = Array.from({ length: 4 }, () => { const c = document.createElement('canvas'); c.width = 288; c.height = 162; return c; });
let dernierV = -1;
const vigneter = (t) => { if (t - dernierV < .09 && t >= dernierV) return; dernierV = t; vignettes.forEach((v, i) => plan(i, v.getContext('2d'), { x: 0, y: 0, l: 288, h: 162 }, 4.4, null, t, 1)); };

/* ---------- Le monde, en unités : l'antenne fait 16 × 9, au centre ---------- */
const TW = { x: 24, y: -14.6, l: 14, h: 7.9 }, PG = { x: 24, y: 6.2, l: 14, h: 7.9 }, REG = { x: -9.3, y: -5.8, l: 18.6, h: 15.2 }, FIL = { x: -9.3, y: 11.6, l: 18.6, h: 12.4 };
const ECRANS = []; for (const [o, y0] of [[TW, -25.6], [PG, 1.4]]) for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) ECRANS.push({ o, x: 46.5 + i * 7.6 + (j % 2) * 1.7, y: y0 + j * 5, l: 6.2, h: 3.49, r: .5 + i * .13 + j * .05 + (o === PG ? .06 : 0) });
const TOI = ECRANS[20 + 5 + 2];
// Ce qu'on doit voir à chaque étape
const VUES = [null, { x: -8.6, y: -5.1, l: 17.2, h: 14.6 }, { x: -10, y: -15.4, l: 49, h: 32.4 }, { x: -10, y: -15.4, l: 49, h: 40 }, { x: -10, y: -26, l: 88, h: 51.6 }];
const souris = { x: -1, y: -1, l: 0 }, foyer = { x: 0, y: 0 };
let vPos = 0, vVue = 0, toi = 0, veutToi = false, bulles = [], lignes = [], prochaineBulle = 0;
const pos = deroule(live, (d) => { vPos = d.v; s?.repeindre(); });
addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; souris.x = e.clientX; souris.y = e.clientY; souris.l = T0; });
addEventListener('pointerdown', (e) => { souris.x = e.clientX; souris.y = e.clientY; souris.l = T0; });
for (const [ev, v] of [['pointerenter', true], ['focus', true], ['pointerleave', false], ['blur', false]]) $('toi').addEventListener(ev, () => { veutToi = v; });

function lieu(L, H, v) { // où est l'antenne à l'écran, et combien de pixels vaut une unité
  const large = L >= 1000, ici = (k) => {
    if (k === 0) return null; const w = VUES[k], z = large ? { x: Math.max(16, L * .032) + 480 + 36, y: 78, x1: L - 40, y1: H - 40 } : { x: 18, y: 74, x1: L - 18, y1: H - 60 - Math.min(H * .46, 300) - 18 };
    const e = Math.min((z.x1 - z.x) / w.l, (z.y1 - z.y) / w.h); return { e, x: (z.x + z.x1) / 2 - (w.x + w.l / 2) * e, y: (z.y + z.y1) / 2 - (w.y + w.h / 2) * e };
  };
  // Étape 0 : l'image remplit tout ; en direct, la vraie vidéo garde son format et laisse la place au chat
  const zone = prete ? (large ? { x: 12, y: 70, l: L - 376, h: H - 82 } : { x: 0, y: 66, l: L, h: L * .5625 }) : { x: 0, y: 0, l: L, h: H };
  let l0 = zone.l, h0 = zone.h; if (prete) { l0 = Math.min(zone.l, zone.h * 16 / 9); h0 = l0 * 9 / 16; }
  const dep = { x: zone.x + zone.l / 2, y: zone.y + (large ? zone.h / 2 : h0 / 2), l: l0, h: h0 };
  const un = ici(1); if (v < 1) { const u = doux(v), ex = (a, b) => a * (b / a) ** u, l = ex(dep.l, 16 * un.e); return { x: mel(dep.x, un.x, u), y: mel(dep.y, un.y, u), e: l / 16, l, h: ex(dep.h, 9 * un.e), u }; }
  const k = Math.min(3, Math.floor(v)), a = ici(k), b = ici(k + 1), u = doux(v - k), e = a.e * (b.e / a.e) ** u; return { x: mel(a.x, b.x, u), y: mel(a.y, b.y, u), e, l: 16 * e, h: 9 * e, u: 1 };
}

var s = scene(toile, (c, L, H, t, dt, T) => {
  T0 = t; teinter(T); const d = Math.min(devicePixelRatio || 1, 2);
  vVue += (vPos - vVue) * (dt ? 1 - .0008 ** dt : 1); if (Math.abs(vVue - vPos) < .001) vVue = vPos;
  const v = vVue, p = lieu(L, H, v), O = crayon(c, T), X = (x) => p.x + x * p.e, Y = (y) => p.y + y * p.e, large = L >= 1000, arr = Math.min(12, p.e * .6), an = { x: p.x - p.l / 2, y: p.y - p.h / 2, l: p.l, h: p.h };
  if (t > prochain && t - main > 9) { const l = v < .5 ? [0, 1] : [0, 1, 2, 3]; couper(l[(l.indexOf(antenne) + 1) % l.length]); prochain = t + (v < .5 ? 6.5 : 4.2); }
  if (v < .4 && antenne > 1 && t - main > 1) couper(0);
  if (v > .05) vigneter(t);
  const image = (x, y, l, h, retard = 0, r = 0) => { c.save(); if (r) { c.beginPath(); c.roundRect(x, y, l, h, r); c.clip(); } c.drawImage(prete ? video : vignettes[vuA(t - retard)[1]], x, y, l, h); c.restore(); };
  const montre = (a, b) => doux((v - a) / (b - a));

  /* Le public */
  const pub = montre(3.05, 3.7);
  if (pub > 0) {
    toi += ((veutToi || (v > 3.9 && !large) ? 1 : 0) - toi) * (dt ? 1 - .002 ** dt : 1);
    c.globalAlpha = pub * .55; for (const E of ECRANS) { const a = [E.o.x + E.o.l, E.o.y + E.o.h / 2], b = [E.x, E.y + E.h / 2]; if (E.x > 49 && E !== TOI) continue; fil(c, X, Y, a, b, T.encre, 1.5); } c.globalAlpha = 1;
    for (const E of ECRANS) {
      const x = X(E.x), y = Y(E.y), l = E.l * p.e, h = E.h * p.e, r = Math.min(8, h * .16), a = doux(pub * 1.6 - E.r * .5), moi = E === TOI; if (a <= 0) continue; c.globalAlpha = a;
      if (moi) { c.fillStyle = T.fond; c.beginPath(); c.roundRect(x, y, l, h, r); c.fill(); if (toi > .02) { c.globalAlpha = a * toi; image(x, y, l, h, 1.1, r); c.globalAlpha = a; } c.strokeStyle = T.encre; c.lineWidth = 2.5; c.setLineDash(toi > .5 ? [] : [6, 5]); c.beginPath(); c.roundRect(x, y, l, h, r); c.stroke(); c.setLineDash([]); }
      else { image(x, y, l, h, E.r, r); c.strokeStyle = T.encre; c.lineWidth = Math.max(1.5, p.e * .16); c.beginPath(); c.roundRect(x, y, l, h, r); c.stroke(); }
    }
    c.globalAlpha = pub; const x = X(TOI.x + TOI.l / 2), y = Y(TOI.y + TOI.h / 2), saut = Math.sin(t * 3) * 2 * (1 - toi); if (toi < .98) { c.globalAlpha = pub * (1 - toi); O.mot('Toi', x, y + saut, Math.max(14, p.e * 1.7), true, 'center'); }
    c.globalAlpha = 1;
  }

  /* Les deux sorties */
  const sor = montre(1.15, 1.75);
  if (sor > 0) {
    c.globalAlpha = sor; const dep = [REG.x + REG.l, 1.8];
    for (const [i, E] of [TW, PG].entries()) {
      const arrive = [E.x, E.y + E.h / 2]; fil(c, X, Y, dep, arrive, T.encre, 2.5, sor);
      c.fillStyle = T.touche; c.strokeStyle = T.encre; c.lineWidth = 2; const q = borne(p.e * .55, 5, 13);
      if (v < 3.4) for (let k = 0; k < 4; k++) { const u = (t * .42 + k / 4 + i * .11) % 1; if (u > sor) continue; const [x, y] = courbe(dep, arrive, u); c.beginPath(); c.rect(X(x) - q / 2, Y(y) - q / 2, q, q); c.fill(); c.stroke(); }
      image(X(E.x), Y(E.y), E.l * p.e, E.h * p.e, .28 + i * .05, arr); O.carte(X(E.x), Y(E.y), E.l * p.e, E.h * p.e, null, arr);
      if (p.e > 6) O.mot(i ? 'Cette page' : 'Twitch', X(E.x + E.l / 2), Y(E.y + E.h) + Math.max(16, p.e * 1.5), borne(p.e * 1.5, 16, 22), true, 'center');
    }
    c.globalAlpha = sor; c.setLineDash([7, 6]); c.strokeStyle = T.trait; c.lineWidth = 2; c.beginPath(); c.roundRect(X(REG.x), Y(REG.y), REG.l * p.e, REG.h * p.e, 12); c.stroke(); c.setLineDash([]);
    c.globalAlpha = 1;
  }

  /* Le chat : les messages remontent des deux sorties vers un seul fil */
  const cha = montre(2.2, 2.8) * (1 - montre(3.1, 3.5));
  if (v > 2.2 && dt && t > prochaineBulle) { prochaineBulle = t + .55 + Math.random() * .5; bulles.push({ n: Math.random() < .55 ? 0 : 1, d: t, l: 3.4 + Math.random() * 6.2 }); }
  if (cha > 0) {
    c.globalAlpha = cha; O.carte(X(FIL.x), Y(FIL.y), FIL.l * p.e, FIL.h * p.e, T.papier, 12);
    c.save(); c.beginPath(); c.roundRect(X(FIL.x), Y(FIL.y), FIL.l * p.e, FIL.h * p.e, 12); c.clip();
    for (let i = 0; i < lignes.length; i++) { const m = lignes[i], y = FIL.y + FIL.h - 2.2 - m.y * 2.1; message(c, X(FIL.x + 1), Y(y), p.e, m, T, 1); } c.restore();
    for (const b of bulles) { const E = b.n ? PG : TW, u = doux((t - b.d) / 1.5), a = [E.x, E.y + E.h * (b.n ? .8 : .8)], [x, y] = courbe(a, [FIL.x + FIL.l, FIL.y + FIL.h - 2], u); message(c, X(x) - (b.l + 2) * p.e / 2, Y(y) - .7 * p.e, p.e, b, T, Math.sin(borne(u * 1.02) * PI) ** .4); }
    c.globalAlpha = 1;
  }
  bulles = bulles.filter((b) => { if (t - b.d < 1.5) return true; for (const m of lignes) m.vise++; lignes.push({ ...b, y: -1, vise: 0 }); return false; });
  for (const m of lignes) m.y += (m.vise - m.y) * (dt ? 1 - .0004 ** dt : 1); lignes = lignes.filter((m) => m.y < 6.5);

  /* Les sources de la régie */
  const src = montre(.35, .9);
  if (src > 0) for (let i = 0; i < 4; i++) {
    const l = 3.73, x = X(-8 + i * 4.09), y = Y(5.7 + (1 - src) * 2), w = l * p.e, h = l * .5625 * p.e, r = Math.min(8, h * .14); c.globalAlpha = src; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); c.drawImage(vignettes[i], x, y, w, h); c.restore();
    const on = i === antenne && !prete; if (on) { c.strokeStyle = T.touche; c.lineWidth = Math.max(4, p.e * .28); c.beginPath(); c.roundRect(x - 3, y - 3, w + 6, h + 6, r + 3); c.stroke(); } c.strokeStyle = T.encre; c.lineWidth = Math.max(1.5, Math.min(2.5, p.e * .1)); c.beginPath(); c.roundRect(x, y, w, h, r); c.stroke(); c.globalAlpha = 1;
  }

  /* L'antenne : l'image elle-même */
  const r = prete && large ? 12 : arr * doux(p.u * 3); c.save(); if (r > .5) { c.beginPath(); c.roundRect(an.x, an.y, an.l, an.h, r); c.clip(); }
  if (prete) { c.fillStyle = '#000'; c.fillRect(an.x, an.y, an.l, an.h); c.drawImage(video, an.x, an.y, an.l, an.h); }
  else {
    const auto = t - souris.l > 3 || souris.x < 0, dx = v < 1 ? (large ? .17 : 0) * (1 - p.u) : 0, dy = v < 1 && !large ? -.17 * (1 - p.u) : 0, ech = large ? 1 : mel(borne(L / (H * 1.02), .3, .8), 1, p.u), cible = auto ? { x: an.x + an.l * (.5 + dx) + Math.sin(t * .9) * an.h * .3 * ech, y: an.y + an.h * (.5 + dy) + Math.sin(t * 1.27 + 1) * an.h * .26 * ech } : souris;
    const q = dt ? 1 - .002 ** dt : 1; foyer.x += (cible.x - foyer.x) * q; foyer.y += (cible.y - foyer.y) * q; foyer.r = an.h * .34 * Math.max(.5, ech); foyer.f = 3.6;
    const age = t - vuA(t)[0], fin = Math.min(mel(2.75, 4, p.u), .4 + age * 2.4) + (dt ? 0 : 1.2);
    c.beginPath(); c.rect(an.x, an.y, an.l, an.h); c.clip(); plan(antenne, c, an, fin, foyer, t, d, [dx, dy], ech);
  }
  c.restore(); if (v > .02 || prete) { c.strokeStyle = T.encre; c.lineWidth = Math.max(1.5, 2.5 * Math.min(1, prete ? 1 : v * 8)); c.beginPath(); c.roundRect(an.x, an.y, an.l, an.h, r); c.stroke(); }
});
/* Un fil part droit, tourne, arrive droit */
function courbe(a, b, u) { const m = (a[0] + b[0]) / 2, w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * m + 3 * w * u * u * m + u * u * u * b[0], w * w * w * a[1] + 3 * w * w * u * a[1] + 3 * w * u * u * b[1] + u * u * u * b[1]]; }
function fil(c, X, Y, a, b, teinte, ep) { const m = (a[0] + b[0]) / 2; c.strokeStyle = teinte; c.lineWidth = ep; c.beginPath(); c.moveTo(X(a[0]), Y(a[1])); c.bezierCurveTo(X(m), Y(a[1]), X(m), Y(b[1]), X(b[0]), Y(b[1])); c.stroke(); }
function message(c, x, y, e, m, T, al) { const g = c.globalAlpha; c.globalAlpha = g * al; c.fillStyle = m.n ? T.papier : T.touche; c.strokeStyle = T.encre; c.lineWidth = 2; c.beginPath(); c.roundRect(x, y, (m.l + 2) * e, 1.5 * e, .5 * e); c.fill(); c.stroke(); c.fillStyle = m.n ? T.encre : '#000'; c.beginPath(); c.arc(x + .8 * e, y + .75 * e, .3 * e, 0, 7); c.fill(); c.beginPath(); c.roundRect(x + 1.5 * e, y + .58 * e, (m.l - .2) * e, .34 * e, .17 * e); c.fill(); c.globalAlpha = g; }

/* Cliquer une source sur la scène la met à l'antenne, comme le bouton */
live.addEventListener('click', (e) => { if (vVue < .7 || vVue > 1.4 || prete || e.target.closest('button,a')) return; const r = toile.getBoundingClientRect(), p = lieu(s.l, s.h, vVue), x = (e.clientX - r.left - p.x) / p.e, y = (e.clientY - r.top - p.y) / p.e, i = Math.floor((x + 8) / 4.09); if (y > 5.5 && y < 8 && i >= 0 && i < 4) { main = T0; couper(i); } });

/* ---------- Le vrai direct ---------- */
const BASE = 'https://live.tom-bigot.fr'; let enDirect = '', hls = null, fil_ = null, essais = 0;
const son = $('son'), chat = $('chat');
son.addEventListener('click', () => { if (!video) return; video.muted = !video.muted; son.textContent = video.muted ? 'Activer le son' : 'Couper le son'; });
$('plein').addEventListener('click', () => { video?.requestFullscreen ? video.requestFullscreen() : video?.webkitEnterFullscreen?.(); });
async function ouvrir(url) {
  video = document.createElement('video'); video.id = 'video'; video.muted = true; video.playsInline = true; video.crossOrigin = 'anonymous'; video.setAttribute('aria-label', 'Direct de 127IL'); document.querySelector('.plateau').append(video);
  video.addEventListener('playing', () => { prete = true; live.classList.add('antenne'); s.repeindre(); });
  if (video.canPlayType('application/vnd.apple.mpegurl')) video.src = url;
  else { if (!window.Hls) await new Promise((ok, ko) => { const x = document.createElement('script'); x.src = 'hls.min.js'; x.onload = ok; x.onerror = ko; document.head.append(x); });
    hls = new Hls({ lowLatencyMode: true }); hls.on(Hls.Events.ERROR, (e, d) => { if (d.fatal) fermer(); }); hls.loadSource(url); hls.attachMedia(video); }
  video.play().catch(() => {}); parler();
}
function fermer() { prete = false; enDirect = ''; live.classList.remove('antenne'); hls?.destroy(); hls = null; video?.remove(); video = null; fil_?.close(); fil_ = null; son.textContent = 'Activer le son'; $('etat').textContent = 'Pas de direct en ce moment'; }
/* Le chat du lecteur de Tom, en lecture : les messages sont posés comme du texte, jamais comme du code */
const clair = (m) => new DOMParser().parseFromString(String(m), 'text/html').documentElement.textContent;
function poser(m) {
  if (!m?.content || (m.created_at && Date.now() - new Date(m.created_at).getTime() > 6 * 36e5)) return; chat.querySelector('.vide')?.remove();
  const bas = chat.scrollHeight - chat.clientHeight - chat.scrollTop < 60, li = document.createElement('li'), b = document.createElement('b'); li.dataset.id = m.id; b.textContent = clair(m.username) + ' '; li.append(b, clair(m.content)); chat.append(li); while (chat.children.length > 60) chat.firstChild.remove(); if (bas) chat.scrollTop = 1e6;
}
function parler() {
  try { fil_ = new WebSocket(BASE.replace('https', 'wss') + '/chat-ws'); } catch { return; }
  const w = fil_, vide = () => { chat.innerHTML = '<li class="vide">Le chat est ouvert. Les messages arrivent ici.</li>'; };
  w.onmessage = (e) => { let o; try { o = JSON.parse(e.data); } catch { return; } if (o.type === 'init') { essais = 0; vide(); (o.messages || []).forEach(poser); } else if (o.type === 'message') poser(o.data); else if (o.type === 'delete') chat.querySelector(`[data-id="${CSS.escape(String(o.id))}"]`)?.remove(); else if (o.type === 'clear') vide(); };
  w.onclose = () => { if (enDirect && fil_ === w) setTimeout(() => { if (enDirect) parler(); }, Math.min(30000, 2000 * 2 ** essais++)); };
}
async function verifier() {
  let url = ''; for (const n of ['127il', 'tom']) { try { const u = `${BASE}/live/${n}/index.m3u8`, r = await fetch(u, { cache: 'no-store' }); if (r.ok) { url = u; break; } } catch { /* lecteur injoignable : pas de direct */ } }
  if (url !== enDirect) { if (enDirect) fermer(); enDirect = url; if (url) await ouvrir(url).catch(fermer); }
  $('etat').textContent = enDirect ? 'En direct maintenant' : 'Pas de direct en ce moment';
}
verifier(); setInterval(() => { if (!document.hidden) verifier(); }, 45000);
