-- GameID Market Database Init
CREATE DATABASE IF NOT EXISTS gameid_market CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE gameid_market;

-- Users table (JPA จะสร้างอัตโนมัติ แต่ init admin ไว้ที่นี่)
-- password: admin1234 (BCrypt)
INSERT IGNORE INTO users (username, email, password, role, balance, created_at, is_active)
VALUES ('admin', 'admin@gameid.market',
        '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE.cFNfJCBFBQlCJu',
        'ADMIN', 0.00, NOW(), true);