-- Fictional customers for the k6 load tests (local database only, never a migration).
-- Each virtual user signs in as its own customer, so the per-customer limit on active
-- appointments (appointment_rule.max_active_per_user) does not throttle the test.
-- They share the demo accounts' password hash. Running the script twice adds nobody.
-- Remove them with `make db-reset`.
INSERT INTO app_user (org_id, full_name, email, password_hash, role)
SELECT NULL,
       'Load Customer ' || lpad(n::text, 3, '0'),
       'load-customer-' || lpad(n::text, 3, '0') || '@example.com',
       demo.password_hash,
       'CUSTOMER'
FROM generate_series(1, 500) AS n
CROSS JOIN (SELECT password_hash FROM app_user WHERE email = 'alex.morgan@example.com') AS demo
ON CONFLICT (email) DO NOTHING;
