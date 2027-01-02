#!/usr/bin/env python3
"""Secours des sites SEEWORLD sur l'hébergement gratuit « Start 10M » d'OVH.

  python3 secours.py installer   prépare chaque hébergement de secours (mot de passe FTP,
                                 domaine attaché, SSL, envoi de la page ou du site)
  python3 secours.py surveiller  vérifie chaque site ; s'il ne répond plus, bascule son DNS
                                 vers le Start 10M, puis revient quand le serveur répond

Les adresses IP du serveur principal sont mémorisées dans un enregistrement TXT
« _secours » de la zone, ce qui permet de les rétablir après une panne.

Variables : OVH_APPLICATION_KEY, OVH_APPLICATION_SECRET, OVH_CONSUMER_KEY
            SECOURS_FTP_PASSWORD (installer uniquement)
            SECOURS_SIMULATION=1 pour tout afficher sans rien modifier
"""
import html
import json
import os
import subprocess
import sys
import tempfile
import time
from pathlib import Path

import ovh

ICI = Path(__file__).resolve().parent
RACINE = ICI.parent
CONFIG = json.loads((ICI / "config.json").read_text(encoding="utf-8"))
SIMULATION = os.environ.get("SECOURS_SIMULATION") == "1"
# Fichiers de seeworld.fr publiés tels quels sur son secours (le site tient en 10 Mo)
FICHIERS_SEEWORLD = ["index.html", "charte-graphique.html", "mentions-legales.html", "robots.txt",
                     "sitemap.xml", "styles.css", "favicon.svg", "app.js", "assets", "fonts"]

client = ovh.Client(
    endpoint="ovh-eu",
    application_key=os.environ["OVH_APPLICATION_KEY"],
    application_secret=os.environ["OVH_APPLICATION_SECRET"],
    consumer_key=os.environ["OVH_CONSUMER_KEY"],
)


def log(msg):
    print(msg, flush=True)


def ecrire(methode, chemin, **donnees):
    """Appel API qui modifie quelque chose (sauté en simulation)."""
    if SIMULATION:
        log(f"   [simulation] {methode.upper()} {chemin} {donnees or ''}")
        return None
    return getattr(client, methode)(chemin, **donnees)


# ---------- hébergements Start 10M ----------

_hebergements = None


def hebergements():
    """Tous les hébergements web du compte, avec leurs domaines attachés."""
    global _hebergements
    if _hebergements is None:
        _hebergements = []
        for nom in client.get("/hosting/web"):
            info = client.get(f"/hosting/web/{nom}")
            info["_nom"] = nom
            info["_domaines"] = client.get(f"/hosting/web/{nom}/attachedDomain")
            _hebergements.append(info)
    return _hebergements


def est_gratuit(h):
    offre = str(h.get("offer", "")).lower()
    return "start" in offre or "10m" in offre or "free" in offre


def secours_de(site):
    """Le Start 10M rattaché à la zone du site (celui offert avec le domaine)."""
    for h in hebergements():
        if est_gratuit(h) and site["zone"] in h["_domaines"]:
            return h
    # Certains Start 10M ont un nom de service égal au domaine sans domaine attaché
    for h in hebergements():
        if est_gratuit(h) and h["_nom"].startswith(site["zone"]):
            return h
    return None


# ---------- DNS ----------

def enregistrements(zone, sous, type_):
    ids = client.get(f"/domain/zone/{zone}/record", fieldType=type_, subDomain=sous)
    return [client.get(f"/domain/zone/{zone}/record/{i}") for i in ids]


def nom_txt(sous):
    return "_secours" + (f".{sous}" if sous else "")


def lire_memoire(zone, sous):
    for r in enregistrements(zone, nom_txt(sous), "TXT"):
        try:
            return r, json.loads(r["target"].strip('"'))
        except ValueError:
            return r, None
    return None, None


def ecrire_memoire(zone, sous, valeurs):
    r, ancien = lire_memoire(zone, sous)
    if ancien == valeurs:
        return False
    texte = json.dumps(valeurs, separators=(",", ":"))
    if r:
        ecrire("put", f"/domain/zone/{zone}/record/{r['id']}", target=texte)
    else:
        ecrire("post", f"/domain/zone/{zone}/record", fieldType="TXT", subDomain=nom_txt(sous), target=texte, ttl=CONFIG["ttl"])
    return True


def pointer(zone, sous, cibles):
    """Fait pointer sous.zone vers cibles = {"A": [ip...], "AAAA": [ip...]}."""
    for type_ in ("A", "AAAA"):
        voulues = list(cibles.get(type_) or [])
        for r in enregistrements(zone, sous, type_):
            if voulues:
                ip = voulues.pop(0)
                if r["target"] != ip or r.get("ttl") != CONFIG["ttl"]:
                    ecrire("put", f"/domain/zone/{zone}/record/{r['id']}", target=ip, ttl=CONFIG["ttl"])
            else:
                ecrire("delete", f"/domain/zone/{zone}/record/{r['id']}")
        for ip in voulues:
            ecrire("post", f"/domain/zone/{zone}/record", fieldType=type_, subDomain=sous, target=ip, ttl=CONFIG["ttl"])


def sous_geres(site):
    """Sous-domaines à basculer : ceux qui pointent par adresse IP (un CNAME suit tout seul)."""
    return [s for s in site["sous_domaines"] if not enregistrements(site["zone"], s, "CNAME")]


def cibles_actuelles(zone, sous):
    return {t: [r["target"] for r in enregistrements(zone, sous, t)] for t in ("A", "AAAA")}


# ---------- vérification ----------

def repond(url, ip=None, essais=3, pause=20):
    """Vrai si le site répond (code < 500). Avec ip, interroge ce serveur précis."""
    hote = url.split("/")[2]
    for n in range(essais):
        cmd = ["curl", "-s", "-o", "/dev/null", "-w", "%{http_code}", "-m", "20", "-L", "--max-redirs", "5"]
        if ip:
            ip_url = f"[{ip}]" if ":" in ip else ip
            cmd += ["--resolve", f"{hote}:443:{ip_url}", "--resolve", f"{hote}:80:{ip_url}"]
        code = subprocess.run(cmd + [url], capture_output=True, text=True).stdout.strip()
        if code.isdigit() and 0 < int(code) < 500:
            return True
        log(f"   essai {n + 1}/{essais} : {url} → {code or 'pas de réponse'}")
        if n + 1 < essais:
            time.sleep(pause)
    return False


# ---------- surveiller ----------

def surveiller():
    alertes = []
    for site in CONFIG["sites"]:
        zone, nom = site["zone"], site["domaine"]
        log(f"• {nom}")
        h = secours_de(site)
        if not h:
            log("   aucun Start 10M trouvé pour cette zone : site non protégé")
            alertes.append(f"{nom} : pas d'hébergement de secours")
            continue
        secours = {"A": [h["hostingIp"]] if h.get("hostingIp") else [],
                   "AAAA": [h["hostingIpv6"]] if h.get("hostingIpv6") else []}
        sous = sous_geres(site)
        en_secours = bool(sous) and all(cibles_actuelles(zone, s)["A"] == secours["A"] for s in sous)

        if not en_secours:
            if repond(site["verif"]):
                for s in sous:
                    if ecrire_memoire(zone, s, cibles_actuelles(zone, s)):
                        log(f"   adresses du serveur principal mémorisées pour « {s or '@'} »")
                log("   en ligne")
                continue
            log("   ::warning::ne répond plus → bascule vers le secours")
            for s in sous:
                _, memoire = lire_memoire(zone, s)
                if not memoire:  # jamais vu en ligne : on mémorise l'état actuel avant de basculer
                    ecrire_memoire(zone, s, cibles_actuelles(zone, s))
                pointer(zone, s, secours)
            ecrire("post", f"/domain/zone/{zone}/refresh")
            alertes.append(f"{nom} : basculé sur le secours")
        else:
            _, memoire = lire_memoire(zone, sous[0])
            ip = (memoire or {}).get("A", [None])[0]
            if not ip:
                log("   ::error::en secours, mais adresse du serveur principal inconnue : retour manuel nécessaire")
                alertes.append(f"{nom} : en secours, retour manuel")
                continue
            if repond(site["verif"], ip=ip, essais=2):
                log("   le serveur principal répond de nouveau → retour")
                for s in sous:
                    _, m = lire_memoire(zone, s)
                    if m:
                        pointer(zone, s, m)
                ecrire("post", f"/domain/zone/{zone}/refresh")
                alertes.append(f"{nom} : revenu sur le serveur principal")
            else:
                log("   toujours en secours (serveur principal hors ligne)")
                alertes.append(f"{nom} : toujours en secours")
    resume(alertes)


# ---------- installer ----------

def page_secours(site):
    lien = ""
    if site.get("lien"):
        lien = f'<a class="pill" href="{html.escape(site["lien"])}">{html.escape(site.get("lien_texte", "En savoir plus"))}</a>'
    modele = (ICI / "page.html").read_text(encoding="utf-8")
    return (modele.replace("{nom}", html.escape(site["nom"]))
                  .replace("{description}", html.escape(site["description"]))
                  .replace("{lien}", lien))


def preparer_dossier(site):
    dossier = Path(tempfile.mkdtemp(prefix="secours-"))
    if site.get("copie_complete"):
        for f in FICHIERS_SEEWORLD:
            src = RACINE / f
            if src.is_dir():
                subprocess.run(["cp", "-r", str(src), str(dossier)], check=True)
            elif src.exists():
                subprocess.run(["cp", str(src), str(dossier)], check=True)
    else:
        (dossier / "secours.html").write_text(page_secours(site), encoding="utf-8")
        (dossier / ".htaccess").write_text((ICI / "htaccess-page").read_text(encoding="utf-8"), encoding="utf-8")
    taille = sum(p.stat().st_size for p in dossier.rglob("*") if p.is_file())
    return dossier, taille


def installer():
    mot_de_passe = os.environ["SECOURS_FTP_PASSWORD"]
    bilan = []
    for site in CONFIG["sites"]:
        nom = site["domaine"]
        log(f"• {nom}")
        h = secours_de(site)
        if not h:
            log("   ::warning::aucun Start 10M trouvé : active l'hébergement gratuit de ce domaine dans l'espace client OVH")
            bilan.append(f"{nom} : Start 10M introuvable")
            continue
        service = h["_nom"]
        chemin = "www"
        if nom not in h["_domaines"]:
            # Sous-domaine (ex. cursorhunter) servi depuis un dossier du même hébergement
            chemin = f"www/{site['sous_domaines'][0]}"
            log(f"   rattachement de {nom} à {service} (dossier {chemin})")
            try:
                ecrire("post", f"/hosting/web/{service}/attachedDomain", domain=nom, path=chemin, ssl=True)
            except ovh.exceptions.APIError as e:
                log(f"   ::warning::rattachement refusé : {e}")
                bilan.append(f"{nom} : rattachement refusé ({e})")
                continue
        else:
            try:
                ecrire("put", f"/hosting/web/{service}/attachedDomain/{nom}", ssl=True)
            except ovh.exceptions.APIError as e:
                log(f"   SSL non activable pour l'instant : {e}")

        login = h.get("primaryLogin")
        ecrire("post", f"/hosting/web/{service}/user/{login}/changePassword", password=mot_de_passe)
        ftp = (h.get("serviceManagementAccess", {}).get("ftp", {}).get("url")
               or f"ftp.{h.get('cluster', 'cluster0')}.hosting.ovh.net")
        dossier, taille = preparer_dossier(site)
        log(f"   contenu de secours : {taille / 1e6:.1f} Mo → ftp://{ftp}/{chemin}")
        if taille > 9.5e6:
            log("   ::warning::trop lourd pour 10 Mo, envoi annulé")
            bilan.append(f"{nom} : contenu trop lourd")
            continue
        if SIMULATION:
            bilan.append(f"{nom} : prêt ({service})")
            continue
        time.sleep(30)  # le changement de mot de passe FTP prend quelques secondes chez OVH
        env = dict(os.environ, LFTP_PASSWORD=mot_de_passe)
        r = subprocess.run(["lftp", "--env-password", "-u", login, f"ftp://{ftp}", "-e",
                            f"set ftp:ssl-allow yes; set net:max-retries 3; "
                            f"mirror --reverse --delete --verbose {dossier}/ {chemin}/; bye"], env=env)
        bilan.append(f"{nom} : {'installé' if r.returncode == 0 else 'échec FTP'} ({service})")
    resume(bilan)


def resume(lignes):
    texte = "\n".join(f"- {l}" for l in lignes) or "- tous les sites répondent"
    log("\n" + texte)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
            f.write(f"## Secours OVH\n\n{texte}\n")


if __name__ == "__main__":
    {"installer": installer, "surveiller": surveiller}[sys.argv[1] if len(sys.argv) > 1 else "surveiller"]()
