<?php
/**
 * Aide des sites Seeworld : un visiteur ouvre un ticket, Tom répond depuis son Home Panel.
 *
 * Côté visiteur, pas de compte : un lien privé (numéro + clé) suffit pour suivre sa demande.
 * Côté équipe, un jeton par appareil. L'appareil le fabrique lui-même et n'en envoie que l'empreinte ;
 * Tom l'autorise depuis un lien reçu par mail. Aucun secret n'est écrit dans ce dépôt.
 *
 * Les données vivent HORS du dossier du site : une mise en ligne Git ne les efface pas
 * et aucune adresse ne permet de les lire.
 */
declare(strict_types=1);

const PROPRIETAIRE = 'contact@tom-bigot.fr';
const EXPEDITEUR = 'aide@seeworld.fr';
const APPLIS = [
    'seeworld' => 'Seeworld', 'diligence' => 'Diligence', 'superviseur' => 'Superviseur', 'inskin' => 'Inskin',
    'steamplus' => 'SteamPlus', 'tete-de-piaf' => 'Tête de Piaf', '127il' => '127IL', 'cursorhunter' => 'CursorHunter',
    'multi-motors' => 'Multi-Motors', 'fix-my-drone' => 'FixMyDrone', 'pensees-nocturnes' => 'Pensées Nocturnes',
    'radio' => 'Radio De D’JO', 'tom-bigot' => 'tom-bigot.fr',
];
const TYPES = ['question' => 'Question', 'bug' => 'Bug', 'idee' => 'Idée'];
const GARDE = 31536000;         // un ticket fermé est effacé au bout d'un an
const DUREE_LIEN = 1200;        // 20 minutes pour autoriser un appareil

date_default_timezone_set('Europe/Paris');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');
header('X-Content-Type-Options: nosniff');

function repondre(array $corps, int $code = 200): void {
    http_response_code($code);
    echo json_encode($corps, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
}

function arreter(string $message, int $code = 400): void {
    repondre(['erreur' => $message], $code);
    exit;
}

function dossier(): string {
    $d = getenv('AIDE_DONNEES') ?: dirname((string) realpath($_SERVER['DOCUMENT_ROOT'])) . '/.donnees-aide';
    if (!is_dir($d) && !@mkdir($d, 0700, true) && !is_dir($d)) {
        arreter('L’aide ne peut pas enregistrer ses données.', 500);
    }
    return $d;
}

function vide(): array {
    return ['secret' => bin2hex(random_bytes(32)), 'suivant' => 1, 'tickets' => [], 'appareils' => [], 'attente' => [], 'bloques' => [], 'compteurs' => []];
}

/** Lit les données ; avec $modifier, les réécrit sous verrou et rend la valeur de la fonction. */
function donnees(?callable $modifier = null) {
    $f = dossier() . '/aide.json';
    $verrou = fopen(dossier() . '/verrou', 'c');
    if (!$verrou || !flock($verrou, $modifier ? LOCK_EX : LOCK_SH)) {
        arreter('L’aide est occupée, réessaie dans un instant.', 503);
    }
    $brut = is_file($f) ? file_get_contents($f) : '';
    $d = $brut ? json_decode($brut, true) : vide();
    if (!is_array($d)) {
        arreter('Les données de l’aide sont illisibles.', 500);   // surtout ne pas repartir de zéro
    }
    $d += vide();
    $r = $d;
    if ($modifier) {
        $r = $modifier($d);
        $json = json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        $tmp = $f . '.' . bin2hex(random_bytes(4));
        if ($json === false || file_put_contents($tmp, $json) !== strlen($json) || !chmod($tmp, 0600) || !rename($tmp, $f)) {
            @unlink($tmp);
            arreter('L’aide n’a pas pu enregistrer.', 500);
        }
    }
    flock($verrou, LOCK_UN);
    return $r;
}

function ligne($v, int $max): string {
    $v = is_string($v) ? $v : '';
    return trim(mb_substr((string) preg_replace('/[\p{C}\s]+/u', ' ', $v), 0, $max));
}

function paragraphe($v, int $max): string {
    $v = is_string($v) ? str_replace("\r\n", "\n", $v) : '';
    return trim(mb_substr((string) preg_replace('/[^\P{C}\n]+/u', '', $v), 0, $max));
}

function envoyer(string $a, string $sujet, string $texte): bool {
    if (!filter_var($a, FILTER_VALIDATE_EMAIL)) {
        return false;
    }
    $code = static fn(string $s): string => '=?UTF-8?B?' . base64_encode($s) . '?=';
    return @mail($a, $code(ligne($sujet, 120)), chunk_split(base64_encode($texte)), implode("\r\n", [
        'From: ' . $code('Aide Seeworld') . ' <' . EXPEDITEUR . '>', 'Reply-To: ' . PROPRIETAIRE, 'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', 'Auto-Submitted: auto-generated',
    ]));
}

/** Compte les passages : faux quand la limite est atteinte. */
function passage(array &$d, string $cle, int $max, int $fenetre): bool {
    $t = time();
    foreach ($d['compteurs'] as $k => $l) {
        $d['compteurs'][$k] = array_values(array_filter($l, static fn($x) => $x > $t - 86400));
        if (!$d['compteurs'][$k]) {
            unset($d['compteurs'][$k]);
        }
    }
    if (count(array_filter($d['compteurs'][$cle] ?? [], static fn($x) => $x > $t - $fenetre)) >= $max) {
        return false;
    }
    $d['compteurs'][$cle][] = $t;
    return true;
}

/** Empreinte propre à ce service : ni l'adresse IP ni l'adresse mail bloquée ne sont gardées en clair. */
function empreinte(array $d, string $quoi): string {
    return substr(hash_hmac('sha256', mb_strtolower($quoi), $d['secret']), 0, 20);
}

function lien(array $t): string {
    $site = in_array($t['app'], ['diligence', 'superviseur', 'inskin', 'steamplus', 'tete-de-piaf', '127il'], true) ? $t['app'] . '.' : '';
    return "https://{$site}seeworld.fr/aide/#" . $t['id'] . '-' . $t['cle'];
}

function menage(array &$d): void {
    $d['tickets'] = array_filter($d['tickets'], static fn($t) => $t['etat'] !== 'ferme' || $t['maj'] > time() - GARDE);
    $d['attente'] = array_values(array_filter($d['attente'], static fn($a) => $a['fin'] > time()));
}

/* ------------------------------------------------------------------ ce que chacun voit */

function pourVisiteur(array $t): array {
    return ['id' => $t['id'], 'app' => $t['app'], 'sujet' => $t['sujet'], 'type' => $t['type'], 'etat' => $t['etat'], 'cree' => $t['cree'],
        'messages' => array_map(static fn($m) => ['de' => $m['de'], 'texte' => $m['texte'], 'quand' => $m['quand']], $t['messages'])];
}

function pourEquipe(array $t, bool $messages = false): array {
    $r = ['id' => $t['id'], 'app' => $t['app'], 'appli' => APPLIS[$t['app']] ?? $t['app'], 'sujet' => $t['sujet'], 'auteur' => $t['nom'] ?: 'Visiteur', 'type' => $t['type'],
        'etat' => $t['etat'], 'urgent' => $t['urgent'], 'cree' => $t['cree'], 'maj' => $t['maj'], 'extrait' => ligne(end($t['messages'])['texte'] ?? '', 140)];
    if ($messages) {
        $r['messages'] = $t['messages'];
        $r['faire'] = ['repondre', $t['etat'] === 'ferme' ? 'rouvrir' : 'fermer', 'urgent', 'bloquer', 'supprimer'];
    }
    return $r;
}

function equipe(array $d): void {
    $e = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    // Certains hébergements retirent Authorization : le même jeton est accepté dans un en-tête à nous.
    $jeton = preg_match('/^Bearer ([0-9a-f]{64})$/', $e, $m) ? $m[1] : (string) ($_SERVER['HTTP_X_AIDE_JETON'] ?? '');
    $e = hash('sha256', $jeton);
    foreach ($d['appareils'] as $a) {
        if (preg_match('/^[0-9a-f]{64}$/', $jeton) && hash_equals($a['empreinte'], $e)) {
            return;
        }
    }
    usleep(250000);
    arreter('Cet appareil n’est pas autorisé.', 401);
}

/* ------------------------------------------------------------------ demandes */

$methode = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($methode === 'GET') {
    $action = (string) ($_GET['action'] ?? '');
    $d = donnees();
    if ($action === 'suivre') {
        $t = $d['tickets'][(int) ($_GET['id'] ?? 0)] ?? null;
        if (!$t || !hash_equals($t['cle'], (string) ($_GET['cle'] ?? ''))) {
            usleep(250000);
            arreter('Ce ticket est introuvable. Vérifie le lien reçu par mail.', 404);
        }
        repondre(pourVisiteur($t));
        exit;
    }
    if ($action === 'attente') { // la page d'autorisation, ouverte depuis le mail
        foreach ($d['attente'] as $a) {
            if ($a['fin'] > time() && hash_equals($a['lien'], hash('sha256', (string) ($_GET['lien'] ?? '')))) {
                repondre(['nom' => $a['nom'], 'code' => $a['code']]);
                exit;
            }
        }
        arreter('Ce lien ne marche plus. Recommence depuis l’appareil.', 404);
    }
    equipe($d);
    if ($action === 'liste') {
        $l = array_map(static fn($t) => pourEquipe($t), array_values($d['tickets']));
        usort($l, static fn($a, $b) => [$b['etat'] === 'ouvert', $b['urgent'], $b['maj']] <=> [$a['etat'] === 'ouvert', $a['urgent'], $a['maj']]);
        repondre(['tickets' => array_slice($l, 0, 200), 'moderation' => []]);
        exit;
    }
    if ($action === 'ticket') {
        $t = $d['tickets'][(int) ($_GET['id'] ?? 0)] ?? null;
        $t ? repondre(pourEquipe($t, true)) : arreter('Ticket introuvable.', 404);
        exit;
    }
    arreter('Demande inconnue.', 404);
}

if ($methode !== 'POST') {
    arreter('Méthode refusée.', 405);
}
if (!str_starts_with($_SERVER['CONTENT_TYPE'] ?? '', 'application/json')) {
    arreter('Demande illisible.', 415);
}
// Une autre page web ne peut pas écrire ici au nom d'un visiteur.
$origine = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origine !== '' && parse_url($origine, PHP_URL_HOST) !== preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? '')) {
    arreter('Demande refusée.', 403);
}
$e = json_decode((string) file_get_contents('php://input', false, null, 0, 20000), true);
if (!is_array($e)) {
    arreter('Demande illisible.');
}

switch ((string) ($e['action'] ?? '')) {
    case 'ouvrir':
        $app = (string) ($e['app'] ?? '');
        $type = (string) ($e['type'] ?? '');
        $sujet = ligne($e['sujet'] ?? '', 120);
        $message = paragraphe($e['message'] ?? '', 4000);
        $mail = ligne($e['mail'] ?? '', 180);
        if (!isset(APPLIS[$app], TYPES[$type])) {
            arreter('Choisis le sujet de ta demande.');
        }
        if (mb_strlen($sujet) < 3 || mb_strlen($message) < 5) {
            arreter('Écris un titre et quelques mots.');
        }
        if (!filter_var($mail, FILTER_VALIDATE_EMAIL)) {
            arreter('Cette adresse mail a une erreur.');
        }
        if (($e['site'] ?? '') !== '' || (int) ($e['duree'] ?? 0) < 3) { // champ caché rempli, ou envoi en moins de 3 s : un robot
            repondre(['id' => 0]);
            exit;
        }
        $t = donnees(function (array &$d) use ($app, $type, $sujet, $message, $mail, $e) {
            menage($d);
            if (isset($d['bloques'][empreinte($d, $mail)])) {
                return ['refus' => 'Cette adresse ne peut plus ouvrir de ticket.'];
            }
            if (!passage($d, 'v' . empreinte($d, $_SERVER['REMOTE_ADDR'] ?? ''), 5, 3600) || !passage($d, 'm' . empreinte($d, $mail), 4, 86400) || !passage($d, 'tous', 150, 86400)) {
                return ['refus' => 'Trop de demandes d’un coup. Réessaie plus tard.'];
            }
            $id = $d['suivant']++;
            return $d['tickets'][$id] = ['id' => $id, 'cle' => bin2hex(random_bytes(12)), 'app' => $app, 'type' => $type, 'sujet' => $sujet, 'nom' => ligne($e['nom'] ?? '', 60),
                'mail' => $mail, 'etat' => 'ouvert', 'urgent' => false, 'cree' => time(), 'maj' => time(), 'messages' => [['de' => 'visiteur', 'texte' => $message, 'quand' => time()]]];
        });
        if (isset($t['refus'])) {
            arreter($t['refus'], 429);
        }
        // Le mail de confirmation ne reprend pas le message : il ne peut pas servir à écrire à quelqu'un d'autre.
        envoyer($t['mail'], 'Ta demande n° ' . $t['id'] . ' sur ' . APPLIS[$app], "Bonjour,\n\nTa demande est arrivée. Tu recevras un mail dès qu’il y a une réponse.\n\nLa suivre ou ajouter un message :\n" . lien($t) . "\n\nGarde ce lien pour toi : il ouvre ta demande sans mot de passe.\nSi tu n’as rien demandé, ignore ce mail.\n");
        envoyer(PROPRIETAIRE, APPLIS[$app] . ' : ' . $sujet, TYPES[$type] . ' n° ' . $t['id'] . ' sur ' . APPLIS[$app] . "\n\n" . $message . "\n\nRéponds depuis ton Home Panel.\n");
        repondre(['id' => $t['id'], 'cle' => $t['cle']]);
        break;

    case 'ajouter':
    case 'clore':
        $texte = paragraphe($e['message'] ?? '', 4000);
        $clore = $e['action'] === 'clore';
        if (!$clore && mb_strlen($texte) < 2) {
            arreter('Écris ton message.');
        }
        $r = donnees(function (array &$d) use ($e, $texte, $clore) {
            $t = &$d['tickets'][(int) ($e['id'] ?? 0)];
            if (!$t || !hash_equals($t['cle'], (string) ($e['cle'] ?? ''))) {
                unset($d['tickets'][(int) ($e['id'] ?? 0)]); // la référence a pu créer une case vide
                return null;
            }
            if (!$clore) {
                if (!passage($d, 'a' . $t['id'], 12, 3600) || count($t['messages']) > 200) {
                    return ['refus' => 1];
                }
                $t['messages'][] = ['de' => 'visiteur', 'texte' => $texte, 'quand' => time()];
            }
            $t['etat'] = $clore ? 'ferme' : 'ouvert';
            $t['maj'] = time();
            return $t;
        });
        if (!$r) {
            arreter('Ce ticket est introuvable.', 404);
        }
        if (isset($r['refus'])) {
            arreter('Trop de messages d’un coup. Réessaie plus tard.', 429);
        }
        if (!$clore) {
            envoyer(PROPRIETAIRE, APPLIS[$r['app']] . ' : suite du n° ' . $r['id'], $texte . "\n\nRéponds depuis ton Home Panel.\n");
        }
        repondre(pourVisiteur($r));
        break;

    case 'traiter':
        equipe(donnees());
        $faire = (string) ($e['faire'] ?? '');
        $texte = paragraphe($e['texte'] ?? '', 4000);
        if ($faire === 'repondre' && $texte === '') {
            arreter('La réponse est vide.');
        }
        $r = donnees(function (array &$d) use ($e, $faire, $texte) {
            $id = (int) ($e['id'] ?? 0);
            if (!isset($d['tickets'][$id])) {
                return null;
            }
            $t = &$d['tickets'][$id];
            switch ($faire) {
                case 'repondre':
                    $t['messages'][] = ['de' => 'equipe', 'texte' => $texte, 'quand' => time()];
                    $t['etat'] = 'repondu';
                    break;
                case 'fermer': $t['etat'] = 'ferme'; break;
                case 'rouvrir': $t['etat'] = 'ouvert'; break;
                case 'urgent': $t['urgent'] = !$t['urgent']; break;
                case 'bloquer':
                    $d['bloques'][empreinte($d, $t['mail'])] = time();
                    $t['etat'] = 'ferme';
                    break;
                case 'supprimer':
                    $r = $t;
                    unset($t, $d['tickets'][$id]);
                    return ['supprime' => true] + $r;
                default: return ['inconnu' => true];
            }
            $t['maj'] = time();
            return $t;
        });
        if (!$r) {
            arreter('Ticket introuvable.', 404);
        }
        if (isset($r['inconnu'])) {
            arreter('Action inconnue.');
        }
        if ($faire === 'repondre') {
            envoyer($r['mail'], 'Réponse à ta demande n° ' . $r['id'] . ' sur ' . APPLIS[$r['app']], "Bonjour,\n\n" . $texte . "\n\nTom\n\nRépondre ou voir toute la conversation :\n" . lien($r) . "\n");
        }
        repondre(isset($r['supprime']) ? ['supprime' => true] : pourEquipe($r, true));
        break;

    case 'relier': // un appareil demande l'accès : il montre un code, Tom reçoit le même par mail
        if (!preg_match('/^[0-9a-f]{64}$/', (string) ($e['empreinte'] ?? ''))) {
            arreter('Demande illisible.');
        }
        $secret = bin2hex(random_bytes(24));
        $a = donnees(function (array &$d) use ($e, $secret) {
            menage($d);
            if (!passage($d, 'relier', 5, 3600)) {
                return null;
            }
            $a = ['empreinte' => $e['empreinte'], 'nom' => ligne($e['nom'] ?? '', 40) ?: 'Appareil', 'code' => sprintf('%06d', random_int(0, 999999)), 'lien' => hash('sha256', $secret), 'fin' => time() + DUREE_LIEN];
            $d['attente'] = array_values(array_filter($d['attente'], static fn($x) => $x['empreinte'] !== $a['empreinte']));
            $d['attente'][] = $a;
            return $a;
        });
        if (!$a) {
            arreter('Trop d’essais. Attends une heure.', 429);
        }
        envoyer(PROPRIETAIRE, 'Autoriser « ' . $a['nom'] . ' » à répondre aux tickets', "« {$a['nom']} » demande à lire et à répondre aux tickets de tes sites.\n\nCode affiché sur l’appareil : {$a['code']}\n\nSi c’est bien toi, et que le code est le même :\nhttps://seeworld.fr/aide/#autoriser-" . $secret . "\n\nCe lien marche 20 minutes. Si tu n’as rien demandé, ignore ce mail.\n");
        repondre(['code' => $a['code'], 'minutes' => DUREE_LIEN / 60]);
        break;

    case 'autoriser':
        $ok = donnees(function (array &$d) use ($e) {
            foreach ($d['attente'] as $i => $a) {
                if ($a['fin'] > time() && hash_equals($a['lien'], hash('sha256', (string) ($e['lien'] ?? '')))) {
                    unset($d['attente'][$i]);
                    $d['attente'] = array_values($d['attente']);
                    $d['appareils'][] = ['empreinte' => $a['empreinte'], 'nom' => $a['nom'], 'depuis' => time()];
                    $d['appareils'] = array_slice($d['appareils'], -5); // cinq appareils au plus : le plus ancien laisse sa place
                    return $a['nom'];
                }
            }
            return null;
        });
        $ok ? repondre(['nom' => $ok]) : arreter('Ce lien ne marche plus. Recommence depuis l’appareil.', 404);
        break;

    default:
        arreter('Demande inconnue.', 404);
}
