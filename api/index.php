<?php
/**
 * FarmIT Zimbabwe – REST API
 * Base URL: http://YOUR_IP/FarmIT/api/{resource}
 * Resources: readings | crops | announcements | weather | nodes
 */

// CORS – allow requests from Vite dev server and Expo
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . '/db.php';

// ── Routing ───────────────────────────────────────────────────────────────────
$method  = $_SERVER['REQUEST_METHOD'];
$rawPath = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$parts   = array_values(array_filter(explode('/', $rawPath)));

// Find 'api' segment, next segment is the resource
$apiIdx   = array_search('api', $parts);
$resource = ($apiIdx !== false && isset($parts[$apiIdx + 1])) ? $parts[$apiIdx + 1] : '';

switch (strtolower($resource)) {
    case 'readings':      handle_readings($pdo, $method);      break;
    case 'crops':         handle_crops($pdo, $method);         break;
    case 'announcements': handle_announcements($pdo, $method); break;
    case 'weather':       handle_weather($pdo, $method);       break;
    case 'nodes':         handle_nodes($pdo, $method);         break;
    case 'auth':          handle_auth($pdo, $method);          break;
    case 'farmers':       handle_farmers($pdo, $method);       break;
    default:
        echo json_encode([
            'status'    => 'ok',
            'app'       => 'FarmIT Zimbabwe API v1.0',
            'endpoints' => [
                'GET/POST /api/readings',
                'GET/POST /api/crops',
                'GET/POST /api/announcements',
                'GET/POST /api/weather',
                'GET/POST /api/nodes',
            ],
        ]);
}

// ── Handlers ──────────────────────────────────────────────────────────────────

function handle_readings(PDO $pdo, string $method): void {
    if ($method === 'GET') {
        $limit    = max(1, min(100, (int)($_GET['limit']    ?? 20)));
        $thing_id = $_GET['thing_id'] ?? null;

        if ($thing_id) {
            $s = $pdo->prepare('SELECT * FROM readings WHERE thing_id = ? ORDER BY created_at DESC LIMIT ?');
            $s->execute([$thing_id, $limit]);
        } else {
            $s = $pdo->prepare('SELECT * FROM readings ORDER BY created_at DESC LIMIT ?');
            $s->execute([$limit]);
        }
        echo json_encode($s->fetchAll());

    } elseif ($method === 'POST') {
        $d = json_input();
        $s = $pdo->prepare(
            'INSERT INTO readings (thing_id, temperature, humidity, soil_moisture, soil_ph, rain_status)
             VALUES (?, ?, ?, ?, ?, ?)'
        );
        $s->execute([
            $d['thing_id']     ?? 'NODE_01',
            $d['temperature']   ?? 0,
            $d['humidity']      ?? 0,
            $d['soil_moisture'] ?? 0,
            $d['soil_ph']       ?? 7.0,
            $d['rain_status']   ?? 'Clear',
        ]);
        echo json_encode(['id' => $pdo->lastInsertId(), 'message' => 'Reading saved']);
    }
}

function handle_crops(PDO $pdo, string $method): void {
    if ($method === 'GET') {
        $s = $pdo->query('SELECT * FROM crops ORDER BY created_at DESC');
        echo json_encode($s->fetchAll());

    } elseif ($method === 'POST') {
        $d = json_input();
        $s = $pdo->prepare(
            'INSERT INTO crops (type, variety, planted_date, sensor_id, plot, size)
             VALUES (?, ?, ?, ?, ?, ?)'
        );
        $s->execute([
            $d['type']        ?? 'Maize',
            $d['variety']     ?? '',
            $d['plantedDate'] ?? date('Y-m-d'),
            $d['sensorId']    ?? '',
            $d['plot']        ?? 'A',
            $d['size']        ?? 0,
        ]);
        echo json_encode(['id' => $pdo->lastInsertId(), 'message' => 'Crop registered']);
    }
}

function handle_announcements(PDO $pdo, string $method): void {
    if ($method === 'GET') {
        $s = $pdo->query('SELECT * FROM announcements ORDER BY created_at DESC');
        echo json_encode($s->fetchAll());

    } elseif ($method === 'POST') {
        $d = json_input();
        $s = $pdo->prepare('INSERT INTO announcements (title, content) VALUES (?, ?)');
        $s->execute([$d['title'] ?? '', $d['content'] ?? '']);
        echo json_encode(['id' => $pdo->lastInsertId(), 'message' => 'Announcement published']);
    }
}

function handle_weather(PDO $pdo, string $method): void {
    if ($method === 'GET') {
        $s = $pdo->query('SELECT * FROM weather_news ORDER BY created_at DESC');
        echo json_encode($s->fetchAll());

    } elseif ($method === 'POST') {
        $d = json_input();
        $s = $pdo->prepare('INSERT INTO weather_news (title, content) VALUES (?, ?)');
        $s->execute([$d['title'] ?? '', $d['content'] ?? '']);
        echo json_encode(['id' => $pdo->lastInsertId(), 'message' => 'Weather report posted']);
    }
}

function handle_nodes(PDO $pdo, string $method): void {
    if ($method === 'GET') {
        $s = $pdo->query('SELECT * FROM nodes ORDER BY node_id ASC');
        echo json_encode($s->fetchAll());

    } elseif ($method === 'POST') {
        $d = json_input();
        $s = $pdo->prepare(
            'INSERT INTO nodes (node_id, name, plot, crop, status, battery, signal_strength)
             VALUES (?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               status = VALUES(status),
               battery = VALUES(battery),
               signal_strength = VALUES(signal_strength),
               updated_at = CURRENT_TIMESTAMP'
        );
        $s->execute([
            $d['node_id'] ?? '', $d['name'] ?? '', $d['plot'] ?? 'A',
            $d['crop'] ?? '', $d['status'] ?? 'online',
            $d['battery'] ?? 100, $d['signal_strength'] ?? 5,
        ]);
        echo json_encode(['message' => 'Node upserted']);
    }
}

function handle_auth(PDO $pdo, string $method): void {
    if ($method !== 'POST') { http_response_code(405); echo json_encode(['error' => 'POST only']); return; }
    $d        = json_input();
    $username = trim($d['username'] ?? '');
    $password = $d['password'] ?? '';

    if ($username === '' || $password === '') {
        http_response_code(400);
        echo json_encode(['error' => 'Username and password required']);
        return;
    }

    $s = $pdo->prepare('SELECT * FROM users WHERE username = ?');
    $s->execute([$username]);
    $user = $s->fetch();

    if (!$user || !password_verify($password, $user['password_hash'])) {
        http_response_code(401);
        echo json_encode(['error' => 'Invalid username or password']);
        return;
    }

    echo json_encode([
        'success'  => true,
        'username' => $user['username'],
        'name'     => $user['name'],
        'role'     => $user['role'],
    ]);
}

function handle_farmers(PDO $pdo, string $method): void {
    if ($method === 'GET') {
        $s = $pdo->query('SELECT * FROM farmers ORDER BY created_at DESC');
        echo json_encode($s->fetchAll());
    } elseif ($method === 'POST') {
        $d = json_input();
        $s = $pdo->prepare(
            'INSERT INTO farmers (farmer_id, name, district, phone, status)
             VALUES (?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE name=VALUES(name), district=VALUES(district),
               phone=VALUES(phone), status=VALUES(status)'
        );
        $s->execute([
            $d['farmer_id'] ?? ('F' . str_pad(rand(1, 9999), 3, '0', STR_PAD_LEFT)),
            $d['name']      ?? '',
            $d['district']  ?? '',
            $d['phone']     ?? '',
            $d['status']    ?? 'active',
        ]);
        echo json_encode(['id' => $pdo->lastInsertId(), 'message' => 'Farmer saved']);
    }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function json_input(): array {
    $raw = file_get_contents('php://input');
    $d   = json_decode($raw, true);
    if (!is_array($d)) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid or missing JSON body']);
        exit;
    }
    return $d;
}
