/* Les dessins de la boutique : une idée, un trait épais, du vide. Une seule encre (currentColor), aucun texte.
   logo(id) sur le cœur, bande(id) sur la poitrine (300 × 140), dos(id) en grand (300 × 300).
   Les mêmes tracés servent aux fichiers d'impression. */
import { LOGOS } from './logos.js';

const n = (x) => Math.round(x * 10) / 10;
const suite = (nb, f) => Array.from({ length: nb }, (_, i) => f(i)).join('');
// La Terre de SEEWORLD est découpée dans un disque : un nom de découpe par dessin, sinon un dessin caché efface les autres.
let tirage = 0;
export const logo = (id, x, y, l) => { const [v, c] = LOGOS[id]; tirage += 1; return `<svg x="${x}" y="${y}" width="${l}" height="${l}" viewBox="${v}" overflow="visible">${c.replaceAll('sw-p', `sw-p${tirage}`)}</svg>`; };

const trait = (l, d) => `<path fill="none" stroke="currentColor" stroke-width="${l}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;
const plein = (d) => `<path fill="currentColor" fill-rule="evenodd" d="${d}"/>`;
const rond = (x, y, r) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="currentColor"/>`;
const cercle = (x, y, r) => `M${n(x - r)} ${n(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const boite = (x, y, l, h, r) => `M${x + r} ${y}h${l - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - l}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
const curseur = (x, y, e, a) => `<path fill="currentColor" transform="translate(${n(x)} ${n(y)}) rotate(${a}) scale(${e}) translate(-7 -10.500)" d="M0 0V20L5.200 15.200L8.800 23L12.400 21.300L9 13.700H15.600Z"/>`;
const vague = (x, y, pas, nb, h) => `M${x} ${y}${suite(nb, (i) => (i ? `t${pas} 0` : `q${pas / 2} ${-h} ${pas} 0`))}`;
// Un moteur de profil : l'axe, la cloche, ses fentes, la base.
const moteur = (x, bas, l, fentes) => { const h = l * 0.6, y = bas - h - l * 0.2, e = l / fentes, r = l * 0.13; return plein(`M${n(x + l * 0.43)} ${n(y - l * 0.26)}h${n(l * 0.14)}v${n(l * 0.27)}h${n(-l * 0.14)}Z`) + plein(`M${n(x + r)} ${n(y)}H${n(x + l - r)}A${n(r)} ${n(r)} 0 0 1 ${n(x + l)} ${n(y + r)}V${n(y + h)}H${n(x)}V${n(y + r)}A${n(r)} ${n(r)} 0 0 1 ${n(x + r)} ${n(y)}Z${suite(fentes, (i) => `M${n(x + e * (i + 0.3))} ${n(y + h * 0.32)}h${n(e * 0.4)}v${n(h * 0.4)}h${n(-e * 0.4)}Z`)}`) + plein(boite(n(x + l * 0.12), n(bas - l * 0.14), n(l * 0.76), n(l * 0.13), n(l * 0.03))); };
// Un drone vu de face, ou un oiseau.
const oiseau = `${trait(12, 'M150 186C132 132 96 108 54 120M150 186C168 132 204 108 246 120M54 120V94M246 120V94M8 94H100M200 94H292')}${rond(150, 206, 20)}`;
const bulle = (x, y, l, h, r, gauche) => (gauche ? `M${x + r} ${y}H${x + l - r}A${r} ${r} 0 0 1 ${x + l} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + l - r} ${y + h}H${x}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z` : `M${x + r} ${y}H${x + l - r}A${r} ${r} 0 0 1 ${x + l} ${y + r}V${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`);
const bosse = (y0, haut, large, creux) => { let d = ''; for (let x = 4; x <= 296; x += 4) d += `${d ? 'L' : 'M'}${x} ${n(y0 - haut * Math.exp(-(((x - 150) / large) ** 2) * creux))}`; return d; };

const DOS = {
  // L'œil, la Terre dedans.
  seeworld: () => logo('seeworld', 0, 0, 300),
  // Le bot, douze serveurs autour, un qui appelle.
  openbots: () => logo('openbots', 84, 84, 132) + suite(12, (i) => { const a = (i / 12) * 2 * Math.PI - Math.PI / 3; return rond(150 + 126 * Math.cos(a), 150 + 126 * Math.sin(a), i ? 6 : 15); }),
  // Deux messages qui se croisent.
  komeon: () => `<mask id="croise" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="300"><rect width="300" height="300" fill="#fff"/><path fill="#000" stroke="#000" stroke-width="22" d="${bulle(112, 146, 178, 116, 24, false)}"/></mask><g mask="url(#croise)">${trait(9, bulle(12, 38, 190, 130, 24, true))}</g>` + plein(bulle(112, 146, 178, 116, 24, false) + cercle(161, 204, 10) + cercle(201, 204, 10) + cercle(241, 204, 10)),
  // Le lys, une vague.
  tourangeaux: () => logo('tourangeaux', 45, 4, 210) + trait(9, vague(30, 262, 40, 6, 26)),
  // Un cadran et son aiguille.
  radio: () => trait(8, suite(24, (i) => { const a = (i / 24) * 2 * Math.PI, r = i % 6 ? 122 : 104, p = (q) => `${n(150 + q * Math.cos(a))} ${n(150 + q * Math.sin(a))}`; return `M${p(r)}L${p(142)}`; }) + 'M150 150L214 92') + rond(150, 150, 15),
  // Un moteur, rien d'autre.
  'multi-motors': () => moteur(48, 262, 204, 5),
  // Quatre étages sur un axe.
  'fix-my-drone': () => `<ellipse cx="150" cy="44" rx="128" ry="26" fill="none" stroke="currentColor" stroke-width="9"/>` + plein(boite(112, 100, 76, 34, 9)) + trait(9, 'M150 158L278 186L150 214L22 186Z') + plein(boite(86, 238, 128, 40, 9)) + `<path fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" d="M150 82V88"/>`,
  // De face, un drone est un oiseau.
  'tete-de-piaf': () => oiseau,
  // Neuf curseurs, un seul regarde ailleurs.
  cursorhunter: () => suite(9, (i) => curseur(52 + (i % 3) * 98, 52 + Math.floor(i / 3) * 98, 2.7, i === 5 ? 152 : 0)),
  // La lune, une maison éclairée.
  nocturne: () => plein('M214 18A66 66 0 1 0 268 128A54 54 0 0 1 214 18Z') + trait(9, 'M10 270H290') + plein('M44 266V232L70 210L96 232V266ZM63 238V254H77V238Z'),
  // Une télé allumée.
  '127il': () => trait(9, `${boite(16, 88, 268, 178, 28)}M150 88L106 26M150 88L208 16M82 266V286M218 266V286`) + rond(242, 130, 13),
  // La peau, l'implant.
  inskin: () => trait(9, [[118, 62], [160, 62], [232, 0], [274, 0]].map(([y, h]) => bosse(y, h, 62, 0.9)).join('')) + plein(boite(98, 150, 104, 38, 19)),
  // Cinq voies, une courbe.
  diligence: () => trait(8, suite(5, (i) => `M${30 + i * 60} 26V274`)) + suite(5, (i) => plein(boite(8 + i * 60, [170, 108, 62, 108, 170][i], 44, 32, 8))),
  // Tout va bien : un battement, puis le calme.
  superviseur: () => trait(9, 'M8 150H92L116 74L152 226L176 150H254') + rond(282, 150, 12),
};

const BANDES = {
  // Un clin d'œil.
  seeworld: () => logo('seeworld', 0, -3, 146) + trait(7, 'M164 72C188 114 264 114 290 72'),
  // Le bot, ses serveurs.
  openbots: () => logo('openbots', 106, 26, 88) + [[16, 4], [46, 6], [80, 9], [220, 9], [254, 6], [284, 4]].map(([x, r]) => rond(x, 70, r)).join(''),
  // Quelqu'un écrit.
  komeon: () => plein(bulle(74, 24, 152, 92, 20, true) + cercle(114, 70, 9) + cercle(150, 70, 9) + cercle(186, 70, 9)),
  // Le pont Wilson, la Loire.
  tourangeaux: () => trait(6, `M6 48H294M12 92${suite(5, () => 'a27.600 27.600 0 0 1 55.200 0')}${vague(24, 122, 28, 9, 16)}`),
  // La fréquence, l'aiguille.
  radio: () => trait(5, suite(21, (i) => { const h = i % 5 ? 14 : 34; return `M${6 + i * 14.4} ${70 - h}V${70 + h}`; })) + `<rect x="190" y="14" width="7" height="112" rx="3.500" fill="currentColor"/>` + rond(193.5, 16, 11),
  // Petit, moyen, gros.
  'multi-motors': () => moteur(8, 128, 46, 3) + moteur(82, 128, 72, 4) + moteur(184, 128, 104, 5),
  // Quatre pièces sur un axe.
  'fix-my-drone': () => `<ellipse cx="30" cy="70" rx="17" ry="60" fill="none" stroke="currentColor" stroke-width="6"/>` + trait(5, 'M56 70H70') + plein(boite(80, 46, 38, 48, 7)) + trait(6, 'M138 70L172 14L206 70L172 126Z') + plein(boite(228, 40, 66, 60, 8)),
  // Trois oiseaux en formation.
  'tete-de-piaf': () => [[2, 58, 0.34], [94, 0, 0.38], [196, 58, 0.34]].map(([x, y, e]) => `<g transform="translate(${x} ${y}) scale(${e}) translate(0 -70)">${oiseau}</g>`).join(''),
  // Cinq curseurs, un seul regarde ailleurs.
  cursorhunter: () => suite(5, (i) => curseur(26 + i * 62, 70, 2, i === 3 ? 152 : 0)),
  // Une nuit après l'autre.
  nocturne: () => trait(6, `${cercle(30, 70, 24)}${cercle(270, 70, 24)}`) + plein('M98 43A27 27 0 0 0 98 97A40 40 0 0 1 98 43Z') + rond(150, 70, 28) + plein('M202 43A27 27 0 0 1 202 97A40 40 0 0 0 202 43Z'),
  // Le programme, l'émission en cours.
  '127il': () => trait(6, `${boite(6, 38, 74, 64, 12)}${boite(220, 38, 74, 64, 12)}`) + plein(boite(96, 34, 108, 72, 14) + 'M136 52V88L168 70Z'),
  // La bosse sous la peau.
  inskin: () => trait(6, [[62, 34], [104, 0], [128, 0]].map(([y, h]) => bosse(y, h, 50, 1)).join('')) + plein(boite(118, 50, 64, 26, 13)),
  // Les niveaux.
  diligence: () => suite(11, (i) => { const h = [22, 44, 70, 52, 96, 120, 88, 60, 78, 40, 24][i]; return `<rect x="${7 + i * 27}" y="${70 - h / 2}" width="13" height="${h}" rx="4" fill="currentColor"/>`; }),
  // Un serveur qui veille.
  superviseur: () => plein(`${boite(4, 28, 292, 84, 16)}M84 70C116 38 184 38 216 70C184 102 116 102 84 70Z${cercle(30, 70, 7)}${cercle(52, 70, 7)}`) + plein(cercle(150, 70, 21) + cercle(157, 63, 6)),
};

export const dos = (id) => DOS[id]();
export const bande = (id) => BANDES[id]();
