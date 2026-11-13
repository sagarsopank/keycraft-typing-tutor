import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FONT_OPTIONS,
  getBatchedGoogleFontPreviewUrls,
  getFontOption,
  getGoogleFontStylesheetUrl,
  normalizeFontFamily
} from './fontRegistry';
import { resolveLessonFontStyle } from './fontLoader';

const EXPECTED_USER_FONTS = [
  'Droid Sans Mono',
  'Amarante',
  'Anonymous Pro',
  'Aref Ruqaa',
  'Cagliostro',
  'Cantata One',
  'Comfortaa',
  'Cutive Mono',
  'Fredericka the Great',
  'Fredoka One',
  'Gloria Hallelujah',
  'Gruppo',
  'Happy Monkey',
  'Imprima',
  'Inder',
  'Limelight',
  'Mitr',
  'Monoton',
  'Montserrat Alternates',
  'Mystery Quest',
  'Nova Mono',
  'OpenDyslexic',
  'Patrick Hand',
  'Paytone One',
  'Primary Penmanship',
  'Questrial',
  'Raleway',
  'Ravi Prakash',
  'Reem Kufi',
  'Righteous',
  'Rufina',
  'Sarpanch',
  'Share Tech Mono',
  'Slackey',
  'Source Code Pro',
  'Space Mono',
  'Ubuntu Mono',
  'Vast Shadow',
  'Wallpoet'
];

test('fontRegistry includes Theme Default plus all 39 requested Font Faces cleanly', () => {
  assert.equal(FONT_OPTIONS.length, 40);
  assert.equal(FONT_OPTIONS[0].id, 'default');
  assert.equal(FONT_OPTIONS[0].label, 'Theme Default');

  const registeredLabels = new Set(FONT_OPTIONS.map((opt) => opt.label));
  for (const label of EXPECTED_USER_FONTS) {
    assert.equal(registeredLabels.has(label), true, `Missing requested font: ${label}`);
  }
});

test('normalizeFontFamily validates known IDs and falls back safely', () => {
  assert.equal(normalizeFontFamily('space-mono'), 'space-mono');
  assert.equal(normalizeFontFamily('opendyslexic'), 'opendyslexic');
  assert.equal(normalizeFontFamily('primary-penmanship'), 'primary-penmanship');
  assert.equal(normalizeFontFamily('unknown-font-name'), 'raleway');
  assert.equal(normalizeFontFamily(12345), 'raleway');
  assert.equal(normalizeFontFamily(null), 'raleway');
});

test('Google Font CSS2 URL builder & batched preview URLs cover all Google fonts cleanly', () => {
  const spaceMono = getFontOption('space-mono');
  assert.equal(
    getGoogleFontStylesheetUrl(spaceMono),
    'https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&display=swap'
  );

  const wallpoet = getFontOption('wallpoet');
  assert.equal(
    getGoogleFontStylesheetUrl(wallpoet),
    'https://fonts.googleapis.com/css2?family=Wallpoet&display=swap'
  );

  const openDyslexic = getFontOption('opendyslexic');
  assert.equal(getGoogleFontStylesheetUrl(openDyslexic), null);

  const previewUrls = getBatchedGoogleFontPreviewUrls();
  assert.ok(previewUrls.length >= 2);
  assert.ok(previewUrls.every((u) => u.startsWith('https://fonts.googleapis.com/css2?')));
});

test('resolveLessonFontStyle applies selected Font Face cleanly across typing lessons', () => {
  assert.deepEqual(resolveLessonFontStyle('default', false), {
    fontFamily: "'Raleway', 'Plus Jakarta Sans', system-ui, sans-serif"
  });

  const ralewayStyle = resolveLessonFontStyle('raleway', false);
  assert.equal(ralewayStyle.fontFamily, "'Raleway', sans-serif");
  assert.equal(ralewayStyle.letterSpacing, undefined);

  const monoStyle = resolveLessonFontStyle('droid-sans-mono', false);
  assert.equal(monoStyle.fontFamily, "'Droid Sans Mono', monospace");
  assert.equal(monoStyle.letterSpacing, undefined);

  const openDysStyle = resolveLessonFontStyle('opendyslexic', true);
  assert.equal(openDysStyle.fontFamily, "'OpenDyslexic', sans-serif");
  assert.equal(openDysStyle.letterSpacing, '0.05em');

  // Dyslexia override takes precedence over non-default practice fonts
  const overrideStyle = resolveLessonFontStyle('droid-sans-mono', true);
  assert.equal(overrideStyle.fontFamily, "'OpenDyslexic', sans-serif");
  assert.equal(overrideStyle.letterSpacing, '0.05em');
  assert.equal(overrideStyle.wordSpacing, '0.12em');
});
