#!/usr/bin/env python3
"""Fabrique les pages des projets : projets/<nom>.html (contenu) -> <nom>/index.html (page complète).
   Première ligne du contenu : un objet JSON { titre, nom, description, fete, liens }.   python3 outils/pages-projets.py"""
import json, re, html
from pathlib import Path
R = Path(__file__).resolve().parent.parent
V = '20261226'
raise SystemExit("Ne pas relancer : les pages des projets ont été refaites à la main depuis le 26/12/2026, et projets/*.html contient\nles anciennes versions. Modifier directement <projet>/index.html.")

SITES = ['diligence', 'tete-de-piaf', 'inskin', 'superviseur', 'steamplus', '127il']
for n in SITES:
    source = R / 'projets' / f'{n}.html'
    if not source.exists():
        continue
    tete, corps = source.read_text(encoding='utf-8').split('\n', 1)
    m = json.loads(tete); url = f'https://{n}.seeworld.fr/'
    logo = re.sub(r'<style>.*?</style>', '', (R / n / 'favicon.svg').read_text(encoding='utf-8')).replace('<svg ', '<svg aria-hidden="true" ', 1)
    logo = re.sub(r'<!--.*?-->|<\?xml.*?\?>', '', logo, flags=re.S).strip()
    e = lambda s: html.escape(s, quote=True)
    donnees = {'@context': 'https://schema.org', **m['schema'], 'name': m['nom'], 'url': url, 'description': m['description'], 'inLanguage': 'fr-FR'}
    liens = ''.join(f'<a class="bouton{" second" if l.get("second") else ""}" href="{e(l["href"])}"{" data-depot=" + chr(34) + l["depot"] + chr(34) + " data-fichier=" + chr(34) + e(l["fichier"]) + chr(34) if "depot" in l else ""}>{e(l["texte"])}</a>' for l in m.get('liens', []))
    page = f'''<!doctype html>
<html lang="fr" data-site="{n}" data-theme="auto">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>{e(m['titre'])}</title>
  <meta name="description" content="{e(m['description'])}">
  <link rel="canonical" href="{url}">
  <link rel="icon" href="favicon.ico" sizes="32x32">
  <link rel="icon" type="image/svg+xml" href="favicon.svg">
  <link rel="apple-touch-icon" href="apple-touch-icon.png">
  <meta property="og:title" content="{e(m['titre'])}">
  <meta property="og:description" content="{e(m['description'])}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="fr_FR">
  <meta property="og:site_name" content="{e(m['nom'])}">
  <meta property="og:url" content="{url}">
  <meta property="og:image" content="{url}partage.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="color-scheme" content="light dark">
  <link rel="preload" href="/fonts/glacial-indifference-700.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/seeworld.css?v={V}">
  <link rel="stylesheet" href="/projets.css?v={V}">
  <link rel="stylesheet" href="/saisons.css?v=2">
  <script type="application/ld+json">{json.dumps(donnees, ensure_ascii=False)}</script>
  <script>window.SAISONS = {json.dumps(m['fete'], ensure_ascii=False)};</script>
  <script src="/saisons.js?v=2" defer></script>
  <script src="/projets.js?v={V}" defer></script>
</head>
<body class="sw">
<header class="tete"><a class="marque" href="./">{logo}<span>{e(m['nom'])}</span></a><nav aria-label="Navigation">{liens}</nav></header>
{corps.strip()}
<footer class="bas"><p>{m.get('pied', 'Un projet <a href="https://seeworld.fr">SEEWORLD</a>, fait à Tours par <a href="https://tom-bigot.fr">Tom Bigot</a>.')}</p><nav aria-label="Informations"><a href="https://seeworld.fr/mentions-legales.html">Mentions légales</a><a href="mailto:contact@tom-bigot.fr">Contact</a></nav></footer>
</body>
</html>
'''
    (R / n / 'index.html').write_text(page, encoding='utf-8')
    print(n, len(page))
