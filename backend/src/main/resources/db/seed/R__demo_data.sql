-- Demo data for local runs and the MVP demo (handoff B2). Loaded only by the `local` profile
-- (spring.flyway.locations in application-local.yml); never in tests or prod.
--
-- Accounts (all fictional, e-mail domain example.com). Every demo account uses the same fake
-- password: demo-password-2026 (stored as a {bcrypt} hash for Spring Security's delegating encoder).
--   System admin        admin@example.com
--   Organization owner  hannah.reid@example.com
--   Staff               maya.chen@example.com, daniel.brooks@example.com, marcus.osei@example.com,
--                       leila.haddad@example.com (advising), grace.lin@example.com (documents)
--   Customers           alex.morgan@example.com, sofia.martin@example.com, james.wilson@example.com,
--                       olivia.bennett@example.com, ethan.parker@example.com and 115 generated ones
--
-- Simple demo logins (second block at the end), all with the fake password 123456:
--   Customer            customer@example.com
--   Staff               staff@example.com      (Document request only)
--   Organization owner  owner@example.com
--   System admin        admin2@example.com
--
-- Appointments are generated relative to the day the seed runs: twelve weeks of history with
-- recorded service times, the current day, and the next seven days of bookings.
-- To regenerate them for a new demo day, reset the database: `make db-reset`.
--
-- Every person and appointment is made up. Only three rates come from public data sets; none of
-- their rows is copied here, and the minutes are scaled to the planned durations of our services:
--   Spread of advising times      6,637 consultations of an outpatient clinic: lognormal, standard
--                                 deviation of the logarithm 0.44 (Feng et al., 2022,
--                                 https://doi.org/10.5281/zenodo.7484205)
--   Spread of document requests   238,288 regular calls to a bank: lognormal, 0.87 ("Anonymous
--                                 Bank", SEE Lab, Technion, https://seelab.net.technion.ac.il/data/)
--   No-show share                 20 % of 110,527 medical appointments (Hoppen, 2017,
--                                 https://www.kaggle.com/datasets/joniarroba/noshowappointments)
-- The share of cancelled appointments (5 %) and of taken slots (65 % in the past, about 57 % of
-- the coming days) are assumptions.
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
    customers BIGINT[];
    history_days CONSTANT INT := 84;
    booking_days CONSTANT INT := 7;
    taken_share CONSTANT NUMERIC := 0.65;
    upcoming_taken_share CONSTANT NUMERIC := 0.85;
    cancelled_share CONSTANT NUMERIC := 0.05;
    no_show_share CONSTANT NUMERIC := 0.20;
    slot RECORD;
    is_taken BOOLEAN;
    is_cancelled BOOLEAN;
    is_no_show BOOLEAN;
    customer BIGINT;
    booked TIMESTAMPTZ;
    arrival TIMESTAMPTZ;
    service_start TIMESTAMPTZ;
    service_end TIMESTAMPTZ;
    service_minutes DOUBLE PRECISION;
    previous_end TIMESTAMPTZ;
    past_bookings INT := 0;
    advising_bookings INT := 0;
    document_bookings INT := 0;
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

    WITH inserted AS (
        INSERT INTO app_user (org_id, full_name, email, password_hash, role)
        VALUES (NULL, 'Alex Morgan', 'alex.morgan@example.com', demo_password, 'CUSTOMER'),
               (NULL, 'Sofia Martin', 'sofia.martin@example.com', demo_password, 'CUSTOMER'),
               (NULL, 'James Wilson', 'james.wilson@example.com', demo_password, 'CUSTOMER'),
               (NULL, 'Olivia Bennett', 'olivia.bennett@example.com', demo_password, 'CUSTOMER'),
               (NULL, 'Ethan Parker', 'ethan.parker@example.com', demo_password, 'CUSTOMER')
        RETURNING user_id)
    SELECT array_agg(user_id ORDER BY user_id) INTO customers FROM inserted;

    WITH inserted AS (
        INSERT INTO app_user (org_id, full_name, email, password_hash, role)
        SELECT NULL, first_name || ' ' || last_name,
               lower(first_name || '.' || last_name) || '@example.com', demo_password, 'CUSTOMER'
        FROM unnest(ARRAY['Emma', 'Lucas', 'Amara', 'Tomas', 'Nadia', 'Peter', 'Selin', 'Hugo',
                          'Irene', 'Victor', 'Paula', 'Omar', 'Greta', 'Simon', 'Lena', 'Felix',
                          'Clara', 'Nils', 'Rosa', 'Adam', 'Yara', 'Oscar', 'Judith'])
                 WITH ORDINALITY AS first_names (first_name, first_position),
             unnest(ARRAY['Walsh', 'Ferreira', 'Novak', 'Lindqvist', 'Okafor'])
                 WITH ORDINALITY AS last_names (last_name, last_position)
        -- Neighbours in the list differ in first and last name, so a day does not look like one family.
        ORDER BY (first_position + 4 * last_position) % 23, last_position
        RETURNING user_id)
    SELECT customers || array_agg(user_id ORDER BY user_id) INTO customers FROM inserted;

    INSERT INTO service (org_id, name, description, expected_duration_min, buffer_min)
    VALUES (org, 'Academic advising', 'Course planning and registration', 30, 0)
    RETURNING service_id INTO advising;
    INSERT INTO service (org_id, name, description, expected_duration_min, buffer_min)
    VALUES (org, 'Document request', 'Transcripts and enrolment letters', 15, 0)
    RETURNING service_id INTO documents;

    WITH advisors (full_name, email, title, photo_url) AS (
        VALUES ('Maya Chen', 'maya.chen@example.com', 'Academic advisor', '/staff/maya-chen.jpg'),
               ('Daniel Brooks', 'daniel.brooks@example.com', 'Senior advisor', '/staff/daniel-brooks.jpg'),
               ('Marcus Osei', 'marcus.osei@example.com', 'Academic advisor', '/staff/marcus-osei.jpg'),
               ('Leila Haddad', 'leila.haddad@example.com', 'Academic advisor', '/staff/leila-haddad.jpg'),
               ('Grace Lin', 'grace.lin@example.com', 'Records officer', '/staff/grace-lin.jpg')
    ), accounts AS (
        INSERT INTO app_user (org_id, full_name, email, password_hash, role)
        SELECT org, full_name, email, demo_password, 'STAFF' FROM advisors
        RETURNING user_id, email
    )
    INSERT INTO staff (user_id, title, photo_url, capacity)
    SELECT user_id, title, photo_url, 1 FROM accounts JOIN advisors USING (email) ORDER BY user_id;

    INSERT INTO staff_service (staff_id, service_id)
    SELECT staff_id, advising FROM staff JOIN app_user USING (user_id)
    WHERE org_id = org AND email <> 'grace.lin@example.com';
    INSERT INTO staff_service (staff_id, service_id)
    SELECT staff_id, documents FROM staff JOIN app_user USING (user_id)
    WHERE email IN ('daniel.brooks@example.com', 'grace.lin@example.com');

    INSERT INTO appointment_rule (service_id, max_advance_days, min_lead_hours, cancel_deadline_hours, max_active_per_user)
    VALUES (advising, 14, 2, 12, 2),
           (documents, 7, 1, 2, 1);

    -- Monday to Friday, 09:00-16:00 with a lunch break.
    INSERT INTO working_hours (staff_id, day_of_week, start_time, end_time, break_start, break_end)
    SELECT staff_id, weekday, TIME '09:00', TIME '16:00', TIME '12:00', TIME '13:00'
    FROM staff JOIN app_user USING (user_id), generate_series(1, 5) AS weekday
    WHERE org_id = org;

    -- One staff member's day after the other, slot by slot: a service starts when the customer is
    -- there and the previous one is finished, so long services delay the next appointments. Every
    -- slot draws its random numbers even when it stays free, so one more free slot changes nothing
    -- else. Daniel can also handle documents, but his history is advising only.
    PERFORM setseed(0.2026);
    FOR slot IN
        SELECT staff_id, own.service_id, own.log_spread, own.expected_duration_min AS planned_minutes,
               starts_at, starts_at + make_interval(mins => own.expected_duration_min) AS ends_at,
               row_number() OVER (PARTITION BY staff_id, day ORDER BY starts_at) AS slot_number,
               day - current_date AS days_ahead
        FROM staff
             JOIN app_user USING (user_id)
             JOIN LATERAL (
                 SELECT service_id, expected_duration_min,
                        CASE WHEN service_id = advising THEN 0.44 ELSE 0.87 END AS log_spread
                 FROM service
                 WHERE service_id = CASE WHEN email = 'grace.lin@example.com' THEN documents ELSE advising END
             ) AS own ON TRUE
             CROSS JOIN LATERAL (
                 SELECT current_date + days AS day
                 FROM generate_series(-history_days, booking_days) AS days
             ) AS calendar
             JOIN working_hours USING (staff_id)
             CROSS JOIN LATERAL (
                 SELECT local_start AT TIME ZONE zone AS starts_at
                 FROM generate_series(day + start_time, day + end_time - INTERVAL '1 minute',
                                      make_interval(mins => own.expected_duration_min)) AS local_start
                 WHERE local_start::time < break_start OR local_start::time >= break_end
             ) AS slots
        WHERE org_id = org AND day_of_week = extract(isodow FROM day)
        ORDER BY day, staff_id, starts_at
    LOOP
        IF slot.slot_number = 1 THEN
            previous_end := slot.starts_at;
        END IF;
        is_taken := random() < CASE WHEN slot.starts_at > now() THEN upcoming_taken_share ELSE taken_share END;
        is_cancelled := random() < cancelled_share;
        is_no_show := random() < no_show_share;
        booked := slot.starts_at - make_interval(hours => 12 + floor(random() * 150)::int);
        arrival := slot.starts_at - make_interval(mins => floor(random() * 10)::int);
        -- A lognormal time whose mean is the planned duration; four times that is the limit.
        service_minutes := LEAST(4 * slot.planned_minutes, GREATEST(1, slot.planned_minutes
                * exp(random_normal(0, slot.log_spread) - slot.log_spread ^ 2 / 2)));
        CONTINUE WHEN NOT is_taken;
        -- 37 has no common factor with the 120 customers, so nobody comes twice on one day.
        customer := customers[1 + (37 * past_bookings) % array_length(customers, 1)];
        past_bookings := past_bookings + 1;

        IF slot.starts_at > now() THEN
            -- One of three slots stays free, so every staff member can be booked on every day.
            CONTINUE WHEN (slot.slot_number + slot.staff_id + slot.days_ahead) % 3 = 0;
            -- Upcoming. Customers take turns, so nobody exceeds max_active_per_user (advising 2,
            -- documents 1), and Alex Morgan, the demo customer, has one booking and can add another.
            IF slot.service_id = advising THEN
                customer := customers[CASE WHEN advising_bookings = 0 THEN 1
                    ELSE 2 + (advising_bookings - 1) % (array_length(customers, 1) - 1) END];
                advising_bookings := advising_bookings + 1;
                CONTINUE WHEN advising_bookings > 2 * array_length(customers, 1) - 1;
            ELSE
                document_bookings := document_bookings + 1;
                CONTINUE WHEN document_bookings >= array_length(customers, 1);
                customer := customers[array_length(customers, 1) + 1 - document_bookings];
            END IF;
            -- Nobody is booked with two staff members at the same time.
            CONTINUE WHEN EXISTS (
                SELECT 1 FROM appointment
                WHERE customer_id = customer AND start_time < slot.ends_at AND end_time > slot.starts_at);
            INSERT INTO appointment (customer_id, staff_id, service_id, start_time, end_time, status, booked_at)
            VALUES (customer, slot.staff_id, slot.service_id, slot.starts_at, slot.ends_at, 'BOOKED',
                    LEAST(booked, now() - INTERVAL '1 hour'));
        ELSIF is_cancelled OR is_no_show THEN
            INSERT INTO appointment (customer_id, staff_id, service_id, start_time, end_time, status,
                                     booked_at, cancelled_at)
            VALUES (customer, slot.staff_id, slot.service_id, slot.starts_at, slot.ends_at,
                    CASE WHEN is_cancelled THEN 'CANCELLED' ELSE 'NO_SHOW' END, booked,
                    CASE WHEN is_cancelled THEN booked + (slot.starts_at - booked) / 3 END);
        ELSE
            service_start := GREATEST(slot.starts_at, previous_end);
            service_end := service_start + make_interval(secs => round(service_minutes * 60));
            -- A service that would still be running when the seed is loaded is left out.
            CONTINUE WHEN service_end > now();
            previous_end := service_end;
            INSERT INTO appointment (customer_id, staff_id, service_id, start_time, end_time, status,
                                     booked_at, checked_in_at, service_start_at, service_end_at)
            VALUES (customer, slot.staff_id, slot.service_id, slot.starts_at, slot.ends_at, 'COMPLETED',
                    booked, arrival, service_start, service_end);
        END IF;
    END LOOP;

    -- What the history teaches about each service (Eq. 3, ADR-0023), as a plain average like in V3.
    UPDATE service
    SET completed_count           = learned.completed,
        learned_duration_min      = learned.mean,
        mean_log_duration         = learned.mean_log,
        mean_squared_log_duration = learned.mean_squared_log,
        no_show_count             = learned.no_shows
    FROM (
        SELECT service_id, count(minutes) AS completed, avg(minutes) AS mean, avg(ln(minutes)) AS mean_log,
               avg(ln(minutes) ^ 2) AS mean_squared_log,
               count(*) FILTER (WHERE status = 'NO_SHOW') AS no_shows
        FROM (
            SELECT service_id, status, extract(epoch FROM service_end_at - service_start_at) / 60 AS minutes
            FROM appointment
        ) AS measured
        GROUP BY service_id
    ) AS learned
    WHERE service.service_id = learned.service_id AND service.org_id = org;

    -- Ratings for two of three completed appointments, 4 or 5 stars; the share of 5 stars differs a
    -- little per staff member, so the tie-break of the recommendation has something to compare.
    INSERT INTO feedback (appt_id, rating, comment, created_at)
    SELECT appt_id,
           4 + ((appt_id * 7) % 10 < 5 + staff_id % 5)::int,
           CASE WHEN appt_id % 4 = 0 THEN 'Clear advice, thank you.' END,
           service_end_at + INTERVAL '2 hours'
    FROM appointment
    WHERE status = 'COMPLETED' AND appt_id % 3 <> 0;
END
$$;

-- Simple demo logins, one per role, all with the fake password 123456 (listed in the header).
-- A separate block so an existing local database gets them on the next start without
-- `make db-reset`. The staff account serves only Document request, so the advising demo data
-- stays as it is. Running the block again changes nothing.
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
