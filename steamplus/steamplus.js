(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const racine = document.documentElement;
  const theme = $('theme');
  theme.hidden = false;
  $('tirer').hidden = false;
  $('outils-galerie').hidden = false;
  $('pied-galerie').hidden = false;
  const nomsThemes = { auto: 'automatique', jour: 'clair', nuit: 'sombre' };
  const montrerTheme = () => {
    const nom = nomsThemes[racine.dataset.theme] || nomsThemes.auto;
    theme.title = `Thème ${nom}`;
    theme.setAttribute('aria-label', `Thème ${nom}. Changer le thème`);
  };
  montrerTheme();
  theme.addEventListener('click', () => {
    const suivant = { auto: 'jour', jour: 'nuit', nuit: 'auto' }[racine.dataset.theme] || 'auto';
    racine.dataset.theme = suivant;
    try { suivant === 'auto' ? localStorage.removeItem('seeworld-theme') : localStorage.setItem('seeworld-theme', suivant); } catch { /* stockage indisponible */ }
    montrerTheme();
  });

  const galerie = $('galerie');
  const cartes = [...galerie.children];
  const recherche = $('recherche');
  const ordre = $('ordre');
  const plus = $('plus');
  const normaliser = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr');
  const limite = 8;
  let ouvert = false;
  const afficher = () => {
    const terme = normaliser(recherche.value.trim());
    const triees = [...cartes];
    if (ordre.value !== 'selection') {
      const sens = ordre.value === 'az' ? 1 : -1;
      triees.sort((a, b) => sens * a.dataset.title.localeCompare(b.dataset.title, 'fr', { sensitivity: 'base' }));
    }
    const correspondances = triees.filter((carte) => normaliser(carte.dataset.title).includes(terme));
    const visibles = new Set(terme || ouvert ? correspondances : correspondances.slice(0, limite));
    const fragment = document.createDocumentFragment();
    for (const carte of triees) { carte.hidden = !visibles.has(carte); fragment.append(carte); }
    galerie.append(fragment);
    $('vide').hidden = correspondances.length !== 0;
    $('compte-jeux').textContent = `${visibles.size} jeu${visibles.size > 1 ? 'x' : ''} affiché${visibles.size > 1 ? 's' : ''} sur ${correspondances.length}`;
    plus.hidden = Boolean(terme) || correspondances.length <= limite;
    plus.setAttribute('aria-expanded', String(ouvert));
    plus.textContent = ouvert ? 'Afficher moins' : `Voir les ${correspondances.length} jeux`;
  };
  recherche.addEventListener('input', () => { ouvert = false; afficher(); });
  ordre.addEventListener('change', afficher);
  plus.addEventListener('click', () => { ouvert = !ouvert; afficher(); plus.focus(); });
  afficher();

  let dernier = '1145360', demande = 0;
  $('tirer').addEventListener('click', () => {
    const possibles = cartes.filter((c) => c.dataset.id !== dernier);
    if (!possibles.length) return;
    const carte = possibles[Math.floor(Math.random() * possibles.length)];
    const id = carte.dataset.id, nom = carte.dataset.title, numero = ++demande;
    const image = new Image();
    image.onload = () => {
      if (numero !== demande) return;
      dernier = id;
      $('image-selection').src = image.src;
      $('nom-selection').textContent = nom;
      $('fiche-jeu').href = `https://store.steampowered.com/app/${id}/`;
      $('fiche-jeu').setAttribute('aria-label', `Fiche Steam de ${nom}, nouvel onglet`);
      $('annonce').textContent = `Jeu sélectionné : ${nom}`;
    };
    image.onerror = () => { if (numero === demande) $('annonce').textContent = 'Couverture indisponible. Réessaie le tirage.'; };
    image.src = `./covers/${id}.webp`;
  });

  const fichiers = [
    [document.querySelector('[data-fichier="windows"]'), /setup.*\.exe$/i],
    [document.querySelector('[data-fichier="portable"]'), /portable.*\.zip$/i],
    [document.querySelector('[data-fichier="linux"]'), /linux.*\.tar\.gz$/i]
  ];
  fetch('https://api.github.com/repos/TakDai/SteamPlus/releases/latest', { headers: { Accept: 'application/vnd.github+json' } })
    .then((r) => { if (!r.ok) throw new Error('Versions indisponibles'); return r.json(); })
    .then((version) => {
      for (const [lien, motif] of fichiers) {
        const fichier = (version.assets || []).find((a) => motif.test(a.name));
        if (lien && fichier?.browser_download_url?.startsWith('https://github.com/TakDai/SteamPlus/releases/download/')) lien.href = fichier.browser_download_url;
      }
      if (version.tag_name) $('version').textContent = `Version ${version.tag_name.replace(/^v/i, '')}.`;
    }).catch(() => { /* les liens vers la dernière version restent disponibles */ });
})();
