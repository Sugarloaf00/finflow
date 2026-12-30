import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_EXPENSE_CATEGORIES } from './finance';
import {
  formatLocalizedMonth,
  getLanguageOption,
  isSupportedLanguage,
  LANGUAGE_OPTIONS,
  translateAccountKind,
  translateCategory,
  translatePhrase,
  TRANSLATIONS,
  type AppLanguageCode,
} from './i18n';
import {
  ACCOUNT_KIND_TRANSLATIONS,
  CATEGORY_TRANSLATIONS,
  MONTH_SHORT_BY_LANG,
  PHRASE_CATALOG,
} from './i18nPhrases';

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

test('i18n translates all 16 expense categories, account kinds, 12 months, and UI phrases across all 8 languages', () => {
  const nonEnLangs: Exclude<AppLanguageCode, 'en'>[] = ['af', 'zu', 'xh', 'st', 'tn', 'pt', 'fr'];

  // 1. All 16 ExpenseCategory keys have non-empty translations in all 8 languages
  for (const cat of ALL_EXPENSE_CATEGORIES) {
    assert.ok(CATEGORY_TRANSLATIONS[cat], `Missing category entry for ${cat}`);
    for (const opt of LANGUAGE_OPTIONS) {
      const translated = translateCategory(opt.code, cat);
      assert.ok(translated.trim().length > 0, `Empty category translation ${opt.code}.${cat}`);
    }
  }

  // 2. All account/goal kinds have non-empty translations in all 8 languages
  for (const kind of Object.keys(ACCOUNT_KIND_TRANSLATIONS)) {
    for (const opt of LANGUAGE_OPTIONS) {
      const translated = translateAccountKind(opt.code, kind);
      assert.ok(translated.trim().length > 0, `Empty account kind ${opt.code}.${kind}`);
    }
  }

  // 3. All 12 months format cleanly in all 8 languages
  for (const opt of LANGUAGE_OPTIONS) {
    assert.equal(MONTH_SHORT_BY_LANG[opt.code].length, 12);
    const dec = formatLocalizedMonth(opt.code, '2026-12', true);
    assert.ok(dec.endsWith('2026') && dec.length >= 8);
  }
  assert.equal(formatLocalizedMonth('af', '2026-12', true), 'Des 2026');
  assert.equal(formatLocalizedMonth('pt', '2026-12', true), 'Dez 2026');

  // 4. Every PHRASE_CATALOG entry has all 7 non-English languages and preserves {var} placeholders
  const phraseEntries = Object.entries(PHRASE_CATALOG);
  assert.ok(phraseEntries.length >= 110);
  for (const [enText, map] of phraseEntries) {
    const enPlaceholders = (enText.match(/\{[a-zA-Z0-9_]+\}/g) ?? []).sort();
    for (const lang of nonEnLangs) {
      const translated = map[lang];
      assert.ok(
        typeof translated === 'string' && translated.trim().length > 0,
        `Missing ${lang} translation for phrase: ${enText}`
      );
      assert.equal(
        translated.startsWith(' '),
        false,
        `Leading whitespace in ${lang} translation for phrase: ${enText}`
      );
      const langPlaceholders = (translated.match(/\{[a-zA-Z0-9_]+\}/g) ?? []).sort();
      assert.deepEqual(
        langPlaceholders,
        enPlaceholders,
        `Placeholder mismatch in ${lang} for phrase: ${enText}`
      );
    }
  }

  assert.equal(
    translatePhrase('af', 'Welcome, {name}', { name: 'Heinrich' }),
    'Welkom, Heinrich'
  );
  assert.equal(
    translatePhrase('zu', 'All accounts ({count})', { count: 4 }),
    'Wonke ama-akhawunti (4)'
  );
});

test('every literal tx(...) call across src/components/*.tsx resolves in PHRASE_CATALOG', () => {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const componentsDir = path.resolve(__dirname, '../components');
  const files = fs.readdirSync(componentsDir).filter((f) => f.endsWith('.tsx'));
  const missing: string[] = [];

  for (const file of files) {
    const src = fs.readFileSync(path.join(componentsDir, file), 'utf8');
    const regex = /\btx\(\s*(['"])((?:\\.|(?!\1)[^\\\r\n])+)\1/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(src)) !== null) {
      const phrase = match[2].replace(/\\'/g, "'").replace(/\\"/g, '"');
      if (!(phrase in PHRASE_CATALOG)) {
        missing.push(`${file}: "${phrase}"`);
      }
    }
  }

  assert.deepEqual(missing, [], `Missing PHRASE_CATALOG entries:\n${missing.join('\n')}`);
});
