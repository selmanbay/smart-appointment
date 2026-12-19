// Shared setup for the k6 scenarios: configuration, sign-in and finding bookable slots.
import http from 'k6/http';
import exec from 'k6/execution';
import { Rate } from 'k6/metrics';

export const API_URL = __ENV.API_URL || 'http://localhost:8080/api/v1';
export const ORGANIZATION_ID = __ENV.ORGANIZATION_ID || '1';
export const SERVICE_ID = __ENV.SERVICE_ID || '1';
const LOAD_CUSTOMER_COUNT = 500;
const SIGN_IN_BATCH_SIZE = 20;
const FIRST_BOOKING_DAY = 2;
const LAST_BOOKING_DAY = 13;

// Conflicts and rule violations are correct answers under load, not failures (P2 error rate).
export const EXPECTED_STATUSES = http.expectedStatuses(200, 201, 409, 422);

// P2 error rate: server errors, time-outs and malformed requests, never a refused slot.
const unexpectedResponses = new Rate('unexpected_responses');

export function measured(response) {
  unexpectedResponses.add(response.status === 0 || response.status === 400 || response.status >= 500);
  return response;
}

export function jsonHeaders(token, kind) {
  return {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    tags: { kind },
    responseCallback: EXPECTED_STATUSES,
  };
}

function requirePassword() {
  if (!__ENV.DEMO_PASSWORD) {
    exec.test.abort('Set DEMO_PASSWORD to the demo accounts password (see the demo seed header).');
  }
  return __ENV.DEMO_PASSWORD;
}

function customerEmail(number) {
  return `load-customer-${String(number).padStart(3, '0')}@example.com`;
}

/** Signs in the first `count` load customers (seed-load-users.sql); returns their tokens. */
export function signInCustomers(count) {
  const password = requirePassword();
  const tokens = [];
  for (let first = 1; first <= Math.min(count, LOAD_CUSTOMER_COUNT); first += SIGN_IN_BATCH_SIZE) {
    const requests = [];
    for (let number = first; number < first + SIGN_IN_BATCH_SIZE && number <= count; number++) {
      requests.push([
        'POST',
        `${API_URL}/auth/login`,
        JSON.stringify({ email: customerEmail(number), password }),
        { headers: { 'Content-Type': 'application/json' }, tags: { kind: 'setup' } },
      ]);
    }
    for (const response of http.batch(requests)) {
      if (response.status !== 200) {
        exec.test.abort(`Sign-in failed (${response.status}); run seed-load-users.sql first.`);
      }
      tokens.push(response.json('accessToken'));
    }
  }
  return tokens;
}

/** Working days from FIRST_BOOKING_DAY to LAST_BOOKING_DAY ahead, as ISO dates. */
export function bookingDates() {
  const dates = [];
  for (let offset = FIRST_BOOKING_DAY; offset <= LAST_BOOKING_DAY; offset++) {
    const day = new Date(Date.now() + offset * 24 * 3600 * 1000);
    const weekday = day.getUTCDay();
    if (weekday !== 0 && weekday !== 6) {
      dates.push(day.toISOString().slice(0, 10));
    }
  }
  return dates;
}

/** Staff members who provide the service, from the recommendation list of one day. */
export function staffIds(token, date) {
  const response = http.get(
    `${API_URL}/services/${SERVICE_ID}/staff-recommendations?date=${date}`,
    jsonHeaders(token, 'setup'),
  );
  return response.json().map((staff) => staff.staffId);
}

export function freeSlots(token, staffId, date, kind) {
  const url = `${API_URL}/staff/${staffId}/slots?serviceId=${SERVICE_ID}&date=${date}`;
  const response = measured(http.get(url, jsonHeaders(token, kind)));
  return response.status === 200 ? response.json() : [];
}

export function pick(values) {
  return values[Math.floor(Math.random() * values.length)];
}

/** Cancels the customers' upcoming BOOKED appointments that `isTarget` selects, so reruns find free slots. */
export function cancelBooked(tokens, isTarget) {
  for (const token of tokens) {
    const response = http.get(`${API_URL}/me/appointments?scope=UPCOMING&size=50`, jsonHeaders(token, 'setup'));
    for (const appointment of response.json('content')) {
      if (appointment.status === 'BOOKED' && isTarget(appointment)) {
        http.post(`${API_URL}/appointments/${appointment.appointmentId}/cancel`, null, jsonHeaders(token, 'setup'));
      }
    }
  }
}
