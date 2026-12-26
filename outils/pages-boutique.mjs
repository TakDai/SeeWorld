// Une page par projet dans la boutique : shop/<adresse>/index.html, avec son titre et son texte, à partir de shop/index.html.
// À relancer après chaque changement de shop/index.html ou de shop/catalogue.js :  node outils/pages-boutique.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { PROJETS } from '../shop/catalogue.js';

const S = 'https://shop.seeworld.fr/', R = new URL('../shop/', import.meta.url);
const modele = readFileSync(new URL('index.html', R), 'utf8');
const e = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const remplacer = (h, a, b) => { if (h.split(a).length !== 2) throw new Error(`introuvable ou en double : ${a.slice(0, 80)}`); return h.replace(a, () => b); };

for (const p of PROJETS) {
  const url = `${S}${p.adresse}/`, titre = `${p.nom} : t-shirt, sweat et tote bag | Boutique SEEWORLD`;
  const texte = `Les vêtements ${p.nom} : ${p.dos.charAt(0).toLowerCase()}${p.dos.slice(1)} Sur t-shirt, sweat, casquette, tote bag ou mug. Bientôt en vente.`;
  let h = modele.replaceAll(/(<title>)[^<]*/g, `$1${e(titre)}`)
    .replace(/(name="description" content=")[^"]*/, `$1${e(texte)}`).replace(/(og:title" content=")[^"]*/, `$1${e(titre)}`).replace(/(og:description" content=")[^"]*/, `$1${e(texte)}`)
    .replace(/(rel="canonical" href=")[^"]*/, `$1${url}`).replace(/(og:url" content=")[^"]*/, `$1${url}`).replace(/(og:image" content=")[^"]*/, `$1${url}partage.jpg`)
    .replace(/<script type="application\/ld\+json">.*?<\/script>/s, () => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'CollectionPage', name: `Boutique ${p.nom}`, url, inLanguage: 'fr-FR', description: texte, isPartOf: { '@type': 'WebSite', name: 'Boutique SEEWORLD', url: S } })}</script>`);
  h = remplacer(h, '<html lang="fr"', `<html lang="fr" data-site="${p.id}"`);
  h = remplacer(h, '<section id="produit" hidden>', '<section id="produit">');
  h = remplacer(h, '<h1 id="p-nom"></h1>', `<h1 id="p-nom">${p.nom}</h1>`);
  h = remplacer(h, '<p id="p-visuel"></p>', `<p id="p-visuel">${p.dos}</p>`);
  h = remplacer(h, '<h1 id="t-portant">La boutique</h1>', '<h2 id="t-portant">Les autres projets</h2>');
  mkdirSync(new URL(`${p.adresse}/`, R), { recursive: true });
  writeFileSync(new URL(`${p.adresse}/index.html`, R), h);
}
const jour = new Date().toISOString().slice(0, 10);
writeFileSync(new URL('sitemap.xml', R), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', ...PROJETS.map((p) => `${p.adresse}/`)].map((a) => `  <url><loc>${S}${a}</loc><lastmod>${jour}</lastmod></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(new URL('robots.txt', R), `User-agent: *\nAllow: /\n\nSitemap: ${S}sitemap.xml\n`);
console.log(`${PROJETS.length} pages`);
