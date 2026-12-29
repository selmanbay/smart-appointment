-- What the completed appointments teach about each service (SRS Eq. 3 and 4, ADR-0023), the
-- owner's settings for it, and staff pictures.

ALTER TABLE organization
    ADD COLUMN last_service_weight NUMERIC(3, 2) NOT NULL DEFAULT 0.05,
    ADD COLUMN training_services   INTEGER       NOT NULL DEFAULT 30,
    ADD CONSTRAINT ck_organization_last_service_weight CHECK (last_service_weight BETWEEN 0.01 AND 0.50),
    ADD CONSTRAINT ck_organization_training_services CHECK (training_services BETWEEN 5 AND 500);

ALTER TABLE service
    ADD COLUMN completed_count           INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN mean_log_duration         DOUBLE PRECISION,
    ADD COLUMN mean_squared_log_duration DOUBLE PRECISION,
    ADD COLUMN no_show_count             INTEGER NOT NULL DEFAULT 0,
    ADD CONSTRAINT ck_service_counts CHECK (completed_count >= 0 AND no_show_count >= 0),
    ADD CONSTRAINT ck_service_learning CHECK (
        completed_count = 0
        OR (learned_duration_min IS NOT NULL AND mean_log_duration IS NOT NULL
            AND mean_squared_log_duration IS NOT NULL));

ALTER TABLE staff ADD COLUMN photo_url VARCHAR(500);

-- Appointments completed before this version count too: their plain average, without recording
-- mistakes (LearnedService.afterService uses the same limits).
WITH measured AS (
    SELECT a.service_id,
           (EXTRACT(EPOCH FROM a.service_end_at - a.service_start_at) / 60)::double precision AS minutes
    FROM appointment a
    JOIN service s ON s.service_id = a.service_id
    WHERE a.status = 'COMPLETED'
      AND a.service_end_at - a.service_start_at
          BETWEEN INTERVAL '1 minute' AND make_interval(mins => 5 * s.expected_duration_min)
), learned AS (
    SELECT service_id, count(*) AS completed, avg(minutes) AS mean,
           avg(ln(minutes)) AS mean_log, avg(ln(minutes) ^ 2) AS mean_squared_log
    FROM measured
    GROUP BY service_id
)
UPDATE service
SET completed_count           = learned.completed,
    learned_duration_min      = learned.mean,
    mean_log_duration         = learned.mean_log,
    mean_squared_log_duration = learned.mean_squared_log
FROM learned
WHERE learned.service_id = service.service_id;

UPDATE service
SET learned_duration_min = NULL
WHERE completed_count = 0;

UPDATE service
SET no_show_count = missed.total
FROM (SELECT service_id, count(*) AS total FROM appointment WHERE status = 'NO_SHOW' GROUP BY service_id) AS missed
WHERE missed.service_id = service.service_id;
