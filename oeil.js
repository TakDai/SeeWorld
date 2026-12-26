/* L'œil de Seeworld. Sa pupille est la Terre, faite de points ; quand il regarde un projet, il fait le point : un rond
   s'ouvre dans la Terre et montre le logo, net, à sa taille définitive. Le logo n'est jamais étiré ni recomposé.
   Il fait seul le tour des projets, qui tournent autour de lui ; il suit la souris, et s'arrête sur le projet qu'on lui montre.
   Sa taille vient de la place qui reste entre les deux rangées de projets : sur un écran court, rien ne se touche. */
(() => {
  const scene = document.querySelector('.sw-accueil'), main = scene.querySelector('main'), cadre = scene.querySelector('.oeil-cadre'), toile = document.getElementById('oeil'), phrase = scene.querySelector('h1 span'), pause = document.getElementById('pause'), racine = document.documentElement;
  const ctx = toile.getContext('2d'), repos = phrase.textContent, projets = [...scene.querySelectorAll('.noms li')], filtres = [...scene.querySelectorAll('.activites button')];
  // La page s'anime d'office, même si l'appareil demande moins d'animations : beaucoup de PC Windows ont ce réglage sans que
  // leur propriétaire le sache, et la page y paraissait en panne. Sur ces appareils, un arrêt avec le bouton pause est retenu.
  const moins = matchMedia('(prefers-reduced-motion: reduce)').matches, retenir = (v) => { if (moins) try { localStorage.setItem('sw.anime', v); } catch { /* stockage indisponible */ } };
  let refus = false; try { refus = localStorage.getItem('sw.anime') === 'non'; } catch { /* stockage indisponible */ }
  const calme = moins && refus; racine.toggleAttribute('data-anime', !calme);

  // Les terres : 5000 points répartis sur la sphère, un bit par point (Natural Earth, domaine public).
  const TERRE = '000001210d2048484261521381981c40c96667db7bd6d9fefea7b7f7fdb9fdfd4f6a7f7b53db9fded4e4e6a7a53bb929b9cc4e5e767213f3999cbcfce4676f3b3979d9cace5e7672b3939d9cbcece56767293959c9cace4c7672b3939198ace4e4662e313139cbc8cc5462723395989c8ce4e5272a3119198aca4e446232b3119088bcc4e5262f3119598bc84c5662329315909ca4e565272b211949caca4e5652929394148ca4a5252728294949ca4a44525292839494aca0e52503292949414a4a545652928194942ca0256503090949404a4a141012b2a08494a82025650d0809584042ca121012b2808414a02021450908094040428a1a101080a08405242821014908094950428292141090a085052428a10145080a4850400282145402a0800504a8280141022a0050400282145400a0811500a82801410a2a0151508a80141440a0a1151028288140420a2150518280941440a023050128288140420a0050108a80941400a023050028280140460a0050108280141400a0210510282801440a0a005110828a141440a2250510288881450a0a0051100288144440a2840510288881440a222051510a88144440a2841510288085440a222051410a88144040a2071110288085440a202051018888144040a2011010288084440a202050008808140042220100100800c0000200200000800804004000010200000040000200000000800000002000010000000040000000102000000000002000000000000040000000100000000000002000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000', N = 5000, TOUR = Math.PI * (3 - Math.sqrt(5)), P = [];
  for (let i = 0; i < N; i++) if (parseInt(TERRE[i >> 2], 16) >> (3 - (i & 3)) & 1) { const y = 1 - 2 * (i + 0.5) / N, r = Math.sqrt(1 - y * y), a = i * TOUR; P.push({ X: Math.sin(a) * r, Y: -y, Z: Math.cos(a) * r, x: 0, y: 0, o: 0, h: ((i * 7919) % 997) / 997 }); }

  let W = 0, H = 0, k = 5, cx = 0, cy = 0, large = true, image = 0, avant = 0, t = 0, arret = calme, visible = true;
  let gx = 0, gy = 0, ouvert = 0, tourne = 0.6, elan = 0, vu = -1, veut = -1, net = -1, point = 0, choisi = -1, souris = null, bouge = -1e9, prochain = 1600, cligne = -1e9, suite = null, phase = 0, derive = 1, dedans = false, filtre = '', trait = 0, table = [], A = 1, B = 1, lie = -1, defile = -1e9, titre = [0, 0, 0, 0];
  const borne = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- Logos : le dessin d'origine, en blanc ---------- */
  const COTE = 384, logos = projets.map(() => null);
  projets.forEach((li, i) => {
    const im = li.querySelector('img'), lire = () => {
      const c = document.createElement('canvas'), q = c.getContext('2d', { willReadFrequently: true }), L = im.naturalWidth || 1, h = im.naturalHeight || 1, z = COTE / Math.max(L, h); c.width = c.height = COTE;
      q.imageSmoothingQuality = 'high'; q.drawImage(im, (COTE - L * z) / 2, (COTE - h * z) / 2, L * z, h * z);
      let d; try { d = q.getImageData(0, 0, COTE, COTE); } catch { return; }
      // Le noir devient blanc, le blanc devient transparent ; les bords gardent leur lissage.
      const x = d.data; for (let j = 0; j < x.length; j += 4) { x[j + 3] *= 1 - (x[j] + x[j + 1] + x[j + 2]) / 765; x[j] = x[j + 1] = x[j + 2] = 255; }
      q.putImageData(d, 0, 0); logos[i] = c; if (W && !image) dessiner();
    };
    if (im.complete && im.naturalWidth) lire(); else im.addEventListener('load', lire);
  });

  /* ---------- Places ---------- */
  function mesurer() {
    large = matchMedia('(hover:hover) and (min-width:1000px)').matches; const h1 = scene.querySelector('h1'), demi = projets[0].querySelector('.nom').offsetHeight / 2;
    if (large) { // hauteur libre entre les rangées, moins le titre ; le chapeau de fête dépasse de l'œil de 0,14 fois sa largeur
      const coiffe = window.Saisons && Saisons.chapeau() ? 0.14 : 0, h = main.clientHeight; B = h / 2 - demi - 13;
      const taille = Math.max(150, Math.min(620, innerWidth * 0.38, innerHeight * 0.6, (2 * (B - demi - 14) - h1.offsetHeight - parseFloat(getComputedStyle(h1).marginTop)) / (0.488 + coiffe)));
      cadre.style.width = `${taille.toFixed(1)}px`; main.style.paddingTop = `${(taille * coiffe).toFixed(1)}px`; } else cadre.style.width = main.style.paddingTop = '';
    const m = (large ? main : cadre).getBoundingClientRect(), c = cadre.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    if (large !== (toile.parentElement === main)) (large ? main : cadre).prepend(toile);
    W = m.width; H = m.height; toile.width = Math.round(W * dpr); toile.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); k = large ? c.width / 100 : Math.min(c.width / 110, c.height / 72); cx = c.left - m.left + c.width / 2; cy = c.top - m.top + c.height * (large ? 0.5 : 0.6);
    const h = h1.getBoundingClientRect(); titre = [h.left - m.left - cx - 14, h.top - m.top - cy, h.right - m.left - cx + 14, h.bottom - m.top - cy + 8];
    // Le tour des projets : une ellipse aux coins larges, parcourue à pas égaux.
    A = W / 2 - 104; if (!large) B = H / 2; table = [[0, 0, -B]]; let s = 0, px = 0, py = -B;
    for (let i = 1; i <= 720; i++) { const a = i / 720 * 6.28318 - 1.5708, ca = Math.cos(a), sa = Math.sin(a), x = Math.sign(ca) * Math.abs(ca) ** 0.62 * A, y = Math.sign(sa) * Math.abs(sa) ** 0.62 * B; s += Math.hypot(x - px, y - py); px = x; py = y; table.push([s, x, y]); }
  }
  function lieu(u) { const s = (u - Math.floor(u)) * table[720][0]; let a = 0, b = 720; while (b - a > 1) { const m = (a + b) >> 1; if (table[m][0] <= s) a = m; else b = m; } const p = table[a], q = table[b], v = (s - p[0]) / (q[0] - p[0] || 1); return [p[1] + (q[1] - p[1]) * v, p[2] + (q[2] - p[2]) * v]; }
  function ranger() { if (!large) { projets.forEach((li) => { li.style.transform = ''; }); return; } projets.forEach((li, i) => { const [x, y] = lieu(i / projets.length + phase); li.px = x; li.py = y + Math.sin(t / 1500 + i * 2.1) * 3; li.style.transform = `translate(${x.toFixed(1)}px,${li.py.toFixed(1)}px)`; }); }

  /* ---------- Regard ---------- */
  function regarder(i, montre) { // montre : le visiteur le désigne, son nom prend une ligne de couleur
    if (i !== vu) { // Seul, il change de projet derrière la paupière fermée ; sinon il referme le rond et en ouvre un autre.
      suite = null; if (i >= 0 && vu >= 0 && !montre && !calme && !arret) { cligne = t; suite = () => { veut = net = i; point = 1; }; } else veut = i; if (i >= 0) toile.seul = Math.max(toile.seul || 0, t + 2600); trait = 0; }
    vu = i; projets.forEach((li, j) => li.classList.toggle('vu', j === i)); scene.classList.toggle('regarde', i >= 0); const li = projets[i]; phrase.textContent = li ? li.querySelector('.dit').textContent : repos;
    scene.classList.toggle('montre', !!(montre && li));
  }
  const permis = () => projets.map((_, i) => i).filter((i) => !filtre || projets[i].dataset.f === filtre);
  function suivant() { let l = permis(); if (!large) l = l.filter((i) => { const r = projets[i].getBoundingClientRect(); return r.top > cadre.getBoundingClientRect().bottom && r.bottom < innerHeight; }); if (!l.length) return; const j = l.indexOf(vu); regarder(l[(j + (large ? (l.length > 8 ? 5 : 1) : 1)) % l.length], !!filtre && false); }
  function pas(dt) {
    t += dt; const oisif = t - bouge > 2400;
    if (large && choisi < 0) { if (souris && !oisif) { if (vu >= 0 && !filtre) regarder(-1); prochain = t + 500; } else if (t > prochain) { suivant(); prochain = t + 3300; } }
    if (!large) { if (t - defile < 2600) { // en faisant défiler, l'œil lit la ligne du milieu
      const b = cadre.getBoundingClientRect().bottom, y = b + (innerHeight - b) * 0.36; let m = -1, d = 1e9; projets.forEach((li, i) => { const r = li.getBoundingClientRect(), e = Math.abs(r.top + r.height / 2 - y); if (e < d) { d = e; m = i; } }); if (m !== vu && t - lie > 90) { lie = t; regarder(m, false); } prochain = t + 1200; } else if (t > prochain) { suivant(); prochain = t + 2800; } }
    // Paupière : elle s'ouvre à l'arrivée, et cligne en changeant de projet.
    const u = (t - cligne) / 260; if (suite && u > 0.45) { suite(); suite = null; } const bat = u >= 0 && u < 1 ? 1 - Math.sin(u * Math.PI) : 1; ouvert += ((choisi >= 0 ? 1.05 : 1) - ouvert) * (1 - 0.92 ** (dt / 16.7)); toile.lid = ouvert * bat; if (t > (toile.seul || 5200)) { toile.seul = t + 3800 + Math.random() * 4200; if (u > 1) cligne = t; }
    let bx = 0, by = 0; const li = projets[vu];
    if (li && large) { bx = li.px + W / 2 - cx; by = li.py + H / 2 - cy; } else if (li) { const r = li.getBoundingClientRect(), c = cadre.getBoundingClientRect(); bx = -60; by = r.top + r.height / 2 - c.top - c.height / 2; } else if (souris && large) { bx = souris[0] - cx; by = souris[1] - cy; } else { bx = Math.sin(t / 1700) * 120; by = Math.cos(t / 2300) * 40; }
    const d = Math.hypot(bx, by) || 1, f = Math.min(1, d / 260), e = 1 - 0.86 ** (dt / 16.7); gx += (bx / d * 20 * f - gx) * e; gy += (by / d * 7 * f - gy) * e;
    elan *= 0.97 ** (dt / 16.7); tourne += dt * (0.00042 + elan); derive += ((dedans || filtre ? 0 : 1) - derive) * 0.04; phase += dt * 0.0000042 * derive; trait += (1 - trait) * (1 - 0.93 ** (dt / 16.7));
    const R = 13.4, co = Math.cos(tourne), si = Math.sin(tourne), ci = Math.cos(0.36), sn = Math.sin(0.36), q = 1 - 0.84 ** (dt / 16.7);
    if (net !== veut) { point = net < 0 ? 0 : Math.max(0, point - dt / 130); if (!point) net = veut; } else if (net >= 0 && Math.hypot(bx / d * 20 * f - gx, by / d * 7 * f - gy) < 5) point = Math.min(1, point + dt / 380);
    for (const p of P) { const X = p.X * co + p.Z * si, Z = p.Z * co - p.X * si, z = Z * ci - p.Y * sn; p.x = X * R; p.y = (p.Y * ci + Z * sn) * R; const o = z > 0 ? 0.35 + z * 0.65 : 0; p.o += (o - p.o) * q; }
    ranger();
  }

  /* ---------- Dessin ---------- */
  const paupiere = (a, b, o) => { ctx.moveTo(cx - a * k, cy); ctx.bezierCurveTo(cx - (a === 46 ? 29 : 25) * k, cy - b * o * k, cx + (a === 46 ? 29 : 25) * k, cy - b * o * k, cx + a * k, cy); ctx.bezierCurveTo(cx + (a === 46 ? 29 : 25) * k, cy + b * o * k, cx - (a === 46 ? 29 : 25) * k, cy + b * o * k, cx - a * k, cy); };
  function dessiner() {
    ctx.clearRect(0, 0, W, H); const o = toile.lid ?? 1, li = projets[vu], vive = scene.classList.contains('montre');
    if (li && large) { // le trait du regard, de l'œil au projet
      const x = li.px + W / 2, y = li.py + H / 2 - 12, dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), r1 = d - 52; let r0 = 1 / Math.hypot(Math.cos(a) / (49 * k), Math.sin(a) / (27 * k)); for (let q = r0; q < r1; q += 6) { const u = dx / d * q, v = dy / d * q; if (u > titre[0] && u < titre[2] && v > titre[1] && v < titre[3]) r0 = q + 8; } // il ne barre pas le titre
      if (r1 > r0 + 8) { ctx.strokeStyle = vive ? '#000' : 'rgba(0,0,0,.5)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.setLineDash([0.1, 9]); ctx.lineDashOffset = -t * 0.018; const e = r0 + (r1 - r0) * trait; ctx.beginPath(); ctx.moveTo(cx + dx / d * r0, cy + dy / d * r0); ctx.lineTo(cx + dx / d * e, cy + dy / d * e); ctx.stroke(); ctx.setLineDash([]); } }
    const c = cadre.querySelector('.s-chapeau'); if (c) c.style.translate = `0 ${(24 * k * 0.9 * (1 - o)).toFixed(1)}px`; // le chapeau suit la paupière
    ctx.fillStyle = '#000'; ctx.beginPath(); paupiere(46, 32, 0.1 + 0.9 * o); paupiere(40.5, 27, Math.max(0, o * 1.02 - 0.02)); ctx.fill('evenodd');
    if (o > 0.04) {
      ctx.save(); ctx.beginPath(); paupiere(40.5, 27, o); ctx.clip(); ctx.fillStyle = '#fff'; ctx.fillRect(cx - 41 * k, cy - 28 * k, 82 * k, 56 * k); ctx.fillStyle = '#000'; const x = cx + gx * k, y = cy + gy * k; ctx.beginPath(); ctx.arc(x, y, 15.2 * k, 0, 6.2832); ctx.fill();
      const rond = net >= 0 && logos[net] ? 15.4 * (1 - (1 - point) ** 3) : 0; // la Terre reste visible autour du rond tant qu'il s'ouvre
      ctx.fillStyle = '#fff'; const r = Math.max(0.75, k * 0.21);
      for (const [a, b, al] of [[0.05, 0.62, 0.5], [0.62, 2, 1]]) { ctx.globalAlpha = al; ctx.beginPath(); for (const p of P) if (p.o >= a && p.o < b && p.x * p.x + p.y * p.y > rond * rond) { const px = x + p.x * k, py = y + p.y * k; ctx.moveTo(px + r, py); ctx.arc(px, py, r, 0, 6.2832); } ctx.fill(); } ctx.globalAlpha = 1;
      if (rond > 0) { const c = 20 * k; ctx.beginPath(); ctx.arc(x, y, rond * k, 0, 6.2832); ctx.clip(); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(logos[net], x - c / 2, y - c / 2, c, c); }
      ctx.restore();
    }
  }
  function boucle(m) { image = requestAnimationFrame(boucle); let dt = Math.min(64, m - avant || 16); avant = m; if (document.hidden || !visible) return; for (; dt > 0; dt -= 16.7) pas(Math.min(16.7, dt)); dessiner(); }

  /* ---------- Le visiteur ---------- */
  projets.forEach((li, i) => {
    const n = li.querySelector('.nom'), oui = () => { choisi = i; regarder(i, true); if (!image) { figer(); dessiner(); } }, non = () => { if (choisi === i) { choisi = -1; bouge = t; regarder(-1); if (!image) { figer(); dessiner(); } } };
    n.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') oui(); }); n.addEventListener('pointerleave', non); n.addEventListener('focus', () => { if (n.matches(':focus-visible')) oui(); }); n.addEventListener('blur', non);
  });
  main.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; dedans = true; const r = main.getBoundingClientRect(); souris = [e.clientX - r.left, e.clientY - r.top]; bouge = t; });
  main.addEventListener('pointerleave', () => { dedans = false; souris = null; });
  main.addEventListener('pointerdown', (e) => { const r = cadre.getBoundingClientRect(); if (!e.target.closest('a') && Math.hypot(e.clientX - r.left - r.width / 2, (e.clientY - r.top - r.height / 2) * 1.8) < r.width / 2) { cligne = t; elan = 0.012; if (choisi < 0) regarder(-1); bouge = t; } });
  // Une activité : l'œil ne fait plus que le tour de ses projets.
  filtres.forEach((b) => {
    const poser = (f) => { filtre = f; scene.dataset.filtre = f; projets.forEach((li) => li.classList.toggle('hors', !!f && li.dataset.f !== f)); if (f) { souris = null; bouge = -1e9; prochain = t + 3000; const l = permis(); regarder(l[0], false); if (!image) { figer(); dessiner(); } } };
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') poser(b.dataset.f); }); b.addEventListener('pointerleave', () => { if (b.getAttribute('aria-pressed') !== 'true') poser((filtres.find((x) => x.getAttribute('aria-pressed') === 'true') || { dataset: { f: '' } }).dataset.f); });
    b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') === 'true'; filtres.forEach((x) => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', String(!on)); poser(on ? '' : b.dataset.f); });
  });
  addEventListener('scroll', () => { defile = t; }, { passive: true });

  /* ---------- Marche, arrêt ---------- */
  const figer = () => { for (let i = 0; i < 90; i++) pas(16.7); toile.lid = 1; };
  const montrer = () => { pause.setAttribute('aria-label', arret ? 'Lancer l’animation' : 'Arrêter l’animation'); pause.title = arret ? 'Lancer' : 'Arrêter'; pause.querySelector('path').setAttribute('d', arret ? 'M8 5l11 7-11 7z' : 'M8 5v14M16 5v14'); racine.toggleAttribute('data-arret', arret); };
  pause.addEventListener('click', () => { if (calme) { retenir('oui'); location.reload(); return; } arret = !arret; retenir(arret ? 'non' : 'oui'); montrer(); cancelAnimationFrame(image); image = 0; if (!arret) { avant = 0; image = requestAnimationFrame(boucle); } });
  const poser = () => { mesurer(); ranger(); if (!image) dessiner(); };
  new IntersectionObserver((v) => { visible = v[0].isIntersecting; }).observe(cadre); new ResizeObserver(poser).observe(main); document.fonts.ready.then(poser);
  mesurer(); ranger(); scene.classList.add('pret'); montrer(); if (calme) { prochain = 1e9; ouvert = 1; figer(); dessiner(); } else image = requestAnimationFrame(boucle);
})();
