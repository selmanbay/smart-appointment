import { expect, test } from 'vitest';
import { formatWait } from './formatWait';

test('words every wait the same way', () => {
  expect([0, 6, null].map(formatWait)).toEqual(['No wait', '6 min', 'No estimate']);
});
