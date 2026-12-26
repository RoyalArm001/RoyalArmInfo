<?php
// ============================================================================
// RoyalArm Secure MySQL Bridge API (PHP 8.0+ / PDO)
// Upload to your hosting panel (e.g. https://db.royalarm.uk/bridge.php).
// Place config.php ONE level above public_html (or protect via .htaccess).
// Accepts ONLY allowlisted typed actions with PDO prepared statements.
// ============================================================================

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate');
header('X-Content-Type-Options: nosniff');

function respond(int $status, array $data): never {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(405, ['ok' => false, 'error' => 'Method not allowed']);
}

$configPaths = [
    dirname(__DIR__) . '/royalarm-db-config.php',
    dirname(__DIR__, 2) . '/royalarm-db-config.php',
    dirname(__DIR__) . '/config.php',
    dirname(__DIR__, 2) . '/config.php',
    __DIR__ . '/config.php',
];
$config = null;
foreach ($configPaths as $p) {
    if (is_file($p) && is_readable($p)) {
        $config = require $p;
        break;
    }
}
if (!is_array($config)) {
    respond(503, ['ok' => false, 'error' => 'Bridge config missing']);
}

$expectedToken = (string)($config['api_token'] ?? '');
if (strlen($expectedToken) < 32 || str_starts_with($expectedToken, 'REPLACE_')) {
    respond(503, ['ok' => false, 'error' => 'Bridge token not configured']);
}

$auth = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
if ($auth === '' && function_exists('getallheaders')) {
    foreach (getallheaders() as $k => $v) {
        if (strcasecmp((string)$k, 'Authorization') === 0) {
            $auth = (string)$v;
            break;
        }
    }
}
if (!preg_match('/^Bearer\s+(.+)$/i', $auth, $m)) {
    respond(401, ['ok' => false, 'error' => 'Unauthorized']);
}
if (!hash_equals($expectedToken, trim($m[1]))) {
    respond(401, ['ok' => false, 'error' => 'Unauthorized']);
}

$raw = file_get_contents('php://input');
$input = json_decode($raw ?: '{}', true);
if (!is_array($input) || empty($input['action']) || !is_string($input['action'])) {
    respond(400, ['ok' => false, 'error' => 'Invalid request']);
}

$action = $input['action'];
$p = is_array($input['payload'] ?? null) ? $input['payload'] : [];

try {
    $dsn = sprintf(
        'mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
        (string)($config['host'] ?? '127.0.0.1'),
        (int)($config['port'] ?? 3306),
        (string)($config['database'] ?? '')
    );
    $pdo = new PDO($dsn, (string)($config['user'] ?? ''), (string)($config['password'] ?? ''), [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
} catch (Throwable $e) {
    respond(503, ['ok' => false, 'error' => 'Database connection failed']);
}

function mapServiceRequest(array $r): array {
    return [
        'id' => $r['id'],
        'createdAt' => $r['created_at'],
        'status' => $r['status'],
        'name' => $r['name'],
        'phone' => $r['phone'],
        'email' => $r['email'],
        'location' => $r['location'],
        'requestType' => $r['request_type'],
        'service' => $r['service'],
        'workFormat' => $r['work_format'],
        'contactMethod' => $r['contact_method'],
        'urgency' => $r['urgency'],
        'preferredDate' => $r['preferred_date'],
        'budget' => $r['budget'],
        'details' => $r['details'],
    ];
}

function mapSpecialist(array $r): array {
    return [
        'id' => $r['id'],
        'createdAt' => $r['created_at'],
        'reviewedAt' => $r['reviewed_at'] ?? null,
        'status' => $r['status'],
        'name' => $r['name'],
        'phone' => $r['phone'],
        'email' => $r['email'],
        'location' => $r['location'],
        'specialty' => $r['specialty'],
        'experience' => $r['experience'],
        'skills' => $r['skills'],
        'workFormat' => $r['work_format'],
        'portfolio' => $r['portfolio'],
        'details' => $r['details'],
    ];
}

try {
    switch ($action) {
        case 'ping':
            $ver = $pdo->query('SELECT VERSION() AS v')->fetch()['v'] ?? 'unknown';
            respond(200, ['ok' => true, 'engine' => 'mysql', 'version' => $ver]);

        case 'rate_limit.check':
            $key = substr((string)($p['key'] ?? ''), 0, 191);
            $windowSec = max(60, min(86400, (int)($p['windowSec'] ?? 3600)));
            $now = time();
            $pdo->prepare('DELETE FROM rate_limits WHERE expires_at < ?')->execute([$now]);
            $stmt = $pdo->prepare('SELECT attempts, expires_at FROM rate_limits WHERE rate_key = ?');
            $stmt->execute([$key]);
            $row = $stmt->fetch();
            if (!$row || (int)$row['expires_at'] < $now) {
                $pdo->prepare('REPLACE INTO rate_limits (rate_key, attempts, expires_at) VALUES (?, 1, ?)')->execute([$key, $now + $windowSec]);
                respond(200, ['ok' => true, 'attempts' => 1]);
            }
            $attempts = (int)$row['attempts'] + 1;
            $pdo->prepare('UPDATE rate_limits SET attempts = ? WHERE rate_key = ?')->execute([$attempts, $key]);
            respond(200, ['ok' => true, 'attempts' => $attempts]);

        case 'service_requests.create':
            $pdo->prepare(
                'INSERT INTO service_requests
                 (id, created_at, status, name, phone, email, location, request_type, service, work_format, contact_method, urgency, preferred_date, budget, details)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
            )->execute([
                (string)($p['id'] ?? ''),
                (string)($p['createdAt'] ?? gmdate('c')),
                (string)($p['status'] ?? 'new'),
                (string)($p['name'] ?? ''),
                (string)($p['phone'] ?? ''),
                (string)($p['email'] ?? ''),
                (string)($p['location'] ?? ''),
                (string)($p['requestType'] ?? ''),
                (string)($p['service'] ?? ''),
                (string)($p['workFormat'] ?? ''),
                (string)($p['contactMethod'] ?? ''),
                (string)($p['urgency'] ?? ''),
                (string)($p['preferredDate'] ?? ''),
                (string)($p['budget'] ?? ''),
                (string)($p['details'] ?? ''),
            ]);
            respond(200, ['ok' => true, 'id' => (string)($p['id'] ?? '')]);

        case 'service_requests.list':
            $limit = max(1, min(500, (int)($p['limit'] ?? 500)));
            $stmt = $pdo->prepare('SELECT * FROM service_requests ORDER BY created_at DESC LIMIT ?');
            $stmt->bindValue(1, $limit, PDO::PARAM_INT);
            $stmt->execute();
            respond(200, ['ok' => true, 'requests' => array_map('mapServiceRequest', $stmt->fetchAll())]);

        case 'service_requests.update_status':
            $id = (string)($p['id'] ?? '');
            $status = (string)($p['status'] ?? '');
            if ($id === '' || !in_array($status, ['new', 'in_progress', 'completed', 'archived'], true)) {
                respond(400, ['ok' => false, 'error' => 'Invalid status']);
            }
            $upd = $pdo->prepare('UPDATE service_requests SET status = ? WHERE id = ?');
            $upd->execute([$status, $id]);
            $chk = $pdo->prepare('SELECT * FROM service_requests WHERE id = ? LIMIT 1');
            $chk->execute([$id]);
            $row = $chk->fetch();
            if (!$row) {
                respond(404, ['ok' => false, 'error' => 'Request not found']);
            }
            respond(200, ['ok' => true, 'request' => mapServiceRequest($row)]);

        case 'service_requests.delete':
            $id = (string)($p['id'] ?? '');
            if ($id === '') {
                respond(400, ['ok' => false, 'error' => 'Invalid request id']);
            }
            $del = $pdo->prepare('DELETE FROM service_requests WHERE id = ?');
            $del->execute([$id]);
            if ($del->rowCount() === 0) {
                respond(404, ['ok' => false, 'error' => 'Request not found']);
            }
            respond(200, ['ok' => true, 'id' => $id]);

        case 'specialists.create':
            $pdo->prepare(
                'INSERT INTO specialist_applications
                 (id, created_at, status, name, phone, email, location, specialty, experience, skills, work_format, portfolio, details)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
            )->execute([
                (string)($p['id'] ?? ''),
                (string)($p['createdAt'] ?? gmdate('c')),
                (string)($p['status'] ?? 'pending'),
                (string)($p['name'] ?? ''),
                (string)($p['phone'] ?? ''),
                (string)($p['email'] ?? ''),
                (string)($p['location'] ?? ''),
                (string)($p['specialty'] ?? ''),
                (string)($p['experience'] ?? ''),
                (string)($p['skills'] ?? ''),
                (string)($p['workFormat'] ?? ''),
                (string)($p['portfolio'] ?? ''),
                (string)($p['details'] ?? ''),
            ]);
            respond(200, ['ok' => true, 'id' => (string)($p['id'] ?? '')]);

        case 'specialists.list':
            $limit = max(1, min(500, (int)($p['limit'] ?? 500)));
            $stmt = $pdo->prepare('SELECT * FROM specialist_applications ORDER BY created_at DESC LIMIT ?');
            $stmt->bindValue(1, $limit, PDO::PARAM_INT);
            $stmt->execute();
            respond(200, ['ok' => true, 'applications' => array_map('mapSpecialist', $stmt->fetchAll())]);

        case 'specialists.public':
            $stmt = $pdo->query("SELECT * FROM specialist_applications WHERE status = 'approved' ORDER BY COALESCE(reviewed_at, created_at) DESC LIMIT 1000");
            respond(200, ['ok' => true, 'applications' => array_map('mapSpecialist', $stmt->fetchAll())]);

        case 'specialists.review':
            $id = (string)($p['id'] ?? '');
            $status = (string)($p['status'] ?? '');
            if ($id === '' || !in_array($status, ['approved', 'rejected'], true)) {
                respond(400, ['ok' => false, 'error' => 'Invalid review action']);
            }
            $reviewedAt = gmdate('c');
            $upd = $pdo->prepare('UPDATE specialist_applications SET status = ?, reviewed_at = ? WHERE id = ?');
            $upd->execute([$status, $reviewedAt, $id]);
            if ($upd->rowCount() === 0) {
                $chk = $pdo->prepare('SELECT * FROM specialist_applications WHERE id = ?');
                $chk->execute([$id]);
                $row = $chk->fetch();
                if (!$row) {
                    respond(404, ['ok' => false, 'error' => 'Application not found']);
                }
                respond(200, ['ok' => true, 'application' => mapSpecialist($row)]);
            }
            $chk = $pdo->prepare('SELECT * FROM specialist_applications WHERE id = ?');
            $chk->execute([$id]);
            respond(200, ['ok' => true, 'application' => mapSpecialist($chk->fetch())]);

        case 'push.get_setting':
            $key = (string)($p['key'] ?? '');
            $stmt = $pdo->prepare('SELECT setting_value FROM app_settings WHERE setting_key = ?');
            $stmt->execute([$key]);
            $row = $stmt->fetch();
            respond(200, ['ok' => true, 'value' => $row ? json_decode($row['setting_value'], true) : null]);

        case 'push.set_setting':
            $key = (string)($p['key'] ?? '');
            $val = json_encode($p['value'] ?? null, JSON_UNESCAPED_UNICODE);
            $pdo->prepare('REPLACE INTO app_settings (setting_key, setting_value) VALUES (?, ?)')->execute([$key, $val]);
            respond(200, ['ok' => true]);

        case 'push.add_sub':
            $subJson = json_encode($p['subscription'] ?? null, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            $endpoint = (string)(($p['subscription']['endpoint'] ?? ''));
            if ($endpoint === '') respond(400, ['ok' => false, 'error' => 'Invalid subscription']);
            $hash = hash('sha256', $endpoint);
            $pdo->prepare('INSERT IGNORE INTO push_subscriptions (endpoint_hash, subscription_json) VALUES (?, ?)')->execute([$hash, $subJson]);
            respond(200, ['ok' => true]);

        case 'push.list_subs':
            $rows = $pdo->query('SELECT subscription_json FROM push_subscriptions LIMIT 5000')->fetchAll();
            respond(200, ['ok' => true, 'subscriptions' => array_column($rows, 'subscription_json')]);

        case 'push.remove_sub':
            $endpoint = (string)($p['endpoint'] ?? '');
            if ($endpoint !== '') {
                $pdo->prepare('DELETE FROM push_subscriptions WHERE endpoint_hash = ?')->execute([hash('sha256', $endpoint)]);
            }
            respond(200, ['ok' => true]);

        case 'haylingo.find_user':
            $email = strtolower(trim((string)($p['email'] ?? '')));
            $stmt = $pdo->prepare('SELECT id, email, salt, hash, created_at, last_login_at FROM haylingo_users WHERE email = ?');
            $stmt->execute([$email]);
            $row = $stmt->fetch();
            respond(200, ['ok' => true, 'user' => $row ?: null]);

        case 'haylingo.find_user_by_id':
            $id = (int)($p['id'] ?? 0);
            $stmt = $pdo->prepare('SELECT id, email, created_at, last_login_at FROM haylingo_users WHERE id = ?');
            $stmt->execute([$id]);
            $row = $stmt->fetch();
            respond(200, ['ok' => true, 'user' => $row ?: null]);

        case 'haylingo.create_user':
            $email = strtolower(trim((string)($p['email'] ?? '')));
            $salt = (string)($p['salt'] ?? '');
            $hash = (string)($p['hash'] ?? '');
            $now = (int)($p['now'] ?? (time() * 1000));
            $stmt = $pdo->prepare('INSERT INTO haylingo_users (email, salt, hash, created_at, last_login_at) VALUES (?, ?, ?, ?, ?)');
            $stmt->execute([$email, $salt, $hash, $now, $now]);
            respond(200, ['ok' => true, 'id' => (string)$pdo->lastInsertId()]);

        case 'haylingo.login_touch':
            $id = (int)($p['id'] ?? 0);
            $now = (int)($p['now'] ?? (time() * 1000));
            $pdo->prepare('UPDATE haylingo_users SET last_login_at = ? WHERE id = ?')->execute([$now, $id]);
            respond(200, ['ok' => true]);

        case 'haylingo.get_progress':
            $uid = (int)($p['userId'] ?? 0);
            $stmt = $pdo->prepare('SELECT progress_json, updated_at FROM haylingo_progress WHERE user_id = ?');
            $stmt->execute([$uid]);
            $row = $stmt->fetch();
            respond(200, [
                'ok' => true,
                'progressData' => $row ? json_decode($row['progress_json'], true) : null,
                'lastSyncedAt' => $row ? (int)$row['updated_at'] : null,
            ]);

        case 'haylingo.save_progress':
            $uid = (int)($p['userId'] ?? 0);
            $email = strtolower(trim((string)($p['email'] ?? '')));
            $json = json_encode($p['progressData'] ?? [], JSON_UNESCAPED_UNICODE);
            $now = (int)($p['updatedAt'] ?? (time() * 1000));
            $pdo->prepare(
                'INSERT INTO haylingo_progress (user_id, email, progress_json, updated_at)
                 VALUES (?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE email = VALUES(email), progress_json = VALUES(progress_json), updated_at = VALUES(updated_at)'
            )->execute([$uid, $email, $json, $now]);
            respond(200, ['ok' => true, 'lastSyncedAt' => $now]);

        case 'genealogy.find_user':
            $identifier = strtolower(trim((string)($p['identifier'] ?? $p['email'] ?? $p['username'] ?? '')));
            if ($identifier === '') respond(200, ['ok' => true, 'user' => null]);
            $stmt = $pdo->prepare(
                'SELECT id, username, email, full_name, salt, hash, role, disabled, created_at, last_login_at
                 FROM genealogy_users
                 WHERE LOWER(email) = ? OR LOWER(username) = ?
                 LIMIT 1'
            );
            $stmt->execute([$identifier, $identifier]);
            $row = $stmt->fetch();
            respond(200, ['ok' => true, 'user' => $row ?: null]);

        case 'genealogy.find_user_by_id':
            $id = (int)($p['id'] ?? 0);
            $stmt = $pdo->prepare(
                'SELECT id, username, email, full_name, role, disabled, created_at, last_login_at
                 FROM genealogy_users
                 WHERE id = ?
                 LIMIT 1'
            );
            $stmt->execute([$id]);
            $row = $stmt->fetch();
            respond(200, ['ok' => true, 'user' => $row ?: null]);

        case 'genealogy.create_user':
            $username = trim((string)($p['username'] ?? ''));
            $email = strtolower(trim((string)($p['email'] ?? '')));
            $fullName = trim((string)($p['fullName'] ?? $username));
            $salt = (string)($p['salt'] ?? '');
            $hash = (string)($p['hash'] ?? '');
            $now = (int)($p['now'] ?? (time() * 1000));
            $stmt = $pdo->prepare(
                'INSERT INTO genealogy_users (username, email, full_name, salt, hash, role, disabled, created_at, last_login_at)
                 VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)'
            );
            $stmt->execute([$username, $email, $fullName, $salt, $hash, 'user', $now, $now]);
            respond(200, ['ok' => true, 'id' => (string)$pdo->lastInsertId()]);

        case 'genealogy.login_touch':
            $id = (int)($p['id'] ?? 0);
            $now = (int)($p['now'] ?? (time() * 1000));
            $pdo->prepare('UPDATE genealogy_users SET last_login_at = ? WHERE id = ?')->execute([$now, $id]);
            respond(200, ['ok' => true]);

        case 'genealogy.get_tree':
            $uid = (int)($p['userId'] ?? 0);
            $stmt = $pdo->prepare('SELECT people_json, branches_json, updated_at FROM genealogy_trees WHERE user_id = ? LIMIT 1');
            $stmt->execute([$uid]);
            $row = $stmt->fetch();
            respond(200, [
                'ok' => true,
                'people' => $row ? (json_decode($row['people_json'], true) ?: []) : null,
                'branches' => $row ? (json_decode($row['branches_json'], true) ?: []) : null,
                'updatedAt' => $row ? (int)$row['updated_at'] : null,
            ]);

        case 'genealogy.save_tree':
            $uid = (int)($p['userId'] ?? 0);
            $peopleJson = json_encode(is_array($p['people'] ?? null) ? $p['people'] : [], JSON_UNESCAPED_UNICODE);
            $branchesJson = json_encode(is_array($p['branches'] ?? null) ? $p['branches'] : [], JSON_UNESCAPED_UNICODE);
            $now = (int)($p['updatedAt'] ?? (time() * 1000));
            $pdo->prepare(
                'INSERT INTO genealogy_trees (user_id, people_json, branches_json, updated_at)
                 VALUES (?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE people_json = VALUES(people_json), branches_json = VALUES(branches_json), updated_at = VALUES(updated_at)'
            )->execute([$uid, $peopleJson, $branchesJson, $now]);
            respond(200, ['ok' => true, 'updatedAt' => $now]);

        case 'admin.stats':
            $tables = [
                'service_requests',
                'specialist_applications',
                'push_subscriptions',
                'haylingo_users',
                'haylingo_progress',
                'genealogy_users',
                'genealogy_trees',
                'admin_audit_logs',
            ];
            $counts = [];
            foreach ($tables as $t) {
                try {
                    $counts[$t] = (int)($pdo->query("SELECT COUNT(*) AS c FROM `{$t}`")->fetch()['c'] ?? 0);
                } catch (Throwable $e) {
                    $counts[$t] = null;
                }
            }
            respond(200, ['ok' => true, 'counts' => $counts]);

        case 'admin.list_users':
            $source = (string)($p['source'] ?? 'all');
            $limit = max(1, min(500, (int)($p['limit'] ?? 200)));
            $result = ['haylingo' => [], 'genealogy' => []];
            if ($source === 'all' || $source === 'haylingo') {
                $stmt = $pdo->prepare(
                    'SELECT u.id, u.email, u.created_at, u.last_login_at,
                            CASE WHEN p.user_id IS NULL THEN 0 ELSE 1 END AS has_data
                     FROM haylingo_users u
                     LEFT JOIN haylingo_progress p ON p.user_id = u.id
                     ORDER BY u.last_login_at DESC
                     LIMIT ?'
                );
                $stmt->bindValue(1, $limit, PDO::PARAM_INT);
                $stmt->execute();
                $result['haylingo'] = $stmt->fetchAll();
            }
            if ($source === 'all' || $source === 'genealogy') {
                $stmt = $pdo->prepare(
                    'SELECT u.id, u.username, u.email, u.full_name, u.role, u.disabled, u.created_at, u.last_login_at,
                            CASE WHEN t.user_id IS NULL THEN 0 ELSE 1 END AS has_data
                     FROM genealogy_users u
                     LEFT JOIN genealogy_trees t ON t.user_id = u.id
                     ORDER BY u.last_login_at DESC
                     LIMIT ?'
                );
                $stmt->bindValue(1, $limit, PDO::PARAM_INT);
                $stmt->execute();
                $result['genealogy'] = $stmt->fetchAll();
            }
            respond(200, ['ok' => true, 'users' => $result]);

        case 'admin.set_genealogy_user_disabled':
            $id = (int)($p['id'] ?? 0);
            $disabled = !empty($p['disabled']) ? 1 : 0;
            if ($id <= 0) respond(400, ['ok' => false, 'error' => 'Invalid user id']);
            $upd = $pdo->prepare('UPDATE genealogy_users SET disabled = ? WHERE id = ?');
            $upd->execute([$disabled, $id]);
            if ($upd->rowCount() === 0) {
                $chk = $pdo->prepare('SELECT id FROM genealogy_users WHERE id = ? LIMIT 1');
                $chk->execute([$id]);
                if (!$chk->fetch()) respond(404, ['ok' => false, 'error' => 'User not found']);
            }
            respond(200, ['ok' => true, 'id' => (string)$id, 'disabled' => (bool)$disabled]);

        case 'admin.delete_genealogy_user':
            $id = (int)($p['id'] ?? 0);
            if ($id <= 0) respond(400, ['ok' => false, 'error' => 'Invalid user id']);
            $del = $pdo->prepare('DELETE FROM genealogy_users WHERE id = ?');
            $del->execute([$id]);
            if ($del->rowCount() === 0) respond(404, ['ok' => false, 'error' => 'User not found']);
            respond(200, ['ok' => true, 'id' => (string)$id]);

        case 'admin.delete_haylingo_user':
            $id = (int)($p['id'] ?? 0);
            if ($id <= 0) respond(400, ['ok' => false, 'error' => 'Invalid user id']);
            $del = $pdo->prepare('DELETE FROM haylingo_users WHERE id = ?');
            $del->execute([$id]);
            if ($del->rowCount() === 0) respond(404, ['ok' => false, 'error' => 'User not found']);
            respond(200, ['ok' => true, 'id' => (string)$id]);

        case 'admin.audit_add':
            $createdAt = substr((string)($p['createdAt'] ?? gmdate('c')), 0, 40);
            $act = substr((string)($p['action'] ?? ''), 0, 80);
            $target = substr((string)($p['target'] ?? ''), 0, 180);
            $details = substr((string)($p['details'] ?? ''), 0, 500);
            $ip = substr((string)($p['ip'] ?? ''), 0, 64);
            $pdo->prepare(
                'INSERT INTO admin_audit_logs (created_at, action, target, details, ip) VALUES (?, ?, ?, ?, ?)'
            )->execute([$createdAt, $act, $target, $details, $ip]);
            respond(200, ['ok' => true]);

        case 'admin.audit_list':
            $limit = max(1, min(200, (int)($p['limit'] ?? 100)));
            $stmt = $pdo->prepare('SELECT id, created_at, action, target, details, ip FROM admin_audit_logs ORDER BY id DESC LIMIT ?');
            $stmt->bindValue(1, $limit, PDO::PARAM_INT);
            $stmt->execute();
            respond(200, ['ok' => true, 'logs' => $stmt->fetchAll()]);

        default:
            respond(400, ['ok' => false, 'error' => 'Unknown action']);
    }
} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        respond(409, ['ok' => false, 'error' => 'Duplicate record']);
    }
    respond(500, ['ok' => false, 'error' => 'Database query failed']);
} catch (Throwable $e) {
    respond(500, ['ok' => false, 'error' => 'Internal bridge error']);
}
