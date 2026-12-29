-- Demo data for local runs and the MVP demo (handoff B2). Loaded only by the `local` profile
-- (spring.flyway.locations in application-local.yml); never in tests or prod.
--
-- Accounts (all fictional, e-mail domain example.com). Every demo account uses the same fake
-- password: demo-password-2026 (stored as a {bcrypt} hash for Spring Security's delegating encoder).
--   System admin        admin@example.com
--   Organization owner  hannah.reid@example.com
--   Staff               maya.chen@example.com, daniel.brooks@example.com
--   Customers           alex.morgan@example.com, sofia.martin@example.com, james.wilson@example.com,
--                       olivia.bennett@example.com, ethan.parker@example.com
--
-- Simple demo logins (second block at the end), all with the fake password 123456:
--   Customer            customer@example.com
--   Staff               staff@example.com      (Document request only)
--   Organization owner  owner@example.com
--   System admin        admin2@example.com
--
-- Appointments are generated relative to the day the seed runs: two weeks of history with
-- recorded service times (so Eq. 3 and Eq. 4 have data) and the next working week of bookings.
-- To regenerate them for a new demo day, reset the database: `make db-reset`.
--
-- The organization's time zone is Asia/Nicosia because the demo runs in Northern Cyprus and the
-- web client shows times in the device's zone (open question in docs/features/platform.md).
--
-- Repeatable migration: Flyway re-runs it when this file changes, and the guard below makes it a
-- no-op when the demo organization already exists.

DO $$
DECLARE
    demo_password CONSTANT VARCHAR := '{bcrypt}$2a$10$odiChae1pJ4SbbV6c6CMTOIi3oi8y6AOYql6dUsj3GojeMPPrTWqa';
    zone CONSTANT VARCHAR := 'Asia/Nicosia';
    org BIGINT;
    advising BIGINT;
    documents BIGINT;
    maya_user BIGINT;
    daniel_user BIGINT;
    maya BIGINT;
    daniel BIGINT;
    customers BIGINT[];
BEGIN
    IF EXISTS (SELECT 1 FROM organization WHERE name = 'Northbridge University · Student Services') THEN
        RETURN;
    END IF;

    INSERT INTO organization (name, address, timezone, logo, terminology)
    VALUES ('Northbridge University · Student Services', 'Student Centre, Floor 2', zone,
            '/organizations/northbridge.svg',
            '{"customer": "student", "staff": "advisor"}'::jsonb)
    RETURNING org_id INTO org;

    INSERT INTO app_user (org_id, full_name, email, password_hash, role)
    VALUES (NULL, 'System Admin', 'admin@example.com', demo_password, 'SYSTEM_ADMIN'),
           (org, 'Hannah Reid', 'hannah.reid@example.com', demo_password, 'ORGANIZATION_OWNER');

    INSERT INTO app_user (org_id, full_name, email, password_hash, role)
    VALUES (org, 'Maya Chen', 'maya.chen@example.com', demo_password, 'STAFF')
    RETURNING user_id INTO maya_user;
    INSERT INTO app_user (org_id, full_name, email, password_hash, role)
    VALUES (org, 'Daniel Brooks', 'daniel.brooks@example.com', demo_password, 'STAFF')
    RETURNING user_id INTO daniel_user;

    WITH inserted AS (
        INSERT INTO app_user (org_id, full_name, email, password_hash, role)
        VALUES (NULL, 'Alex Morgan', 'alex.morgan@example.com', demo_password, 'CUSTOMER'),
               (NULL, 'Sofia Martin', 'sofia.martin@example.com', demo_password, 'CUSTOMER'),
               (NULL, 'James Wilson', 'james.wilson@example.com', demo_password, 'CUSTOMER'),
               (NULL, 'Olivia Bennett', 'olivia.bennett@example.com', demo_password, 'CUSTOMER'),
               (NULL, 'Ethan Parker', 'ethan.parker@example.com', demo_password, 'CUSTOMER')
        RETURNING user_id)
    SELECT array_agg(user_id ORDER BY user_id) INTO customers FROM inserted;

    INSERT INTO staff (user_id, title, photo_url, capacity)
    VALUES (maya_user, 'Academic advisor', '/staff/maya-chen.jpg', 1)
    RETURNING staff_id INTO maya;
    INSERT INTO staff (user_id, title, photo_url, capacity)
    VALUES (daniel_user, 'Senior advisor', '/staff/daniel-brooks.jpg', 1)
    RETURNING staff_id INTO daniel;

    INSERT INTO service (org_id, name, description, expected_duration_min, buffer_min)
    VALUES (org, 'Academic advising', 'Course planning and registration', 30, 0)
    RETURNING service_id INTO advising;
    INSERT INTO service (org_id, name, description, expected_duration_min, buffer_min)
    VALUES (org, 'Document request', 'Transcripts and enrolment letters', 15, 0)
    RETURNING service_id INTO documents;

    INSERT INTO staff_service (staff_id, service_id)
    VALUES (maya, advising), (daniel, advising), (daniel, documents);

    INSERT INTO appointment_rule (service_id, max_advance_days, min_lead_hours, cancel_deadline_hours, max_active_per_user)
    VALUES (advising, 14, 2, 12, 2),
           (documents, 7, 1, 2, 1);

    -- Monday to Friday, 09:00-16:00 with a lunch break.
    INSERT INTO working_hours (staff_id, day_of_week, start_time, end_time, break_start, break_end)
    SELECT staff_member, weekday, TIME '09:00', TIME '16:00', TIME '12:00', TIME '13:00'
    FROM unnest(ARRAY[maya, daniel]) AS staff_member, generate_series(1, 5) AS weekday;

    -- History: the last 10 working days, five morning advising slots per staff member.
    -- Durations vary between 26 and 38 minutes and some services start late, so the learned
    -- duration (Eq. 3) and waiting estimates (Eq. 4) are not trivial. Every 11th slot is a
    -- no-show and every 13th was cancelled, for the analytics figures.
    INSERT INTO appointment (customer_id, staff_id, service_id, start_time, end_time, status,
                             booked_at, cancelled_at, checked_in_at, service_start_at, service_end_at)
    SELECT customers[1 + (slot.n % array_length(customers, 1))::int],
           slot.staff_member,
           advising,
           slot.starts_at,
           slot.starts_at + INTERVAL '30 minutes',
           CASE WHEN slot.n % 11 = 0 THEN 'NO_SHOW' WHEN slot.n % 13 = 0 THEN 'CANCELLED' ELSE 'COMPLETED' END,
           slot.starts_at - INTERVAL '3 days',
           CASE WHEN slot.n % 13 = 0 AND slot.n % 11 <> 0 THEN slot.starts_at - INTERVAL '1 day' END,
           CASE WHEN slot.n % 11 <> 0 AND slot.n % 13 <> 0 THEN slot.starts_at - INTERVAL '4 minutes' END,
           CASE WHEN slot.n % 11 <> 0 AND slot.n % 13 <> 0
                THEN slot.starts_at + make_interval(mins => ((slot.n * 7) % 9)::int) END,
           CASE WHEN slot.n % 11 <> 0 AND slot.n % 13 <> 0
                THEN slot.starts_at + make_interval(mins => ((slot.n * 7) % 9 + 26 + (slot.n * 5) % 13)::int) END
    FROM (
        SELECT row_number() OVER (ORDER BY day, slot_time, staff_member) AS n,
               staff_member,
               ((day + slot_time) AT TIME ZONE zone) AS starts_at
        FROM generate_series(1, 14) AS days_ago,
             LATERAL (SELECT current_date - days_ago AS day) AS calendar,
             unnest(ARRAY[TIME '09:00', TIME '09:30', TIME '10:00', TIME '10:30', TIME '11:00']) AS slot_time,
             unnest(ARRAY[maya, daniel]) AS staff_member
        WHERE extract(isodow FROM day) BETWEEN 1 AND 5
    ) AS slot;

    -- What the history teaches about advising (Eq. 3, ADR-0023). Document request has no history, so
    -- it shows how a service looks before its estimates open.
    UPDATE service
    SET completed_count           = learned.completed,
        learned_duration_min      = learned.mean,
        mean_log_duration         = learned.mean_log,
        mean_squared_log_duration = learned.mean_squared_log,
        no_show_count             = learned.no_shows
    FROM (
        SELECT count(minutes) AS completed, avg(minutes) AS mean, avg(ln(minutes)) AS mean_log,
               avg(ln(minutes) ^ 2) AS mean_squared_log,
               count(*) FILTER (WHERE status = 'NO_SHOW') AS no_shows
        FROM (
            SELECT status, extract(epoch FROM service_end_at - service_start_at) / 60 AS minutes
            FROM appointment
            WHERE service_id = advising
        ) AS measured
    ) AS learned
    WHERE service.service_id = advising;

    -- Ratings for most completed appointments: Maya averages about 4.7, Daniel about 4.8.
    INSERT INTO feedback (appt_id, rating, comment, created_at)
    SELECT appt_id,
           CASE WHEN staff_id = maya THEN 4 + ((appt_id % 10) > 2)::int ELSE 4 + ((appt_id % 10) > 1)::int END,
           CASE WHEN appt_id % 4 = 0 THEN 'Clear advice, thank you.' END,
           service_end_at + INTERVAL '2 hours'
    FROM appointment
    WHERE status = 'COMPLETED' AND appt_id % 3 <> 0;

    -- Upcoming: every third free morning or afternoon slot over the next working week. Alex Morgan
    -- (the demo customer) gets one booking and every other customer two, so nobody exceeds the
    -- advising rule's max_active_per_user (2) and Alex can still book during the demo.
    INSERT INTO appointment (customer_id, staff_id, service_id, start_time, end_time, status, booked_at)
    SELECT CASE WHEN slot.k = 1 THEN customers[1]
                ELSE customers[2 + ((slot.k - 2) % (array_length(customers, 1) - 1))::int] END,
           slot.staff_member,
           advising,
           slot.starts_at,
           slot.starts_at + INTERVAL '30 minutes',
           'BOOKED',
           now() - INTERVAL '1 day'
    FROM (
        SELECT row_number() OVER (ORDER BY candidate.n) AS k,
               candidate.staff_member,
               candidate.starts_at
        FROM (
            SELECT row_number() OVER (ORDER BY day, slot_time, staff_member) AS n,
                   staff_member,
                   ((day + slot_time) AT TIME ZONE zone) AS starts_at
            FROM generate_series(1, 7) AS days_ahead,
                 LATERAL (SELECT current_date + days_ahead AS day) AS calendar,
                 unnest(ARRAY[TIME '09:30', TIME '10:30', TIME '14:00']) AS slot_time,
                 unnest(ARRAY[maya, daniel]) AS staff_member
            WHERE extract(isodow FROM day) BETWEEN 1 AND 5
        ) AS candidate
        WHERE candidate.n % 3 = 1
    ) AS slot
    WHERE slot.k <= 2 * array_length(customers, 1) - 1;
END
$$;

-- Simple demo logins, one per role, all with the fake password 123456 (listed in the header).
-- A separate block so an existing local database gets them on the next start without
-- `make db-reset`. The staff account serves only Document request, so the advising demo data
-- (Maya and Daniel) stays as it is. Running the block again changes nothing.
DO $$
DECLARE
    simple_password CONSTANT VARCHAR := '{bcrypt}$2a$10$POl8xmfdDb6JjXMWTKn7hu8nataxqVRhQhSlC65eMXnWvNT38xSne';
    org BIGINT;
    documents BIGINT;
    staff_user BIGINT;
    front_desk BIGINT;
BEGIN
    SELECT org_id INTO org FROM organization WHERE name = 'Northbridge University · Student Services';
    IF org IS NULL THEN
        RETURN;
    END IF;

    INSERT INTO app_user (org_id, full_name, email, password_hash, role)
    VALUES (NULL, 'Demo Customer', 'customer@example.com', simple_password, 'CUSTOMER'),
           (org, 'Demo Owner', 'owner@example.com', simple_password, 'ORGANIZATION_OWNER'),
           (NULL, 'Demo Admin', 'admin2@example.com', simple_password, 'SYSTEM_ADMIN')
    ON CONFLICT (email) DO NOTHING;

    IF EXISTS (SELECT 1 FROM app_user WHERE email = 'staff@example.com') THEN
        RETURN;
    END IF;
    SELECT service_id INTO documents FROM service WHERE org_id = org AND name = 'Document request';

    INSERT INTO app_user (org_id, full_name, email, password_hash, role)
    VALUES (org, 'Demo Staff', 'staff@example.com', simple_password, 'STAFF')
    RETURNING user_id INTO staff_user;
    INSERT INTO staff (user_id, title, capacity) VALUES (staff_user, 'Front desk', 1)
    RETURNING staff_id INTO front_desk;
    INSERT INTO staff_service (staff_id, service_id) VALUES (front_desk, documents);

    -- Monday to Friday, 09:00-16:00 with a lunch break, like the other staff members.
    INSERT INTO working_hours (staff_id, day_of_week, start_time, end_time, break_start, break_end)
    SELECT front_desk, weekday, TIME '09:00', TIME '16:00', TIME '12:00', TIME '13:00'
    FROM generate_series(1, 5) AS weekday;
END
$$;
