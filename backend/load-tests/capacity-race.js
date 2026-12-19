// SRS P2: staff capacity is never exceeded when many customers book the same slot at once.
// Every round, all virtual users send a booking for the same staff member and start at the
// same instant; exactly `capacity` of them may win. The winners are cancelled in teardown.
import http from 'k6/http';
import { sleep } from 'k6';
import { Counter } from 'k6/metrics';
import exec from 'k6/execution';
import { API_URL, SERVICE_ID, bookingDates, cancelBooked, freeSlots, jsonHeaders, signInCustomers, staffIds } from './lib.js';

const USERS = Number(__ENV.USERS || 100);
const ROUNDS = Number(__ENV.ROUNDS || 5);
const CAPACITY = Number(__ENV.CAPACITY || 1);
const ROUND_GAP_MS = 4000;
const START_DELAY_MS = 5000;

const bookingsWon = new Counter('race_bookings_won');
const bookingsRefused = new Counter('race_bookings_refused');
const unexpectedAnswers = new Counter('race_unexpected_answers');

export const options = {
  setupTimeout: '3m',
  scenarios: {
    race: { executor: 'per-vu-iterations', vus: USERS, iterations: ROUNDS, maxDuration: '2m' },
  },
  thresholds: {
    race_bookings_won: [`count==${ROUNDS * CAPACITY}`],
    race_unexpected_answers: ['count==0'],
  },
};

function raceSlots(token) {
  const dates = bookingDates().reverse();
  for (const date of dates) {
    for (const staffId of staffIds(token, date)) {
      const slots = freeSlots(token, staffId, date, 'setup').filter((slot) => slot.remainingCapacity === CAPACITY);
      if (slots.length >= ROUNDS) {
        return slots.slice(0, ROUNDS).map((slot) => ({ staffId, start: slot.start }));
      }
    }
  }
  return exec.test.abort('No staff member has enough fully free slots for the race.');
}

export function setup() {
  const tokens = signInCustomers(USERS);
  return { tokens, slots: raceSlots(tokens[0]), startAt: Date.now() + START_DELAY_MS };
}

export default function (context) {
  const round = exec.vu.iterationInScenario;
  const token = context.tokens[(__VU - 1) % context.tokens.length];
  const waitMs = context.startAt + round * ROUND_GAP_MS - Date.now();
  if (waitMs > 0) {
    sleep(waitMs / 1000);
  }
  const body = JSON.stringify({ serviceId: Number(SERVICE_ID), ...context.slots[round] });
  const response = http.post(`${API_URL}/appointments`, body, jsonHeaders(token, 'race'));
  if (response.status === 201) {
    bookingsWon.add(1);
  } else if (response.status === 409) {
    bookingsRefused.add(1);
  } else {
    unexpectedAnswers.add(1);
  }
}

export function teardown(context) {
  const starts = new Set(context.slots.map((slot) => Date.parse(slot.start)));
  cancelBooked(context.tokens, (appointment) => starts.has(Date.parse(appointment.start)));
}
