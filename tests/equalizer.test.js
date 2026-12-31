import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EQ_BANDS,
  MAX_GAIN_DB,
  MIN_GAIN_DB,
  PRESETS,
  createDefaultSettings,
  dbToLinear,
  normalizeGain,
  normalizeOutput,
  normalizePreamp,
  parseSettingsPayload,
  sanitizeGains,
  settingsToPayload
} from '../src/core/equalizer.js';

test('defines ten unique frequency bands in ascending order', () => {
  assert.equal(EQ_BANDS.length, 10);
  assert.equal(new Set(EQ_BANDS.map((band) => band.id)).size, 10);
  for (let index = 1; index < EQ_BANDS.length; index += 1) {
    assert.ok(EQ_BANDS[index].frequency > EQ_BANDS[index - 1].frequency);
  }
});

test('normalizes gain values and clamps extremes', () => {
  assert.equal(normalizeGain(5.5), 5.5);
  assert.equal(normalizeGain(99), MAX_GAIN_DB);
  assert.equal(normalizeGain(-99), MIN_GAIN_DB);
  assert.equal(normalizeGain('not-a-number'), 0);
});

test('sanitizes a partial or malformed gain map', () => {
  const result = sanitizeGains({ '31': 4, '62': '3.5', '125': Infinity, unknown: 10 });
  assert.equal(Object.keys(result).length, EQ_BANDS.length);
  assert.equal(result['31'], 4);
  assert.equal(result['62'], 3.5);
  assert.equal(result['125'], 0);
  assert.equal(result['16k'], 0);
});

test('normalizes preamp and output ranges', () => {
  assert.equal(normalizePreamp(10), 6);
  assert.equal(normalizePreamp(-20), -12);
  assert.equal(normalizeOutput(2), 1);
  assert.equal(normalizeOutput(-1), 0);
});

test('converts decibels to linear amplitude', () => {
  assert.equal(dbToLinear(0), 1);
  assert.ok(Math.abs(dbToLinear(6) - 1.995262) < 0.00001);
});

test('exports and imports a complete profile', () => {
  const source = createDefaultSettings();
  source.gains['125'] = 3.5;
  source.preamp = -2;
  source.output = 0.64;
  source.bypass = true;
  source.preset = 'Custom';

  const payload = settingsToPayload(source);
  const imported = parseSettingsPayload(JSON.stringify(payload));
  assert.deepEqual(imported, source);
  assert.equal(payload.app, 'wavecraft-equalizer');
});

test('rejects malformed JSON and unsupported profile versions', () => {
  assert.throws(() => parseSettingsPayload('{'), /valid JSON/);
  assert.throws(() => parseSettingsPayload(JSON.stringify({ version: 99, settings: {} })), /Unsupported profile version/);
  assert.throws(() => parseSettingsPayload(JSON.stringify({ version: 1 })), /missing its settings object/);
});

test('contains expected built-in presets', () => {
  const names = PRESETS.map((preset) => preset.name);
  for (const name of ['Flat', 'Bass', 'Vocal', 'Rock', 'Podcast']) assert.ok(names.includes(name));
  for (const preset of PRESETS) assert.equal(Object.keys(preset.gains).length, EQ_BANDS.length);
});
