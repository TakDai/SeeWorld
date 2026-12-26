/* Les pièces, dessinées à plat et suspendues : une couleur, une ombre, une ligne. Les coutures sont le pointillé de la charte.
   Cadre de 400 × 470, crochet en (200, 8). Les impressions sont à l'échelle : le corps d'un t-shirt (210 unités)
   fait environ 50 cm, et la zone imprimable 30,5 cm de large, soit 128 unités. */
import { bande, dos, logo } from './visuels.js';

export const COLORIS = {
  noir: { nom: 'Noir', base: '#1c1c1f', ombre: '#111113', ligne: '#5c5c64', fonce: true },
  blanc: { nom: 'Blanc', base: '#ffffff', ombre: '#efefef', ligne: '#a9a9ad' },
  gris: { nom: 'Gris clair', base: '#d5d5d8', ombre: '#c5c5c9', ligne: '#8c8c93' },
  sable: { nom: 'Sable', base: '#e7dbc6', ombre: '#d9cab0', ligne: '#a08f72' },
  marine: { nom: 'Bleu marine', base: '#22304a', ombre: '#182338', ligne: '#6d7f9f', fonce: true },
  sapin: { nom: 'Vert sapin', base: '#204236', ombre: '#163127', ligne: '#678b7d', fonce: true },
  bordeaux: { nom: 'Bordeaux', base: '#5b202e', ombre: '#461723', ligne: '#a26a76', fonce: true },
  jaune: { nom: 'Jaune pâle', base: '#f8e6a0', ombre: '#efd988', ligne: '#b79d47' },
  bleu: { nom: 'Bleu ciel', base: '#bfdcf7', ombre: '#aaccec', ligne: '#6f97bd' },
  peche: { nom: 'Pêche', base: '#fbceb1', ombre: '#f1bc9b', ligne: '#bb8462' },
  lavande: { nom: 'Lavande', base: '#d9cdf5', ombre: '#c9bbea', ligne: '#927fbd' },
  menthe: { nom: 'Menthe', base: '#bfe5d0', ombre: '#a9d6bd', ligne: '#6d9f85' },
  rose: { nom: 'Rose pâle', base: '#f8cdd4', ombre: '#eebac3', ligne: '#ba7f8a' },
};
// Une seule encre par pièce. La teinte du projet existe en clair pour les textiles foncés, en soutenu pour les clairs.
const TEINTES = { jaune: ['#f4d171', '#7d5f00'], bleu: ['#a6d1fe', '#1c5f9e'], peche: ['#ffbb92', '#96460f'], lavande: ['#cdc3fe', '#5b47b3'], menthe: ['#92e0b6', '#17704a'], rose: ['#feb5c1', '#a93852'] };
export const encres = (teinte) => (teinte ? ['classique', 'teinte'] : ['classique']);
export const couleurEncre = (encre, coloris, teinte) => { const f = COLORIS[coloris].fonce; return encre === 'teinte' && teinte ? TEINTES[teinte][f ? 0 : 1] : f ? '#ffffff' : '#000000'; };
export const nomEncre = (encre, coloris, teinte) => (encre === 'teinte' && teinte ? COLORIS[teinte].nom.split(' ')[0] : COLORIS[coloris].fonce ? 'Blanche' : 'Noire');

const miroir = (d) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${Math.round((400 - x) * 10) / 10} ${y}`);
const deux = (f) => f((d) => d) + f(miroir);
const ACIER = 'fill="none" stroke="#8a8a90" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"';
const crochet = (bas) => `<path d="M200 ${bas}V46C200 32 213 32 213 19A13 13 0 1 0 187 18"/>`;
const cintre = (haut) => `<g ${ACIER}>${crochet(haut)}<path d="M118 ${haut + 30}L200 ${haut}L282 ${haut + 30}"/></g>`;
const cadre = (x, y, l, h, boite, c, dedans) => `<svg x="${x}" y="${y}" width="${l}" height="${h}" viewBox="${boite}" overflow="visible" color="${c}">${dedans}</svg>`;
const enBande = (id, x, y, l, c) => cadre(x, y, l, (l * 140) / 300, '0 0 300 140', c, bande(id));
const enGrand = (id, x, y, l, c) => cadre(x, y, l, l, '0 0 300 300', c, dos(id));
const enLogo = (id, x, y, l, c) => `<g color="${c}">${logo(id, x, y, l)}</g>`;

const MANCHE_LONGUE = 'M200 436C240 436 276 435 306 432C309 420 309 410 306 400C304 330 303 262 306 192C318 244 322 300 324 386C324 396 324 402 325 408L365 408C366 402 367 396 366 386C364 300 356 214 340 152C334 124 322 112 304 104C284 94 264 88 246 80';
const FORMES = {
  tee: {
    corps: 'M200 440C240 440 276 438 308 432C304 340 303 262 305 184L324 230L372 206C352 152 334 120 304 102C284 92 264 88 246 80',
    bords: (m) => `<path d="${m('M320 219L367 196')}"/>`, ourlet: 'M95 421C160 432 240 432 305 421',
    plis: (m) => `<path d="${m('M305 184C300 226 290 262 264 300C288 276 302 246 305 214Z')}"/><path d="${m('M307 372C282 392 254 398 226 396C258 408 290 404 308 392Z')}"/>`,
    manche: (m) => `<path d="${m('M302 104C312 130 312 158 305 184')}"/>`,
    dos: { x: 136, y: 134, l: 128 }, coeur: { x: 238, y: 150, l: 40 }, bande: { x: 137, y: 160, l: 126 },
  },
  sweat: {
    corps: MANCHE_LONGUE, cotes: true,
    bords: (m) => `<path d="${m('M324 380L366 380')}"/>` + [331, 338, 345, 352, 359].map((x) => `<path stroke-dasharray="none" d="${m(`M${x} 384L${x} 404`)}"/>`).join(''), ourlet: 'M94 400C160 406 240 406 306 400',
    plis: (m) => `<path d="${m('M306 192C302 232 292 264 270 296C292 276 303 250 306 222Z')}"/><path d="${m('M305 352C284 372 258 380 230 378C260 388 288 384 306 370Z')}"/><path d="${m('M325 330C336 338 350 338 364 330C352 350 338 350 325 344Z')}"/>`,
    manche: (m) => `<path d="${m('M300 102C314 130 315 162 306 192')}"/>`,
    dos: { x: 137, y: 134, l: 126 }, coeur: { x: 236, y: 154, l: 40 }, bande: { x: 138, y: 166, l: 124 },
  },
};
FORMES.longues = { ...FORMES.sweat, cotes: false, bords: (m) => `<path d="${m('M324 396L366 396')}"/>`, ourlet: 'M94 420C160 427 240 427 306 420' };
FORMES.capuche = { ...FORMES.sweat, capuche: true, dos: { x: 138, y: 212, l: 124 }, coeur: { x: 236, y: 166, l: 38 }, bande: { x: 140, y: 228, l: 120 } };
const COL = { devant: 'M154 80C160 112 180 128 200 128C220 128 240 112 246 80', derriere: 'M154 80C166 92 184 96 200 96C216 96 234 92 246 80' };

function haut(piece, { modele, face, c, id, encre }) {
  const f = FORMES[piece], devant = face === 'devant', contour = `${f.corps}${devant ? 'C240 112 220 128 200 128' : 'C234 92 216 96 200 96'}`;
  const corps = `<g fill="${c.base}"><path d="${contour}Z"/><path d="${miroir(contour)}Z"/><path d="M199 ${devant ? 126 : 95}H201V435H199Z"/></g>`;
  const lignes = `<g fill="none" stroke="${c.ligne}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${f.corps}"/><path d="${miroir(f.corps)}"/>${deux(f.manche)}<path d="${COL[face]}"/><path stroke-width="1.600" d="${devant ? 'M146 82C152 124 176 140 200 140C224 140 248 124 254 82' : 'M146 82C164 104 182 108 200 108C218 108 236 104 254 82'}"/>`
    + (f.cotes ? `<path d="${f.ourlet}"/>` + Array.from({ length: 24 }, (_, i) => `<path stroke-width="1.400" d="M${101 + i * 8.6} ${407 - Math.abs(i - 11.5) * 0.2}V428"/>`).join('') : `<path stroke-dasharray="6 5" d="${f.ourlet}"/>`)
    + `<g stroke-dasharray="6 5">${deux(f.bords)}</g></g>`;
  let plus = '', fond = '';
  const T = `stroke="${c.ligne}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
  if (f.capuche && devant) {
    fond = `<path fill="${c.ombre}" ${T} d="M148 88C140 58 164 44 200 44C236 44 260 58 252 88C240 116 220 128 200 128C180 128 160 116 148 88Z"/>`;
    plus = `<g fill="${c.base}" ${T}><path d="M256 84C252 116 226 142 190 160C178 150 172 146 168 142C206 134 232 112 240 74Z"/><path d="M144 84C148 116 174 142 210 160C222 150 228 146 232 142C194 134 168 112 160 74Z"/><path fill="none" d="M182 152V214M218 152V206"/><path fill="none" stroke-width="5" d="M182 208V216M218 200V208"/><path d="M146 396V362L172 314H228L254 362V396Z"/><path fill="none" stroke-dasharray="6 5" d="M153 390V364L176 321H224L247 364V390"/></g>`;
  } else if (f.capuche) {
    plus = `<g fill="${c.base}" ${T}><path d="M142 82C130 112 138 150 160 172C184 194 216 194 240 172C262 150 270 112 258 82C240 98 220 102 200 102C180 102 160 98 142 82Z"/><path fill="${c.ombre}" stroke="none" d="M160 172C184 194 216 194 240 172C250 162 257 150 261 137C244 162 222 172 200 172C178 172 156 162 139 137C143 150 150 162 160 172Z"/><path fill="none" d="M200 102V188"/></g>`;
  } else if (devant) {
    fond = `<path fill="${c.ombre}" ${T} d="M154 80C166 92 184 96 200 96C216 96 234 92 246 80C240 112 220 128 200 128C180 128 160 112 154 80Z"/>`;
  }
  let impression = '';
  if (devant && modele === 'bande') impression = enBande(id, f.bande.x, f.bande.y, f.bande.l, encre);
  else if (devant) impression = enLogo(id, f.coeur.x, f.coeur.y, f.coeur.l, encre);
  else if (modele === 'dos') impression = enGrand(id, f.dos.x, f.dos.y, f.dos.l, encre);
  return fond + cintre(devant ? 74 : 70) + corps + `<g fill="${c.ombre}">${deux(f.plis)}</g>` + lignes + plus + impression;
}

const AUTRES = {
  tote({ modele, c, id, encre }) {
    const anse = 'M150 186C150 120 190 74 197 36M250 186C250 120 210 74 203 36';
    return `<g ${ACIER}>${crochet(44)}</g><path fill="none" stroke="${c.ligne}" stroke-width="17" d="${anse}"/><path fill="none" stroke="${c.base}" stroke-width="13" d="${anse}"/>
      <path fill="${c.base}" stroke="${c.ligne}" stroke-width="2" stroke-linejoin="round" d="M92 178C160 184 240 184 308 178C312 260 314 350 310 440C240 446 160 446 90 440C86 350 88 260 92 178Z"/>
      <path fill="${c.ombre}" d="M310 440C286 420 276 396 274 362C284 392 296 404 312 410ZM90 440C112 424 122 404 126 380C116 400 104 408 88 412Z"/>
      <g fill="none" stroke="${c.ligne}" stroke-width="2" stroke-dasharray="6 5"><path d="M94 198C160 204 240 204 307 198"/><path d="M142 190H158V210H142ZM242 190H258V210H242Z"/></g>`
      + (modele === 'dos' ? enGrand(id, 129, 238, 142, encre) : modele === 'bande' ? enBande(id, 122, 270, 156, encre) : enLogo(id, 158, 268, 84, encre));
  },
  casquette({ c, id, encre }) {
    const T = `stroke="${c.ligne}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
    return `<g ${ACIER}>${crochet(150)}</g><g ${T}><path fill="${c.base}" d="M84 304C78 214 130 158 200 158C270 158 322 214 316 304C240 286 160 286 84 304Z"/>
      <path fill="${c.ombre}" stroke="none" d="M316 304C322 236 292 190 250 170C282 206 292 250 290 299ZM84 304C78 236 108 190 150 170C118 206 108 250 110 299Z"/>
      <path fill="${c.base}" d="M84 304C160 284 240 284 316 304C348 326 352 366 330 372C252 332 148 332 70 372C48 366 52 326 84 304Z"/><ellipse cx="200" cy="157" rx="12" ry="6" fill="${c.base}"/>
      <path fill="none" d="M200 163V206M150 170C122 200 110 246 110 299M250 170C278 200 290 246 290 299"/><g fill="none" stroke-dasharray="6 5"><path d="M92 294C160 276 240 276 308 294"/><path d="M78 356C156 318 244 318 322 356"/><path d="M72 342C152 304 248 304 328 342"/></g></g>`
      + enLogo(id, 164, 208, 72, encre);
  },
  mug({ modele, c, id, encre }) {
    const T = `stroke="${c.ligne}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
    // Une petite étagère suspendue : la tasse se balance avec le reste.
    return `<g ${ACIER}>${crochet(60)}<path stroke-width="3" d="M200 60L78 386M200 60L322 386"/></g><path fill="none" stroke="${c.ligne}" stroke-width="27" d="M272 246C330 236 330 338 272 330"/><path fill="none" stroke="${c.base}" stroke-width="23" d="M272 246C330 236 330 338 272 330"/>
      <g ${T}><path fill="${c.base}" d="M112 208H280V352C280 372 268 382 248 382H144C124 382 112 372 112 352Z"/><path fill="${c.ombre}" stroke="none" d="M280 214V352C280 372 268 382 248 382H222C250 376 258 360 258 336V214Z"/><ellipse cx="196" cy="208" rx="84" ry="13" fill="${c.ombre}"/></g>
      <rect x="62" y="383" width="276" height="13" rx="4" fill="#8a8a90"/>` + (modele === 'bande' ? enBande(id, 122, 264, 134, encre) : enLogo(id, 146, 252, 88, encre));
  },
  stickers({ c, id, encre }) {
    const pose = (x, y, l, h, r, dedans) => `<rect x="${x}" y="${y}" width="${l}" height="${h}" rx="${r}" fill="${c.base}" stroke="${c.ligne}" stroke-width="1.500"/>${dedans}`;
    return `<g ${ACIER}>${crochet(72)}</g><path fill="#f3f3f4" stroke="#a9a9ad" stroke-width="2" d="M84 92H316V438H84Z"/><rect x="164" y="70" width="72" height="34" rx="6" fill="#8a8a90"/><path fill="none" stroke="#a9a9ad" stroke-width="2" stroke-dasharray="6 5" d="M94 118H306V428H94Z"/>`
      + pose(104, 130, 92, 92, 46, enLogo(id, 124, 150, 52, encre)) + pose(204, 130, 92, 92, 12, enGrand(id, 218, 144, 64, encre)) + pose(104, 232, 192, 84, 12, enBande(id, 128, 241, 144, encre)) + pose(104, 326, 92, 92, 12, enLogo(id, 126, 348, 48, encre)) + pose(204, 326, 92, 92, 46, enGrand(id, 222, 344, 56, encre));
  },
};

/** Une pièce complète. o = { piece, modele: logo | bande | dos, face, coloris, encre, projet } */
export function vetement(o, attr = '') {
  const p = { ...o, id: o.projet.id, c: COLORIS[o.coloris], encre: couleurEncre(o.encre, o.coloris, o.projet.teinte) };
  return `<svg class="vetement" viewBox="0 0 400 470" ${attr}>${AUTRES[o.piece] ? AUTRES[o.piece](p) : haut(o.piece, p)}</svg>`;
}
/** La vignette d'un modèle, sans vêtement autour. */
export const vignette = (modele, id) => (modele === 'dos' ? `<svg viewBox="-10 -10 320 320" aria-hidden="true">${dos(id)}</svg>` : modele === 'bande' ? `<svg viewBox="-6 -10 312 160" aria-hidden="true">${bande(id)}</svg>` : `<svg viewBox="0 0 100 100" aria-hidden="true">${logo(id, 8, 8, 84)}</svg>`);
