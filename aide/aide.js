/* Page d'aide commune aux sites Seeworld. L'appli vient du sous-domaine, ou de ?app= quand on arrive d'un autre site.
   #12-abc… suit un ticket, #autoriser-… donne l'accès à un appareil. */
(() => {
  'use strict';
  // nom, teinte de la charte, logo, adresse du site
  const APPLIS = {
    seeworld: ['Seeworld', '', '../logo-seeworld', 'https://seeworld.fr/'], diligence: ['Diligence', 'diligence', 'diligence', 'https://diligence.seeworld.fr/'],
    superviseur: ['Superviseur', 'superviseur', 'superviseur', 'https://superviseur.seeworld.fr/'], inskin: ['Inskin', 'inskin', 'inskin', 'https://inskin.seeworld.fr/'],
    steamplus: ['SteamPlus', 'steamplus', 'steamplus', 'https://steamplus.seeworld.fr/'], 'tete-de-piaf': ['Tête de Piaf', 'tete-de-piaf', 'tdp.png', 'https://tete-de-piaf.seeworld.fr/'],
    '127il': ['127IL', '127il', '127il', 'https://127il.seeworld.fr/'], cursorhunter: ['CursorHunter', 'cursorhunter', 'cursorhunter', 'https://cursorhunter.seeworld.fr/'],
    'multi-motors': ['Multi-Motors', 'multi-motors', 'multi-motors.png', 'https://multi-motors.com/'], 'fix-my-drone': ['FixMyDrone', 'fix-my-drone', 'fix-my-drone', 'https://fixmydrone.fr/'],
    'pensees-nocturnes': ['Pensées Nocturnes', 'nocturne', 'pensee-nocturne', 'https://xn--penses-nocturnes-eqb.fr/'], radio: ['Radio De D’JO', 'radio', 'radiodedjo', 'https://radiodjo.fr/'], 'tom-bigot': ['tom-bigot.fr', '', '../logo-seeworld', 'https://tom-bigot.fr/'],
  };
  const $ = (s, r = document) => r.querySelector(s), sous = location.hostname.split('.')[0], debut = Date.now();
  let app = APPLIS[sous] ? sous : new URLSearchParams(location.search).get('app'); const connu = !!APPLIS[app]; if (!connu) app = 'seeworld';
  const GENRE = { question: 'Question', bug: 'Bug', idee: 'Idée' }, ETAT = { ouvert: 'En attente de réponse', repondu: 'Tom t’a répondu', ferme: 'Fermé' };
  const CONSIGNE = { question: 'Raconte', bug: 'Que faisais-tu quand c’est arrivé ? Que vois-tu ?', idee: 'À quoi ça te servirait ?' };
  const quand = (s) => new Date(s * 1000).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

  const habiller = (n) => {
    const [nom, teinte, logo, site] = APPLIS[n]; app = n; document.documentElement.dataset.site = teinte; document.title = 'Aide ' + nom; $('#nom').textContent = nom;
    for (const i of [$('#logo'), $('[data-logo]')]) i.style.setProperty('--dessin', `url("/assets/logos/${logo.includes('.png') ? logo : logo + '.svg'}?v=7")`);
    for (const a of document.querySelectorAll('.marque,#retour,#recu .second')) a.href = site;
  };
  const appel = async (corps, url = '') => {
    let r; try { r = await fetch('/aide/api.php' + url, corps ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) } : { cache: 'no-store' }); } catch { throw new Error('Pas de connexion. Réessaie dans un instant.'); }
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.erreur || 'L’aide ne répond pas. Réessaie dans un instant.'); return j;
  };
  const montrer = (id) => { for (const v of document.querySelectorAll('.vue')) v.hidden = v.id !== id; scrollTo(0, 0); if (id !== 'ouvrir') $('#' + id + ' h1').focus({ preventScroll: true }); };
  const faute = (zone, m) => { const f = $('.faute', zone); f.textContent = m || ''; f.hidden = !m; };
  const occupe = (b, oui) => { b.disabled = oui; b.setAttribute('aria-busy', oui); };

  /* Ouvrir un ticket */
  const F = $('#formulaire'), T = $('.ticket');
  if (!connu) { const c = $('#choix-app'), s = $('select', c); s.innerHTML = Object.entries(APPLIS).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join(''); c.hidden = false; s.addEventListener('change', () => habiller(s.value)); }
  const remplir = () => { const t = F.elements.type.value; $('[data-genre]', T).textContent = GENRE[t]; $('[data-objet]', T).textContent = F.elements.sujet.value; $('[data-recit]', T).textContent = F.elements.message.value; $('#consigne').textContent = CONSIGNE[t]; };
  F.addEventListener('input', (e) => { e.target.removeAttribute('aria-invalid'); remplir(); });
  $('[data-date]', T).textContent = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  F.addEventListener('submit', async (e) => {
    e.preventDefault(); const v = Object.fromEntries(new FormData(F)), manque = [['sujet', v.sujet.trim().length < 3, 'Écris un titre en quelques mots.'], ['message', v.message.trim().length < 5, 'Raconte en une phrase ou deux.'], ['mail', !F.elements.mail.validity.valid || !v.mail, 'Vérifie ton adresse mail.']].find((m) => m[1]);
    if (manque) { faute(F, manque[2]); const c = F.elements[manque[0]]; c.setAttribute('aria-invalid', true); c.focus(); return; }
    faute(F); const b = $('[type=submit]', F); occupe(b, true);
    try {
      const r = await appel({ action: 'ouvrir', app, ...v, duree: Math.round((Date.now() - debut) / 1000) });
      for (const n of document.querySelectorAll('[data-numero]')) n.textContent = (T.contains(n) ? 'N° ' : '') + r.id; $('#vers-suivi').href = '#' + r.id + '-' + r.cle;
      T.classList.add('detache'); setTimeout(() => montrer('recu'), matchMedia('(max-width:860px)').matches ? 0 : 1300);
    } catch (x) { faute(F, x.message); occupe(b, false); }
  });

  /* Suivre */
  let id, cle;
  const fil = (t) => {
    if (APPLIS[t.app]) habiller(t.app); $('#suivi [data-etat]').textContent = 'N° ' + t.id + ', ' + ETAT[t.etat].toLowerCase(); $('#suivi [data-objet]').textContent = t.sujet;
    $('#messages').replaceChildren(...t.messages.map((m) => { const l = document.createElement('li'), q = document.createElement('small'); l.className = m.de; q.textContent = (m.de === 'equipe' ? 'Tom' : 'Toi') + ', ' + quand(m.quand); l.append(q, m.texte); return l; }));
    $('#clore').hidden = t.etat === 'ferme'; $('#reponse label').firstChild.textContent = t.etat === 'ferme' ? 'Écrire de nouveau rouvre la demande' : 'Ajouter un message';
  };
  const agir = async (b, corps) => { faute($('#reponse')); occupe(b, true); try { fil(await appel({ ...corps, id, cle })); if (corps.message) $('#reponse').reset(); } catch (x) { faute($('#reponse'), x.message); } occupe(b, false); };
  $('#reponse').addEventListener('submit', (e) => { e.preventDefault(); agir($('#reponse [type=submit]'), { action: 'ajouter', message: $('#reponse textarea').value }); });
  $('#clore').addEventListener('click', () => agir($('#clore'), { action: 'clore' }));

  /* Autoriser un appareil */
  const accord = async (lien) => {
    const z = $('#accord'); montrer('accord');
    try { const a = await appel(null, '?action=attente&lien=' + encodeURIComponent(lien)); $('[data-texte]', z).textContent = `« ${a.nom} » pourra lire les tickets de tes sites et y répondre. Vérifie que le même code est affiché dessus :`; $('[data-code]', z).textContent = a.code.replace(/(\d{3})/, '$1 '); }
    catch (x) { $('[data-titre]', z).textContent = 'Lien périmé'; $('[data-texte]', z).textContent = x.message; $('#autoriser').hidden = true; return; }
    $('#autoriser').onclick = async () => { try { const r = await appel({ action: 'autoriser', lien }); $('[data-titre]', z).textContent = 'C’est relié.'; $('[data-texte]', z).textContent = `« ${r.nom} » affiche maintenant tes tickets.`; $('[data-code]', z).textContent = ''; $('#autoriser').hidden = true; } catch (x) { faute(z, x.message); } };
  };

  const aller = async () => {
    const h = location.hash.slice(1); let m;
    if ((m = h.match(/^autoriser-([0-9a-f]+)$/))) { history.replaceState(null, '', location.pathname); return accord(m[1]); }
    if ((m = h.match(/^(\d+)-([0-9a-f]+)$/))) { [, id, cle] = m; montrer('suivi'); try { fil(await appel(null, `?action=suivre&id=${id}&cle=${cle}`)); } catch (x) { $('#suivi [data-objet]').textContent = 'Demande introuvable'; $('#suivi [data-etat]').textContent = x.message; $('#reponse').hidden = true; } return; }
    montrer('ouvrir');
  };
  habiller(app); remplir(); addEventListener('hashchange', aller); aller();
})();
