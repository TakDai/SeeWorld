(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const racine = document.documentElement;
  const theme = $('theme');
  theme.hidden = false;
  $('tirer').hidden = false;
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
    window.Saisons?.refaire();
  });

  // Pause commune aux décors du site et aux mouvements des boîtes.
  const mouvement = $('mouvement');
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const enCours = new Set();
  let preference = null;
  try { preference = localStorage.getItem('steamplus-mouvement'); } catch { /* stockage indisponible */ }
  let actif = preference ? preference === 'on' : !media.matches;
  function arreter() {
    for (const animation of enCours) animation.cancel();
    enCours.clear();
  }
  function animer(element, etapes, duree, delai = 0) {
    if (!actif || !element.animate) return;
    const animation = element.animate(etapes, { duration: duree, delay: delai, easing: 'cubic-bezier(.22,.7,.25,1)', fill: 'backwards' });
    enCours.add(animation);
    animation.onfinish = animation.oncancel = () => enCours.delete(animation);
  }
  function reglages() {
    racine.dataset.mouvement = actif ? 'on' : 'off';
    racine.toggleAttribute('data-arret', !actif);
    racine.toggleAttribute('data-anime', actif);
    if (!actif) arreter();
    mouvement.title = actif ? 'Mettre les animations en pause' : 'Activer les animations';
    mouvement.setAttribute('aria-label', mouvement.title);
    mouvement.hidden = false;
  }
  reglages();
  mouvement.addEventListener('click', () => {
    actif = !actif;
    preference = actif ? 'on' : 'off';
    try { localStorage.setItem('steamplus-mouvement', preference); } catch { /* stockage indisponible */ }
    reglages();
    window.Saisons?.refaire();
  });
  media.addEventListener('change', () => {
    if (preference) return;
    actif = !media.matches;
    reglages();
    window.Saisons?.refaire();
  });
  window.addEventListener('resize', arreter);

  const etagere = $('etagere'), rayon = etagere.parentElement, fiche = $('fiche-jeu');
  // Temps fictifs, sans accès au compte du visiteur.
  const locaux = [
    [1145360, "Hades", 18],
    [1086940, "Baldur's Gate 3", 10450],
    [620, "Portal 2", 1420],
    [413150, "Stardew Valley", 6950],
    [1245620, "ELDEN RING", 11200],
    [730, "Counter-Strike 2", 42800],
    [427520, "Factorio", 9600],
    [753640, "Outer Wilds", 0],
    [1055540, "A Short Hike", 9],
    [570, "Dota 2", 45],
    [780290, "Gloomhaven", 11],
    [1092790, "Inscryption", 0],
    [638230, "Journey", 15],
    [220200, "Kerbal Space Program", 0],
    [550, "Left 4 Dead 2", 430],
    [412020, "Metro Exodus", 200],
    [275850, "No Man's Sky", 0],
    [2310, "Quake", 34],
    [294100, "RimWorld", 456],
    [440, "Team Fortress 2", 3120],
    [1659420, "UNCHARTED™: Legacy of Thieves Collection", 0],
    [892970, "Valheim", 43],
    [230410, "Warframe", 201],
    [268500, "XCOM® 2", 78],
    [638970, "Yakuza 0", 0],
    [1782120, "ZERO Sievert", 55]
  ].map(([id, nom, minutes]) => ({ id, nom, minutes, src: './covers/' + id + '.webp' }));
  const versSteam = jeu => 'https://store.steampowered.com/app/' + jeu.id + '/';
  const auSort = liste => liste[Math.floor(Math.random() * liste.length)];
  const alphabet = (a, b) => a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base' });
  function melanger(liste) {
    const copie = [...liste];
    for (let k = copie.length - 1; k > 0; k--) {
      const i = Math.floor(Math.random() * (k + 1));
      [copie[k], copie[i]] = [copie[i], copie[k]];
    }
    return copie;
  }

  function illustrer(img, jeu) {
    img.onerror = () => {
      img.onerror = null;
      img.src = './favicon.svg';
      img.classList.add('paysage');
    };
    img.classList.remove('paysage');
    img.src = jeu.src;
  }
  function indiquer(jeu) {
    const duree = !jeu.minutes ? 'Jamais lancé' : jeu.minutes < 60 ? jeu.minutes + ' min de jeu' : Math.floor(jeu.minutes / 60) + ' h de jeu';
    $('position').textContent = (rayonJeux.indexOf(jeu) + 1) + ' / ' + rayonJeux.length;
    $('statut').textContent = 'Bibliothèque d’exemple · ' + duree;
    $('statut').hidden = false;
  }
  const main = [locaux[0], locaux[3], locaux[4]];
  let rayonJeux = [], trie = false;
  function placerDos() {
    [$('gauche'), $('droite')].forEach((bouton, i) => {
      const jeu = main[i + 1];
      bouton.hidden = !jeu;
      if (!jeu) return;
      bouton.setAttribute('aria-label', 'Choisir ' + jeu.nom);
      illustrer(bouton.querySelector('img'), jeu);
    });
  }
  function choisir(jeu, tirage = false, auto = false) {
    arreter();
    const anciens = main.filter(j => j && j.id !== jeu.id);
    main[0] = jeu;
    indiquer(jeu);
    main[1] = anciens[0];
    main[2] = anciens[1];
    placerDos();
    const titre = $('nom-selection');
    titre.textContent = jeu.nom;
    titre.style.fontSize = jeu.nom.length > 14 ? '.68em' : '';
    fiche.href = versSteam(jeu);
    fiche.title = 'Voir ' + jeu.nom + ' sur Steam';
    fiche.setAttribute('aria-label', fiche.title + ', nouvel onglet');
    illustrer($('image-selection'), jeu);
    if (!auto) $('annonce').textContent = 'Ce soir, c’est ' + jeu.nom + '.';
    for (const enfant of etagere.children) enfant.setAttribute('aria-pressed', String(enfant.dataset.id === String(jeu.id)));
    const gagnant = etagere.querySelector('[aria-pressed="true"]');
    if (gagnant && !auto && rayon.scrollWidth > rayon.clientWidth) {
      rayon.scrollLeft += gagnant.getBoundingClientRect().left + gagnant.offsetWidth / 2 - rayon.clientWidth / 2;
    }
    if (!actif) return;
    if (tirage) animer($('tirer').querySelector('svg'), [{transform:'rotate(0)'},{transform:'rotate(360deg)'}], 660);
    let delai = 0;
    if (gagnant && tirage) {
      const index = rayonJeux.findIndex(j => j.id === jeu.id);
      const n = rayonJeux.length;
      for (let i = 0; i < n; i++) {
        const boite = etagere.children[(index + i + 1) % n];
        const passage = Math.round(500 * Math.pow(i / n, 1.45));
        animer(boite, [{ translate: '0 0' }, { translate: '0 -13px', offset: .37 }, { translate: '0 0' }], 235, passage);
      }
      delai = 460;
    }
    const cible = fiche.getBoundingClientRect();
    const depart = gagnant?.getBoundingClientRect();
    const x = depart ? depart.left + depart.width / 2 - cible.left - cible.width / 2 : 0;
    const y = depart ? depart.top + depart.height * .25 - cible.top - cible.height / 2 : 40;
    const vol = depart ? [
      { transform: 'translate(' + x + 'px,' + y + 'px) rotate(4deg) scale(.16)', opacity: .15 },
      { transform: 'translate(0,' + y * .72 + 'px) rotate(10deg) scale(.38)', opacity: 1, offset: .46 }
    ] : [{ transform: 'translateY(12%) rotate(9deg) scale(.85)', opacity: .5 }];
    animer(fiche, [...vol, { transform: 'translateY(-3%) rotate(-7deg) scale(1.035)', offset: .83 }, { transform: 'rotate(-4deg)' }], 730, delai);
  }
  placerDos();
  $('gauche').onclick = () => choisir(main[1]);
  $('droite').onclick = () => choisir(main[2]);

  function composer(jeux, anime = true) {
    rayonJeux = jeux;
    const fragment = document.createDocumentFragment();
    for (const jeu of jeux) {
      const bouton = document.createElement('button');
      bouton.type = 'button';
      bouton.className = 'tranche';
      bouton.dataset.id = jeu.id;
      bouton.setAttribute('aria-pressed', String(main[0].id === jeu.id));
      bouton.style.setProperty('--h', 'calc(var(--hauteur) * ' + (.79 + ((jeu.id * 17) % 22) / 100) + ')');
      bouton.title = jeu.nom;
      const image = new Image();
      image.alt = '';
      image.loading = 'lazy';
      illustrer(image, jeu);
      const nom = document.createElement('span');
      nom.textContent = jeu.nom;
      bouton.append(image, nom);
      bouton.onclick = () => choisir(jeu);
      fragment.append(bouton);
    }
    etagere.replaceChildren(fragment);
    rayon.scrollLeft = 0;
    if (anime) [...etagere.children].forEach((boite, i) => animer(boite, [
      { opacity: .2, translate: '0 20%' }, { opacity: 1, translate: '0 -5%', offset: .76 }, { translate: '0 0' }
    ], 470, i * 18));
  }
  function reordonner(parent, suite) {
    const avant = new Map([...parent.children].map(item => [item, item.getBoundingClientRect().left]));
    parent.replaceChildren(...suite);
    const trajets = suite.map(item => avant.get(item) - item.getBoundingClientRect().left);
    suite.forEach((item, i) => animer(item, [
      { translate: trajets[i] + 'px 0' }, { translate: trajets[i] * .53 + 'px -17px', offset: .45 }, { translate: '0 0' }
    ], 590, (i % 7) * 29));
  }
  function triRayon() {
    $('trier').querySelector('span').textContent = trie ? 'Mélanger' : 'Trier de A à Z';
    $('trier').title = trie ? 'Mélanger les boîtes de cette étagère' : 'Trier cette étagère par titre';
  }
  $('trier').onclick = () => {
    arreter();
    trie = !trie;
    rayonJeux = trie ? [...rayonJeux].sort(alphabet) : melanger(rayonJeux);
    const boutons = new Map([...etagere.children].map(b => [Number(b.dataset.id), b]));
    reordonner(etagere, rayonJeux.map(j => boutons.get(j.id)));
    triRayon();
    indiquer(main[0]);
    $('annonce').textContent = trie ? 'Étagère rangée de A à Z.' : 'Étagère mélangée.';
  };
  $('trier').hidden = false;
  document.querySelector('.bibliotheque').hidden = false;
  triRayon();
  composer(locaux, false);


  indiquer(main[0]);
  const candidats = () => {
    const courts = locaux.filter(jeu => jeu.minutes < 60);
    const liste = courts.length ? courts : locaux;
    return liste.length > 1 ? liste.filter(jeu => jeu !== main[0]) : liste;
  };
  $('tirer').onclick = () => choisir(auSort(candidats()), true);
  $('tirer').title = 'Priorité aux jeux lancés moins d’une heure';
  function parcourir(pas) {
    const n = rayonJeux.length;
    choisir(rayonJeux[(rayonJeux.indexOf(main[0]) + pas + n) % n]);
  }
  $('avant').onclick = () => parcourir(-1);
  $('apres').onclick = () => parcourir(1);

  const apercus = {
    accueil: ['Accueil de SteamPlus avec tirage au sort et temps de jeu', $('conseil').textContent],
    rangement: ['Aperçu des jeux non catégorisés et de leur destination', 'Vérifie les jeux sans collection. Le tri ciblé conserve tes collections existantes et tes favoris.'],
    statistiques: ['Temps de jeu et heures par genre dans SteamPlus', 'Filtre tes jeux par genre, par durée ou par progression. Tu peux exporter ta sélection en CSV ou en JSON.']
  };
  const vues = document.querySelector('.vues');
  vues.hidden = false;
  for (const bouton of vues.children) {
    bouton.onclick = () => {
      const cle = bouton.dataset.vue;
      if (bouton.getAttribute('aria-pressed') === 'true') return;
      for (const autre of vues.children) autre.setAttribute('aria-pressed', String(autre === bouton));
      const [alt, texte] = apercus[cle];
      $('capture').src = $('agrandir').href = './apercus/' + cle + '.png';
      $('capture').alt = alt;
      $('conseil').textContent = texte;
      animer($('capture'), [{opacity:.4,translate:'0 6px'},{opacity:1,translate:'0 0'}],280);
    };
  }

  // Démonstration du tirage sans requête supplémentaire. La première interaction rend la main.
  let guide = true;
  for (const event of ['pointerdown', 'keydown']) {
    document.addEventListener(event, () => { guide = false; }, { once: true });
  }
  setInterval(() => {
    if (!guide || !actif || document.hidden || rayon.matches(':hover') || fiche.closest('.selection').matches(':hover') || enCours.size) return;
    if (rayon.getBoundingClientRect().top > innerHeight || fiche.getBoundingClientRect().top < 0) return;
    const eligibles = new Set(candidats().map(j => j.id));
    const visibles = [...etagere.children].filter(b => {
      const r = b.getBoundingClientRect();
      return eligibles.has(Number(b.dataset.id)) && r.left >= 0 && r.right <= innerWidth && !main.some(j => j.id === Number(b.dataset.id));
    });
    if (!visibles.length) return;
    const id = Number(auSort(visibles).dataset.id);
    choisir(rayonJeux.find(j => j.id === id), true, true);
  }, 9300);

  const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
  function calculer() {
    const prix = Number($('prix').value), heures = Number($('heures').value);
    $('vp').textContent = prix + ' €';
    $('vh').textContent = heures + ' h';
    $('cout').textContent = euros.format(prix / heures) + ' / h';
  }
  $('prix').oninput = $('heures').oninput = calculer;
  calculer();
  const mini = document.querySelector('.mini-rayon');
  for (const jeu of [locaux[3], locaux[1], locaux[0], locaux[8]]) {
    const img = new Image();
    img.alt = '';
    img.src = jeu.src;
    img.dataset.nom = jeu.nom;
    mini.append(img);
  }
  let range = false;
  $('ranger').onclick = () => {
    range = !range;
    const images = [...mini.children];
    reordonner(mini, range ? images.sort((a,b) => a.dataset.nom.localeCompare(b.dataset.nom, 'fr')) : melanger(images));
    $('ranger').textContent = range ? 'Mélanger' : 'Trier de A à Z';
  };
  const details = [...document.querySelectorAll('.recit details')];
  for (const element of details) {
    element.addEventListener('toggle', () => {
      if (element.open) {
        for (const autre of details) if (autre !== element) autre.open = false;
        if (element.getBoundingClientRect().top < 0) element.scrollIntoView();
      }
    });
  }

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
