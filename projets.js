/* Ce que les sites des projets Seeworld partagent : la boucle d'animation, les couleurs du thème et le bouton pause.
   Les animations partent toujours : beaucoup d'appareils coupent les effets de Windows sans que leur propriétaire
   le sache, et la page y paraissait en panne. Le bouton pause, lui, est retenu. */
(function () {
  'use strict';
  const root = document.documentElement, CLE = 'seeworld-pause';
  const lire = () => { try { return localStorage.getItem(CLE); } catch { return null; } };
  const ecrire = (v) => { try { v ? localStorage.setItem(CLE, '1') : localStorage.removeItem(CLE); } catch { /* navigation privée */ } };
  let arret = lire() === '1';
  const scenes = [];
  const sombre = matchMedia('(prefers-color-scheme:dark)');
  const couleurs = () => {
    const s = getComputedStyle(root), v = (n) => s.getPropertyValue('--' + n).trim(), c = {};
    for (const n of ['fond', 'bloc', 'touche', 'encre', 'papier', 'discret', 'trait', 'filet', 'erreur', 'succes']) c[n] = v(n);
    c.accent = v('touche-encre'); c.sombre = sombre.matches; c.police = v('font-glacial');
    return c;
  };
  let teintes = null;
  const theme = () => { teintes = couleurs(); for (const s of scenes) s.peindre(0); };

  /* scene(canvas, dessiner) : dessiner(ctx, l, h, t, dt, couleurs). Rend un objet { l, h, repeindre }. */
  window.scene = function (canvas, dessiner, max) {
    const ctx = canvas.getContext('2d'), s = { l: 0, h: 0, t: 0, vu: true };
    const taille = () => {
      const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, max || 2);
      if (!r.width || !r.height) return;
      s.l = r.width; s.h = r.height; canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
      s.peindre(0);
    };
    s.peindre = (dt) => { if (!s.l) return; teintes = teintes || couleurs(); s.t += dt; ctx.clearRect(0, 0, s.l, s.h); ctx.save(); dessiner(ctx, s.l, s.h, s.t, dt, teintes); ctx.restore(); };
    s.repeindre = () => { if (arret) s.peindre(0); };
    scenes.push(s);
    new IntersectionObserver(([e]) => { s.vu = e.isIntersecting; }).observe(canvas);
    new ResizeObserver(taille).observe(canvas);
    taille();
    return s;
  };
  /* deroule(section, suivre) : chaque .etape porte data-v, la valeur de la scène quand son texte est posé en bas de
     l'écran. Entre deux étapes, la valeur suit le défilement. Rend { v, i, aller(v) }. */
  window.deroule = function (section, suivre) {
    const etapes = [...section.querySelectorAll('.etape')], valeurs = etapes.map((e) => parseFloat(e.dataset.v)), d = { v: valeurs[0], i: 0 };
    // Position de défilement où le bas de l'étape touche le bas de l'écran
    const arrivee = (e) => { const r = e.getBoundingClientRect(); return r.bottom + scrollY - innerHeight; };
    const lire = () => {
      const lieux = etapes.map(arrivee), y = scrollY; let k = 0;
      while (k < lieux.length - 2 && y >= lieux[k + 1]) k++;
      const r = Math.max(0, Math.min(1, (y - lieux[k]) / (lieux[k + 1] - lieux[k])));
      d.v = valeurs[k] + (valeurs[k + 1] - valeurs[k]) * r; d.i = r > .5 ? k + 1 : k;
      suivre?.(d);
    };
    d.aller = (v) => {
      const lieux = etapes.map(arrivee); let k = 0; while (k < valeurs.length - 2 && v >= valeurs[k + 1]) k++;
      const r = Math.max(0, Math.min(1, (v - valeurs[k]) / (valeurs[k + 1] - valeurs[k])));
      scrollTo({ top: lieux[k] + (lieux[k + 1] - lieux[k]) * r, behavior: 'smooth' });
    };
    addEventListener('scroll', lire, { passive: true }); addEventListener('resize', lire); lire();
    return d;
  };
  let avant = 0;
  const boucle = (n) => {
    const dt = Math.min(0.05, avant ? (n - avant) / 1000 : 0.016); avant = n;
    if (!arret && !document.hidden) for (const s of scenes) if (s.vu) s.peindre(dt);
    requestAnimationFrame(boucle);
  };
  requestAnimationFrame(boucle);
  sombre.addEventListener('change', theme);

  const bouton = document.querySelector('.pause');
  const montrer = () => {
    root.toggleAttribute('data-arret', arret);
    if (!bouton) return;
    bouton.setAttribute('aria-label', arret ? 'Lancer l’animation' : 'Arrêter l’animation');
    bouton.title = arret ? 'Lancer' : 'Arrêter';
    bouton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (arret ? 'M7 4l13 8-13 8z' : 'M6 4h4v16H6zM14 4h4v16h-4z') + '"/></svg>';
  };
  montrer();
  bouton?.addEventListener('click', () => { arret = !arret; ecrire(arret); montrer(); });
  window.enPause = () => arret;
  document.fonts?.ready.then(theme);
})();

/* Boutons de téléchargement : le lien mène à la page des versions, puis, dès que GitHub répond, droit au fichier. */
for (const depot of new Set([...document.querySelectorAll('[data-depot]')].map((a) => a.dataset.depot))) {
  fetch('https://api.github.com/repos/' + depot + '/releases/latest').then((r) => (r.ok ? r.json() : null)).then((v) => {
    if (!v) return;
    for (const a of document.querySelectorAll('[data-depot="' + depot + '"]')) {
      const f = v.assets.find((x) => new RegExp(a.dataset.fichier, 'i').test(x.name));
      if (f) a.href = f.browser_download_url;
    }
    for (const e of document.querySelectorAll('[data-version="' + depot + '"]')) e.textContent = 'Version ' + v.tag_name.replace(/^v/i, '') + '.';
  }).catch(() => { /* le lien vers la page des versions suffit */ });
}
