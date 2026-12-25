/* L'œil de Seeworld suit la souris ; sans souris, il regarde le projet le plus proche du centre de l'écran. */
(() => {
  // La phrase du projet regardé prend la place de la présentation, sous l'œil.
  const phrase = document.querySelector('.sw-accueil h1 span'), repos = phrase.textContent;
  document.querySelectorAll('.noms li').forEach((li) => {
    const n = li.querySelector('.nom'), dit = li.querySelector('.dit').textContent;
    const oui = () => { phrase.textContent = dit; }, non = () => { phrase.textContent = repos; };
    n.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') oui(); }); n.addEventListener('pointerleave', non);
    n.addEventListener('focus', oui); n.addEventListener('blur', non);
  });
  const oeil = document.querySelector('.oeil'), pupille = document.getElementById('pupille');
  if (!oeil || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let x = 0, y = 0, bx = 0, by = 0, actif = false;
  const image = () => {
    x += (bx - x) * 0.16; y += (by - y) * 0.16;
    pupille.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
    if (Math.hypot(bx - x, by - y) > 0.02) requestAnimationFrame(image); else actif = false;
  };
  const regarder = (px, py) => {
    const r = oeil.getBoundingClientRect(), dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 260);
    bx = (dx / d) * 21 * k; by = (dy / d) * 9.5 * k;
    if (!actif) { actif = true; requestAnimationFrame(image); }
  };
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') regarder(e.clientX, e.clientY); });
  document.querySelectorAll('.nom').forEach((n) => n.addEventListener('focus', () => { const r = n.getBoundingClientRect(); regarder(r.left + r.width / 2, r.top + r.height / 2); }));
  if (matchMedia('(hover: none)').matches) addEventListener('scroll', () => regarder(innerWidth * (0.2 + 0.6 * ((scrollY / 300) % 1)), innerHeight), { passive: true });
})();
