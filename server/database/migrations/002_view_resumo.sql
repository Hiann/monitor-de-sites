-- Resumo de disponibilidade por site nas últimas 24 horas e 7 dias
CREATE OR REPLACE VIEW vw_sites_resumo AS
SELECT
  s.id AS site_id,
  ROUND(100 * AVG(CASE WHEN c.checked_at >= UTC_TIMESTAMP(3) - INTERVAL 1 DAY THEN c.ok END), 2) AS uptime_24h,
  ROUND(100 * AVG(c.ok), 2) AS uptime_7d,
  ROUND(AVG(CASE WHEN c.checked_at >= UTC_TIMESTAMP(3) - INTERVAL 1 DAY THEN c.response_ms END)) AS media_resposta_24h,
  (SELECT COUNT(*) FROM incidents i
    WHERE i.site_id = s.id AND i.started_at >= UTC_TIMESTAMP(3) - INTERVAL 7 DAY) AS incidentes_7d
FROM sites s
LEFT JOIN checks c
  ON c.site_id = s.id AND c.checked_at >= UTC_TIMESTAMP(3) - INTERVAL 7 DAY
GROUP BY s.id;
