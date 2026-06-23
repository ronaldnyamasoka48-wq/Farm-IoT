<?php
/**
 * FarmIT Zimbabwe – Database Connection
 * Creates the farmit_db database and all tables automatically on first run.
 * Default XAMPP credentials: root / (empty password). Change $pass if yours differ.
 */

$host   = 'localhost';
$dbname = 'farmit_db';
$user   = 'root';
$pass   = '';          // Change if you set a MySQL root password in XAMPP

$opts = [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES   => false,
];

try {
    // Step 1 – create DB if absent
    $init = new PDO("mysql:host=$host;charset=utf8mb4", $user, $pass, $opts);
    $init->exec("CREATE DATABASE IF NOT EXISTS `$dbname`
                 CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    $init = null;

    // Step 2 – connect to the DB
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $user, $pass, $opts);

    // Step 3 – create tables (idempotent)
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS readings (
            id           INT AUTO_INCREMENT PRIMARY KEY,
            thing_id     VARCHAR(50)     NOT NULL,
            temperature  DECIMAL(5,2)    DEFAULT 0,
            humidity     DECIMAL(5,2)    DEFAULT 0,
            soil_moisture DECIMAL(5,2)  DEFAULT 0,
            soil_ph      DECIMAL(4,2)    DEFAULT 7.0,
            rain_status  VARCHAR(50)     DEFAULT 'Clear',
            created_at   TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_thing (thing_id),
            INDEX idx_ts   (created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

        CREATE TABLE IF NOT EXISTS crops (
            id           INT AUTO_INCREMENT PRIMARY KEY,
            type         VARCHAR(100)    NOT NULL,
            variety      VARCHAR(100)    DEFAULT '',
            planted_date DATE,
            sensor_id    VARCHAR(50)     DEFAULT '',
            plot         CHAR(1)         DEFAULT 'A',
            size         DECIMAL(6,2)    DEFAULT 0,
            created_at   TIMESTAMP       DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

        CREATE TABLE IF NOT EXISTS announcements (
            id         INT AUTO_INCREMENT PRIMARY KEY,
            title      VARCHAR(200) NOT NULL,
            content    TEXT         NOT NULL,
            created_at TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

        CREATE TABLE IF NOT EXISTS weather_news (
            id         INT AUTO_INCREMENT PRIMARY KEY,
            title      VARCHAR(200) NOT NULL,
            content    TEXT         NOT NULL,
            created_at TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

        CREATE TABLE IF NOT EXISTS nodes (
            id             INT AUTO_INCREMENT PRIMARY KEY,
            node_id        VARCHAR(50)  NOT NULL UNIQUE,
            name           VARCHAR(100) DEFAULT '',
            plot           CHAR(1)      DEFAULT 'A',
            crop           VARCHAR(100) DEFAULT '',
            status         VARCHAR(20)  DEFAULT 'online',
            battery        TINYINT      DEFAULT 100,
            signal_strength TINYINT     DEFAULT 5,
            updated_at     TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
                                        ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

        CREATE TABLE IF NOT EXISTS users (
            id            INT AUTO_INCREMENT PRIMARY KEY,
            username      VARCHAR(80)  NOT NULL UNIQUE,
            password_hash VARCHAR(255) NOT NULL,
            name          VARCHAR(100) NOT NULL DEFAULT '',
            role          ENUM('admin','officer') NOT NULL DEFAULT 'admin',
            created_at    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

        CREATE TABLE IF NOT EXISTS farmers (
            id         INT AUTO_INCREMENT PRIMARY KEY,
            farmer_id  VARCHAR(20)  NOT NULL UNIQUE,
            name       VARCHAR(100) NOT NULL,
            district   VARCHAR(100) DEFAULT '',
            phone      VARCHAR(30)  DEFAULT '',
            status     ENUM('active','inactive','pending') DEFAULT 'active',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ");

    // Seed default admin account (username: admin / password: farmit2024)
    $cnt = $pdo->query('SELECT COUNT(*) FROM users')->fetchColumn();
    if ($cnt == 0) {
        $hash = password_hash('farmit2024', PASSWORD_DEFAULT);
        $pdo->prepare('INSERT INTO users (username, password_hash, name, role) VALUES (?, ?, ?, ?)')
            ->execute(['admin', $hash, 'Administrator', 'admin']);
    }

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'DB connection failed: ' . $e->getMessage()]);
    exit;
}
