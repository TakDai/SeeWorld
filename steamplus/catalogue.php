<?php
declare(strict_types=1);

// Une page de la boutique française, sans compte Steam ni clé côté navigateur.
const TAILLE = 25;
const ORDRES = ['selection' => '_ASC', 'az' => 'Name_ASC'];
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function erreurCatalogue(int $code): void {
    http_response_code($code);
    echo '{"indisponible":true}';
    exit;
}

function lireSteam(string $url): ?array {
    $requete = curl_init($url);
    curl_setopt_array($requete, [
        CURLOPT_USERAGENT => 'SteamPlus/1.0 (+https://steamplus.seeworld.fr/)',
        CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_CONNECTTIMEOUT => 3, CURLOPT_TIMEOUT => 5, CURLOPT_ENCODING => '',
    ]);
    $corps = curl_exec($requete);
    if (!$corps || curl_getinfo($requete, CURLINFO_HTTP_CODE) !== 200) return null;
    $data = json_decode($corps, true);
    return is_array($data) ? $data : null;
}

function pageSteam(int $page, string $recherche, string $ordre): ?array {
    $debut = ($page - 1) * TAILLE;
    $params = ['category1' => '998', 'cc' => 'fr', 'l' => 'french', 'infinite' => 1,
        'start' => $debut, 'count' => TAILLE, 'term' => $recherche, 'sort_by' => ORDRES[$ordre]];
    $resultat = lireSteam('https://store.steampowered.com/search/results/?query&' . http_build_query($params));
    if (empty($resultat['success']) || !isset($resultat['total_count'], $resultat['results_html'])
        || ($resultat['total_count'] && (int) ($resultat['start'] ?? -1) !== $debut)) return null;
    $total = (int) $resultat['total_count'];
    $jeux = [];
    // On ne renvoie jamais le HTML de la boutique. Conserver les jeux individuels uniquement.
    preg_match_all('~<a\s[^>]*data-ds-itemkey="App_([0-9]+)"[^>]*>(.*?)</a>~s', $resultat['results_html'], $lignes, PREG_SET_ORDER);
    foreach ($lignes as $ligne) {
        if (!preg_match('~<span class="title">([^<]*)</span>~u', $ligne[2], $titre)) continue;
        $id = (int) $ligne[1];
        $nom = trim(html_entity_decode($titre[1], ENT_QUOTES | ENT_HTML5, 'UTF-8'));
        if (!$id) continue;
        $jeux[$id] = ['id' => $id, 'nom' => $nom, 'image' => 'library_600x900.jpg'];
        if (preg_match('~/steam/apps/' . $id . '/((?:[a-f0-9]+/)?capsule_[\w.-]+\.(?:jpg|png|webp))~', $ligne[2], $thumb)) {
            $jeux[$id]['mini'] = $thumb[1];
        }
    }
    if (!$jeux && $debut < $total && strpos($resultat['results_html'], 'data-ds-itemkey=') === false) return null;
    if ($jeux) {
        // Les jaquettes récentes ont un chemin propre à chaque jeu. Un seul appel pour tout le lot.
        $demande = ['ids' => array_map(static fn($id) => ['appid' => $id], array_keys($jeux)),
            'context' => ['language' => 'french', 'country_code' => 'FR'], 'data_request' => ['include_assets' => true]];
        $visuels = lireSteam('https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=' . rawurlencode(json_encode($demande)));
        foreach ($visuels['response']['store_items'] ?? [] as $item) {
            $id = (int) ($item['appid'] ?? 0);
            if (isset($jeux[$id]) && $jeux[$id]['nom'] === '') $jeux[$id]['nom'] = $item['name'] ?? '';
            $image = $item['assets']['library_capsule'] ?? '';
            if (isset($jeux[$id]) && preg_match('~^(?:[a-f0-9]+/)?[\w.-]+\.(?:jpg|png|webp)$~iD', $image)) {
                $jeux[$id]['image'] = $image;
            }
        }
    }
    $nommes = array_filter($jeux, static fn($jeu) => $jeu['nom'] !== '');
    return ['total' => $total, 'taille' => TAILLE, 'page' => $page, 'jeux' => array_values($nommes)];
}

try {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') erreurCatalogue(405);
    $page = filter_var($_GET['page'] ?? 1, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 50000]]);
    $q = $_GET['q'] ?? '';
    $ordre = $_GET['ordre'] ?? 'selection';
    if (!$page || !is_string($q) || strlen($q) > 256 || !preg_match('/^[^\x00-\x1F\x7F]*$/uD', $q)
        || !is_string($ordre) || !isset(ORDRES[$ordre])) erreurCatalogue(400);
    $q = trim($q);

    // Cache borné hors du site. Une entrée par emplacement, même pour les recherches libres.
    $dossier = dirname(realpath($_SERVER['DOCUMENT_ROOT'])) . '/.steamplus-cache';
    $cle = hash('sha256', json_encode([3, $page, $q, $ordre]));
    $slot = ($page === 1 && $q === '') ? 'accueil-' . $ordre : substr($cle, 0, 3);
    $fichier = null;
    $cache = null;
    if (is_dir($dossier) || @mkdir($dossier, 0700, true)) {
        $fichier = @fopen($dossier . '/' . $slot . '.json', 'c+');
        if ($fichier && flock($fichier, LOCK_EX)) {
            $entree = json_decode(stream_get_contents($fichier), true);
            if (($entree['cle'] ?? '') === $cle) $cache = $entree;
        } else {
            $fichier = null;
        }
    }
    $donnees = $cache['donnees'] ?? null;
    if (!$cache || $cache['date'] < time() - 3600) {
        $nouvelle = pageSteam($page, $q, $ordre);
        if ($nouvelle !== null) {
            $donnees = $nouvelle;
            if ($fichier) {
                rewind($fichier);
                ftruncate($fichier, 0);
                fwrite($fichier, json_encode(['cle' => $cle, 'date' => time(), 'donnees' => $donnees]));
            }
        }
    }
    if (!$donnees) erreurCatalogue(503);
    header('Cache-Control: public, max-age=600');
    echo json_encode($donnees, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
} catch (Throwable $e) {
    erreurCatalogue(503);
}
