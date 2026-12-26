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
  /* crayon(ctx, couleurs) : le trait commun des scènes. Toutes les cartes ont le même contour, tous les mots la même police. */
  window.crayon = (c, T) => ({
    carte(x, y, w, h, fond = T.papier, r = 12, tirets) { c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); if (fond) { c.fillStyle = fond; c.fill(); } c.strokeStyle = T.encre; c.lineWidth = 2.5; if (tirets) c.setLineDash([7, 6]); c.stroke(); c.setLineDash([]); },
    mot(m, x, y, taille = 20, gras = true, cote = 'left', encre = T.encre, large) { c.fillStyle = encre; c.font = `${gras ? 700 : 400} ${taille}px ${T.police}`; c.textAlign = cote; c.textBaseline = 'middle'; large ? c.fillText(m, x, y, large) : c.fillText(m, x, y); },
    fil(pts, tirets, epais = 2.5, encre = T.encre) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.strokeStyle = encre; c.lineWidth = epais; c.lineJoin = c.lineCap = 'round'; if (tirets) c.setLineDash([7, 8]); c.stroke(); c.setLineDash([]); },
    ondes(x, y, angle, t, R = 90, n = 3) { for (let i = 0; i < n; i++) { const u = (t * .7 + i / n) % 1; c.globalAlpha = Math.sin(u * Math.PI); c.beginPath(); c.arc(x, y, 14 + u * R, angle - .55, angle + .55); c.strokeStyle = T.encre; c.lineWidth = 3; c.lineCap = 'round'; c.stroke(); } c.globalAlpha = 1; },
  });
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
