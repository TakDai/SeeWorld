/* Le catalogue de shop.seeworld.fr. Prix en centimes, à confirmer avant d'ouvrir la vente.
   modeles : ce qui s'imprime sur la pièce. coloris : les textiles proposés, plus la teinte du projet. */
const TEXTILES = ['noir', 'blanc', 'gris', 'sable', 'marine', 'sapin', 'bordeaux'];
const TAILLES = ['XS', 'S', 'M', 'L', 'XL', '2XL'];
export const PIECES = {
  tee: { nom: 'T-shirt', rayon: 'hauts', prix: 2500, tailles: TAILLES, modeles: ['logo', 'bande', 'dos'], coloris: TEXTILES },
  longues: { nom: 'Manches longues', rayon: 'hauts', prix: 2900, tailles: TAILLES, modeles: ['logo', 'bande', 'dos'], coloris: TEXTILES },
  sweat: { nom: 'Sweat', rayon: 'sweats', prix: 4200, tailles: TAILLES, modeles: ['logo', 'bande', 'dos'], coloris: TEXTILES },
  capuche: { nom: 'Capuche', rayon: 'sweats', prix: 4800, tailles: TAILLES, modeles: ['logo', 'bande', 'dos'], coloris: TEXTILES },
  tote: { nom: 'Tote bag', rayon: 'accessoires', prix: 1800, tailles: [], modeles: ['logo', 'bande', 'dos'], coloris: ['sable', 'noir', 'blanc', 'marine'] },
  casquette: { nom: 'Casquette', rayon: 'accessoires', prix: 2600, tailles: [], modeles: ['logo'], coloris: ['noir', 'sable', 'gris', 'marine', 'sapin', 'bordeaux'] },
  mug: { nom: 'Mug', rayon: 'accessoires', prix: 1600, tailles: [], modeles: ['logo', 'bande'], coloris: ['blanc', 'noir'] },
  stickers: { nom: 'Autocollants', rayon: 'accessoires', prix: 600, tailles: [], modeles: ['planche'], coloris: ['blanc', 'noir'] },
};
export const MODELES = { logo: 'Logo', bande: 'Bande', dos: 'Grand', planche: 'Planche de quatre' };
export const RAYONS = { selection: 'Sélection', hauts: 'T-shirts', sweats: 'Sweats', accessoires: 'Accessoires' };
export const PORT = 590;

// vitrine : [pièce, modèle, coloris, encre] sur le portant d'accueil. bande et dos : ce que montrent les dessins.
// adresse : shop.seeworld.fr/<adresse>/ ; « seeworld » est impossible, OVH confond avec le dossier du site.
// photo : la pièce exacte que porte la personne sur photos/<adresse>.jpg.
export const PROJETS = [
  { id: 'radio', adresse: 'radio-de-djo', nom: 'Radio De D’JO', teinte: 'peche', vitrine: ['tee', 'dos', 'noir', 'classique'], bande: 'La fréquence, l’aiguille.', dos: 'Un cadran et son aiguille.', photo: ['tee', 'dos', 'noir', 'classique'], portee: 'Homme de dos dans un studio de radio, t-shirt noir au cadran blanc' },
  { id: 'nocturne', adresse: 'pensees-nocturnes', nom: 'Pensées Nocturnes', teinte: 'lavande', vitrine: ['capuche', 'dos', 'marine', 'classique'], bande: 'Une nuit après l’autre.', dos: 'La lune, une maison éclairée.', photo: ['capuche', 'dos', 'marine', 'classique'], portee: 'Femme de dos, sweat à capuche bleu marine, lune et maison blanches' },
  { id: '127il', adresse: '127il', nom: '127IL', teinte: 'rose', vitrine: ['tee', 'dos', 'blanc', 'classique'], bande: 'Le programme, l’émission en cours.', dos: 'Une télé allumée.' },
  { id: 'openbots', adresse: 'openbots', nom: 'OpenBots', teinte: 'bleu', vitrine: ['sweat', 'dos', 'bleu', 'classique'], bande: 'Le bot, ses serveurs.', dos: 'Douze serveurs autour du bot, un qui appelle.', photo: ['sweat', 'logo', 'bleu', 'classique'], portee: 'Homme de face, sweat bleu ciel, logo OpenBots noir sur le cœur' },
  { id: 'tete-de-piaf', adresse: 'tete-de-piaf', nom: 'Tête de Piaf', teinte: 'peche', vitrine: ['tee', 'dos', 'noir', 'teinte'], bande: 'Trois oiseaux en formation.', dos: 'De face, un drone est un oiseau.' },
  { id: 'tourangeaux', adresse: 'les-tourangeaux', nom: 'Les Tourangeaux', teinte: 'jaune', vitrine: ['tote', 'bande', 'sable', 'classique'], bande: 'Le pont Wilson, la Loire.', dos: 'Le lys, une vague.', photo: ['tote', 'dos', 'sable', 'classique'], portee: 'Femme aux cheveux gris, tote bag écru, fleur de lys et vague noires' },
  { id: 'multi-motors', adresse: 'multi-motors', nom: 'Multi-Motors', teinte: null, vitrine: ['sweat', 'dos', 'gris', 'classique'], bande: 'Petit, moyen, gros.', dos: 'Un moteur, rien d’autre.' },
  { id: 'seeworld', adresse: 'oeil', nom: 'SEEWORLD', teinte: null, vitrine: ['tee', 'dos', 'blanc', 'classique'], bande: 'Un clin d’œil.', dos: 'L’œil, et la Terre dedans.' },
  { id: 'superviseur', adresse: 'superviseur', nom: 'Superviseur', teinte: 'bleu', vitrine: ['longues', 'dos', 'noir', 'teinte'], bande: 'Un serveur qui veille.', dos: 'Un battement, puis le calme.' },
  { id: 'fix-my-drone', adresse: 'fixmydrone', nom: 'FixMyDrone', teinte: null, vitrine: ['tee', 'dos', 'sable', 'classique'], bande: 'Quatre pièces sur un axe.', dos: 'Quatre étages sur un axe.' },
  { id: 'komeon', adresse: 'komeon', nom: 'Komeon', teinte: 'jaune', vitrine: ['capuche', 'dos', 'sapin', 'teinte'], bande: 'Quelqu’un écrit.', dos: 'Deux messages qui se croisent.' },
  { id: 'inskin', adresse: 'inskin', nom: 'Inskin', teinte: 'menthe', vitrine: ['tee', 'bande', 'menthe', 'classique'], bande: 'La bosse sous la peau.', dos: 'La peau, l’implant.' },
  { id: 'cursorhunter', adresse: 'cursorhunter', nom: 'CursorHunter', teinte: 'lavande', vitrine: ['tote', 'dos', 'noir', 'teinte'], bande: 'Cinq curseurs, un seul regarde ailleurs.', dos: 'Neuf curseurs, un seul regarde ailleurs.' },
  { id: 'diligence', adresse: 'diligence', nom: 'Diligence', teinte: 'rose', vitrine: ['longues', 'dos', 'bordeaux', 'teinte'], bande: 'Les niveaux.', dos: 'Cinq voies, une courbe.' },
];
