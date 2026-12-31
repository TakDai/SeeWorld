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

  const boutonMouvement = $('mouvement');
  const mediaMouvement = matchMedia('(prefers-reduced-motion: reduce)');
  const animationsCartes = new Set();
  let preferenceMouvement = null;
  try {
    const valeur = localStorage.getItem('steamplus-mouvement');
    if (valeur === 'on' || valeur === 'off') preferenceMouvement = valeur;
  } catch { /* stockage indisponible */ }
  let mouvementActif = preferenceMouvement ? preferenceMouvement === 'on' : !mediaMouvement.matches;
  const appliquerMouvement = () => {
    racine.dataset.mouvement = mouvementActif ? 'on' : 'off';
    boutonMouvement.setAttribute('aria-pressed', String(mouvementActif));
    boutonMouvement.textContent = mouvementActif ? 'Animations activées' : 'Animations en pause';
    if (!mouvementActif) {
      for (const animation of animationsCartes) animation.cancel();
      animationsCartes.clear();
      document.querySelector('.selection').classList.remove('selection-animee');
    }
  };
  appliquerMouvement();
  boutonMouvement.hidden = false;
  boutonMouvement.addEventListener('click', () => {
    mouvementActif = !mouvementActif;
    preferenceMouvement = mouvementActif ? 'on' : 'off';
    try { localStorage.setItem('steamplus-mouvement', preferenceMouvement); } catch { /* stockage indisponible */ }
    appliquerMouvement();
  });
  mediaMouvement.addEventListener('change', () => {
    if (preferenceMouvement) return;
    mouvementActif = !mediaMouvement.matches;
    appliquerMouvement();
  });
  const ruban = document.querySelector('.ruban');
  if ('IntersectionObserver' in window) {
    const observateurRuban = new IntersectionObserver(([entree]) => {
      ruban.dataset.visible = String(entree.isIntersecting);
    });
    observateurRuban.observe(ruban);
    const observateurFonctions = new IntersectionObserver((entrees) => {
      for (const entree of entrees) {
        if (!entree.isIntersecting) continue;
        if (mouvementActif) entree.target.classList.add('apparition');
        observateurFonctions.unobserve(entree.target);
      }
    }, { threshold: 0.1 });
    document.querySelectorAll('.fonction').forEach((element) => observateurFonctions.observe(element));
  } else {
    ruban.dataset.visible = 'true';
  }

  const galerie = $('galerie');
  const cartes = [...galerie.children];
  const recherche = $('recherche');
  const ordre = $('ordre');
  const plus = $('plus');
  const normaliser = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr');
  const limite = 8;
  let ouvert = false;
  const afficher = (animer = false) => {
    const positions = new Map();
    if (animer && mouvementActif) {
      for (const animation of animationsCartes) animation.cancel();
      animationsCartes.clear();
      for (const carte of cartes) {
        if (!carte.hidden) positions.set(carte, carte.getBoundingClientRect());
      }
    }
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
    if (animer && mouvementActif && typeof Element.prototype.animate === 'function') {
      const deplacements = [];
      for (const carte of visibles) {
        const avant = positions.get(carte), apres = carte.getBoundingClientRect();
        if (apres.bottom < 0 || apres.top > innerHeight) continue;
        const dx = avant ? avant.left - apres.left : 0;
        const dy = avant ? avant.top - apres.top : 0;
        if (!avant || Math.abs(dx) + Math.abs(dy) > 1) deplacements.push({ carte, dx, dy, avant });
      }
      for (const { carte, dx, dy, avant } of deplacements) {
        const frames = avant && Math.abs(dx) + Math.abs(dy) < 600
          ? [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }]
          : [{ opacity: 0.5 }, { opacity: 1 }];
        const animation = carte.animate(frames, { duration: 300, easing: 'ease-out' });
        animationsCartes.add(animation);
        animation.onfinish = animation.oncancel = () => animationsCartes.delete(animation);
      }
    }
    $('vide').hidden = correspondances.length !== 0;
    $('compte-jeux').textContent = `${visibles.size} jeu${visibles.size > 1 ? 'x' : ''} affiché${visibles.size > 1 ? 's' : ''} sur ${correspondances.length}`;
    plus.hidden = Boolean(terme) || correspondances.length <= limite;
    plus.setAttribute('aria-expanded', String(ouvert));
    plus.textContent = ouvert ? 'Afficher moins' : `Voir les ${correspondances.length} jeux`;
  };
  recherche.addEventListener('input', () => { ouvert = false; afficher(); });
  ordre.addEventListener('change', () => afficher(true));
  plus.addEventListener('click', () => { ouvert = !ouvert; afficher(true); plus.focus(); });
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
      const selection = document.querySelector('.selection');
      selection.classList.remove('selection-animee');
      if (mouvementActif) {
        void selection.offsetWidth;
        selection.classList.add('selection-animee');
      }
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
