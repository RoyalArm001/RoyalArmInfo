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

$raw = file_get_contents('php://input', false, null, 0, 2097153);
if ($raw === false || strlen($raw) > 2097152) {
    respond(413, ['ok' => false, 'error' => 'Payload too large']);
}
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
            $policyVersion = (string)($p['policyVersion'] ?? '');
            if ($policyVersion !== '2026-12-28') {
                respond(400, ['ok' => false, 'error' => 'Policy acknowledgement required']);
            }
            $username = trim((string)($p['username'] ?? ''));
            $email = strtolower(trim((string)($p['email'] ?? '')));
            $fullName = trim((string)($p['fullName'] ?? $username));
            $salt = (string)($p['salt'] ?? '');
            $hash = (string)($p['hash'] ?? '');
            $now = (int)($p['now'] ?? (time() * 1000));
            $stmt = $pdo->prepare(
                'INSERT INTO genealogy_users (username, email, full_name, salt, hash, role, disabled, created_at, last_login_at, policy_version, policy_accepted_at)
                 VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)'
            );
            $stmt->execute([$username, $email, $fullName, $salt, $hash, 'user', $now, $now, $policyVersion, $now]);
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
                'control_apps',
                'control_admin_sessions',
                'control_api_keys',
                'control_incidents',
                'control_security_events',
                'control_user_links',
                'control_backups',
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
            $limit = max(1, min(500, (int)($p['limit'] ?? 100)));
            $offset = max(0, (int)($p['offset'] ?? 0));
            $actionLike = trim((string)($p['action'] ?? ''));
            if ($actionLike !== '') {
                $stmt = $pdo->prepare(
                    'SELECT id, created_at, action, target, details, ip
                     FROM admin_audit_logs
                     WHERE action LIKE ? OR target LIKE ? OR details LIKE ?
                     ORDER BY id DESC LIMIT ? OFFSET ?'
                );
                $q = '%' . $actionLike . '%';
                $stmt->bindValue(1, $q, PDO::PARAM_STR);
                $stmt->bindValue(2, $q, PDO::PARAM_STR);
                $stmt->bindValue(3, $q, PDO::PARAM_STR);
                $stmt->bindValue(4, $limit, PDO::PARAM_INT);
                $stmt->bindValue(5, $offset, PDO::PARAM_INT);
            } else {
                $stmt = $pdo->prepare('SELECT id, created_at, action, target, details, ip FROM admin_audit_logs ORDER BY id DESC LIMIT ? OFFSET ?');
                $stmt->bindValue(1, $limit, PDO::PARAM_INT);
                $stmt->bindValue(2, $offset, PDO::PARAM_INT);
            }
            $stmt->execute();
            respond(200, ['ok' => true, 'logs' => $stmt->fetchAll()]);

        case 'db.migrate_control_v2':
            $ddls = [
                "CREATE TABLE IF NOT EXISTS control_apps (
                  id VARCHAR(64) NOT NULL PRIMARY KEY,
                  name VARCHAR(160) NOT NULL,
                  domain VARCHAR(191) NOT NULL,
                  url VARCHAR(500) NOT NULL,
                  health_url VARCHAR(500) NOT NULL DEFAULT '',
                  category VARCHAR(40) NOT NULL DEFAULT 'web',
                  repo VARCHAR(160) NOT NULL DEFAULT '',
                  branch VARCHAR(64) NOT NULL DEFAULT 'main',
                  public_index TINYINT(1) NOT NULL DEFAULT 1,
                  standalone TINYINT(1) NOT NULL DEFAULT 0,
                  enabled TINYINT(1) NOT NULL DEFAULT 1,
                  maintenance TINYINT(1) NOT NULL DEFAULT 0,
                  maintenance_note VARCHAR(255) NOT NULL DEFAULT '',
                  registrations_open TINYINT(1) NOT NULL DEFAULT 1,
                  feature_flags_json LONGTEXT NOT NULL,
                  config_json LONGTEXT NOT NULL,
                  created_at VARCHAR(40) NOT NULL,
                  updated_at VARCHAR(40) NOT NULL,
                  INDEX idx_capps_domain (domain),
                  INDEX idx_capps_cat (category)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
                "CREATE TABLE IF NOT EXISTS control_admin_sessions (
                  session_id VARCHAR(64) NOT NULL PRIMARY KEY,
                  actor VARCHAR(120) NOT NULL DEFAULT 'admin',
                  role VARCHAR(32) NOT NULL DEFAULT 'super_admin',
                  ip VARCHAR(64) NOT NULL DEFAULT '',
                  user_agent VARCHAR(255) NOT NULL DEFAULT '',
                  created_at BIGINT NOT NULL,
                  last_seen_at BIGINT NOT NULL,
                  expires_at BIGINT NOT NULL,
                  revoked_at BIGINT DEFAULT NULL,
                  INDEX idx_csess_exp (expires_at),
                  INDEX idx_csess_rev (revoked_at)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
                "CREATE TABLE IF NOT EXISTS control_api_keys (
                  id VARCHAR(64) NOT NULL PRIMARY KEY,
                  name VARCHAR(120) NOT NULL,
                  key_prefix VARCHAR(24) NOT NULL,
                  key_hash CHAR(64) NOT NULL UNIQUE,
                  role VARCHAR(32) NOT NULL DEFAULT 'operator',
                  scopes_json TEXT NOT NULL,
                  created_by VARCHAR(120) NOT NULL DEFAULT 'admin',
                  created_at BIGINT NOT NULL,
                  last_used_at BIGINT DEFAULT NULL,
                  expires_at BIGINT DEFAULT NULL,
                  revoked_at BIGINT DEFAULT NULL,
                  INDEX idx_ckeys_rev (revoked_at)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
                "CREATE TABLE IF NOT EXISTS control_incidents (
                  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
                  app_id VARCHAR(64) NOT NULL,
                  status VARCHAR(24) NOT NULL DEFAULT 'online',
                  http_status INT NOT NULL DEFAULT 0,
                  latency_ms INT NOT NULL DEFAULT 0,
                  message VARCHAR(300) NOT NULL DEFAULT '',
                  checked_at VARCHAR(40) NOT NULL,
                  INDEX idx_cinc_app_time (app_id, checked_at),
                  INDEX idx_cinc_time (checked_at)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
                "CREATE TABLE IF NOT EXISTS control_security_events (
                  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
                  event_type VARCHAR(80) NOT NULL,
                  severity VARCHAR(16) NOT NULL DEFAULT 'info',
                  actor VARCHAR(120) NOT NULL DEFAULT '',
                  ip VARCHAR(64) NOT NULL DEFAULT '',
                  target VARCHAR(180) NOT NULL DEFAULT '',
                  details VARCHAR(500) NOT NULL DEFAULT '',
                  created_at VARCHAR(40) NOT NULL,
                  INDEX idx_csec_time (created_at),
                  INDEX idx_csec_sev (severity)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
                "CREATE TABLE IF NOT EXISTS control_user_links (
                  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
                  canonical_name VARCHAR(120) NOT NULL,
                  primary_email VARCHAR(191) NOT NULL DEFAULT '',
                  source_app VARCHAR(40) NOT NULL,
                  source_user_id VARCHAR(64) NOT NULL,
                  notes VARCHAR(300) NOT NULL DEFAULT '',
                  created_at VARCHAR(40) NOT NULL,
                  UNIQUE KEY uq_cul_src (source_app, source_user_id),
                  INDEX idx_cul_email (primary_email)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
                "CREATE TABLE IF NOT EXISTS control_backups (
                  id VARCHAR(64) NOT NULL PRIMARY KEY,
                  label VARCHAR(160) NOT NULL,
                  scope VARCHAR(40) NOT NULL DEFAULT 'ecosystem',
                  tables_json TEXT NOT NULL,
                  row_counts_json TEXT NOT NULL,
                  size_bytes BIGINT UNSIGNED NOT NULL DEFAULT 0,
                  created_by VARCHAR(120) NOT NULL DEFAULT 'admin',
                  created_at VARCHAR(40) NOT NULL,
                  INDEX idx_cbkp_time (created_at)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
            ];
            foreach ($ddls as $sql) {
                $pdo->exec($sql);
            }
            respond(200, ['ok' => true, 'migrated' => count($ddls)]);

        case 'db.health':
            $version = $pdo->query('SELECT VERSION() AS v')->fetch()['v'] ?? 'unknown';
            $statusRows = $pdo->query("SHOW GLOBAL STATUS WHERE Variable_name IN ('Threads_connected','Uptime','Questions','Slow_queries')")->fetchAll();
            $statusMap = [];
            foreach ($statusRows as $sr) {
                $statusMap[$sr['Variable_name']] = (int)$sr['Value'];
            }
            $maxConnRow = $pdo->query("SHOW VARIABLES LIKE 'max_connections'")->fetch();
            $maxConn = (int)($maxConnRow['Value'] ?? 0);
            $dbName = (string)($config['database'] ?? '');
            $tStmt = $pdo->prepare(
                'SELECT TABLE_NAME AS name, TABLE_ROWS AS approx_rows,
                        COALESCE(DATA_LENGTH, 0) + COALESCE(INDEX_LENGTH, 0) AS size_bytes,
                        ENGINE AS engine, UPDATE_TIME AS updated_at
                 FROM information_schema.TABLES
                 WHERE TABLE_SCHEMA = ?
                 ORDER BY size_bytes DESC, TABLE_NAME ASC'
            );
            $tStmt->execute([$dbName]);
            $tables = $tStmt->fetchAll();
            $totalBytes = 0;
            foreach ($tables as &$t) {
                $t['size_bytes'] = (int)$t['size_bytes'];
                $t['approx_rows'] = (int)$t['approx_rows'];
                $totalBytes += $t['size_bytes'];
            }
            unset($t);
            respond(200, [
                'ok' => true,
                'engine' => 'mysql',
                'version' => $version,
                'threadsConnected' => $statusMap['Threads_connected'] ?? null,
                'maxConnections' => $maxConn ?: null,
                'uptimeSec' => $statusMap['Uptime'] ?? null,
                'questions' => $statusMap['Questions'] ?? null,
                'slowQueries' => $statusMap['Slow_queries'] ?? null,
                'totalBytes' => $totalBytes,
                'tableCount' => count($tables),
                'tables' => $tables,
            ]);

        case 'control.apps.list':
            $rows = $pdo->query('SELECT * FROM control_apps ORDER BY name ASC')->fetchAll();
            respond(200, ['ok' => true, 'apps' => $rows]);

        case 'control.apps.upsert':
            $id = preg_replace('/[^a-z0-9._-]/', '', strtolower(trim((string)($p['id'] ?? ''))));
            if ($id === '' || strlen($id) > 64) respond(400, ['ok' => false, 'error' => 'Invalid app id']);
            $now = gmdate('c');
            $pdo->prepare(
                'INSERT INTO control_apps
                  (id, name, domain, url, health_url, category, repo, branch, public_index, standalone, enabled, maintenance, maintenance_note, registrations_open, feature_flags_json, config_json, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                  name = VALUES(name), domain = VALUES(domain), url = VALUES(url), health_url = VALUES(health_url),
                  category = VALUES(category), repo = VALUES(repo), branch = VALUES(branch),
                  public_index = VALUES(public_index), standalone = VALUES(standalone), enabled = VALUES(enabled),
                  maintenance = VALUES(maintenance), maintenance_note = VALUES(maintenance_note),
                  registrations_open = VALUES(registrations_open), feature_flags_json = VALUES(feature_flags_json),
                  config_json = VALUES(config_json), updated_at = VALUES(updated_at)'
            )->execute([
                $id,
                substr(trim((string)($p['name'] ?? $id)), 0, 160),
                substr(trim((string)($p['domain'] ?? '')), 0, 191),
                substr(trim((string)($p['url'] ?? '')), 0, 500),
                substr(trim((string)($p['healthUrl'] ?? '')), 0, 500),
                substr(trim((string)($p['category'] ?? 'web')), 0, 40),
                substr(trim((string)($p['repo'] ?? '')), 0, 160),
                substr(trim((string)($p['branch'] ?? 'main')), 0, 64),
                !empty($p['publicIndex']) ? 1 : 0,
                !empty($p['standalone']) ? 1 : 0,
                array_key_exists('enabled', $p) ? (!empty($p['enabled']) ? 1 : 0) : 1,
                !empty($p['maintenance']) ? 1 : 0,
                substr(trim((string)($p['maintenanceNote'] ?? '')), 0, 255),
                array_key_exists('registrationsOpen', $p) ? (!empty($p['registrationsOpen']) ? 1 : 0) : 1,
                json_encode(is_array($p['featureFlags'] ?? null) ? $p['featureFlags'] : new stdClass(), JSON_UNESCAPED_UNICODE),
                json_encode(is_array($p['config'] ?? null) ? $p['config'] : new stdClass(), JSON_UNESCAPED_UNICODE),
                $now,
                $now,
            ]);
            respond(200, ['ok' => true, 'id' => $id, 'updatedAt' => $now]);

        case 'control.apps.delete':
            $id = preg_replace('/[^a-z0-9._-]/', '', strtolower(trim((string)($p['id'] ?? ''))));
            if ($id === '') respond(400, ['ok' => false, 'error' => 'Invalid app id']);
            $pdo->prepare('DELETE FROM control_apps WHERE id = ?')->execute([$id]);
            respond(200, ['ok' => true, 'id' => $id]);

        case 'control.sessions.create':
            $sid = substr((string)($p['sessionId'] ?? ''), 0, 64);
            if ($sid === '') respond(400, ['ok' => false, 'error' => 'Invalid session']);
            $now = (int)($p['now'] ?? (time() * 1000));
            $exp = (int)($p['expiresAt'] ?? ($now + 43200000));
            $pdo->prepare(
                'INSERT INTO control_admin_sessions (session_id, actor, role, ip, user_agent, created_at, last_seen_at, expires_at, revoked_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)'
            )->execute([
                $sid,
                substr((string)($p['actor'] ?? 'admin'), 0, 120),
                substr((string)($p['role'] ?? 'super_admin'), 0, 32),
                substr((string)($p['ip'] ?? ''), 0, 64),
                substr((string)($p['userAgent'] ?? ''), 0, 255),
                $now,
                $now,
                $exp,
            ]);
            respond(200, ['ok' => true, 'sessionId' => $sid]);

        case 'control.sessions.verify':
            $sid = substr((string)($p['sessionId'] ?? ''), 0, 64);
            $stmt = $pdo->prepare('SELECT session_id, actor, role, expires_at, revoked_at FROM control_admin_sessions WHERE session_id = ? LIMIT 1');
            $stmt->execute([$sid]);
            $row = $stmt->fetch();
            if (!$row) respond(200, ['ok' => true, 'valid' => false, 'found' => false]);
            $now = time() * 1000;
            $valid = empty($row['revoked_at']) && (int)$row['expires_at'] > $now;
            if ($valid) {
                $pdo->prepare('UPDATE control_admin_sessions SET last_seen_at = ? WHERE session_id = ?')->execute([$now, $sid]);
            }
            respond(200, ['ok' => true, 'valid' => $valid, 'found' => true, 'session' => $row]);

        case 'control.sessions.list':
            $rows = $pdo->query('SELECT session_id, actor, role, ip, user_agent, created_at, last_seen_at, expires_at, revoked_at FROM control_admin_sessions ORDER BY created_at DESC LIMIT 100')->fetchAll();
            respond(200, ['ok' => true, 'sessions' => $rows]);

        case 'control.sessions.revoke':
            $sid = substr((string)($p['sessionId'] ?? ''), 0, 64);
            $now = time() * 1000;
            if (!empty($p['all'])) {
                $except = substr((string)($p['exceptSessionId'] ?? ''), 0, 64);
                if ($except !== '') {
                    $pdo->prepare('UPDATE control_admin_sessions SET revoked_at = ? WHERE revoked_at IS NULL AND session_id != ?')->execute([$now, $except]);
                } else {
                    $pdo->prepare('UPDATE control_admin_sessions SET revoked_at = ? WHERE revoked_at IS NULL')->execute([$now]);
                }
                respond(200, ['ok' => true, 'revokedAll' => true]);
            }
            if ($sid === '') respond(400, ['ok' => false, 'error' => 'Missing sessionId']);
            $pdo->prepare('UPDATE control_admin_sessions SET revoked_at = ? WHERE session_id = ?')->execute([$now, $sid]);
            respond(200, ['ok' => true, 'sessionId' => $sid]);

        case 'control.api_keys.create':
            $id = substr((string)($p['id'] ?? ''), 0, 64);
            $hash = substr((string)($p['keyHash'] ?? ''), 0, 64);
            if ($id === '' || strlen($hash) !== 64) respond(400, ['ok' => false, 'error' => 'Invalid API key payload']);
            $now = (int)($p['createdAt'] ?? (time() * 1000));
            $exp = isset($p['expiresAt']) && $p['expiresAt'] ? (int)$p['expiresAt'] : null;
            $pdo->prepare(
                'INSERT INTO control_api_keys (id, name, key_prefix, key_hash, role, scopes_json, created_by, created_at, expires_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
            )->execute([
                $id,
                substr(trim((string)($p['name'] ?? 'API Key')), 0, 120),
                substr((string)($p['keyPrefix'] ?? ''), 0, 24),
                $hash,
                substr((string)($p['role'] ?? 'operator'), 0, 32),
                json_encode(is_array($p['scopes'] ?? null) ? $p['scopes'] : [], JSON_UNESCAPED_UNICODE),
                substr((string)($p['createdBy'] ?? 'admin'), 0, 120),
                $now,
                $exp,
            ]);
            respond(200, ['ok' => true, 'id' => $id]);

        case 'control.api_keys.verify':
            $hash = substr((string)($p['keyHash'] ?? ''), 0, 64);
            if (strlen($hash) !== 64) respond(200, ['ok' => true, 'key' => null]);
            $stmt = $pdo->prepare('SELECT id, name, key_prefix, role, scopes_json, expires_at, revoked_at FROM control_api_keys WHERE key_hash = ? LIMIT 1');
            $stmt->execute([$hash]);
            $row = $stmt->fetch();
            if (!$row || !empty($row['revoked_at'])) respond(200, ['ok' => true, 'key' => null]);
            $now = time() * 1000;
            if (!empty($row['expires_at']) && (int)$row['expires_at'] < $now) respond(200, ['ok' => true, 'key' => null]);
            $pdo->prepare('UPDATE control_api_keys SET last_used_at = ? WHERE id = ?')->execute([$now, $row['id']]);
            respond(200, ['ok' => true, 'key' => $row]);

        case 'control.api_keys.list':
            $rows = $pdo->query('SELECT id, name, key_prefix, role, scopes_json, created_by, created_at, last_used_at, expires_at, revoked_at FROM control_api_keys ORDER BY created_at DESC LIMIT 100')->fetchAll();
            respond(200, ['ok' => true, 'keys' => $rows]);

        case 'control.api_keys.revoke':
            $id = substr((string)($p['id'] ?? ''), 0, 64);
            if ($id === '') respond(400, ['ok' => false, 'error' => 'Invalid key id']);
            $pdo->prepare('UPDATE control_api_keys SET revoked_at = ? WHERE id = ?')->execute([time() * 1000, $id]);
            respond(200, ['ok' => true, 'id' => $id]);

        case 'control.incidents.record_batch':
            $items = is_array($p['items'] ?? null) ? $p['items'] : [];
            $stmt = $pdo->prepare('INSERT INTO control_incidents (app_id, status, http_status, latency_ms, message, checked_at) VALUES (?, ?, ?, ?, ?, ?)');
            $inserted = 0;
            foreach (array_slice($items, 0, 50) as $it) {
                $stmt->execute([
                    substr((string)($it['appId'] ?? ''), 0, 64),
                    substr((string)($it['status'] ?? 'online'), 0, 24),
                    (int)($it['httpStatus'] ?? 0),
                    max(0, (int)($it['latencyMs'] ?? 0)),
                    substr((string)($it['message'] ?? ''), 0, 300),
                    substr((string)($it['checkedAt'] ?? gmdate('c')), 0, 40),
                ]);
                $inserted++;
            }
            // Keep latest 10,000 samples bounded to avoid unbounded disk growth on shared hosting.
            $pdo->exec('DELETE FROM control_incidents WHERE id NOT IN (SELECT id FROM (SELECT id FROM control_incidents ORDER BY id DESC LIMIT 10000) AS keep_rows)');
            respond(200, ['ok' => true, 'inserted' => $inserted]);

        case 'control.incidents.list':
            $appId = trim((string)($p['appId'] ?? ''));
            $since = trim((string)($p['since'] ?? ''));
            $until = trim((string)($p['until'] ?? ''));
            $limit = max(1, min(1000, (int)($p['limit'] ?? 300)));
            $where = [];
            $args = [];
            if ($appId !== '') { $where[] = 'app_id = ?'; $args[] = $appId; }
            if ($since !== '') { $where[] = 'checked_at >= ?'; $args[] = $since; }
            if ($until !== '') { $where[] = 'checked_at <= ?'; $args[] = $until; }
            $sql = 'SELECT id, app_id, status, http_status, latency_ms, message, checked_at FROM control_incidents';
            if ($where) $sql .= ' WHERE ' . implode(' AND ', $where);
            $sql .= ' ORDER BY id DESC LIMIT ' . $limit;
            $stmt = $pdo->prepare($sql);
            $stmt->execute($args);
            respond(200, ['ok' => true, 'incidents' => $stmt->fetchAll()]);

        case 'control.security_events.add':
            $pdo->prepare(
                'INSERT INTO control_security_events (event_type, severity, actor, ip, target, details, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
            )->execute([
                substr((string)($p['eventType'] ?? 'event'), 0, 80),
                substr((string)($p['severity'] ?? 'info'), 0, 16),
                substr((string)($p['actor'] ?? ''), 0, 120),
                substr((string)($p['ip'] ?? ''), 0, 64),
                substr((string)($p['target'] ?? ''), 0, 180),
                substr((string)($p['details'] ?? ''), 0, 500),
                substr((string)($p['createdAt'] ?? gmdate('c')), 0, 40),
            ]);
            respond(200, ['ok' => true]);

        case 'control.security_events.list':
            $limit = max(1, min(500, (int)($p['limit'] ?? 150)));
            $severity = trim((string)($p['severity'] ?? ''));
            $since = trim((string)($p['since'] ?? ''));
            $where = [];
            $args = [];
            if ($severity !== '') { $where[] = 'severity = ?'; $args[] = $severity; }
            if ($since !== '') { $where[] = 'created_at >= ?'; $args[] = $since; }
            $sql = 'SELECT id, event_type, severity, actor, ip, target, details, created_at FROM control_security_events';
            if ($where) $sql .= ' WHERE ' . implode(' AND ', $where);
            $sql .= ' ORDER BY id DESC LIMIT ' . $limit;
            $stmt = $pdo->prepare($sql);
            $stmt->execute($args);
            respond(200, ['ok' => true, 'events' => $stmt->fetchAll()]);

        case 'control.user_links.list':
            $rows = $pdo->query('SELECT id, canonical_name, primary_email, source_app, source_user_id, notes, created_at FROM control_user_links ORDER BY id DESC LIMIT 500')->fetchAll();
            respond(200, ['ok' => true, 'links' => $rows]);

        case 'control.user_links.add':
            $pdo->prepare(
                'INSERT INTO control_user_links (canonical_name, primary_email, source_app, source_user_id, notes, created_at)
                 VALUES (?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE canonical_name = VALUES(canonical_name), primary_email = VALUES(primary_email), notes = VALUES(notes)'
            )->execute([
                substr(trim((string)($p['canonicalName'] ?? '')), 0, 120),
                substr(strtolower(trim((string)($p['primaryEmail'] ?? ''))), 0, 191),
                substr(trim((string)($p['sourceApp'] ?? '')), 0, 40),
                substr(trim((string)($p['sourceUserId'] ?? '')), 0, 64),
                substr(trim((string)($p['notes'] ?? '')), 0, 300),
                gmdate('c'),
            ]);
            respond(200, ['ok' => true]);

        case 'control.user_links.delete':
            $id = (int)($p['id'] ?? 0);
            if ($id <= 0) respond(400, ['ok' => false, 'error' => 'Invalid link id']);
            $pdo->prepare('DELETE FROM control_user_links WHERE id = ?')->execute([$id]);
            respond(200, ['ok' => true, 'id' => (string)$id]);

        case 'control.backups.list':
            $rows = $pdo->query('SELECT id, label, scope, tables_json, row_counts_json, size_bytes, created_by, created_at FROM control_backups ORDER BY created_at DESC LIMIT 100')->fetchAll();
            respond(200, ['ok' => true, 'backups' => $rows]);

        case 'control.backups.create':
            $id = substr((string)($p['id'] ?? ''), 0, 64);
            if ($id === '') respond(400, ['ok' => false, 'error' => 'Invalid backup id']);
            $pdo->prepare(
                'INSERT INTO control_backups (id, label, scope, tables_json, row_counts_json, size_bytes, created_by, created_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
            )->execute([
                $id,
                substr((string)($p['label'] ?? 'Snapshot'), 0, 160),
                substr((string)($p['scope'] ?? 'ecosystem'), 0, 40),
                json_encode(is_array($p['tables'] ?? null) ? $p['tables'] : [], JSON_UNESCAPED_UNICODE),
                json_encode(is_array($p['rowCounts'] ?? null) ? $p['rowCounts'] : new stdClass(), JSON_UNESCAPED_UNICODE),
                max(0, (int)($p['sizeBytes'] ?? 0)),
                substr((string)($p['createdBy'] ?? 'admin'), 0, 120),
                gmdate('c'),
            ]);
            respond(200, ['ok' => true, 'id' => $id]);

        case 'admin.set_genealogy_role':
            $id = (int)($p['id'] ?? 0);
            $role = (string)($p['role'] ?? 'user');
            if ($id <= 0 || !in_array($role, ['user', 'admin'], true)) respond(400, ['ok' => false, 'error' => 'Invalid role']);
            $pdo->prepare('UPDATE genealogy_users SET role = ? WHERE id = ?')->execute([$role, $id]);
            respond(200, ['ok' => true, 'id' => (string)$id, 'role' => $role]);

        case 'admin.reset_user_password':
            $source = (string)($p['source'] ?? '');
            $id = (int)($p['id'] ?? 0);
            $salt = (string)($p['salt'] ?? '');
            $hash = (string)($p['hash'] ?? '');
            if ($id <= 0 || $salt === '' || $hash === '') respond(400, ['ok' => false, 'error' => 'Invalid reset payload']);
            if ($source === 'genealogy') {
                $upd = $pdo->prepare('UPDATE genealogy_users SET salt = ?, hash = ? WHERE id = ?');
            } elseif ($source === 'haylingo') {
                $upd = $pdo->prepare('UPDATE haylingo_users SET salt = ?, hash = ? WHERE id = ?');
            } else {
                respond(400, ['ok' => false, 'error' => 'Unsupported source']);
            }
            $upd->execute([$salt, $hash, $id]);
            if ($upd->rowCount() === 0) respond(404, ['ok' => false, 'error' => 'User not found']);
            respond(200, ['ok' => true, 'source' => $source, 'id' => (string)$id]);

        case 'admin.rate_limits.list':
            $now = time();
            $pdo->prepare('DELETE FROM rate_limits WHERE expires_at < ?')->execute([$now]);
            $rows = $pdo->query('SELECT rate_key, attempts, expires_at FROM rate_limits ORDER BY attempts DESC LIMIT 200')->fetchAll();
            respond(200, ['ok' => true, 'limits' => $rows]);

        case 'admin.rate_limits.clear':
            $key = trim((string)($p['key'] ?? ''));
            if ($key !== '') {
                $pdo->prepare('DELETE FROM rate_limits WHERE rate_key = ?')->execute([$key]);
            } else {
                $pdo->exec('DELETE FROM rate_limits');
            }
            respond(200, ['ok' => true]);

        // ---------- Migration 002: HayLingo Auth/Curriculum & Claude AI Gateway ----------
        case 'db.migrate_v3':
            $v3Ddls = [
                "CREATE TABLE IF NOT EXISTS haylingo_profiles (
                  user_id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
                  display_name VARCHAR(120) NOT NULL DEFAULT '',
                  email_verified TINYINT(1) NOT NULL DEFAULT 0,
                  email_verified_at BIGINT DEFAULT NULL,
                  suspended TINYINT(1) NOT NULL DEFAULT 0,
                  failed_login_attempts INT NOT NULL DEFAULT 0,
                  locked_until BIGINT DEFAULT NULL,
                  target_level VARCHAR(8) NOT NULL DEFAULT 'A1',
                  preferred_lang VARCHAR(8) NOT NULL DEFAULT 'hy',
                  daily_goal_minutes INT NOT NULL DEFAULT 15,
                  updated_at BIGINT NOT NULL DEFAULT 0,
                  INDEX idx_hlp_suspended (suspended),
                  INDEX idx_hlp_verified (email_verified)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
                "CREATE TABLE IF NOT EXISTS haylingo_sessions (
                  session_id VARCHAR(64) NOT NULL PRIMARY KEY,
                  user_id BIGINT UNSIGNED NOT NULL,
                  ip VARCHAR(64) NOT NULL DEFAULT '',
                  user_agent VARCHAR(255) NOT NULL DEFAULT '',
                  created_at BIGINT NOT NULL,
                  last_seen_at BIGINT NOT NULL,
                  expires_at BIGINT NOT NULL,
                  revoked_at BIGINT DEFAULT NULL,
                  INDEX idx_hls_user (user_id, revoked_at),
                  INDEX idx_hls_exp (expires_at)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
                "CREATE TABLE IF NOT EXISTS haylingo_auth_tokens (
                  token_hash CHAR(64) NOT NULL PRIMARY KEY,
                  user_id BIGINT UNSIGNED NOT NULL,
                  email VARCHAR(191) NOT NULL,
                  token_type VARCHAR(32) NOT NULL,
                  expires_at BIGINT NOT NULL,
                  used_at BIGINT DEFAULT NULL,
                  created_ip VARCHAR(64) NOT NULL DEFAULT '',
                  created_at BIGINT NOT NULL,
                  INDEX idx_hlat_user_type (user_id, token_type),
                  INDEX idx_hlat_exp (expires_at)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
                "CREATE TABLE IF NOT EXISTS haylingo_vocabulary (
                  id VARCHAR(64) NOT NULL PRIMARY KEY,
                  word VARCHAR(120) NOT NULL,
                  armenian VARCHAR(255) NOT NULL,
                  russian VARCHAR(255) NOT NULL DEFAULT '',
                  pronunciation VARCHAR(180) NOT NULL DEFAULT '',
                  ipa VARCHAR(120) NOT NULL DEFAULT '',
                  example_en VARCHAR(400) NOT NULL DEFAULT '',
                  example_hy VARCHAR(400) NOT NULL DEFAULT '',
                  example_ru VARCHAR(400) NOT NULL DEFAULT '',
                  level VARCHAR(8) NOT NULL DEFAULT 'A1',
                  category VARCHAR(64) NOT NULL DEFAULT 'Vocabulary',
                  audio_url VARCHAR(500) NOT NULL DEFAULT '',
                  created_at VARCHAR(40) NOT NULL,
                  updated_at VARCHAR(40) NOT NULL,
                  UNIQUE KEY uq_hlv_word_level (word, level),
                  INDEX idx_hlv_level_cat (level, category),
                  INDEX idx_hlv_cat (category)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
                "CREATE TABLE IF NOT EXISTS haylingo_lessons (
                  id VARCHAR(64) NOT NULL PRIMARY KEY,
                  slug VARCHAR(120) NOT NULL UNIQUE,
                  title_en VARCHAR(200) NOT NULL,
                  title_hy VARCHAR(200) NOT NULL,
                  title_ru VARCHAR(200) NOT NULL DEFAULT '',
                  section VARCHAR(64) NOT NULL DEFAULT 'Daily Lessons',
                  level VARCHAR(8) NOT NULL DEFAULT 'A1',
                  summary_hy VARCHAR(500) NOT NULL DEFAULT '',
                  content_json MEDIUMTEXT NOT NULL,
                  sort_order INT NOT NULL DEFAULT 0,
                  published TINYINT(1) NOT NULL DEFAULT 1,
                  created_at VARCHAR(40) NOT NULL,
                  updated_at VARCHAR(40) NOT NULL,
                  INDEX idx_hll_level_sec (level, section, published),
                  INDEX idx_hll_sort (sort_order)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
                "CREATE TABLE IF NOT EXISTS haylingo_ai_conversations (
                  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
                  user_id VARCHAR(64) NOT NULL DEFAULT '',
                  guest_id VARCHAR(64) NOT NULL DEFAULT '',
                  mode VARCHAR(40) NOT NULL DEFAULT 'tutor',
                  level VARCHAR(8) NOT NULL DEFAULT 'A1',
                  prompt TEXT NOT NULL,
                  response TEXT NOT NULL,
                  tokens_in INT NOT NULL DEFAULT 0,
                  tokens_out INT NOT NULL DEFAULT 0,
                  model VARCHAR(80) NOT NULL DEFAULT '',
                  created_at VARCHAR(40) NOT NULL,
                  INDEX idx_hlai_user (user_id, created_at),
                  INDEX idx_hlai_guest (guest_id, created_at)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
                "CREATE TABLE IF NOT EXISTS claude_ai_tasks (
                  id VARCHAR(64) NOT NULL PRIMARY KEY,
                  actor VARCHAR(120) NOT NULL,
                  app_id VARCHAR(64) NOT NULL DEFAULT 'control',
                  title VARCHAR(200) NOT NULL,
                  prompt TEXT NOT NULL,
                  status VARCHAR(32) NOT NULL DEFAULT 'pending',
                  model VARCHAR(80) NOT NULL DEFAULT '',
                  requested_tools_json TEXT NOT NULL,
                  tool_calls_json MEDIUMTEXT NOT NULL,
                  result_text MEDIUMTEXT,
                  error_text VARCHAR(500) NOT NULL DEFAULT '',
                  approved_by VARCHAR(120) NOT NULL DEFAULT '',
                  approved_at VARCHAR(40) DEFAULT NULL,
                  tokens_in INT NOT NULL DEFAULT 0,
                  tokens_out INT NOT NULL DEFAULT 0,
                  cost_usd DECIMAL(10,6) NOT NULL DEFAULT 0.000000,
                  created_at VARCHAR(40) NOT NULL,
                  updated_at VARCHAR(40) NOT NULL,
                  INDEX idx_cait_status (status, created_at),
                  INDEX idx_cait_app (app_id, created_at)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
                "CREATE TABLE IF NOT EXISTS claude_ai_usage (
                  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
                  app_id VARCHAR(64) NOT NULL,
                  actor VARCHAR(120) NOT NULL DEFAULT '',
                  model VARCHAR(80) NOT NULL,
                  endpoint VARCHAR(80) NOT NULL,
                  tokens_in INT NOT NULL DEFAULT 0,
                  tokens_out INT NOT NULL DEFAULT 0,
                  cost_usd DECIMAL(10,6) NOT NULL DEFAULT 0.000000,
                  latency_ms INT NOT NULL DEFAULT 0,
                  status VARCHAR(24) NOT NULL DEFAULT 'ok',
                  error_code VARCHAR(64) NOT NULL DEFAULT '',
                  created_at VARCHAR(40) NOT NULL,
                  INDEX idx_caiu_time (created_at),
                  INDEX idx_caiu_app (app_id, created_at)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
                "CREATE TABLE IF NOT EXISTS claude_ai_security_logs (
                  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
                  event_type VARCHAR(80) NOT NULL,
                  severity VARCHAR(16) NOT NULL DEFAULT 'medium',
                  app_id VARCHAR(64) NOT NULL DEFAULT '',
                  actor VARCHAR(120) NOT NULL DEFAULT '',
                  ip VARCHAR(64) NOT NULL DEFAULT '',
                  details VARCHAR(500) NOT NULL DEFAULT '',
                  created_at VARCHAR(40) NOT NULL,
                  INDEX idx_cais_time (created_at),
                  INDEX idx_cais_sev (severity)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
            ];
            foreach ($v3Ddls as $sql) {
                $pdo->exec($sql);
            }
            respond(200, ['ok' => true, 'migrated' => count($v3Ddls)]);

        case 'haylingo.profile.get':
            $uid = (int)($p['userId'] ?? 0);
            if ($uid <= 0) respond(400, ['ok' => false, 'error' => 'Invalid userId']);
            $stmt = $pdo->prepare('SELECT * FROM haylingo_profiles WHERE user_id = ? LIMIT 1');
            $stmt->execute([$uid]);
            respond(200, ['ok' => true, 'profile' => $stmt->fetch() ?: null]);

        case 'haylingo.profile.upsert':
            $uid = (int)($p['userId'] ?? 0);
            if ($uid <= 0) respond(400, ['ok' => false, 'error' => 'Invalid userId']);
            $now = (int)($p['now'] ?? (time() * 1000));
            $pdo->prepare(
                'INSERT INTO haylingo_profiles (user_id, display_name, email_verified, email_verified_at, suspended, failed_login_attempts, locked_until, target_level, preferred_lang, daily_goal_minutes, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                  display_name = COALESCE(VALUES(display_name), display_name),
                  email_verified = VALUES(email_verified),
                  email_verified_at = COALESCE(VALUES(email_verified_at), email_verified_at),
                  suspended = VALUES(suspended),
                  failed_login_attempts = VALUES(failed_login_attempts),
                  locked_until = VALUES(locked_until),
                  target_level = VALUES(target_level),
                  preferred_lang = VALUES(preferred_lang),
                  daily_goal_minutes = VALUES(daily_goal_minutes),
                  updated_at = VALUES(updated_at)'
            )->execute([
                $uid,
                substr(trim((string)($p['displayName'] ?? '')), 0, 120),
                !empty($p['emailVerified']) ? 1 : 0,
                isset($p['emailVerifiedAt']) && $p['emailVerifiedAt'] ? (int)$p['emailVerifiedAt'] : null,
                !empty($p['suspended']) ? 1 : 0,
                max(0, (int)($p['failedLoginAttempts'] ?? 0)),
                isset($p['lockedUntil']) && $p['lockedUntil'] ? (int)$p['lockedUntil'] : null,
                substr((string)($p['targetLevel'] ?? 'A1'), 0, 8),
                substr((string)($p['preferredLang'] ?? 'hy'), 0, 8),
                max(5, min(240, (int)($p['dailyGoalMinutes'] ?? 15))),
                $now,
            ]);
            respond(200, ['ok' => true]);

        case 'haylingo.sessions.create':
            $sid = substr((string)($p['sessionId'] ?? ''), 0, 64);
            $uid = (int)($p['userId'] ?? 0);
            if ($sid === '' || $uid <= 0) respond(400, ['ok' => false, 'error' => 'Invalid session']);
            $now = (int)($p['now'] ?? (time() * 1000));
            $exp = (int)($p['expiresAt'] ?? ($now + 2592000000));
            $pdo->prepare(
                'INSERT INTO haylingo_sessions (session_id, user_id, ip, user_agent, created_at, last_seen_at, expires_at, revoked_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, NULL)'
            )->execute([$sid, $uid, substr((string)($p['ip'] ?? ''), 0, 64), substr((string)($p['userAgent'] ?? ''), 0, 255), $now, $now, $exp]);
            respond(200, ['ok' => true]);

        case 'haylingo.sessions.verify':
            $sid = substr((string)($p['sessionId'] ?? ''), 0, 64);
            $stmt = $pdo->prepare('SELECT session_id, user_id, expires_at, revoked_at FROM haylingo_sessions WHERE session_id = ? LIMIT 1');
            $stmt->execute([$sid]);
            $row = $stmt->fetch();
            if (!$row) respond(200, ['ok' => true, 'found' => false, 'valid' => false]);
            $now = time() * 1000;
            $valid = empty($row['revoked_at']) && (int)$row['expires_at'] > $now;
            if ($valid) {
                $pdo->prepare('UPDATE haylingo_sessions SET last_seen_at = ? WHERE session_id = ?')->execute([$now, $sid]);
            }
            respond(200, ['ok' => true, 'found' => true, 'valid' => $valid]);

        case 'haylingo.sessions.revoke':
            $sid = substr((string)($p['sessionId'] ?? ''), 0, 64);
            $uid = (int)($p['userId'] ?? 0);
            $now = time() * 1000;
            if (!empty($p['allForUser']) && $uid > 0) {
                $pdo->prepare('UPDATE haylingo_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL')->execute([$now, $uid]);
                respond(200, ['ok' => true]);
            }
            if ($sid !== '') {
                $pdo->prepare('UPDATE haylingo_sessions SET revoked_at = ? WHERE session_id = ?')->execute([$now, $sid]);
            }
            respond(200, ['ok' => true]);

        case 'haylingo.tokens.create':
            $hash = substr((string)($p['tokenHash'] ?? ''), 0, 64);
            $uid = (int)($p['userId'] ?? 0);
            if (strlen($hash) !== 64 || $uid <= 0) respond(400, ['ok' => false, 'error' => 'Invalid token']);
            $now = (int)($p['now'] ?? (time() * 1000));
            $exp = (int)($p['expiresAt'] ?? ($now + 3600000));
            $pdo->prepare(
                'INSERT INTO haylingo_auth_tokens (token_hash, user_id, email, token_type, expires_at, used_at, created_ip, created_at)
                 VALUES (?, ?, ?, ?, ?, NULL, ?, ?)'
            )->execute([$hash, $uid, substr(strtolower(trim((string)($p['email'] ?? ''))), 0, 191), substr((string)($p['tokenType'] ?? 'verify'), 0, 32), $exp, substr((string)($p['ip'] ?? ''), 0, 64), $now]);
            respond(200, ['ok' => true]);

        case 'haylingo.tokens.consume':
            $hash = substr((string)($p['tokenHash'] ?? ''), 0, 64);
            $type = substr((string)($p['tokenType'] ?? ''), 0, 32);
            if (strlen($hash) !== 64) respond(400, ['ok' => false, 'error' => 'Invalid token']);
            $stmt = $pdo->prepare('SELECT token_hash, user_id, email, token_type, expires_at, used_at FROM haylingo_auth_tokens WHERE token_hash = ? AND token_type = ? LIMIT 1');
            $stmt->execute([$hash, $type]);
            $row = $stmt->fetch();
            $now = time() * 1000;
            if (!$row || !empty($row['used_at']) || (int)$row['expires_at'] < $now) {
                respond(200, ['ok' => true, 'valid' => false]);
            }
            $pdo->prepare('UPDATE haylingo_auth_tokens SET used_at = ? WHERE token_hash = ?')->execute([$now, $hash]);
            respond(200, ['ok' => true, 'valid' => true, 'userId' => (string)$row['user_id'], 'email' => (string)$row['email']]);

        case 'haylingo.update_password':
            $uid = (int)($p['userId'] ?? 0);
            $salt = (string)($p['salt'] ?? '');
            $hash = (string)($p['hash'] ?? '');
            if ($uid <= 0 || $salt === '' || $hash === '') respond(400, ['ok' => false, 'error' => 'Invalid password payload']);
            $pdo->prepare('UPDATE haylingo_users SET salt = ?, hash = ? WHERE id = ?')->execute([$salt, $hash, $uid]);
            $pdo->prepare('UPDATE haylingo_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL')->execute([time() * 1000, $uid]);
            respond(200, ['ok' => true]);

        case 'haylingo.vocab.list':
            $level = trim((string)($p['level'] ?? ''));
            $cat = trim((string)($p['category'] ?? ''));
            $q = trim((string)($p['q'] ?? ''));
            $limit = max(1, min(500, (int)($p['limit'] ?? 100)));
            $offset = max(0, (int)($p['offset'] ?? 0));
            $where = [];
            $args = [];
            if ($level !== '') { $where[] = 'level = ?'; $args[] = $level; }
            if ($cat !== '') { $where[] = 'category = ?'; $args[] = $cat; }
            if ($q !== '') { $where[] = '(word LIKE ? OR armenian LIKE ? OR russian LIKE ?)'; $like = '%' . $q . '%'; $args[] = $like; $args[] = $like; $args[] = $like; }
            $w = $where ? (' WHERE ' . implode(' AND ', $where)) : '';
            $cntStmt = $pdo->prepare('SELECT COUNT(*) AS c FROM haylingo_vocabulary' . $w);
            $cntStmt->execute($args);
            $total = (int)($cntStmt->fetch()['c'] ?? 0);
            $stmt = $pdo->prepare('SELECT * FROM haylingo_vocabulary' . $w . ' ORDER BY level ASC, word ASC LIMIT ' . $limit . ' OFFSET ' . $offset);
            $stmt->execute($args);
            respond(200, ['ok' => true, 'total' => $total, 'items' => $stmt->fetchAll()]);

        case 'haylingo.vocab.upsert_batch':
            $items = is_array($p['items'] ?? null) ? $p['items'] : [];
            $now = gmdate('c');
            $stmt = $pdo->prepare(
                'INSERT INTO haylingo_vocabulary (id, word, armenian, russian, pronunciation, ipa, example_en, example_hy, example_ru, level, category, audio_url, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                  armenian = VALUES(armenian), russian = VALUES(russian), pronunciation = VALUES(pronunciation),
                  ipa = VALUES(ipa), example_en = VALUES(example_en), example_hy = VALUES(example_hy),
                  example_ru = VALUES(example_ru), category = VALUES(category), audio_url = VALUES(audio_url), updated_at = VALUES(updated_at)'
            );
            $saved = 0;
            foreach (array_slice($items, 0, 300) as $it) {
                $id = substr(trim((string)($it['id'] ?? '')), 0, 64);
                $word = substr(trim((string)($it['word'] ?? '')), 0, 120);
                $arm = substr(trim((string)($it['armenian'] ?? '')), 0, 255);
                if ($id === '' || $word === '' || $arm === '') continue;
                $stmt->execute([
                    $id, $word, $arm,
                    substr(trim((string)($it['russian'] ?? '')), 0, 255),
                    substr(trim((string)($it['pronunciation'] ?? '')), 0, 180),
                    substr(trim((string)($it['ipa'] ?? '')), 0, 120),
                    substr(trim((string)($it['exampleEn'] ?? '')), 0, 400),
                    substr(trim((string)($it['exampleHy'] ?? '')), 0, 400),
                    substr(trim((string)($it['exampleRu'] ?? '')), 0, 400),
                    substr(trim((string)($it['level'] ?? 'A1')), 0, 8),
                    substr(trim((string)($it['category'] ?? 'Vocabulary')), 0, 64),
                    substr(trim((string)($it['audioUrl'] ?? '')), 0, 500),
                    $now, $now,
                ]);
                $saved++;
            }
            respond(200, ['ok' => true, 'saved' => $saved]);

        case 'haylingo.vocab.delete':
            $id = substr(trim((string)($p['id'] ?? '')), 0, 64);
            if ($id === '') respond(400, ['ok' => false, 'error' => 'Invalid id']);
            $pdo->prepare('DELETE FROM haylingo_vocabulary WHERE id = ?')->execute([$id]);
            respond(200, ['ok' => true, 'id' => $id]);

        case 'haylingo.lessons.list':
            $level = trim((string)($p['level'] ?? ''));
            $sec = trim((string)($p['section'] ?? ''));
            $limit = max(1, min(300, (int)($p['limit'] ?? 100)));
            $where = [];
            $args = [];
            if ($level !== '') { $where[] = 'level = ?'; $args[] = $level; }
            if ($sec !== '') { $where[] = 'section = ?'; $args[] = $sec; }
            $w = $where ? (' WHERE ' . implode(' AND ', $where)) : '';
            $stmt = $pdo->prepare('SELECT * FROM haylingo_lessons' . $w . ' ORDER BY sort_order ASC, level ASC LIMIT ' . $limit);
            $stmt->execute($args);
            respond(200, ['ok' => true, 'lessons' => $stmt->fetchAll()]);

        case 'haylingo.lessons.upsert':
            $id = substr(trim((string)($p['id'] ?? '')), 0, 64);
            $slug = substr(trim((string)($p['slug'] ?? $id)), 0, 120);
            if ($id === '' || $slug === '') respond(400, ['ok' => false, 'error' => 'Invalid lesson']);
            $now = gmdate('c');
            $pdo->prepare(
                'INSERT INTO haylingo_lessons (id, slug, title_en, title_hy, title_ru, section, level, summary_hy, content_json, sort_order, published, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                  title_en = VALUES(title_en), title_hy = VALUES(title_hy), title_ru = VALUES(title_ru),
                  section = VALUES(section), level = VALUES(level), summary_hy = VALUES(summary_hy),
                  content_json = VALUES(content_json), sort_order = VALUES(sort_order), published = VALUES(published), updated_at = VALUES(updated_at)'
            )->execute([
                $id, $slug,
                substr(trim((string)($p['titleEn'] ?? '')), 0, 200),
                substr(trim((string)($p['titleHy'] ?? '')), 0, 200),
                substr(trim((string)($p['titleRu'] ?? '')), 0, 200),
                substr(trim((string)($p['section'] ?? 'Daily Lessons')), 0, 64),
                substr(trim((string)($p['level'] ?? 'A1')), 0, 8),
                substr(trim((string)($p['summaryHy'] ?? '')), 0, 500),
                json_encode($p['content'] ?? new stdClass(), JSON_UNESCAPED_UNICODE),
                (int)($p['sortOrder'] ?? 0),
                array_key_exists('published', $p) ? (!empty($p['published']) ? 1 : 0) : 1,
                $now, $now,
            ]);
            respond(200, ['ok' => true, 'id' => $id]);

        case 'haylingo.ai.log':
            $pdo->prepare(
                'INSERT INTO haylingo_ai_conversations (user_id, guest_id, mode, level, prompt, response, tokens_in, tokens_out, model, created_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
            )->execute([
                substr((string)($p['userId'] ?? ''), 0, 64),
                substr((string)($p['guestId'] ?? ''), 0, 64),
                substr((string)($p['mode'] ?? 'tutor'), 0, 40),
                substr((string)($p['level'] ?? 'A1'), 0, 8),
                substr((string)($p['prompt'] ?? ''), 0, 4000),
                substr((string)($p['response'] ?? ''), 0, 8000),
                max(0, (int)($p['tokensIn'] ?? 0)),
                max(0, (int)($p['tokensOut'] ?? 0)),
                substr((string)($p['model'] ?? ''), 0, 80),
                gmdate('c'),
            ]);
            respond(200, ['ok' => true]);

        case 'haylingo.ai.history':
            $uid = trim((string)($p['userId'] ?? ''));
            $gid = trim((string)($p['guestId'] ?? ''));
            $limit = max(1, min(100, (int)($p['limit'] ?? 30)));
            if ($uid !== '') {
                $stmt = $pdo->prepare('SELECT id, mode, level, prompt, response, tokens_in, tokens_out, model, created_at FROM haylingo_ai_conversations WHERE user_id = ? ORDER BY id DESC LIMIT ' . $limit);
                $stmt->execute([$uid]);
            } elseif ($gid !== '') {
                $stmt = $pdo->prepare('SELECT id, mode, level, prompt, response, tokens_in, tokens_out, model, created_at FROM haylingo_ai_conversations WHERE guest_id = ? ORDER BY id DESC LIMIT ' . $limit);
                $stmt->execute([$gid]);
            } else {
                respond(200, ['ok' => true, 'history' => []]);
            }
            respond(200, ['ok' => true, 'history' => $stmt->fetchAll()]);

        case 'claude.tasks.upsert':
            $id = substr(trim((string)($p['id'] ?? '')), 0, 64);
            if ($id === '') respond(400, ['ok' => false, 'error' => 'Invalid task id']);
            $now = gmdate('c');
            $pdo->prepare(
                'INSERT INTO claude_ai_tasks (id, actor, app_id, title, prompt, status, model, requested_tools_json, tool_calls_json, result_text, error_text, approved_by, approved_at, tokens_in, tokens_out, cost_usd, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                  status = VALUES(status), model = VALUES(model), tool_calls_json = VALUES(tool_calls_json),
                  result_text = VALUES(result_text), error_text = VALUES(error_text),
                  approved_by = COALESCE(NULLIF(VALUES(approved_by), \'\'), approved_by),
                  approved_at = COALESCE(VALUES(approved_at), approved_at),
                  tokens_in = VALUES(tokens_in), tokens_out = VALUES(tokens_out), cost_usd = VALUES(cost_usd), updated_at = VALUES(updated_at)'
            )->execute([
                $id,
                substr((string)($p['actor'] ?? 'admin'), 0, 120),
                substr((string)($p['appId'] ?? 'control'), 0, 64),
                substr((string)($p['title'] ?? 'Task'), 0, 200),
                substr((string)($p['prompt'] ?? ''), 0, 8000),
                substr((string)($p['status'] ?? 'pending'), 0, 32),
                substr((string)($p['model'] ?? ''), 0, 80),
                json_encode(is_array($p['requestedTools'] ?? null) ? $p['requestedTools'] : [], JSON_UNESCAPED_UNICODE),
                json_encode(is_array($p['toolCalls'] ?? null) ? $p['toolCalls'] : [], JSON_UNESCAPED_UNICODE),
                isset($p['resultText']) ? substr((string)$p['resultText'], 0, 32000) : null,
                substr((string)($p['errorText'] ?? ''), 0, 500),
                substr((string)($p['approvedBy'] ?? ''), 0, 120),
                isset($p['approvedAt']) && $p['approvedAt'] ? substr((string)$p['approvedAt'], 0, 40) : null,
                max(0, (int)($p['tokensIn'] ?? 0)),
                max(0, (int)($p['tokensOut'] ?? 0)),
                (float)($p['costUsd'] ?? 0),
                substr((string)($p['createdAt'] ?? $now), 0, 40),
                $now,
            ]);
            respond(200, ['ok' => true, 'id' => $id]);

        case 'claude.tasks.list':
            $status = trim((string)($p['status'] ?? ''));
            $limit = max(1, min(200, (int)($p['limit'] ?? 80)));
            if ($status !== '') {
                $stmt = $pdo->prepare('SELECT * FROM claude_ai_tasks WHERE status = ? ORDER BY created_at DESC LIMIT ' . $limit);
                $stmt->execute([$status]);
            } else {
                $stmt = $pdo->query('SELECT * FROM claude_ai_tasks ORDER BY created_at DESC LIMIT ' . $limit);
            }
            respond(200, ['ok' => true, 'tasks' => $stmt->fetchAll()]);

        case 'claude.tasks.get':
            $id = substr(trim((string)($p['id'] ?? '')), 0, 64);
            $stmt = $pdo->prepare('SELECT * FROM claude_ai_tasks WHERE id = ? LIMIT 1');
            $stmt->execute([$id]);
            respond(200, ['ok' => true, 'task' => $stmt->fetch() ?: null]);

        case 'claude.usage.add':
            $pdo->prepare(
                'INSERT INTO claude_ai_usage (app_id, actor, model, endpoint, tokens_in, tokens_out, cost_usd, latency_ms, status, error_code, created_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
            )->execute([
                substr((string)($p['appId'] ?? 'unknown'), 0, 64),
                substr((string)($p['actor'] ?? ''), 0, 120),
                substr((string)($p['model'] ?? ''), 0, 80),
                substr((string)($p['endpoint'] ?? ''), 0, 80),
                max(0, (int)($p['tokensIn'] ?? 0)),
                max(0, (int)($p['tokensOut'] ?? 0)),
                (float)($p['costUsd'] ?? 0),
                max(0, (int)($p['latencyMs'] ?? 0)),
                substr((string)($p['status'] ?? 'ok'), 0, 24),
                substr((string)($p['errorCode'] ?? ''), 0, 64),
                gmdate('c'),
            ]);
            respond(200, ['ok' => true]);

        case 'claude.usage.summary':
            $sinceDay = gmdate('Y-m-d\T00:00:00\Z');
            $sinceMonth = gmdate('Y-m-01\T00:00:00\Z');
            $dStmt = $pdo->prepare('SELECT COUNT(*) AS reqs, COALESCE(SUM(tokens_in),0) AS tin, COALESCE(SUM(tokens_out),0) AS tout, COALESCE(SUM(cost_usd),0) AS cost FROM claude_ai_usage WHERE created_at >= ?');
            $dStmt->execute([$sinceDay]);
            $day = $dStmt->fetch();
            $mStmt = $pdo->prepare('SELECT COUNT(*) AS reqs, COALESCE(SUM(tokens_in),0) AS tin, COALESCE(SUM(tokens_out),0) AS tout, COALESCE(SUM(cost_usd),0) AS cost FROM claude_ai_usage WHERE created_at >= ?');
            $mStmt->execute([$sinceMonth]);
            $month = $mStmt->fetch();
            $recent = $pdo->query('SELECT id, app_id, actor, model, endpoint, tokens_in, tokens_out, cost_usd, latency_ms, status, error_code, created_at FROM claude_ai_usage ORDER BY id DESC LIMIT 100')->fetchAll();
            respond(200, ['ok' => true, 'today' => $day, 'month' => $month, 'recent' => $recent]);

        case 'claude.security.add':
            $pdo->prepare(
                'INSERT INTO claude_ai_security_logs (event_type, severity, app_id, actor, ip, details, created_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?)'
            )->execute([
                substr((string)($p['eventType'] ?? 'ai_event'), 0, 80),
                substr((string)($p['severity'] ?? 'medium'), 0, 16),
                substr((string)($p['appId'] ?? ''), 0, 64),
                substr((string)($p['actor'] ?? ''), 0, 120),
                substr((string)($p['ip'] ?? ''), 0, 64),
                substr((string)($p['details'] ?? ''), 0, 500),
                gmdate('c'),
            ]);
            respond(200, ['ok' => true]);

        case 'claude.security.list':
            $limit = max(1, min(300, (int)($p['limit'] ?? 100)));
            $rows = $pdo->query('SELECT id, event_type, severity, app_id, actor, ip, details, created_at FROM claude_ai_security_logs ORDER BY id DESC LIMIT ' . $limit)->fetchAll();
            respond(200, ['ok' => true, 'logs' => $rows]);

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
