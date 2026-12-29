import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getLanguageOption,
  isSupportedLanguage,
  LANGUAGE_OPTIONS,
  TRANSLATIONS,
} from './i18n';

test('i18n catalog supports 8 SA & world languages with 100% non-empty key parity', () => {
  assert.equal(LANGUAGE_OPTIONS.length, 8);
  assert.equal(isSupportedLanguage('en'), true);
  assert.equal(isSupportedLanguage('af'), true);
  assert.equal(isSupportedLanguage('zu'), true);
  assert.equal(isSupportedLanguage('xh'), true);
  assert.equal(isSupportedLanguage('invalid'), false);

  const enKeys = Object.keys(TRANSLATIONS.en).sort();
  assert.ok(enKeys.length >= 45);

  for (const opt of LANGUAGE_OPTIONS) {
    const resolved = getLanguageOption(opt.code);
    assert.equal(resolved.code, opt.code);
    const dict = TRANSLATIONS[opt.code];
    assert.deepEqual(Object.keys(dict).sort(), enKeys);
    for (const [key, val] of Object.entries(dict)) {
      assert.ok(
        typeof val === 'string' && val.trim().length > 0,
        `Empty translation for ${opt.code}.${key}`
      );
    }
  }
});
