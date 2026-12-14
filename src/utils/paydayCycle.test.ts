import test from 'node:test';
import assert from 'node:assert/strict';
import { computePaydayWindow } from './paydayCycle';
import { convertCurrency, getCountryTheme } from '../config/countryThemes';

test('computePaydayWindow computes 1st, 15th, 25th, and last-day cycles cleanly', () => {
  const w1 = computePaydayWindow('2026-12', 1);
  assert.equal(w1.startIso, '2026-12-01');
  assert.equal(w1.endIso, '2026-12-31');

  const w25 = computePaydayWindow('2026-12', 25);
  assert.equal(w25.startIso, '2026-11-25');
  assert.equal(w25.endIso, '2026-12-24');

  const w15 = computePaydayWindow('2026-01', 15);
  assert.equal(w15.startIso, '2025-12-15');
  assert.equal(w15.endIso, '2026-01-14');
});

test('countryThemes converts multi-currency accounts and exposes all 4 cultural themes', () => {
  assert.equal(getCountryTheme('ZA').symbol, 'R');
  assert.equal(getCountryTheme('US').symbol, '$');
  assert.equal(getCountryTheme('GB').symbol, '£');
  assert.equal(getCountryTheme('EU').symbol, '€');

  assert.equal(convertCurrency(100, 'ZAR', 'ZAR'), 100);
  assert.equal(convertCurrency(100, 'USD', 'ZAR'), 1820);
  assert.ok(convertCurrency(1820, 'ZAR', 'USD') === 100);
});
