/* Thèmes de saison et de fête des sites Seeworld, repris de lestourangeaux.fr :
   même calendrier, mêmes dessins, mêmes animations. Chaque site dit seulement où les poser :

   window.SAISONS = { scene: '.hero', accroche: ['.btn'], chapeau: [['.avatar', 0.5, 0.1, 0.9]], neige: ['.carte'], deco: 12 }

   scene    : le premier écran (neige, feux d'artifice, lucioles, dessins sur les bords)
   accroche : éléments où pendent boules, étoiles, araignées
   chapeau  : [sélecteur, x, y, taille, angle] en part de l'élément ; le chapeau change avec la fête
   neige    : éléments qui portent une couche de neige sur le dessus (Noël, hiver)
   deco     : nombre de dessins sur les bords (0 : aucun)
   densite  : quantité de neige (1 : comme sur lestourangeaux.fr)
   Aperçu : ?apercu=halloween dans l'adresse. */
(function () {
  'use strict';
  const root = document.documentElement;
  const NOMS = { printemps: 'Printemps', ete: 'Été', automne: 'Automne', hiver: 'Hiver', 'nouvel-an': 'Nouvel an', paques: 'Pâques', muguet: '1er mai', 'fete-des-meres': 'Fête des mères', 'solstice-ete': 'Solstice d’été', 'fete-des-peres': 'Fête des pères', '14-juillet': '14 juillet', patrimoine: 'Journées du patrimoine', halloween: 'Halloween', 'solstice-hiver': 'Solstice d’hiver', noel: 'Noël' };
  const SAISON = ['printemps', 'ete', 'automne', 'hiver'];
  var day = 864e5;
  function at(y, m, dd) { return new Date(y, m - 1, dd); }
  function paques(y) { // algorithme de Meeus
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, e = Math.floor(b / 4), f = b % 4, g = Math.floor((b + 8) / 25),
      h = Math.floor((b - g + 1) / 3), i = (19 * a + b - e - h + 15) % 30, k = Math.floor(c / 4), l = c % 4,
      m = (32 + 2 * f + 2 * k - i - l) % 7, n = Math.floor((a + 11 * i + 22 * m) / 451),
      mo = Math.floor((i + m - 7 * n + 114) / 31), da = ((i + m - 7 * n + 114) % 31) + 1;
    return at(y, mo, da);
  }
  function dimanche(y, m, rang) { // rang-ième dimanche du mois (rang < 0 : en partant de la fin)
    if (rang > 0) { var p = at(y, m, 1); p = new Date(+p + ((7 - p.getDay()) % 7) * day); return new Date(+p + (rang - 1) * 7 * day); }
    var q = at(y, m + 1, 0); return new Date(+q - q.getDay() * day);
  }
  function entre(t, a, b) { return t >= +a && t < +b + day; }
  function fete(now) {
    var y = now.getFullYear(), t = +at(y, now.getMonth() + 1, now.getDate());
    var meres = dimanche(y, 5, -1), pentecote = new Date(+paques(y) + 49 * day);
    if (+meres === +pentecote) meres = dimanche(y, 6, 1);
    var peres = dimanche(y, 6, 3), pq = paques(y), samPat = new Date(+dimanche(y, 9, 3) - day);
    var regles = [
      ['nouvel-an', at(y, 1, 1), at(y, 1, 2)], ['nouvel-an', at(y, 12, 29), at(y, 12, 31)],
      ['paques', new Date(+pq - 6 * day), new Date(+pq + day)], ['muguet', at(y, 4, 28), at(y, 5, 1)],
      ['fete-des-meres', new Date(+meres - 6 * day), meres], ['fete-des-peres', peres, peres], ['solstice-ete', at(y, 6, 19), at(y, 6, 22)],
      ['fete-des-peres', new Date(+peres - 6 * day), peres], ['14-juillet', at(y, 7, 10), at(y, 7, 14)],
      ['patrimoine', new Date(+samPat - day), new Date(+samPat + day)], ['halloween', at(y, 10, 25), at(y, 10, 31)],
      ['solstice-hiver', at(y, 12, 20), at(y, 12, 22)], ['noel', at(y, 12, 1), at(y, 12, 28)]
    ];
    for (var r = 0; r < regles.length; r++) if (entre(t, regles[r][1], regles[r][2])) return regles[r][0];
    return null;
  }
  function saison(now) {
    var md = (now.getMonth() + 1) * 100 + now.getDate();
    return md >= 320 && md < 621 ? 'printemps' : md >= 621 && md < 923 ? 'ete' : md >= 923 && md < 1221 ? 'automne' : 'hiver';
  }

  function appliquer() {
    const vu = new URLSearchParams(location.search).get('apercu'), now = new Date();
    let s = saison(now), f = fete(now);
    if (vu && NOMS[vu]) { if (SAISON.includes(vu)) { s = vu; f = null; } else f = vu; }
    root.dataset.saison = s;
    if (f) root.dataset.fete = f; else delete root.dataset.fete;
  }

  const L = 'stroke="var(--deco-line)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  // Trait posé directement sur le fond (tige, rayon) : en sombre il doit rester clair, sinon il disparaît
  const LF = 'stroke="var(--deco-free)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  const C1 = 'var(--deco-1)';
  const C2 = 'var(--deco-2)';

  const spokes = (n, r1, r2, extra = '') => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    return `<line x1="${24 + c * r1}" y1="${24 + s * r1}" x2="${24 + c * r2}" y2="${24 + s * r2}" ${extra}/>`;
  }).join('');
  const starPts = (cx, cy, R, r) => Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r : R;
    return `${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`;
  }).join(' ');

  const MOTIFS = {
    snow: () => {
      let g = '';
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        const px = (d) => [24 + c * d, 24 + s * d];
        const [x1, y1] = px(17), [bx, by] = px(11);
        const n = (d, sign) => { const b2 = a + sign * 0.7; return [bx + Math.cos(b2) * d, by + Math.sin(b2) * d]; };
        const [l1, l2] = n(6, 1), [r1, r2] = n(6, -1);
        g += `<line x1="24" y1="24" x2="${x1}" y2="${y1}"/><line x1="${bx}" y1="${by}" x2="${l1}" y2="${l2}"/><line x1="${bx}" y1="${by}" x2="${r1}" y2="${r2}"/>`;
      }
      return `<g stroke="var(--deco-snow)" stroke-width="2.4" stroke-linecap="round">${g}</g>`;
    },
    star: () => `<polygon points="${starPts(24, 24, 17, 7.5)}" fill="${C1}" ${L}/>`,
    sparkle: () => `<path d="M24 6 C26 18 30 22 42 24 C30 26 26 30 24 42 C22 30 18 26 6 24 C18 22 22 18 24 6Z" fill="${C1}" ${L}/>`,
    // Chauve-souris : ailes en lames dentelées, yeux rouges et crocs
    bat: () => `<path d="M24 20 C22 20 21 21.5 20.6 23 L18.5 17.5 L19 24 C14 21 8 20 2 22.5 C5.5 23.5 7 26 6.5 29.5 C8.5 27.5 11 27.5 12.5 29.5 C13.5 27.5 16 27 17.5 29 C18.5 27.5 20 28 21 30.5 C22 33.5 23 35 24 36 C25 35 26 33.5 27 30.5 C28 28 29.5 27.5 30.5 29 C32 27 34.5 27.5 35.5 29.5 C37 27.5 39.5 27.5 41.5 29.5 C41 26 42.5 23.5 46 22.5 C40 20 34 21 29 24 L29.5 17.5 L27.4 23 C27 21.5 26 20 24 20Z" fill="var(--deco-bat)" ${L}/><circle cx="22.3" cy="24.6" r="1.25" fill="#e0402f"/><circle cx="25.7" cy="24.6" r="1.25" fill="#e0402f"/><path d="M22.6 27.6 L23.2 29.6 L23.8 27.8 M24.2 27.8 L24.8 29.6 L25.4 27.6" fill="#fffdf7" stroke="#fffdf7" stroke-width=".6" stroke-linejoin="round"/>`,
    // Citrouille-lanterne : yeux en pointe froncés, sourire à crocs ; le visage s'éclaire en mode sombre
    pumpkin: () => `<path d="M23 13 C22.5 9 24 6 27.5 4.5 C27 7 26 9.5 26 13" fill="#5b4a2a" ${L}/><path d="M26.5 7 C29 5.5 31.5 6 33 7.5" fill="none" ${LF} stroke-width="1.5"/><ellipse cx="14.5" cy="28.5" rx="10" ry="12.5" fill="${C1}" ${L}/><ellipse cx="33.5" cy="28.5" rx="10" ry="12.5" fill="${C1}" ${L}/><ellipse cx="24" cy="28.5" rx="10" ry="14" fill="${C1}" ${L}/><path d="M13 22.5 L21.5 26.5 L16.5 30.5Z M35 22.5 L26.5 26.5 L31.5 30.5Z M24 29.5 L22.4 32.2 H25.6Z M15 33.5 L18 33.8 L19 36.2 L20.6 34 L23 34.1 L24 36.6 L25 34.1 L27.4 34 L29 36.2 L30 33.8 L33 33.5 C31.5 37.6 28 39.4 24 39.4 C20 39.4 16.5 37.6 15 33.5Z" fill="var(--deco-face)" stroke="var(--deco-line)" stroke-width="1.4" stroke-linejoin="round"/>`,
    leaf: () => `<path d="M24 4 C38 12 40 28 24 44 C8 28 10 12 24 4Z" fill="${C1}" ${L}/><path d="M24 10 V40 M24 20 L31 15 M24 28 L17 23 M24 34 L30 30" fill="none" ${L}/>`,
    leaf2: () => `<path d="M24 4 C38 12 40 28 24 44 C8 28 10 12 24 4Z" fill="${C2}" ${L}/><path d="M24 10 V40 M24 22 L16 17 M24 30 L31 25" fill="none" ${L}/>`,
    petal: () => `<path d="M24 6 C34 14 34 30 24 42 C14 30 14 14 24 6Z" fill="${C2}" ${L}/>`,
    flower: () => `${[0, 72, 144, 216, 288].map((d) => `<ellipse cx="24" cy="13" rx="6" ry="9" fill="${C2}" ${L} transform="rotate(${d} 24 24)"/>`).join('')}<circle cx="24" cy="24" r="5" fill="${C1}" ${L}/>`,
    egg: () => `<path d="M24 5 C34 5 40 22 40 30 C40 39 33 44 24 44 C15 44 8 39 8 30 C8 22 14 5 24 5Z" fill="${C1}" ${L}/><path d="M9 27 L14 23 L19 27 L24 23 L29 27 L34 23 L39 27" fill="none" ${L}/><circle cx="18" cy="35" r="2" fill="${C2}"/><circle cx="30" cy="35" r="2" fill="${C2}"/>`,
    muguet: () => `<path d="M14 44 C14 30 20 16 32 8" fill="none" ${LF}/><path d="M12 44 C4 34 6 22 14 16 C16 26 16 36 12 44Z" fill="${C1}" ${L}/>${[[24, 14], [29, 21], [33, 30]].map(([x, y]) => `<path d="M${x - 4} ${y} C${x - 4} ${y - 6} ${x + 4} ${y - 6} ${x + 4} ${y} L${x + 5} ${y + 3} L${x - 5} ${y + 3}Z" fill="#fffdf7" ${L}/>`).join('')}`,
    heart: () => `<path d="M24 40 C10 30 4 22 8 14 C12 7 20 8 24 15 C28 8 36 7 40 14 C44 22 38 30 24 40Z" fill="${C1}" ${L}/>`,
    sun: () => `<circle cx="24" cy="24" r="9" fill="${C1}" ${L}/><g ${LF}>${spokes(10, 13, 19)}</g>`,
    note: () => `<path d="M18 36 V12 L36 8 V32" fill="none" ${LF}/><ellipse cx="14" cy="36" rx="5" ry="4" fill="${C2}" ${L}/><ellipse cx="32" cy="32" rx="5" ry="4" fill="${C2}" ${L}/>`,
    firework: () => `<g stroke-width="2.4" stroke-linecap="round">${Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      return `<line x1="${24 + c * 7}" y1="${24 + s * 7}" x2="${24 + c * 18}" y2="${24 + s * 18}" stroke="${i % 2 ? C1 : C2}"/><circle cx="${24 + c * 21}" cy="${24 + s * 21}" r="1.6" fill="${i % 2 ? C1 : C2}"/>`;
    }).join('')}</g>`,
    crown: () => `<path d="M6 36 L9 14 L18 25 L24 9 L30 25 L39 14 L42 36Z" fill="${C1}" ${L}/><line x1="6" y1="36" x2="42" y2="36" ${L}/><circle cx="24" cy="9" r="2.5" fill="${C2}" ${L}/>`,
    crepe: () => `<circle cx="24" cy="24" r="17" fill="${C1}" ${L}/><path d="M24 24 m0 -3 a3 3 0 1 1 -3 3 a6 6 0 1 1 6 6 a9 9 0 1 1 -9 -9" fill="none" ${L} stroke-width="1.6"/>`,
    boule: () => `<circle cx="24" cy="24" r="15" fill="#d6d2ca" ${L}/><path d="M12 18 C20 22 28 22 36 18 M12 30 C20 26 28 26 36 30" fill="none" ${L}/>`,
    arch: () => `<path d="M4 38 V22 H44 V38 H38 C38 30 32 27 31 27 C30 27 26 30 26 38 H22 C22 30 18 27 17 27 C16 27 10 30 10 38Z" fill="${C2}" ${L}/><path d="M4 22 L8 17 H40 L44 22" fill="${C1}" ${L}/>`,
    moon: () => `<path d="M30 6 C18 8 12 18 14 28 C16 38 26 44 36 40 C26 38 20 30 21 21 C22 14 26 9 30 6Z" fill="${C1}" ${L}/>`,
    tree: () => `<path d="M24 6 L34 20 H28 L37 31 H29 L39 41 H9 L19 31 H11 L20 20 H14Z" fill="#8cbf86" ${L}/><rect x="21" y="41" width="6" height="5" fill="#9b7653" ${L}/><circle cx="24" cy="6" r="2.5" fill="${C1}" ${L}/><circle cx="19" cy="28" r="1.8" fill="${C1}"/><circle cx="29" cy="36" r="1.8" fill="${C2}"/>`,
    confetti: () => `<rect x="18" y="14" width="8" height="18" rx="1.5" fill="${Math.random() > 0.5 ? C1 : C2}" ${L} transform="rotate(${Math.round(Math.random() * 360)} 22 23)"/>`,
  };

  const ANIM = { snow: 'fall', leaf: 'fall', leaf2: 'fall', petal: 'fall', confetti: 'fall', bat: 'fly', star: 'twinkle', sparkle: 'twinkle', firework: 'burst' };

  const DECO = {
    printemps: ['flower', 'petal', 'petal', 'leaf'],
    ete: ['sun', 'sparkle'],
    automne: ['leaf', 'leaf2', 'leaf'],
    hiver: ['snow', 'snow', 'sparkle'],
    'nouvel-an': ['sparkle', 'confetti', 'confetti', 'star'],
    paques: ['egg', 'egg', 'flower'],
    muguet: ['muguet', 'muguet', 'petal'],
    'fete-des-meres': ['heart', 'flower', 'heart'],
    'solstice-ete': ['sun', 'note', 'note'],
    'fete-des-peres': ['boule', 'boule', 'heart'],
    '14-juillet': ['firework', 'firework', 'star'],
    patrimoine: ['arch', 'sparkle'],
    halloween: ['bat', 'bat', 'pumpkin'],
    'solstice-hiver': ['moon', 'star', 'snow', 'sparkle'],
    noel: ['snow', 'star', 'tree', 'snow'],
  };


  const BALL_COLORS = ['#e58585', '#e8c56a', '#8cbf86', '#c9a6e8'];
  const ball = (c) => `<svg viewBox="0 0 24 28" aria-hidden="true"><rect x="9" y="1" width="6" height="5" rx="1" fill="#cfc6b4" stroke="var(--deco-line)" stroke-width="1.4"/><circle cx="12" cy="16" r="10" fill="${c}" stroke="var(--deco-line)" stroke-width="1.6"/><path d="M6.5 13 a6 6 0 0 1 4 -4" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".75"/></svg>`;
  const spider = () => `<svg viewBox="0 0 28 24" aria-hidden="true"><g stroke="var(--deco-bat)" stroke-width="1.6" stroke-linecap="round" fill="none"><path d="M10 11 L3 6 M10 13 L2 13 M10 15 L3 20 M11 16 L6 23 M18 11 L25 6 M18 13 L26 13 M18 15 L25 20 M17 16 L22 23"/></g><ellipse cx="14" cy="13" rx="5" ry="6" fill="var(--deco-bat)"/><circle cx="14" cy="6.5" r="3.2" fill="var(--deco-bat)"/><circle cx="12.8" cy="6" r=".9" fill="#e0402f"/><circle cx="15.2" cy="6" r=".9" fill="#e0402f"/></svg>`;
  const starSmall = () => `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 6 C26 18 30 22 42 24 C30 26 26 30 24 42 C22 30 18 26 6 24 C18 22 22 18 24 6Z" fill="#e8c56a" stroke="var(--deco-line)" stroke-width="2.4" stroke-linejoin="round"/></svg>`;
  const perch = (name) => `<svg viewBox="0 0 48 48" aria-hidden="true">${MOTIFS[name]()}</svg>`;
  const cocarde = () => `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="#e05a5a" stroke="var(--deco-line)" stroke-width="1.8"/><circle cx="20" cy="20" r="11.5" fill="#fffdf7"/><circle cx="20" cy="20" r="6" fill="#4f6fd0"/></svg>`;

  // Pour chaque fête : quels éléments décorer, et comment
  const HANG = {
    noel: { kind: 'hang', item: (i) => ball(BALL_COLORS[i % BALL_COLORS.length]) },
    'nouvel-an': { kind: 'hang', item: () => starSmall() },
    halloween: { kind: 'spider' },
    paques: { kind: 'perch', item: () => perch('egg') },
    '14-juillet': { kind: 'perch', item: () => cocarde() },
  };

  /* Un chapeau par fête, porté par les avatars, les curseurs, les points… Base du chapeau en (24, 40). */
  const T = 'stroke="#1a1410" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
  const CHAPEAUX = {
    noel: `<path d="M9 33 C10 17 20 6 33 8 C40 9 45 16 44 25 C41 20 37 18 33 19 C37 23 39 28 39 33Z" fill="#d9534a" ${T}/><rect x="4" y="31" width="40" height="10" rx="5" fill="#fff" ${T}/><circle cx="43" cy="27" r="5" fill="#fff" ${T}/>`,
    halloween: `<path d="M12 34 L20 12 C22 6 27 3 34 6 L29 10 L36 34Z" fill="var(--sorcier)" ${T}/><path d="M14 28 L34 28 L36 34 L12 34Z" fill="#ef9a4f" ${T}/><ellipse cx="24" cy="36" rx="22" ry="5" fill="var(--sorcier)" ${T}/>`,
    'nouvel-an': `<path d="M24 3 L38 40 H10Z" fill="#d8bd6a" ${T}/><path d="M20 14 L30 19 M16 25 L34 32" fill="none" stroke="#fff" stroke-width="3"/><circle cx="24" cy="4" r="4" fill="#c4b1e6" ${T}/>`,
    '14-juillet': `<circle cx="24" cy="27" r="13" fill="#e05a5a" ${T}/><circle cx="24" cy="27" r="8.6" fill="#fff"/><circle cx="24" cy="27" r="4.6" fill="#4f6fd0"/>`,
    paques: `<path d="M19 40 C10 26 9 6 15 4 C21 3 23 22 22 40Z M27 40 C26 22 29 3 35 5 C41 8 37 27 30 40Z" fill="#fff" ${T}/><path d="M18 33 C14 23 14 12 16 11 C19 12 20 24 20 33Z M29 33 C29 24 31 12 34 12 C36 14 34 25 30 33Z" fill="#f2b8c6"/>`,
    muguet: `<g transform="translate(4 -2) scale(.9)">${MOTIFS.muguet()}</g>`,
    ete: `<path d="M13 34 C13 20 18 15 24 15 C30 15 35 20 35 34Z" fill="#f3d58c" ${T}/><path d="M13 29 H35 V34 H13Z" fill="#e0712c" ${T}/><ellipse cx="24" cy="36" rx="22" ry="5" fill="#f3d58c" ${T}/>`,
    automne: `<g transform="translate(6 2) scale(.78)">${MOTIFS.leaf()}</g>`,
    hiver: `<path d="M8 34 C8 18 16 11 24 11 C32 11 40 18 40 34Z" fill="#8fb0d9" ${T}/><rect x="5" y="31" width="38" height="9" rx="4.5" fill="#fff" ${T}/><circle cx="24" cy="8" r="5" fill="#fff" ${T}/>`,
    printemps: `<g transform="translate(6 4) scale(.76)">${MOTIFS.flower()}</g>`,
    'fete-des-meres': `<g transform="translate(6 4) scale(.76)">${MOTIFS.flower()}</g>`,
    'fete-des-peres': `<path d="M10 36 C10 22 17 16 25 16 C34 16 39 23 39 32Z" fill="#7d8f9c" ${T}/><path d="M8 36 C18 30 34 28 46 34 C38 38 20 40 8 36Z" fill="#5f7280" ${T}/>`,
    patrimoine: `<g transform="translate(4 0) scale(.84)">${MOTIFS.crown()}</g>`,
  };
  CHAPEAUX['solstice-ete'] = CHAPEAUX.ete; CHAPEAUX['solstice-hiver'] = CHAPEAUX.hiver;

  const SETS = {
    // light : couleurs plus profondes, sinon les gerbes disparaissent sur le fond clair
    '14-juillet': { kind: 'fireworks', colors: ['#4f6fd0', '#f4f1ea', '#e05a5a', '#89a6e6', '#f0a0a0'], light: ['#2f4fb0', '#a82e36', '#4566c8', '#b63e3b', '#586984'] },
    'nouvel-an': { kind: 'fireworks', colors: ['#e8c56a', '#f4e3b0', '#c4b1e6', '#ffffff'], light: ['#896117', '#785712', '#694a9b', '#94701e'] },
    noel: { kind: 'snow' },
    hiver: { kind: 'snow', density: 0.5 },
    'solstice-hiver': { kind: 'snow', density: 0.7 },
    'solstice-ete': { kind: 'fireflies' },
  };


  const cle = () => root.dataset.fete || root.dataset.saison;
  const rand = (a, b) => a + Math.random() * (b - a);
  const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches && !root.hasAttribute('data-anime'); // data-anime : posé par la page, voir accueil.js
  let conf = {}, stop = null;

  // Fond clair ou sombre : lu sur la scène, sauf si le site le dit lui-même.
  function sombre() {
    if (conf.sombre !== undefined) return typeof conf.sombre === 'function' ? conf.sombre() : conf.sombre;
    for (let e = document.querySelector(conf.scene); e; e = e.parentElement) {
      const m = getComputedStyle(e).backgroundColor.match(/[\d.]+/g);
      if (m && (m.length < 4 || +m[3] > 0.5)) return (+m[0] * 299 + +m[1] * 587 + +m[2] * 114) / 1000 < 128;
    }
    return false;
  }

  function animer(host) {
    if (stop) { stop(); stop = null; }
    const cfg = SETS[cle()];
    if (!cfg || !host || calme()) return;
    const canvas = document.createElement('canvas');
    canvas.className = 's-fx';
    canvas.setAttribute('aria-hidden', 'true');
    host.prepend(canvas); canvas.style.zIndex = conf.z === undefined ? '' : conf.z;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let W = 0, H = 0;
    const resize = () => {
      W = host.clientWidth; H = host.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      canvas.style.width = `${W}px`; canvas.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const dark = () => sombre();
    const pick = () => { const c = (!dark() && cfg.light) || cfg.colors; return c[(Math.random() * c.length) | 0]; };
    const parts = [];
    const rockets = [];
    let raf = 0, visible = true, last = performance.now(), nextLaunch = 300;

    // Les tirs partent des côtés : le texte, au centre, reste lisible
    const sideX = () => (Math.random() < 0.5 ? 0.06 + Math.random() * 0.2 : 0.74 + Math.random() * 0.2) * W;

    function launch() {
      const x = sideX();
      rockets.push({ x, y: H + 10, vx: (Math.random() - 0.5) * 0.6, vy: -(H * 0.012 + Math.random() * 2.2), ty: H * (0.12 + Math.random() * 0.35),
        color: pick() });
    }
    function burst(r) {
      const n = 46 + ((Math.random() * 24) | 0), speed = 1.6 + Math.random() * 1.6;
      const c2 = pick(), boost = dark() ? 1 : 1.35;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.1, v = speed * (0.6 + Math.random() * 0.5);
        parts.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, decay: 0.008 + Math.random() * 0.008,
          color: i % 3 ? r.color : c2, size: (1.6 + Math.random() * 1.4) * boost, trail: [] });
      }
    }

    // Neige et lucioles : un stock de particules qui se renouvelle
    const pool = [];
    if (cfg.kind === 'snow') {
      const n = Math.round((W * H) / 9000 * (cfg.density || 1) * (conf.densite || 1));
      for (let i = 0; i < n; i++) pool.push({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.4, s: 0.25 + Math.random() * 0.6, w: Math.random() * 6.28 });
    }
    if (cfg.kind === 'fireflies') {
      for (let i = 0; i < 26; i++) pool.push({ x: sideX(), y: Math.random() * H, r: 1.4 + Math.random() * 1.8, s: 0.15 + Math.random() * 0.35, w: Math.random() * 6.28 });
    }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (!visible || document.hidden || root.hasAttribute('data-arret')) { last = now; return; } // data-arret : posé par le bouton pause
      const dt = Math.min(48, now - last) / 16.7; last = now;
      ctx.clearRect(0, 0, W, H);

      if (cfg.kind === 'fireworks') {
        nextLaunch -= dt * 16.7;
        if (nextLaunch <= 0) { launch(); if (Math.random() < 0.35) launch(); nextLaunch = 700 + Math.random() * 1100; }
        ctx.globalCompositeOperation = dark() ? 'lighter' : 'source-over';
        for (let i = rockets.length - 1; i >= 0; i--) {
          const r = rockets[i];
          r.x += r.vx * dt; r.y += r.vy * dt; r.vy += 0.02 * dt;
          ctx.fillStyle = r.color; ctx.globalAlpha = 0.9;
          ctx.beginPath(); ctx.arc(r.x, r.y, 2, 0, 6.28); ctx.fill();
          if (r.y <= r.ty || r.vy >= 0) { burst(r); rockets.splice(i, 1); }
        }
        for (let i = parts.length - 1; i >= 0; i--) {
          const p = parts[i];
          p.trail.push([p.x, p.y]); if (p.trail.length > 6) p.trail.shift();
          p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.035 * dt; p.life -= p.decay * dt;
          if (p.life <= 0) { parts.splice(i, 1); continue; }
          ctx.globalAlpha = Math.max(0, p.life) * (dark() ? 0.95 : 1);
          ctx.strokeStyle = p.color; ctx.lineWidth = p.size; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(p.trail[0][0], p.trail[0][1]); ctx.lineTo(p.x, p.y); ctx.stroke();
        }
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      } else if (cfg.kind === 'snow') {
        ctx.fillStyle = dark() ? 'rgba(230, 236, 245, .75)' : '#e5edf8';
        for (const f of pool) {
          f.y += f.s * dt; f.w += 0.02 * dt; f.x += Math.sin(f.w) * 0.3 * dt;
          if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; }
          ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.28); ctx.fill();
          if (!dark()) { ctx.strokeStyle = '#667f9f'; ctx.lineWidth = .8; ctx.stroke(); }
        }
      } else if (cfg.kind === 'fireflies') {
        for (const f of pool) {
          f.y -= f.s * dt; f.w += 0.03 * dt; f.x += Math.sin(f.w) * 0.4 * dt;
          if (f.y < -5) { f.y = H + 5; f.x = sideX(); }
          const a = (dark() ? .35 : .65) + .3 * Math.sin(f.w * 2);
          const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 4);
          const teinte = dark() ? '255, 210, 110' : '139, 91, 16';
          g.addColorStop(0, `rgba(${teinte}, ${a})`); g.addColorStop(1, `rgba(${teinte}, 0)`);
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 4, 0, 6.28); ctx.fill();
        }
      }
    }
    raf = requestAnimationFrame(frame);

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(host);

    stop = () => { cancelAnimationFrame(raf); io.disconnect(); window.removeEventListener('resize', resize); canvas.remove(); };
  }

  function dessiner(host, key) {
    host.querySelector(':scope > .s-deco')?.remove();
    const set = DECO[key], total = conf.deco === undefined ? 12 : conf.deco;
    if (!set || !total) return;
    const narrow = innerWidth < 720, n = narrow ? Math.ceil(total / 2) : total;
    let html = '';
    for (let i = 0; i < n; i++) {
      const name = set[i % set.length], left = i % 2 === 0, z = conf.zones ? conf.zones[i % conf.zones.length] : null;
      const x = z ? rand(z[0], z[2]) : left ? rand(1.5, narrow ? 9 : 13) : rand(narrow ? 83 : 84, 95);
      const rang = Math.floor(i / 2), etage = 76 / Math.ceil(n / 2); // un étage chacun : les dessins ne se chevauchent pas
      const tours = z ? Math.ceil(n / conf.zones.length) : 1, tranche = z ? (z[3] - z[1]) / tours : 0, bas = z ? z[1] + Math.floor(i / conf.zones.length) * tranche : 0;
      const y = z ? rand(bas, bas + tranche * 0.6) : narrow ? rand(12, 30) : 12 + rang * etage + rand(0, etage * 0.45);
      const size = Math.round(rand(narrow ? 22 : 34, narrow ? 34 : 62));
      html += `<span class="s-i s-${ANIM[name] || 'bob'}" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;width:${size}px;height:${size}px;--r:${Math.round(rand(-25, 25))}deg;--d:${rand(5, 11).toFixed(1)}s;--delay:-${rand(0, 8).toFixed(1)}s">${perch(name)}</span>`;
    }
    // Une toile d'araignée dans le coin pour Halloween
    if (key === 'halloween' && conf.toile !== false) {
      html += `<span class="s-toile" aria-hidden="true"><svg viewBox="0 0 120 120"><g fill="none" stroke="var(--deco-free)" stroke-width="1.4" opacity=".55">
        ${[0, 15, 30, 45, 60, 75, 90].map((a) => { const r = (a * Math.PI) / 180; return `<line x1="0" y1="0" x2="${Math.cos(r) * 120}" y2="${Math.sin(r) * 120}"/>`; }).join('')}
        ${[28, 52, 78, 104].map((rad) => `<path d="${[0, 15, 30, 45, 60, 75, 90].map((a, i) => { const r = (a * Math.PI) / 180; return `${i ? 'Q' + (Math.cos(r - 0.13) * rad * 0.9).toFixed(1) + ' ' + (Math.sin(r - 0.13) * rad * 0.9).toFixed(1) + ' ' : 'M'}${(Math.cos(r) * rad).toFixed(1)} ${(Math.sin(r) * rad).toFixed(1)}`; }).join(' ')}"/>`).join('')}
      </g></svg></span>`;
    }

    const el = document.createElement('div');
    el.className = 's-deco'; el.style.zIndex = conf.z === undefined ? '' : conf.z; el.setAttribute('aria-hidden', 'true'); el.innerHTML = html;
    host.prepend(el);
  }

  // Une pièce de SVG ne peut rien contenir : on pose le décor sur la scène, au même endroit.
  const poser = (host, classe, html) => {
    const o = document.createElement('span');
    o.className = classe; o.setAttribute('aria-hidden', 'true'); o.innerHTML = html;
    let cadre = host;
    if (host instanceof SVGElement) {
      // Hors de la scène (un logo dans l'en-tête), il suit son propre parent : la scène peut rester à l'écran sans lui
      const scene = host.closest(conf.scene) || host.closest('svg').parentElement;
      if (getComputedStyle(scene).position === 'static') scene.style.position = 'relative';
      const r = host.getBoundingClientRect(), c = scene.getBoundingClientRect();
      cadre = document.createElement('span');
      cadre.className = 's-cadre';
      cadre.style.cssText = `left:${r.left - c.left}px;top:${r.top - c.top}px;width:${r.width}px;height:${r.height}px`;
      scene.append(cadre);
    } else if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    cadre.append(o);
    return o;
  };

  function accrocher(key) {
    document.querySelectorAll('.s-orn,.s-chapeau,.s-neige,.s-cadre').forEach((n) => n.remove());
    const cfg = HANG[key]; let k = 0;
    if (cfg) (conf.accroche || []).forEach((sel) => document.querySelectorAll(sel).forEach((host) => {
      if (host.getBoundingClientRect().width < 2) return;
      const large = host.getBoundingClientRect().width > 260;
      (cfg.kind === 'hang' ? (large ? [0.1, 0.9] : [0.14]) : [0.88]).forEach((x) => {
        const o = poser(host, `s-orn s-${cfg.kind}`, cfg.kind === 'perch' ? cfg.item(k) : `<i></i>${cfg.kind === 'spider' ? spider() : cfg.item(k)}`);
        o.style.left = `${x * 100}%`;
        const haut = host.getBoundingClientRect().height;
        if (haut < 26) o.style.scale = Math.max(0.45, haut / 26).toFixed(2);   // petite étiquette, petite boule
        o.style.setProperty('--len', `${Math.round(5 + ((k * 7) % 12))}px`);
        o.style.setProperty('--sway', `${(2.6 + ((k * 5) % 8) / 5).toFixed(1)}s`);
        k++;
      });
    }));
    if (CHAPEAUX[key]) (conf.chapeau || []).forEach(([sel, x = 0.5, y = 0.12, t = 0.9, a = 0]) => document.querySelectorAll(sel).forEach((host) => {
      if ((host.offsetWidth ?? host.getBoundingClientRect().width) < 2) return; // taille réelle : un élément qui grandit à l'arrivée a déjà droit à son chapeau
      const o = poser(host, 's-chapeau', `<svg viewBox="0 0 48 44">${CHAPEAUX[key]}</svg>`);
      o.style.cssText = `left:${x * 100}%;top:${y * 100}%;width:${t * 100}%;--a:${a}deg`;
    }));
    if (key === 'noel' || key === 'hiver' || key === 'solstice-hiver') (conf.neige || []).forEach((sel) => document.querySelectorAll(sel).forEach((host) => {
      const w = Math.max(40, Math.round(host.getBoundingClientRect().width)), pas = 34, n = Math.max(2, Math.round(w / pas));
      let d = 'M0 9';
      for (let i = 0; i < n; i++) { const h = 5 + ((i * 37) % 7), b = 5 + ((i * 53) % 9); d += ` q${(w / n / 2).toFixed(1)} ${-h} ${(w / n).toFixed(1)} 0`; if (i === n - 1) { let r = ''; for (let j = n - 1; j >= 0; j--) r += ` q${(-w / n / 2).toFixed(1)} ${5 + ((j * 53) % 9)} ${(-w / n).toFixed(1)} 0`; d += r; } }
      const o = poser(host, 's-neige', `<svg viewBox="0 0 ${w} 22" width="${w}" height="22"><path d="${d}Z"/></svg>`);
      o.style.top = '-9px';
    }));
  }

  function poserTout() {
    conf = window.SAISONS || {};
    const host = document.querySelector(conf.scene), key = cle();
    root.classList.toggle('s-sombre', sombre());
    if (host) { dessiner(host, key); animer(host); }
    accrocher(key);
  }

  appliquer();
  window.Saisons = { refaire: poserTout, habiller: () => accrocher(cle()), nom: () => NOMS[cle()], cle, chapeau: () => CHAPEAUX[cle()] || '', motifs: MOTIFS, liste: () => DECO[cle()] || [] };
  const lancer = () => (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(poserTout, (window.SAISONS || {}).attente || 0));
  if (document.readyState === 'complete') lancer(); else addEventListener('load', lancer);
  let l = innerWidth, t = 0;
  addEventListener('resize', () => { if (innerWidth === l) return; l = innerWidth; clearTimeout(t); t = setTimeout(poserTout, 250); });
})();
