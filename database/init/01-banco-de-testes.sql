-- Cria o banco usado pelos testes automatizados (npm test).
CREATE DATABASE IF NOT EXISTS monitor_de_sites_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
GRANT ALL PRIVILEGES ON monitor_de_sites_test.* TO 'monitor'@'%';
