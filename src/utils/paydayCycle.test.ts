import test from 'node:test';
import assert from 'node:assert/strict';
import { computePaydayWindow } from './paydayCycle';
import { convertCurrency, getCurrencyOption, WORLD_CURRENCIES } from '../config/countryThemes';

test('computePaydayWindow computes 1st, 15th, 20th, 25th, and last-day cycles cleanly', () => {
  const w1 = computePaydayWindow('2026-12', 1);
  assert.equal(w1.startIso, '2026-12-01');
  assert.equal(w1.endIso, '2026-12-31');

  const w20 = computePaydayWindow('2026-12', 20);
  assert.equal(w20.startIso, '2026-11-20');
  assert.equal(w20.endIso, '2026-12-19');

  const w25 = computePaydayWindow('2026-12', 25);
  assert.equal(w25.startIso, '2026-11-25');
  assert.equal(w25.endIso, '2026-12-24');

  const w15 = computePaydayWindow('2026-01', 15);
  assert.equal(w15.startIso, '2025-12-15');
  assert.equal(w15.endIso, '2026-01-14');
});

test('world currencies catalog exposes 60+ currencies and converts multi-currency accounts', () => {
  assert.ok(WORLD_CURRENCIES.length >= 60);
  assert.equal(getCurrencyOption('ZAR').symbol, 'R');
  assert.equal(getCurrencyOption('USD').symbol, '$');
  assert.equal(getCurrencyOption('GBP').symbol, '£');
  assert.equal(getCurrencyOption('EUR').symbol, '€');
  assert.equal(getCurrencyOption('JPY').symbol, '¥');
  assert.equal(getCurrencyOption('NGN').symbol, '₦');
  assert.equal(getCurrencyOption('INR').symbol, '₹');

  assert.equal(convertCurrency(100, 'ZAR', 'ZAR'), 100);
  assert.equal(convertCurrency(100, 'USD', 'ZAR'), 1820);
  assert.equal(convertCurrency(1820, 'ZAR', 'USD'), 100);
});
