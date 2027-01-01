import { expect, it } from 'vitest';
import { isOrderingOpen } from '../src';

it.each([
  ['2027-02-05T15:59:59Z', true], // 11:59 pm in Malaysia
  ['2027-02-05T16:00:00Z', false], // midnight in Malaysia
])('uses Malaysia time: at %s ordering is open: %s', (now, isOpen) =>
  expect(isOrderingOpen('2027-02-05', new Date(now))).toBe(isOpen),
);
