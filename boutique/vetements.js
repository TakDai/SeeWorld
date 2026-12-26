/* Les vêtements, dessinés à plat : une couleur, une ombre, une ligne. Les coutures sont le pointillé de la charte.
   Cadre de 400 × 470, suspendu en (200, 8). */
import { dos, logo } from './visuels.js';

// Les coloris. L'encre est toujours noire ou blanche : une seule impression, lisible sur tous.
export const COLORIS = {
  noir: { nom: 'Noir', base: '#1c1c1f', ombre: '#111113', ligne: '#56565d', encre: '#ffffff' },
  blanc: { nom: 'Blanc', base: '#ffffff', ombre: '#efefef', ligne: '#a9a9ad', encre: '#000000' },
  jaune: { nom: 'Jaune pâle', base: '#f8e6a0', ombre: '#efd988', ligne: '#b79d47', encre: '#000000' },
  bleu: { nom: 'Bleu ciel', base: '#bfdcf7', ombre: '#aaccec', ligne: '#6f97bd', encre: '#000000' },
  peche: { nom: 'Pêche', base: '#fbceb1', ombre: '#f1bc9b', ligne: '#bb8462', encre: '#000000' },
  lavande: { nom: 'Lavande', base: '#d9cdf5', ombre: '#c9bbea', ligne: '#927fbd', encre: '#000000' },
  menthe: { nom: 'Menthe', base: '#bfe5d0', ombre: '#a9d6bd', ligne: '#6d9f85', encre: '#000000' },
  rose: { nom: 'Rose pâle', base: '#f8cdd4', ombre: '#eebac3', ligne: '#ba7f8a', encre: '#000000' },
};

const miroir = (d) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${Math.round((400 - x) * 10) / 10} ${y}`);
const deux = (f) => f((d) => d) + f(miroir);

const cintre = (haut) => `<g fill="none" stroke="#8a8a90" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M200 ${haut}V46C200 32 213 32 213 19A13 13 0 1 0 187 18"/><path d="M118 ${haut + 30}L200 ${haut}L282 ${haut + 30}"/></g>`;

// Impressions à l'échelle : le corps (210 unités) fait environ 50 cm, la zone imprimable 30,5 cm de large.
const FORMES = {
  tee: {
    corps: ['M200 440C240 440 276 438 308 432C304 340 303 262 305 184L324 230L372 206C352 152 334 120 304 102C284 92 264 88 246 80', 246],
    bords: (m) => `<path d="${m('M320 219L367 196')}"/>`,
    ourlet: 'M95 421C160 432 240 432 305 421',
    plis: (m) => `<path d="${m('M305 184C300 226 290 262 264 300C288 276 302 246 305 214Z')}"/><path d="${m('M307 372C282 392 254 398 226 396C258 408 290 404 308 392Z')}"/>`,
    manche: (m) => `<path d="${m('M302 104C312 130 312 158 305 184')}"/>`,
    impression: { x: 136, y: 126, l: 128 }, coeur: { x: 238, y: 150, l: 40 },
  },
  sweat: {
    corps: ['M200 436C240 436 276 435 306 432C309 420 309 410 306 400C304 330 303 262 306 192C318 244 322 300 324 386C324 396 324 402 325 408L365 408C366 402 367 396 366 386C364 300 356 214 340 152C334 124 322 112 304 104C284 94 264 88 246 80', 246],
    bords: (m) => `<path d="${m('M324 380L366 380')}"/>` + [331, 338, 345, 352, 359].map((x) => `<path stroke-dasharray="none" d="${m(`M${x} 384V404`)}"/>`).join(''),
    ourlet: 'M94 400C160 406 240 406 306 400',
    cotes: true,
    plis: (m) => `<path d="${m('M306 192C302 232 292 264 270 296C292 276 303 250 306 222Z')}"/><path d="${m('M305 352C284 372 258 380 230 378C260 388 288 384 306 370Z')}"/><path d="${m('M325 330C336 338 350 338 364 330C352 350 338 350 325 344Z')}"/>`,
    manche: (m) => `<path d="${m('M300 102C314 130 315 162 306 192')}"/>`,
    impression: { x: 137, y: 126, l: 126 }, coeur: { x: 236, y: 154, l: 40 },
  },
};
FORMES.capuche = { ...FORMES.sweat, impression: { x: 138, y: 212, l: 124 }, coeur: { x: 236, y: 166, l: 38 }, capuche: true };

const col = { devant: 'M154 80C160 112 180 128 200 128C220 128 240 112 246 80', derriere: 'M154 80C166 92 184 96 200 96C216 96 234 92 246 80' };

function haut(type, face, c, id) {
  const f = FORMES[type], devant = face === 'devant';
  const demi = f.corps[0], g = miroir(demi).replace(/^M/, '');
  const contour = `${demi}${devant ? 'C240 112 220 128 200 128' : 'C234 92 216 96 200 96'}`;
  // Moitié droite puis moitié gauche, fermées sur l'axe : la couture du milieu ne se voit pas.
  const moitie = (d) => `<path d="${d}Z"/>`;
  const trait = `<path d="${demi}"/><path d="M${g}"/>`;
  const im = f.impression, x = f.coeur;
  const corps = `<g fill="${c.base}">${moitie(contour)}${moitie(miroir(contour))}<path d="M199 ${devant ? 126 : 95}H201V435H199Z"/></g>`;
  const ombres = `<g fill="${c.ombre}">${deux(f.plis)}</g>`;
  const lignes = `<g fill="none" stroke="${c.ligne}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${trait}${deux(f.manche)}<path d="${col[face]}"/><path stroke-width="1.600" d="${devant ? 'M146 82C152 124 176 140 200 140C224 140 248 124 254 82' : 'M146 82C164 104 182 108 200 108C218 108 236 104 254 82'}"/>`
    + (f.cotes ? `<path d="${f.ourlet}"/>` + Array.from({ length: 24 }, (_, i) => `<path stroke-width="1.400" d="M${101 + i * 8.6} ${407 - Math.abs(i - 11.5) * 0.2}V428"/>`).join('') : `<path stroke-dasharray="6 5" d="${f.ourlet}"/>`)
    + `<g stroke-dasharray="6 5">${deux(f.bords)}</g></g>`;
  let plus = '', fond = '';
  if (f.capuche && devant) {
    fond = `<path fill="${c.ombre}" stroke="${c.ligne}" stroke-width="2" d="M148 88C140 58 164 44 200 44C236 44 260 58 252 88C240 116 220 128 200 128C180 128 160 116 148 88Z"/>`;
    plus = `<g fill="${c.base}" stroke="${c.ligne}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M256 84C252 116 226 142 190 160C178 150 172 146 168 142C206 134 232 112 240 74Z"/><path d="M144 84C148 116 174 142 210 160C222 150 228 146 232 142C194 134 168 112 160 74Z"/><path fill="none" d="M182 152V214M218 152V206"/><path fill="none" stroke-width="5" d="M182 208V216M218 200V208"/><path d="M146 396V362L172 314H228L254 362V396Z"/><path fill="none" stroke-dasharray="6 5" d="M153 390V364L176 321H224L247 364V390"/></g>`;
  } else if (f.capuche) {
    plus = `<g fill="${c.base}" stroke="${c.ligne}" stroke-width="2" stroke-linejoin="round"><path d="M142 82C130 112 138 150 160 172C184 194 216 194 240 172C262 150 270 112 258 82C240 98 220 102 200 102C180 102 160 98 142 82Z"/><path fill="${c.ombre}" stroke="none" d="M160 172C184 194 216 194 240 172C250 162 257 150 261 137C244 162 222 172 200 172C178 172 156 162 139 137C143 150 150 162 160 172Z"/><path fill="none" d="M200 102V188"/></g>`;
  }
  const encre = devant
    ? `<g color="${c.encre}">${logo(id, x.x, x.y, x.l)}</g>`
    : `<svg x="${im.x}" y="${im.y}" width="${im.l}" height="${im.l * 1.2}" viewBox="0 0 300 360" overflow="visible" color="${c.encre}">${dos(id)}</svg>`;
  // L'intérieur du dos se voit par le col quand on regarde devant.
  const interieur = devant && !f.capuche ? `<path fill="${c.ombre}" stroke="${c.ligne}" stroke-width="2" d="M154 80C166 92 184 96 200 96C216 96 234 92 246 80C240 112 220 128 200 128C180 128 160 112 154 80Z"/>` : '';
  return fond + interieur + cintre(devant ? 74 : 70) + corps + ombres + lignes + plus + encre;
}

function tote(face, c, id) {
  const anse = (dx) => `<path d="M${150 + dx} 186C${150 + dx} 120 190 74 197 36M${250 - dx} 186C${250 - dx} 120 210 74 203 36"/>`;
  return `<g fill="none" stroke="#8a8a90" stroke-width="5" stroke-linecap="round"><path d="M200 44C200 30 213 32 213 19A13 13 0 1 0 187 18"/></g>
    <g fill="none" stroke="${c.ligne}" stroke-width="17">${anse(0)}</g><g fill="none" stroke="${c.base}" stroke-width="13">${anse(0)}</g>
    <path fill="${c.base}" stroke="${c.ligne}" stroke-width="2" stroke-linejoin="round" d="M92 178C160 184 240 184 308 178C312 260 314 350 310 440C240 446 160 446 90 440C86 350 88 260 92 178Z"/>
    <path fill="${c.ombre}" d="M310 440C286 420 276 396 274 362C284 392 296 404 312 410ZM90 440C112 424 122 404 126 380C116 400 104 408 88 412Z"/>
    <g fill="none" stroke="${c.ligne}" stroke-width="2" stroke-dasharray="6 5"><path d="M94 198C160 204 240 204 307 198"/><path d="M142 190H158V210H142ZM242 190H258V210H242Z"/></g>
    <svg x="129" y="${face === 'devant' ? 250 : 232}" width="142" height="${142 * 1.2}" viewBox="0 0 300 360" overflow="visible" color="${c.encre}">${face === 'devant' ? logo(id, 60, 40, 180) : dos(id)}</svg>`;
}

/** Un vêtement complet : pièce, face, coloris, projet. */
export function vetement(piece, face, coloris, id, attr = '') {
  const c = COLORIS[coloris];
  return `<svg class="vetement" viewBox="0 0 400 470" ${attr}>${piece === 'tote' ? tote(face, c, id) : haut(piece, face, c, id)}</svg>`;
}
