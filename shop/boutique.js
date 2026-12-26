import { MODELES, PIECES, PORT, PROJETS, RAYONS } from './catalogue.js';
import { COLORIS, couleurEncre, encres, nomEncre, vetement, vignette } from './vetements.js';
import { logo } from './visuels.js';

const $ = (s) => document.querySelector(s);
const euros = (c) => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: c % 100 ? 2 : 0 });
const calme = matchMedia('(prefers-reduced-motion: reduce)');
// <html data-vente="fermee"> : on regarde seulement, sans prix, sans taille et sans panier. "ouverte" montre tout.
// L'aperçu (data-apercu) tient dans une seule page : il navigue par l'ancre, le site par de vraies adresses.
const APERCU = document.documentElement.hasAttribute('data-apercu');
const VENTE = document.documentElement.dataset.vente === 'ouverte';
const lien = (p) => (APERCU ? `#${p ? p.adresse : 'accueil'}` : p ? `/${p.adresse}/` : '/');
const demande = () => { const a = decodeURIComponent(APERCU ? location.hash.slice(1) : location.pathname.split('/')[1] || ''); return PROJETS.find((p) => p.adresse === a) || null; };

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

// ------------------------------------------------------------ un portant
const portants = [];
function portant(boite) {
  const rail = boite.querySelector('.rail'), liste = boite.querySelector('.cintres'), p = { boite, rail, liste, items: [], tire: null };
  let dernier = 0;
  rail.addEventListener('scroll', () => { const d = rail.scrollLeft - dernier; dernier = rail.scrollLeft; p.items.forEach(({ pend }, i) => pousser(pend, d * (0.55 + (i % 3) * 0.12))); }, { passive: true });
  boite.querySelectorAll('[data-pas]').forEach((b) => b.addEventListener('click', () => rail.scrollBy({ left: b.dataset.pas * rail.clientWidth * 0.7, behavior: calme.matches ? 'auto' : 'smooth' })));
  rail.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button === 0) p.tire = { x: e.clientX, s: rail.scrollLeft, bouge: false }; });
  addEventListener('pointermove', (e) => { if (!p.tire) return; const d = e.clientX - p.tire.x; if (Math.abs(d) > 6) { p.tire.bouge = true; rail.classList.add('tire'); } if (p.tire.bouge) rail.scrollLeft = p.tire.s - d; });
  addEventListener('pointerup', () => { if (p.tire) setTimeout(() => rail.classList.remove('tire')); p.tire = null; });
  portants.push(p);
  return p;
}
// articles : [{ o (la pièce), titre, detail, href ou action }]
function accrocher(p, articles, depuis = 0) {
  p.items.forEach(({ pend }) => pendules.splice(pendules.indexOf(pend), 1));
  p.rail.scrollLeft = 0;
  p.liste.innerHTML = articles.map((a, i) => { const t = a.href ? ['a', `href="${a.href}" draggable="false"`] : ['button', 'type="button"']; return `<li><${t[0]} ${t[1]} data-i="${i}"><span class="pend">${vetement(a.o, 'aria-hidden="true"')}</span><span class="legende"><b>${a.titre}</b>${a.detail}</span></${t[0]}></li>`; }).join('');
  p.items = [...p.liste.children].map((li, i) => {
    const pend = pendule(li.querySelector('.pend'));
    li.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !p.tire) pousser(pend, e.movementX * 1.1); });
    if (articles[i].action) li.firstElementChild.addEventListener('click', articles[i].action);
    if (depuis && !calme.matches) { li.animate([{ transform: `translateX(${depuis + i * 50}px)` }, { transform: 'none' }], { duration: 800 + i * 35, easing: 'cubic-bezier(.16,.9,.3,1)' }); setTimeout(() => pousser(pend, -44), 380 + i * 40); }
    return { li, pend, ...articles[i] };
  });
}
// Un courant d'air passe de temps en temps d'un bout à l'autre
if (!calme.matches) setInterval(() => { if (!document.hidden) portants.forEach((p) => { if (!p.tire && !p.boite.hidden) p.items.forEach(({ pend }, i) => setTimeout(() => pousser(pend, 11 + (i % 3) * 3), i * 110)); }); }, 5200);

const piece = (projet, [p, modele, coloris, encre]) => ({ projet, piece: p, modele, coloris, encre, face: modele === 'dos' && p !== 'tote' ? 'derriere' : 'devant' });
const prix = (p) => (VENTE ? `, ${euros(PIECES[p].prix)}` : '');
const pTous = portant($('#portant')), pCollection = portant($('#collection'));

// L'accueil : une pièce par projet, ou tout un rayon
let rayon = 'selection';
$('#rayons').innerHTML = Object.entries(RAYONS).map(([k, v]) => `<label><input type="radio" name="rayon" value="${k}"${k === rayon ? ' checked' : ''}><span>${v}</span></label>`).join('');
$('#rayons').addEventListener('change', (e) => { rayon = e.target.value; ranger(420); });
const ALTERNE = { hauts: [['tee', 'logo'], ['longues', 'bande'], ['tee', 'bande'], ['longues', 'logo'], ['tee', 'dos']], sweats: [['capuche', 'logo'], ['sweat', 'bande'], ['capuche', 'dos'], ['sweat', 'logo']], accessoires: [['casquette', 'logo'], ['mug', 'bande'], ['tote', 'dos'], ['stickers', 'planche'], ['mug', 'logo'], ['tote', 'bande']] };
function vitrine(p, i) {
  if (rayon === 'selection') return p.vitrine;
  const [q, m] = ALTERNE[rayon][i % ALTERNE[rayon].length], c = palette(q, p);
  return [q, m, c[(i * 3 + 1) % c.length], p.teinte && i % 2 ? 'teinte' : 'classique'];
}
function ranger(depuis = 0) {
  const ouvert = demande();
  accrocher(pTous, PROJETS.filter((p) => p !== ouvert).map((p, i) => { const v = vitrine(p, i); return { o: piece(p, v), titre: p.nom, detail: PIECES[v[0]].nom + prix(v[0]), href: lien(p), projet: p }; }), depuis);
}
const photo = (p) => `${APERCU ? '' : '/'}photos/${p.adresse}.jpg`;
$('#l-portes').innerHTML = PROJETS.filter((p) => p.photo).map((p) => `<li><a href="${lien(p)}" data-porte="${p.id}"><img src="${photo(p)}" alt="${p.portee}" width="791" height="989" loading="lazy"><b>${p.nom}</b>${PIECES[p.photo[0]].nom}${prix(p.photo[0])}</a></li>`).join('');
// Ouvrir un projet depuis une photo montre la pièce photographiée
let parPhoto = null;
$('#l-portes').addEventListener('click', (e) => { parPhoto = e.target.closest('a')?.dataset.porte || null; }, true);
const surRail = (p) => pTous.items.find((x) => x.projet === p);

// ------------------------------------------------------------ une pièce
const choix = { projet: null, piece: 'tee', modele: 'logo', coloris: 'noir', encre: 'classique', taille: 'M', face: 'devant' };
const vue = $('#vue'), pVue = pendule(vue);
function palette(q, p) { const c = PIECES[q].coloris; return p.teinte ? [...c, p.teinte] : c; }
const deuxFaces = () => ['hauts', 'sweats'].includes(PIECES[choix.piece].rayon) && choix.modele === 'dos';

function radios(boite, nom, valeurs, actif, dedans) {
  boite.innerHTML = valeurs.map((v) => `<label><input type="radio" name="${nom}" value="${v}"${v === actif ? ' checked' : ''}><span>${dedans(v)}</span></label>`).join('');
}
let portee = false;
function porter(oui) {
  const p = choix.projet;
  portee = Boolean(oui && p.photo);
  if (portee) { Object.assign(choix, piece(p, p.photo)); options(); $('#photo').src = photo(p); $('#photo').alt = p.portee; }
  $('#photo').hidden = !portee; $('#retourner').style.visibility = portee ? 'hidden' : '';
  dessiner();
}
function dessiner() {
  $('#porter').hidden = !choix.projet.photo;
  $('#porter').textContent = portee ? 'Voir la pièce' : 'Voir porté';
  vue.innerHTML = vetement(choix, 'aria-hidden="true"');
  const dos = choix.face === 'derriere', P = PIECES[choix.piece];
  $('#vue-nom').textContent = `${P.nom} ${choix.projet.nom}, ${COLORIS[choix.coloris].nom.toLowerCase()}${deuxFaces() ? `, vu ${dos ? 'de dos' : 'de face'}. Retourner.` : '.'}`;
  $('#retourner').disabled = !deuxFaces();
  $('#face').hidden = !deuxFaces() || portee;
  $('#face').textContent = dos ? 'Voir devant' : 'Voir le dos';
  $('#p-prix').textContent = euros(P.prix);
  $('#p-visuel').textContent = { logo: 'Le logo, et rien d’autre.', planche: 'Quatre autocollants sur une feuille.' }[choix.modele] || choix.projet[choix.modele];
  $('#n-coloris').textContent = COLORIS[choix.coloris].nom;
  $('#n-encre').textContent = nomEncre(choix.encre, choix.coloris, choix.projet.teinte);
}
function options() {
  const P = PIECES[choix.piece], p = choix.projet, t = P.tailles, c = palette(choix.piece, p);
  if (!P.modeles.includes(choix.modele)) choix.modele = P.modeles[0];
  if (!c.includes(choix.coloris)) choix.coloris = c[0];
  if (t.length && !t.includes(choix.taille)) choix.taille = 'M';
  choix.face = deuxFaces() ? 'derriere' : 'devant';
  radios($('#c-modele'), 'modele', P.modeles, choix.modele, (v) => `${v === 'planche' ? '' : vignette(v, p.id)}<em>${MODELES[v]}</em>`);
  radios($('#c-piece'), 'piece', Object.keys(PIECES), choix.piece, (v) => PIECES[v].nom);
  radios($('#c-coloris'), 'coloris', c, choix.coloris, (v) => `<i style="background:${COLORIS[v].base}"></i><b class="cache">${COLORIS[v].nom}</b>`);
  encrier();
  $('#f-taille').hidden = !VENTE || !t.length;
  radios($('#c-taille'), 'taille', t, choix.taille, (v) => v);
}
function encrier() {
  const p = choix.projet;
  $('#f-encre').hidden = !p.teinte;
  radios($('#c-encre'), 'encre', encres(p.teinte), choix.encre, (v) => `<i style="background:${couleurEncre(v, choix.coloris, p.teinte)}"></i><b class="cache">${nomEncre(v, choix.coloris, p.teinte)}</b>`);
}
function prendre(p, v) {
  Object.assign(choix, piece(p, v));
  options(); porter(false);
}
function ouvrir(p) {
  $('#p-nom').textContent = p.nom;
  $('#t-collection').textContent = `Tout ${p.nom}`;
  prendre(p, p.vitrine);
  if (parPhoto === p.id) porter(true);
  parPhoto = null;
  const c = p.teinte || 'gris', t = p.teinte ? 'teinte' : 'classique';
  accrocher(pCollection, [['tee', 'logo', 'blanc', 'classique'], ['tee', 'bande', c, 'classique'], ['tee', 'dos', 'noir', 'classique'], ['longues', 'bande', 'marine', t], ['sweat', 'logo', 'sable', 'classique'], ['sweat', 'dos', 'gris', 'classique'], ['capuche', 'logo', 'noir', t], ['capuche', 'bande', 'sapin', t], ['casquette', 'logo', 'noir', t], ['tote', 'dos', 'sable', 'classique'], ['mug', 'bande', 'blanc', t], ['stickers', 'planche', 'blanc', 'classique']]
    .map((v) => ({ o: piece(p, v), titre: PIECES[v[0]].nom, detail: MODELES[v[1]] + prix(v[0]), action: () => { prendre(p, v); scrollTo({ top: 0, behavior: calme.matches ? 'auto' : 'smooth' }); pousser(pVue, 40); $('#retourner').focus({ preventScroll: true }); } })));
}
$('#choix').addEventListener('change', (e) => {
  const { name, value } = e.target, avant = document.activeElement;
  if (portee && name !== 'taille') porter(false);
  choix[name] = value;
  if (name === 'piece' || name === 'modele') { options(); const x = $(`#choix input[name="${name}"][value="${value}"]`); if (avant && !avant.isConnected) x?.focus({ preventScroll: true }); }
  if (name === 'coloris') encrier();
  dessiner(); if (name !== 'taille') pousser(pVue, 26);
});
let tourne = false;
async function retourner() {
  if (tourne || !deuxFaces()) return;
  tourne = true;
  const suivant = choix.face === 'derriere' ? 'devant' : 'derriere', b = $('#retourner');
  if (calme.matches) { choix.face = suivant; dessiner(); } else {
    await b.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: 170, easing: 'ease-in' }).finished;
    choix.face = suivant; dessiner(); pousser(pVue, 20);
    await b.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 220, easing: 'ease-out' }).finished;
  }
  tourne = false;
}
$('#retourner').addEventListener('click', retourner);
$('#face').addEventListener('click', retourner);
$('#porter').addEventListener('click', () => porter(!portee));
$('#retourner').addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') pousser(pVue, e.movementX * 0.5); });

// ------------------------------------------------------------ d'une page à l'autre
let premiere = true;
function afficher() {
  const p = demande();
  if (p) document.documentElement.dataset.site = p.id; else delete document.documentElement.dataset.site;
  $('#produit').hidden = $('#collection').hidden = !p;
  if (p) ouvrir(p);
  if (!premiere) ranger();
  premiere = false;
  // Un seul h1 par page : le nom du projet, ou « La boutique »
  let titre = $('#t-portant'); const balise = p ? 'H2' : 'H1';
  if (titre.tagName !== balise) { const t = Object.assign(document.createElement(balise), { id: 't-portant' }); titre.replaceWith(t); titre = t; }
  titre.textContent = p ? 'Les autres projets' : 'La boutique';
  $('#s-portant').hidden = Boolean(p);
  $('#portes').hidden = Boolean(p);
  document.title = p ? `${p.nom} : t-shirt, sweat et tote bag | Boutique SEEWORLD` : 'La boutique SEEWORLD : t-shirts, sweats et sacs de chaque projet';
  scrollTo(0, 0);
}
let de = null;
async function changer() {
  const p = demande();
  if (!document.startViewTransition || calme.matches) { afficher(); }
  else {
    const source = p ? surRail(p)?.pend.el : vue;
    const cible = () => (p ? vue : surRail(de)?.pend.el);
    if (source?.isConnected && source.offsetParent) source.style.viewTransitionName = 'piece';
    const v = document.startViewTransition(() => { if (source) source.style.viewTransitionName = ''; afficher(); const c = cible(); if (c && c !== source) c.style.viewTransitionName = 'piece'; });
    v.finished.finally(() => { const c = cible(); if (c) c.style.viewTransitionName = ''; if (p) pousser(pVue, 34); });
  }
  de = p || null;
  (p ? $('#p-nom') : $('#t-portant')).setAttribute('tabindex', '-1');
  (p ? $('#p-nom') : $('#t-portant')).focus({ preventScroll: true });
}
if (APERCU) addEventListener('hashchange', changer);
else {
  addEventListener('popstate', changer);
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="/"]');
    if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || !(a.pathname === '/' || PROJETS.some((p) => a.pathname === `/${p.adresse}/`))) return;
    e.preventDefault();
    if (a.pathname === location.pathname) return;
    history.pushState(null, '', a.pathname);
    changer();
  });
}
document.querySelectorAll('[data-accueil]').forEach((a) => { a.href = lien(null); });
$('.marque svg').innerHTML = logo('seeworld', 0, 0, 100);

// ------------------------------------------------------------ le panier
let panier = [];
try { panier = JSON.parse(localStorage.getItem('boutique-panier') || '[]').filter((l) => PIECES[l.piece]?.modeles.includes(l.modele) && COLORIS[l.coloris] && PROJETS.some((p) => p.id === l.projet)); } catch { panier = []; }
const garder = () => { try { localStorage.setItem('boutique-panier', JSON.stringify(panier)); } catch { /* navigation privée */ } };
const memes = (a, b) => ['projet', 'piece', 'modele', 'coloris', 'encre', 'taille'].every((k) => a[k] === b[k]);
function montrerPanier() {
  $('#panier-nb').textContent = panier.reduce((s, l) => s + l.qte, 0);
  $('#lignes').innerHTML = panier.map((l, i) => {
    const p = PROJETS.find((x) => x.id === l.projet), nom = `${PIECES[l.piece].nom} ${p.nom}`;
    return `<li>${vetement(piece(p, [l.piece, l.modele, l.coloris, l.encre]), 'aria-hidden="true"')}<div><b>${nom}</b><small>${MODELES[l.modele]}, ${COLORIS[l.coloris].nom.toLowerCase()}${l.taille ? `, taille ${l.taille}` : ''}</small></div><strong>${euros(PIECES[l.piece].prix * l.qte)}</strong>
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
  if (!VENTE) return;
  const l = { projet: choix.projet.id, piece: choix.piece, modele: choix.modele, coloris: choix.coloris, encre: choix.encre, taille: PIECES[choix.piece].tailles.length ? choix.taille : '', qte: 1 };
  const deja = panier.find((x) => memes(x, l));
  if (deja) deja.qte = Math.min(20, deja.qte + 1); else panier.push(l);
  garder(); montrerPanier(); $('#panier').showModal();
});
$('#b-panier').addEventListener('click', () => { montrerPanier(); $('#panier').showModal(); });
$('#fermer').addEventListener('click', () => $('#panier').close());
$('#panier').addEventListener('click', (e) => { if (e.target === $('#panier')) $('#panier').close(); });
$('#payer').addEventListener('click', () => { $('#note').textContent = 'Aperçu : le paiement s’ouvrira quand Stripe et l’imprimeur seront reliés.'; });

montrerPanier();
afficher();
de = demande();
ranger(500);
