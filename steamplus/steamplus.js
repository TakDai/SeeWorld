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

  const galerie = $('galerie'), etagere = $('etagere'), rayon = etagere.parentElement;
  const recherche = $('recherche'), ordre = $('ordre'), fiche = $('fiche-jeu');
  const nombres = new Intl.NumberFormat('fr-FR');
  const locaux = [...galerie.children].map(carte => ({
    id: Number(carte.dataset.id), nom: carte.dataset.title, src: carte.querySelector('img').src
  }));
  const imagesLocales = new Map(locaux.map(jeu => [jeu.id, jeu.src]));
  const versSteam = jeu => 'https://store.steampowered.com/app/' + jeu.id + '/';
  const baseImage = jeu => 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/' + jeu.id + '/';
  const source = jeu => imagesLocales.get(jeu.id) || baseImage(jeu) + jeu.image;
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

  // Si une jaquette manque, garder le nom lisible et essayer la vignette du même jeu.
  function illustrer(img, jeu, miniature = false) {
    const petite = jeu.mini && baseImage(jeu) + jeu.mini;
    let secours = miniature && petite ? source(jeu) : petite;
    img.classList.remove('paysage');
    img.hidden = false;
    img.referrerPolicy = 'no-referrer';
    img.onerror = () => {
      if (secours) {
        img.classList.toggle('paysage', secours === petite);
        img.src = secours;
        secours = null;
      } else {
        img.onerror = null;
        img.src = './favicon.svg';
        img.classList.add('paysage');
      }
    };
    img.src = miniature && petite ? petite : source(jeu);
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
      illustrer(image, jeu, !!navigator.connection?.saveData);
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
    $('annonce').textContent = trie ? 'Étagère rangée de A à Z.' : 'Étagère mélangée.';
  };
  $('trier').hidden = false;
  document.querySelector('.bibliotheque').hidden = false;
  triRayon();
  composer(locaux, false);


  // Une seule page de jeux dans le DOM. Les deux navigations restent synchronisées.
  const normaliser = valeur => valeur.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr');
  const pages = lot => Math.max(1, Math.ceil(lot.total / lot.taille));
  let courant = null, catalogue = null, requete, attente;
  function local(q, tri) {
    const jeux = locaux.filter(j => normaliser(j.nom).includes(normaliser(q)));
    if (tri !== 'selection') jeux.sort(alphabet);
    if (tri === 'za') jeux.reverse();
    return { page: 1, total: jeux.length, taille: locaux.length, jeux, secours: true };
  }
  async function recevoir(page, q, tri, signal) {
    // Steam n'accepte que le classement alphabétique croissant.
    if (tri === 'za') {
      const base = courant?.q === q && !courant.secours ? courant : await recevoir(1, q, 'az', signal);
      const inverse = await recevoir(Math.max(1, pages(base) + 1 - page), q, 'az', signal);
      return { ...inverse, page, jeux: inverse.jeux.reverse() };
    }
    const params = new URLSearchParams({ page, q, ordre: tri });
    const reponse = await fetch('./catalogue.php?' + params, { signal });
    if (!reponse.ok) throw new Error('Boutique indisponible');
    const lot = await reponse.json();
    if (!Array.isArray(lot.jeux) || !lot.taille || lot.page !== page) throw new Error('Réponse incomplète');
    if (!q) catalogue = { total: lot.total, taille: lot.taille };
    return lot;
  }

  function afficher(lot, q, tri, tirage) {
    courant = { ...lot, q, tri };
    const derniere = pages(lot);
    const liste = document.createDocumentFragment();
    for (const jeu of lot.jeux) {
      const entree = document.createElement('li');
      entree.className = 'jeu';
      entree.dataset.id = jeu.id;
      const lien = document.createElement('a');
      lien.href = versSteam(jeu);
      lien.target = '_blank';
      lien.rel = 'noopener';
      lien.setAttribute('aria-label', jeu.nom + ' sur Steam, nouvel onglet');
      const img = new Image(300, 450);
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      illustrer(img, jeu);
      const nom = document.createElement('span');
      nom.textContent = jeu.nom;
      lien.append(img, nom);
      entree.append(lien);
      liste.append(entree);
    }
    galerie.replaceChildren(liste);
    $('vide').hidden = lot.jeux.length > 0;
    $('vide').textContent = lot.total && !lot.jeux.length ? 'Aucun jeu individuel sur cette page. Essaie la suivante.' : 'Aucun jeu ne correspond à cette recherche.';
    $('page').max = derniere;
    $('page').value = lot.page;
    $('pages').textContent = 'sur ' + nombres.format(derniere);
    $('pagination').hidden = derniere < 2;
    $('precedent').disabled = lot.page <= 1;
    $('suivant').disabled = lot.page >= derniere;
    $('plus').parentElement.hidden = lot.page >= derniere;
    $('compte-jeux').textContent = lot.secours
      ? 'Steam indisponible · Sélection locale (' + lot.jeux.length + ')'
      : nombres.format(lot.total) + (lot.total === 1 ? ' résultat' : ' résultats') + ' dans la boutique française';
    $('statut').hidden = !lot.secours;
    $('statut').textContent = lot.secours ? 'Steam est indisponible. Tirage dans la sélection locale.' : '';
    if (!lot.jeux.length) {
      $('position').textContent = 'Sélection locale';
      composer(locaux, false);
    } else {
      $('position').textContent = lot.secours ? 'Sélection locale' : lot.page + ' / ' + nombres.format(derniere);
      composer(trie ? [...lot.jeux].sort(alphabet) : lot.jeux, !tirage);
    }
    $('avant').disabled = $('apres').disabled = derniere < 2;
    if (tirage && lot.jeux.length) {
      const candidats = lot.jeux.filter(j => j.id !== main[0].id);
      choisir(auSort(candidats.length ? candidats : lot.jeux), true);
    }
  }

  async function charger(page = 1, tirage = false) {
    clearTimeout(attente);
    requete?.abort();
    const controle = new AbortController();
    requete = controle;
    const fin = setTimeout(() => controle.abort(), 11500);
    const q = tirage ? '' : recherche.value.trim(), tri = tirage ? 'selection' : ordre.value;
    $('compte-jeux').textContent = 'Recherche en cours…';
    $('position').textContent = tirage ? 'Tirage…' : 'Chargement…';
    $('tirer').setAttribute('aria-busy', String(tirage));
    if (tirage) $('annonce').textContent = 'Tirage en cours…';
    try {
      if (tirage) {
        // Choisir une position dans la boutique entière, même si une recherche est active.
        if (!catalogue) await recevoir(1, '', 'selection', controle.signal);
        page = 1 + Math.floor(Math.random() * catalogue.total / catalogue.taille);
      }
      let lot = await recevoir(page, q, tri, controle.signal);
      if (tirage && !lot.jeux.length) lot = await recevoir(1, q, tri, controle.signal);
      if (controle !== requete) return;
      if (tirage) { recherche.value = ''; ordre.value = tri; }
      afficher(lot, q, tri, tirage);
    } catch {
      if (controle !== requete) return;
      if (tirage) { recherche.value = ''; ordre.value = tri; }
      afficher(local(q, tri), q, tri, tirage);
    } finally {
      clearTimeout(fin);
      if (controle === requete) $('tirer').removeAttribute('aria-busy');
    }
  }
  $('tirer').onclick = () => charger(1, true);
  $('tirer').title = 'Tirer un jeu dans tout le catalogue Steam';
  $('avant').onclick = () => charger(courant?.page > 1 ? courant.page - 1 : courant ? pages(courant) : 1);
  $('apres').onclick = () => charger(courant && courant.page < pages(courant) ? courant.page + 1 : 1);
  $('precedent').onclick = () => charger(courant.page - 1);
  $('suivant').onclick = () => charger(courant.page + 1);
  $('pagination').onsubmit = evenement => { evenement.preventDefault(); charger(Number($('page').value)); };
  $('plus').onclick = () => {
    charger(courant.page + 1);
    $('jeux').scrollIntoView();
    $('page').focus({ preventScroll: true });
  };
  recherche.oninput = () => {
    clearTimeout(attente);
    requete?.abort();
    requete = null;
    attente = setTimeout(() => charger(), 400);
  };
  ordre.onchange = () => charger();
  $('pagination').hidden = true;
  charger();

  // Démonstration du tirage sans requête supplémentaire. La première interaction rend la main.
  let guide = true;
  for (const event of ['pointerdown', 'keydown']) {
    document.addEventListener(event, () => { guide = false; }, { once: true });
  }
  setInterval(() => {
    if (!guide || !actif || document.hidden || rayon.matches(':hover') || fiche.closest('.selection').matches(':hover') || enCours.size) return;
    if (rayon.getBoundingClientRect().top > innerHeight || fiche.getBoundingClientRect().top < 0) return;
    const visibles = [...etagere.children].filter(b => {
      const r = b.getBoundingClientRect();
      return r.left >= 0 && r.right <= innerWidth && !main.some(j => j.id === Number(b.dataset.id));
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
    $('ranger').textContent = range ? 'Mélanger' : 'Trier ces jeux';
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
