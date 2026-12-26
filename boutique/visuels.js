/* Les visuels imprimés dans le dos : un par projet, en une seule encre (currentColor), dans un cadre de 300 × 360.
   Que du dessin, aucun texte. Chacun reprend l'idée du site. Les mêmes tracés servent aux fichiers d'impression. */
import { LOGOS, TERRE } from './logos.js';

const n = (x) => Math.round(x * 10) / 10;
const suite = (nb, f) => Array.from({ length: nb }, (_, i) => f(i)).join('');
const trait = (l, c) => `<g fill="none" stroke="currentColor" stroke-width="${l}" stroke-linecap="round" stroke-linejoin="round">${c}</g>`;

export const logo = (id, x, y, l) => { const [v, c] = LOGOS[id]; return `<svg x="${x}" y="${y}" width="${l}" height="${l}" viewBox="${v}" overflow="visible">${c}</svg>`; };

const METIERS = [
  'M3 8a2.500 2.500 0 0 0 2.500-2.500h13A2.500 2.500 0 0 0 21 8v8a2.500 2.500 0 0 0-2.500 2.500h-13A2.500 2.500 0 0 0 3 16ZM14 6v12', // ticket
  'M9 18V6l11-2v12M9 18a3 3 0 1 1-6 0a3 3 0 1 1 6 0M20 16a3 3 0 1 1-6 0a3 3 0 1 1 6 0', // musique
  'M12 3l8 3v6c0 5-3.500 7.500-8 9c-4.500-1.500-8-4-8-9V6Z', // modération
  'M4 11h16v9H4ZM3 7h18v4H3ZM12 7v13M12 7C7 7 7 2 10.500 3C12 3.500 12 5 12 7C12 5 12 3.500 13.500 3C17 2 17 7 12 7', // cadeau
  'M5 20V11M12 20V4M19 20v-6', // statistiques
  'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3M5 11a7 7 0 0 0 14 0M12 18v3', // vocal
  'M12 3l2.700 5.800l6.300.8l-4.600 4.400l1.200 6.300L12 17.200l-5.600 3.100l1.200-6.300L3 9.600l6.300-.8Z', // niveaux
  'M4 6h16v14H4ZM4 11h16M8 3v5M16 3v5', // événements
  'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4ZM10 21h4', // rappels
  'M4 4h16v16H4ZM8 12l3 3l5-6', // vote
  'M6 21V4h12v17M3 21h18M14.500 12v1', // bienvenue
  'M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18M12 8a4 4 0 1 1 0 8a4 4 0 1 1 0-8', // économie
];

const VISUELS = {
  // L'œil en lignes de niveau, le monde au milieu.
  seeworld() {
    const oeil = (l, h) => `M${n(150 - l)} 180C${n(150 - l * 0.55)} ${n(180 - h)} ${n(150 + l * 0.55)} ${n(180 - h)} ${n(150 + l)} 180C${n(150 + l * 0.55)} ${n(180 + h)} ${n(150 - l * 0.55)} ${n(180 + h)} ${n(150 - l)} 180Z`;
    const lignes = suite(9, (i) => `<path d="${oeil(148 - i * 7.5, 214 - i * 17)}"/>`);
    return trait(3, lignes) + `<svg x="102" y="132" width="96" height="96" viewBox="39 39 22 22">${TERRE}</svg>`;
  },

  // Un bot et ses douze métiers, en roue.
  openbots() {
    return trait(2.4, suite(12, (i) => { const a = (i / 12) * 2 * Math.PI - Math.PI / 2, x = 150 + 124 * Math.cos(a), y = 180 + 124 * Math.sin(a), c = Math.cos(a), s = Math.sin(a); return `<path d="M${n(150 + 66 * c)} ${n(180 + 66 * s)}L${n(150 + 92 * c)} ${n(180 + 92 * s)}"/><g transform="translate(${n(x - 21)} ${n(y - 21)}) scale(1.75)" stroke-width="2"><path d="${METIERS[i]}"/></g>`; }))
      + logo('openbots', 100, 130, 100);
  },

  // Quelqu'un écrit : les trois points, et leur vague.
  komeon() {
    return `<g fill="currentColor">${suite(6, (j) => suite(3, (i) => `<circle cx="${50 + i * 100}" cy="${30 + j * 60}" r="${n(17 + 11.5 * Math.sin(1.35 - i * 1.15 - j * 0.95))}"/>`))}</g>`;
  },

  // Le lys au-dessus de la Loire.
  tourangeaux() {
    return logo('tourangeaux', 22, 0, 256) + trait(6, suite(4, (j) => `<path d="M${10 + j * 14} ${280 + j * 22}${suite(7 - j, (i) => `q${10} ${-11} ${20} 0t${20} 0`)}"/>`));
  },

  // Le cadran d'une journée entière, l'aiguille en route.
  radio() {
    const cx = 150, cy = 180, traits = suite(96, (i) => {
      const a = (i / 96) * 2 * Math.PI - Math.PI / 2, h = i % 4 === 0, r1 = h ? 100 : 116 - 6 * Math.sin(i * 0.9), r2 = 148;
      return `<path stroke-width="${h ? 4.4 : 2.3}" d="M${n(cx + r1 * Math.cos(a))} ${n(cy + r1 * Math.sin(a))}L${n(cx + r2 * Math.cos(a))} ${n(cy + r2 * Math.sin(a))}"/>`;
    });
    return trait(2.3, traits) + trait(6, `<path d="M${cx} ${cy}L${n(cx + 84 * Math.cos(-0.7))} ${n(cy + 84 * Math.sin(-0.7))}"/>`)
      + `<circle cx="${cx}" cy="${cy}" r="15" fill="currentColor"/>` + trait(3, `<circle cx="${cx}" cy="${cy}" r="34"/><circle cx="${cx}" cy="${cy}" r="58"/>`);
  },

  // Puissance et couple, et le régime où ils se croisent.
  'multi-motors'() {
    return trait(3.2, `<path d="M14 24V326H292${suite(6, (i) => `M${60 + i * 42} 326V335`)}${suite(6, (i) => `M14 ${280 - i * 46}H5`)}"/>`)
      + `<g fill="none" stroke="currentColor" stroke-width="2.600" stroke-dasharray="7 7" stroke-linecap="round"><path d="M196 116V322M190 116H18"/></g>`
      + trait(6.5, '<path d="M26 214C64 140 104 104 148 102C200 100 240 136 284 222"/><path d="M26 306C96 276 152 190 202 108C228 64 254 48 286 64"/>')
      + '<circle cx="196.500" cy="116" r="12" fill="currentColor"/>';
  },

  // Un châssis vu de dessus. Il manque toujours un bras.
  'fix-my-drone'() {
    const helice = (x, y) => `<circle cx="${x}" cy="${y}" r="50"/><circle cx="${x}" cy="${y}" r="42" stroke-width="1.600"/><path d="M${x - 45} ${y - 7}C${x - 22} ${y - 16} ${x - 9} ${y - 7} ${x} ${y}C${x + 9} ${y + 7} ${x + 22} ${y + 16} ${x + 45} ${y + 7}"/><circle cx="${x}" cy="${y}" r="8" fill="currentColor"/>`;
    const bras = (x, y, X, Y) => { const a = Math.atan2(Y - y, X - x), p = (r, d) => `${n(x + r * Math.cos(a) - d * Math.sin(a))} ${n(y + r * Math.sin(a) + d * Math.cos(a))}`, L = Math.hypot(X - x, Y - y); return `M${p(0, 9)}L${p(L - 9, 9)}M${p(0, -9)}L${p(L - 9, -9)}`; };
    return trait(3.4, helice(54, 74) + helice(246, 74) + helice(54, 286)
      + `<path d="${bras(128, 156, 54, 74)}${bras(172, 156, 246, 74)}${bras(128, 204, 54, 286)}"/><rect x="116" y="122" width="68" height="116" rx="11"/><rect x="130" y="146" width="40" height="40" rx="4"/><path d="M130 158H124M130 174H124M176 158H170M176 174H170M142 206H158M142 218H158M150 122V104"/><circle cx="150" cy="166" r="8"/>`)
      + `<g fill="none" stroke="currentColor" stroke-width="3.400" stroke-dasharray="8 8" stroke-linecap="round" transform="translate(6 14) rotate(10 246 286)"><circle cx="246" cy="286" r="50"/><path d="${bras(190, 222, 246, 286)}"/></g>`;
  },

  // Une seule ligne de vol, à travers quatre portes, le drone au bout.
  'tete-de-piaf'() {
    const porte = (x, y, l, h, r) => `<path transform="rotate(${r} ${x} ${y})" d="M${x - l / 2} ${y + h / 2}V${y - h / 2}H${x + l / 2}V${y + h / 2}"/>`;
    const rotor = (x, y) => `<circle cx="${x}" cy="${y}" r="9"/><path d="M${x} ${y}L${258} ${40}"/>`;
    return trait(3.2, porte(72, 282, 78, 98, -8) + porte(222, 194, 60, 78, 7) + porte(92, 118, 46, 60, -5) + porte(186, 62, 34, 44, 8))
      + trait(7, '<path d="M4 352C36 344 54 314 74 280C108 228 170 306 218 252C260 204 226 152 188 166C146 182 168 252 236 190C288 140 232 84 176 100C142 110 120 132 94 120C58 104 76 56 126 62C168 66 208 60 236 46"/>')
      + trait(4, rotor(240, 26) + rotor(276, 24) + rotor(242, 56) + rotor(278, 54)) + '<circle cx="258" cy="40" r="7" fill="currentColor"/>';
  },

  // Tous les curseurs regardent la même cible.
  cursorhunter() {
    const cx = 196, cy = 142; let s = '';
    for (let j = 0; j < 8; j++) for (let i = 0; i < 7; i++) {
      const x = 21 + i * 43, y = 28 + j * 43.5; if (Math.hypot(x - cx, y - cy) < 48) continue;
      const a = (Math.atan2(cy - y, cx - x) * 180) / Math.PI + 135;
      s += `<path transform="translate(${x} ${n(y)}) rotate(${n(a)}) scale(1.12) translate(-7 -9)" d="M0 0V21L5.400 16L9 23.500L12.600 21.800L9.200 14.500L16 14Z"/>`;
    }
    return `<g fill="currentColor">${s}</g>` + trait(5, `<circle cx="${cx}" cy="${cy}" r="28"/><path d="M${cx} ${cy - 41}V${cy - 16}M${cx} ${cy + 41}V${cy + 16}M${cx - 41} ${cy}H${cx - 16}M${cx + 41} ${cy}H${cx + 16}"/>`);
  },

  // La lune sur une page lignée.
  nocturne() {
    const cx = 146, cy = 170, R = 118, mx = 196, my = 134, r = 96; let l = '';
    const plein = (a, b, y) => (b - a > 4 ? `<path stroke-width="11" stroke-linecap="butt" d="M${n(a)} ${n(y)}H${n(b)}"/>` : '');
    for (let y = 12; y <= 350; y += 16.9) {
      const d = R * R - (y - cy) ** 2, e = r * r - (y - my) ** 2;
      if (d <= 0) { l += `<path d="M2 ${n(y)}H298"/>`; continue; }
      const a = cx - Math.sqrt(d), b = cx + Math.sqrt(d);
      l += `<path d="M2 ${n(y)}H${n(a - 7)}"/>` + (b + 7 < 298 ? `<path d="M${n(b + 7)} ${n(y)}H298"/>` : '');
      if (e <= 0) { l += plein(a, b, y); continue; }
      const c = mx - Math.sqrt(e), f = mx + Math.sqrt(e);
      l += plein(a, Math.min(c, b), y) + (f < b - 12 ? plein(f, b, y) : '');
    }
    return trait(2.6, l);
  },

  // Un écran dans un écran, sans fin.
  '127il'() {
    return suite(8, (i) => { const k = 0.735 ** i, l = 292 * k, h = 206 * k, x = 4 + (292 - l) * 0.62, y = 58 + (206 - h) * 0.42; return trait(n(Math.max(1.6, 7 * k ** 0.6)), `<rect x="${n(x)}" y="${n(y)}" width="${n(l)}" height="${n(h)}" rx="${n(18 * k)}"/>`); })
      + trait(7, '<path d="M150 266V300M92 302H208"/>');
  },

  // La peau en lignes de niveau, soulevée par l'implant.
  inskin() {
    let l = '';
    for (let k = 0; k < 25; k++) {
      const y0 = 30 + k * 13.6; let d = '';
      for (let x = 2; x <= 298; x += 6) {
        const u = (x - 150) / 60, v = (y0 - 196) / 96, b = Math.exp(-(u * u + v * v) * 1.4);
        d += `${d ? 'L' : 'M'}${x} ${n(y0 - 46 * b + 3 * Math.sin(x / 23 + k * 0.8))}`;
      }
      l += `<path d="${d}"/>`;
    }
    return trait(2.7, l) + '<rect x="135" y="112" width="30" height="88" rx="15" transform="rotate(24 150 156)" fill="currentColor"/>';
  },

  // Une console : sept voies, chacune à son niveau.
  diligence() {
    const h = [0.36, 0.62, 0.2, 0.5, 0.78, 0.42, 0.3];
    return trait(3.2, suite(7, (i) => `<path d="M${24 + i * 42} 62V352"/><circle cx="${24 + i * 42}" cy="24" r="14"/><path d="M${24 + i * 42} 24L${n(24 + i * 42 + 13 * Math.cos(i * 1.7 - 2.4))} ${n(24 + 13 * Math.sin(i * 1.7 - 2.4))}"/>` + suite(9, (j) => `<path d="M${11 + i * 42} ${76 + j * 32}H${17 + i * 42}"/>`)))
      + suite(7, (i) => `<rect x="${7 + i * 42}" y="${n(66 + h[i] * 250)}" width="34" height="28" rx="5" fill="currentColor"/>`);
  },

  // Quatre-vingt-seize relevés, une seule coupure.
  superviseur() {
    return suite(96, (i) => { const x = 4 + (i % 24) * 12.3, y = 14 + Math.floor(i / 24) * 87, c = i === 62; return `<rect x="${n(x)}" y="${c ? y + 58 : y}" width="7" height="${c ? 14 : 72}" rx="2" fill="currentColor"/>`; });
  },
};

export const dos = (id) => VISUELS[id]();
