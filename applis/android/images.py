#!/usr/bin/env python3
"""Refait les images de chaque appli depuis les logos de la boutique (shop/logos.js).
Usage, depuis la racine du dépôt :  python3 -m http.server 8143 &  puis  python3 applis/android/images.py"""
import json, os
from playwright.sync_api import sync_playwright

ICI = os.path.dirname(os.path.abspath(__file__))
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-proxy-server'])
    for a in json.load(open(f'{ICI}/applis.json', encoding='utf-8')):
        # (dossier, fichier, côté en px, part du côté prise par le logo, encre)
        # Icône : dessin de 108 dp dont le téléphone ne montre que 72 au centre.
        for dossier, nom, cote, part, encre in (
                ('drawable-xxxhdpi', 'icone_logo', 432, a['taille'] * 72 / 108, '#000'),
                ('drawable-xxxhdpi', 'ouverture', 640, .8, '#000'), ('drawable-night-xxxhdpi', 'ouverture', 640, .8, '#fff'),
                ('drawable-xxxhdpi', 'notification', 96, .92, '#fff')):
            d = f"{ICI}/app/src/{a['id']}/res/{dossier}"
            os.makedirs(d, exist_ok=True)
            g = b.new_page(viewport={'width': cote, 'height': cote})
            g.goto('http://127.0.0.1:8143/robots.txt')
            g.set_content(f'<style>body{{margin:0;height:100vh;display:grid;place-content:center;color:{encre}}}svg{{display:block;width:{cote * part}px;height:{cote * part}px}}</style><div></div>')
            g.evaluate("""async id => { const { LOGOS } = await import('http://127.0.0.1:8143/shop/logos.js'); const [v, c] = LOGOS[id];
                document.querySelector('div').innerHTML = `<svg viewBox="${v}">${c}</svg>` }""", a['logo'])
            g.wait_for_timeout(100)
            g.screenshot(path=f'{d}/{nom}.png', omit_background=True)
            g.close()
    b.close()
