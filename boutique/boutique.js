import { PIECES, PORT, PROJETS } from './catalogue.js';
import { COLORIS, vetement } from './vetements.js';

const $ = (s) => document.querySelector(s);
const euros = (c) => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: c % 100 ? 2 : 0 });
const calme = matchMedia('(prefers-reduced-motion: reduce)');
// La vente s'ouvre quand le paiement et l'imprimeur sont reliés. L'aperçu laisse essayer jusqu'au panier.
const APERCU = document.documentElement.hasAttribute('data-apercu');
const VENTE = false;

// ------------------------------------------------------------ le balancement
const pendules = [];
function pendule(el, elan = 0) { const p = { el, a: 0, v: elan }; pendules.push(p); return p; }
let avant = 0;
function balancer(t) {
  const dt = Math.min(0.033, (t - avant) / 1000 || 0.016); avant = t;
  for (const p of pendules) {
    if (!p.el.isConnected) continue;
    p.v += (-42 * p.a - 2.1 * p.v) * dt;
    p.a += p.v * dt;
    p.el.style.transform = Math.abs(p.a) + Math.abs(p.v) < 0.01 ? '' : `rotate(${p.a.toFixed(2)}deg)`;
  }
  requestAnimationFrame(balancer);
}
if (!calme.matches) requestAnimationFrame(balancer);
const pousser = (p, f) => { p.v = Math.max(-90, Math.min(90, p.v + f)); };

// ------------------------------------------------------------ le portant
const rail = $('#rail');
const surRail = PROJETS.map((p, i) => {
  const [piece, col] = p.vitrine;
  const li = document.createElement('li');
  li.innerHTML = `<a href="#${p.id}" draggable="false"><span class="pend">${vetement(piece, 'derriere', col, p.id, 'aria-hidden="true"')}</span><span class="legende"><b><span>${p.nom}</span></b>${PIECES[piece].nom}, ${euros(PIECES[piece].prix)}</span></a>`;
  $('#cintres').append(li);
  const pend = pendule(li.querySelector('.pend'), 0);
  li.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !tire) pousser(pend, e.movementX * 1.1); });
  return { p, li, pend, i };
});
let dernier = 0;
rail.addEventListener('scroll', () => {
  const d = rail.scrollLeft - dernier; dernier = rail.scrollLeft;
  surRail.forEach(({ pend, i }) => pousser(pend, d * (0.55 + (i % 3) * 0.12)));
}, { passive: true });
document.querySelectorAll('[data-pas]').forEach((b) => b.addEventListener('click', () => rail.scrollBy({ left: b.dataset.pas * rail.clientWidth * 0.7, behavior: calme.matches ? 'auto' : 'smooth' })));
// Tirer le portant à la souris
let tire = null;
rail.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button === 0) tire = { x: e.clientX, s: rail.scrollLeft, bouge: false }; });
addEventListener('pointermove', (e) => { if (!tire) return; const d = e.clientX - tire.x; if (Math.abs(d) > 6) { tire.bouge = true; rail.classList.add('tire'); } if (tire.bouge) rail.scrollLeft = tire.s - d; });
addEventListener('pointerup', () => { if (tire) setTimeout(() => rail.classList.remove('tire')); tire = null; });
// À l'arrivée, on vient de pousser le portant dans la pièce
function arriver() {
  if (calme.matches) return;
  surRail.forEach(({ li, pend, i }) => { li.animate([{ transform: `translateX(${500 + i * 60}px)` }, { transform: 'none' }], { duration: 900 + i * 40, easing: 'cubic-bezier(.16,.9,.3,1)' }); setTimeout(() => pousser(pend, -46), 420 + i * 45); });
}

// Un courant d'air passe de temps en temps d'un bout à l'autre
if (!calme.matches) setInterval(() => { if (!document.hidden && !tire) surRail.forEach(({ pend, i }) => setTimeout(() => pousser(pend, 11 + (i % 3) * 3), i * 110)); }, 5200);

// ------------------------------------------------------------ une pièce
const choix = { projet: null, piece: 'tee', coloris: 'noir', taille: 'M', face: 'derriere' };
const vue = $('#vue'), pVue = pendule(vue);
const coloris = (p) => ['noir', 'blanc', p.teinte].filter(Boolean);

function radios(boite, nom, valeurs, actif, dedans) {
  boite.innerHTML = valeurs.map((v) => `<label><input type="radio" name="${nom}" value="${v}"${v === actif ? ' checked' : ''}><span>${dedans(v)}</span></label>`).join('');
}
function dessiner() {
  vue.innerHTML = vetement(choix.piece, choix.face, choix.coloris, choix.projet.id, 'aria-hidden="true"');
  const dos = choix.face === 'derriere';
  $('#vue-nom').textContent = `${PIECES[choix.piece].nom} ${choix.projet.nom}, ${COLORIS[choix.coloris].nom.toLowerCase()}, vu ${dos ? 'de dos' : 'de face'}. Retourner.`;
  $('#face').textContent = dos ? 'Voir devant' : 'Voir le dos';
  $('#p-prix').textContent = euros(PIECES[choix.piece].prix);
}
function options() {
  const t = PIECES[choix.piece].tailles;
  $('#f-taille').hidden = !t.length;
  if (t.length && !t.includes(choix.taille)) choix.taille = 'M';
  radios($('#c-taille'), 'taille', t, choix.taille, (v) => v);
}
function ouvrir(p) {
  Object.assign(choix, { projet: p, piece: p.vitrine[0], coloris: p.vitrine[1], face: 'derriere' });
  $('#p-nom').textContent = p.nom;
  $('#p-visuel').textContent = p.visuel;
  radios($('#c-piece'), 'piece', Object.keys(PIECES), choix.piece, (v) => PIECES[v].nom);
  radios($('#c-coloris'), 'coloris', coloris(p), choix.coloris, (v) => `<i style="background:${COLORIS[v].base}"></i>${COLORIS[v].nom}`);
  options(); dessiner();
}
$('#choix').addEventListener('change', (e) => {
  choix[e.target.name] = e.target.value;
  if (e.target.name === 'piece') options();
  dessiner(); pousser(pVue, e.target.name === 'taille' ? 0 : 26);
});
let tourne = false;
async function retourner() {
  if (tourne) return;
  tourne = true;
  const suivant = choix.face === 'derriere' ? 'devant' : 'derriere', b = $('#retourner');
  if (calme.matches) choix.face = suivant, dessiner();
  else {
    await b.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: 170, easing: 'ease-in' }).finished;
    choix.face = suivant; dessiner(); pousser(pVue, 20);
    await b.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 220, easing: 'ease-out' }).finished;
  }
  tourne = false;
}
$('#retourner').addEventListener('click', retourner);
$('#face').addEventListener('click', retourner);
$('#retourner').addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') pousser(pVue, e.movementX * 0.5); });

// ------------------------------------------------------------ d'une page à l'autre
function afficher() {
  const p = PROJETS.find((x) => x.id === decodeURIComponent(location.hash.slice(1)));
  if (p) document.documentElement.dataset.site = p.id; else delete document.documentElement.dataset.site;
  $('#produit').hidden = !p;
  if (p) ouvrir(p);
  const titre = $('#t-portant');
  titre.textContent = p ? 'Les autres projets' : 'La boutique';
  $('#s-portant').hidden = Boolean(p);
  surRail.forEach((s) => { s.li.hidden = s.p === p; });
  document.title = p ? `${p.nom} : t-shirt, sweat et tote bag | Boutique SEEWORLD` : 'La boutique SEEWORLD : t-shirts, sweats et sacs de chaque projet';
  scrollTo(0, 0);
}
let de = null;
async function changer() {
  const p = PROJETS.find((x) => x.id === decodeURIComponent(location.hash.slice(1)));
  if (!document.startViewTransition || calme.matches) { afficher(); }
  else {
    const source = p ? surRail.find((s) => s.p === p).pend.el : vue;
    const cible = () => (p ? vue : surRail.find((s) => s.p === de)?.pend.el);
    if (source.isConnected && source.offsetParent) source.style.viewTransitionName = 'piece';
    const v = document.startViewTransition(() => { source.style.viewTransitionName = ''; afficher(); const c = cible(); if (c && c !== source) c.style.viewTransitionName = 'piece'; });
    v.finished.finally(() => { const c = cible(); if (c) c.style.viewTransitionName = ''; if (p) pousser(pVue, 34); });
  }
  de = p || null;
  (p ? $('#p-nom') : $('#t-portant')).setAttribute('tabindex', '-1');
  (p ? $('#p-nom') : $('#t-portant')).focus({ preventScroll: true });
}
addEventListener('hashchange', changer);

// ------------------------------------------------------------ le panier
let panier = [];
try { panier = JSON.parse(localStorage.getItem('boutique-panier') || '[]').filter((l) => PIECES[l.piece] && COLORIS[l.coloris] && PROJETS.some((p) => p.id === l.projet)); } catch { panier = []; }
const garder = () => { try { localStorage.setItem('boutique-panier', JSON.stringify(panier)); } catch { /* navigation privée */ } };
const memes = (a, b) => ['projet', 'piece', 'coloris', 'taille'].every((k) => a[k] === b[k]);
function montrerPanier() {
  $('#panier-nb').textContent = panier.reduce((s, l) => s + l.qte, 0);
  $('#lignes').innerHTML = panier.map((l, i) => {
    const p = PROJETS.find((x) => x.id === l.projet), nom = `${PIECES[l.piece].nom} ${p.nom}`;
    return `<li>${vetement(l.piece, 'derriere', l.coloris, l.projet, 'aria-hidden="true"')}<div><b>${nom}</b><small>${[COLORIS[l.coloris].nom, l.taille].filter(Boolean).join(', taille ')}</small></div><strong>${euros(PIECES[l.piece].prix * l.qte)}</strong>
      <div class="qte"><button type="button" data-i="${i}" data-d="-1" aria-label="Retirer un ${nom}">−</button><span>${l.qte}</span><button type="button" data-i="${i}" data-d="1" aria-label="Ajouter un ${nom}">+</button></div></li>`;
  }).join('');
  const s = panier.reduce((t, l) => t + PIECES[l.piece].prix * l.qte, 0);
  $('#panier-vide').hidden = panier.length > 0;
  $('#total').hidden = !panier.length;
  $('#t-articles').textContent = euros(s); $('#t-port').textContent = euros(PORT); $('#t-total').textContent = euros(s + PORT);
  $('#note').textContent = '';
}
$('#lignes').addEventListener('click', (e) => {
  const b = e.target.closest('[data-i]'); if (!b) return;
  const l = panier[b.dataset.i]; l.qte = Math.min(20, l.qte + Number(b.dataset.d));
  if (l.qte < 1) panier.splice(b.dataset.i, 1);
  garder(); montrerPanier();
  (document.querySelector(`#lignes [data-i="${b.dataset.i}"][data-d="${b.dataset.d}"]`) || $('#fermer')).focus();
});
$('#choix').addEventListener('submit', (e) => {
  e.preventDefault();
  const l = { projet: choix.projet.id, piece: choix.piece, coloris: choix.coloris, taille: PIECES[choix.piece].tailles.length ? choix.taille : '', qte: 1 };
  const deja = panier.find((x) => memes(x, l));
  if (deja) deja.qte = Math.min(20, deja.qte + 1); else panier.push(l);
  garder(); montrerPanier(); $('#panier').showModal();
});
$('#b-panier').addEventListener('click', () => { montrerPanier(); $('#panier').showModal(); });
$('#fermer').addEventListener('click', () => $('#panier').close());
$('#panier').addEventListener('click', (e) => { if (e.target === $('#panier')) $('#panier').close(); });
$('#payer').addEventListener('click', () => { $('#note').textContent = 'Aperçu : le paiement s’ouvrira quand Stripe et l’imprimeur seront reliés.'; });
if (!VENTE && !APERCU) { $('#ajouter').disabled = true; $('#ajouter').textContent = 'Bientôt en vente'; $('#b-panier').hidden = true; }

montrerPanier();
afficher();
de = choix.projet && location.hash.length > 1 ? choix.projet : null;
arriver();
