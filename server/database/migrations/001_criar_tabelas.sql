-- Sites cadastrados para monitoramento
CREATE TABLE sites (
  id                   INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  name                 VARCHAR(80)      NOT NULL,
  url                  VARCHAR(2048)    NOT NULL,
  url_hash             CHAR(64)         AS (SHA2(url, 256)) STORED,
  interval_seconds     INT UNSIGNED     NOT NULL DEFAULT 60,
  status               ENUM('up', 'down', 'unknown') NOT NULL DEFAULT 'unknown',
  consecutive_failures INT UNSIGNED     NOT NULL DEFAULT 0,
  last_checked_at      DATETIME(3)      NULL,
  last_response_ms     INT UNSIGNED     NULL,
  last_status_code     SMALLINT UNSIGNED NULL,
  last_error           VARCHAR(255)     NULL,
  paused               TINYINT(1)       NOT NULL DEFAULT 0,
  created_at           DATETIME(3)      NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at           DATETIME(3)      NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_sites_url (url_hash),
  KEY idx_sites_agenda (paused, last_checked_at),
  CONSTRAINT chk_sites_intervalo CHECK (interval_seconds BETWEEN 30 AND 86400)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Cada verificação feita em um site
CREATE TABLE checks (
  id           BIGINT UNSIGNED  NOT NULL AUTO_INCREMENT,
  site_id      INT UNSIGNED     NOT NULL,
  checked_at   DATETIME(3)      NOT NULL,
  ok           TINYINT(1)       NOT NULL,
  status_code  SMALLINT UNSIGNED NULL,
  response_ms  INT UNSIGNED     NULL,
  error        VARCHAR(255)     NULL,
  PRIMARY KEY (id),
  KEY idx_checks_site_data (site_id, checked_at),
  KEY idx_checks_data (checked_at),
  CONSTRAINT fk_checks_site FOREIGN KEY (site_id) REFERENCES sites (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Períodos em que um site ficou fora do ar
CREATE TABLE incidents (
  id          INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  site_id     INT UNSIGNED  NOT NULL,
  started_at  DATETIME(3)   NOT NULL,
  ended_at    DATETIME(3)   NULL,
  reason      VARCHAR(255)  NOT NULL,
  PRIMARY KEY (id),
  KEY idx_incidents_site_inicio (site_id, started_at),
  KEY idx_incidents_abertos (site_id, ended_at),
  CONSTRAINT fk_incidents_site FOREIGN KEY (site_id) REFERENCES sites (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Alertas enviados (e-mail, Telegram), para auditoria
CREATE TABLE alerts (
  id          INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  site_id     INT UNSIGNED  NOT NULL,
  incident_id INT UNSIGNED  NULL,
  kind        ENUM('down', 'up') NOT NULL,
  channel     ENUM('log', 'email', 'telegram') NOT NULL,
  success     TINYINT(1)    NOT NULL,
  detail      VARCHAR(255)  NULL,
  sent_at     DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_alerts_site (site_id, sent_at),
  CONSTRAINT fk_alerts_site FOREIGN KEY (site_id) REFERENCES sites (id) ON DELETE CASCADE,
  CONSTRAINT fk_alerts_incident FOREIGN KEY (incident_id) REFERENCES incidents (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
