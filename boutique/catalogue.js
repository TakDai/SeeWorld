/* Le catalogue : un projet, son visuel, ses coloris. Les prix sont en centimes, livraison comprise à part. */
export const PIECES = {
  tee: { nom: 'T-shirt', prix: 2500, tailles: ['XS', 'S', 'M', 'L', 'XL', '2XL'] },
  sweat: { nom: 'Sweat', prix: 4200, tailles: ['XS', 'S', 'M', 'L', 'XL', '2XL'] },
  capuche: { nom: 'Sweat à capuche', prix: 4800, tailles: ['XS', 'S', 'M', 'L', 'XL', '2XL'] },
  tote: { nom: 'Tote bag', prix: 1800, tailles: [] },
};
export const PORT = 590;
// vitrine : la pièce et le coloris accrochés sur le portant d'accueil
export const PROJETS = [
  { id: 'radio', nom: 'Radio De D’JO', teinte: 'peche', vitrine: ['tee', 'noir'], visuel: 'Le cadran d’une journée entière, sans pause.' },
  { id: 'openbots', nom: 'OpenBots', teinte: 'bleu', vitrine: ['sweat', 'bleu'], visuel: 'Un bot et ses douze métiers, en roue.' },
  { id: 'fix-my-drone', nom: 'FixMyDrone', teinte: null, vitrine: ['tee', 'blanc'], visuel: 'Vu de dessus, il manque toujours un bras.' },
  { id: 'nocturne', nom: 'Pensées Nocturnes', teinte: 'lavande', vitrine: ['capuche', 'lavande'], visuel: 'La lune sur une page lignée.' },
  { id: 'multi-motors', nom: 'Multi-Motors', teinte: null, vitrine: ['tee', 'noir'], visuel: 'Puissance et couple, et le régime où ils se croisent.' },
  { id: 'tourangeaux', nom: 'Les Tourangeaux', teinte: 'jaune', vitrine: ['tote', 'jaune'], visuel: 'Le lys au-dessus de la Loire.' },
  { id: 'diligence', nom: 'Diligence', teinte: 'rose', vitrine: ['tee', 'blanc'], visuel: 'Sept voies de console, chacune à son niveau.' },
  { id: 'superviseur', nom: 'Superviseur', teinte: 'bleu', vitrine: ['sweat', 'noir'], visuel: 'Quatre-vingt-seize relevés, une seule coupure.' },
  { id: 'tete-de-piaf', nom: 'Tête de Piaf', teinte: 'peche', vitrine: ['tee', 'peche'], visuel: 'Une ligne de vol à travers quatre portes, sans coupure.' },
  { id: 'komeon', nom: 'Komeon', teinte: 'jaune', vitrine: ['capuche', 'noir'], visuel: 'Quelqu’un écrit : les trois points et leur vague.' },
  { id: 'inskin', nom: 'Inskin', teinte: 'menthe', vitrine: ['tee', 'menthe'], visuel: 'La peau en relevé de lignes, soulevée par l’implant.' },
  { id: 'cursorhunter', nom: 'CursorHunter', teinte: 'lavande', vitrine: ['tote', 'noir'], visuel: 'Tous les curseurs, une seule cible.' },
  { id: '127il', nom: '127IL', teinte: 'rose', vitrine: ['sweat', 'rose'], visuel: 'Un écran dans un écran, sans fin.' },
  { id: 'seeworld', nom: 'SEEWORLD', teinte: null, vitrine: ['tee', 'blanc'], visuel: 'Un œil en lignes fines, le monde au milieu.' },
];
