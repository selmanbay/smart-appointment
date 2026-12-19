// SRS P1 and P2: 500 concurrent customers browse and book at about 50 requests per second.
// Each virtual user is one customer: one request, then a think time. By Little's law
// (N = X * (R + Z)), 500 users with a mean think time of 9 s produce about 55 requests/s.
import http from 'k6/http';
import { check, sleep } from 'k6';
import exec from 'k6/execution';
import {
  API_URL,
  ORGANIZATION_ID,
  SERVICE_ID,
  bookingDates,
  cancelBooked,
  freeSlots,
  jsonHeaders,
  measured,
  pick,
  signInCustomers,
  staffIds,
} from './lib.js';

const USERS = Number(__ENV.USERS || 500);
const RAMP_SECONDS = 60;
const HOLD_SECONDS = Number(__ENV.HOLD_SECONDS || 180);
const REQUIRED_REQUESTS_PER_SECOND = 50;
const BOOKING_SHARE = 0.05;
const THINK_MIN_SECONDS = 7;
const THINK_SPREAD_SECONDS = 4;

export const options = {
  setupTimeout: '5m',
  scenarios: {
    customers: {
      executor: 'ramping-vus',
      stages: [
        { duration: `${RAMP_SECONDS}s`, target: USERS },
        { duration: `${HOLD_SECONDS}s`, target: USERS },
        { duration: '20s', target: 0 },
      ],
      gracefulRampDown: '30s',
    },
  },
  thresholds: {
    // P1 is judged while all users are active; the ramp includes the JVM warming up.
    'http_req_duration{kind:read,phase:steady}': ['p(95)<500'],
    'http_req_duration{kind:write,phase:steady}': ['p(95)<1000'],
    'http_req_duration{kind:read,phase:ramp}': ['p(95)>=0'],
    'http_req_duration{kind:write,phase:ramp}': ['p(95)>=0'],
    unexpected_responses: ['rate<0.01'],
    // P2 throughput, counted only while all users are active.
    'http_reqs{phase:steady}': [`count>=${REQUIRED_REQUESTS_PER_SECOND * HOLD_SECONDS}`],
    'http_reqs{kind:read}': ['count>0'],
    'http_reqs{kind:write}': ['count>0'],
  },
};

export function setup() {
  const tokens = signInCustomers(USERS);
  const dates = bookingDates();
  const steadyFrom = Date.now() + RAMP_SECONDS * 1000;
  return {
    tokens,
    dates,
    staff: staffIds(tokens[0], dates[0]),
    steadyFrom,
    steadyUntil: steadyFrom + HOLD_SECONDS * 1000,
  };
}

// Per virtual user: the appointment it holds and whether it was rescheduled already.
let held = null;

function read(token, context) {
  const date = pick(context.dates);
  const choice = Math.random();
  if (choice < 0.25) {
    measured(http.get(`${API_URL}/organizations/${ORGANIZATION_ID}/services`, { tags: { kind: 'read' } }));
  } else if (choice < 0.5) {
    measured(http.get(`${API_URL}/services/${SERVICE_ID}/staff-recommendations?date=${date}`, jsonHeaders(token, 'read')));
  } else if (choice < 0.75) {
    measured(http.get(`${API_URL}/me/appointments`, jsonHeaders(token, 'read')));
  } else {
    freeSlots(token, pick(context.staff), date, 'read');
  }
}

function slotRequest(context, token) {
  const staffId = pick(context.staff);
  const slots = freeSlots(token, staffId, pick(context.dates), 'read');
  return slots.length === 0 ? null : { staffId, start: pick(slots).start };
}

function book(token, context) {
  const slot = slotRequest(context, token);
  if (slot === null) {
    return;
  }
  const response = measured(
    http.post(`${API_URL}/appointments`, JSON.stringify({ serviceId: Number(SERVICE_ID), ...slot }), jsonHeaders(token, 'write')),
  );
  check(response, { 'booking answered 201 or 409': (r) => r.status === 201 || r.status === 409 });
  if (response.status === 201) {
    held = { appointmentId: response.json('appointmentId'), isRescheduled: false };
  }
}

function changeHeld(token, context) {
  if (!held.isRescheduled) {
    const slot = slotRequest(context, token);
    if (slot !== null) {
      const url = `${API_URL}/appointments/${held.appointmentId}/reschedule`;
      measured(http.post(url, JSON.stringify(slot), jsonHeaders(token, 'write')));
    }
    held.isRescheduled = true;
    return;
  }
  const response = measured(http.post(`${API_URL}/appointments/${held.appointmentId}/cancel`, null, jsonHeaders(token, 'write')));
  check(response, { 'cancel answered 200': (r) => r.status === 200 });
  held = null;
}

export default function (context) {
  const token = context.tokens[(__VU - 1) % context.tokens.length];
  const now = Date.now();
  exec.vu.metrics.tags.phase = now >= context.steadyFrom && now < context.steadyUntil ? 'steady' : 'ramp';
  if (held !== null) {
    changeHeld(token, context);
  } else if (Math.random() < BOOKING_SHARE) {
    book(token, context);
  } else {
    read(token, context);
  }
  sleep(THINK_MIN_SECONDS + Math.random() * THINK_SPREAD_SECONDS);
}

// Appointments still held when the users stop would fill the slots of the next run.
export function teardown(context) {
  cancelBooked(context.tokens, () => true);
}
