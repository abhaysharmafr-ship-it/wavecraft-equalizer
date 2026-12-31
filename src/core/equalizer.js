export const SETTINGS_VERSION = 1;
export const MIN_GAIN_DB = -12;
export const MAX_GAIN_DB = 12;

export const EQ_BANDS = Object.freeze([
  { id: '31', label: '31', frequency: 31, type: 'lowshelf', q: 0.8 },
  { id: '62', label: '62', frequency: 62, type: 'peaking', q: 1.05 },
  { id: '125', label: '125', frequency: 125, type: 'peaking', q: 1.05 },
  { id: '250', label: '250', frequency: 250, type: 'peaking', q: 1.05 },
  { id: '500', label: '500', frequency: 500, type: 'peaking', q: 1.05 },
  { id: '1k', label: '1K', frequency: 1000, type: 'peaking', q: 1.05 },
  { id: '2k', label: '2K', frequency: 2000, type: 'peaking', q: 1.05 },
  { id: '4k', label: '4K', frequency: 4000, type: 'peaking', q: 1.05 },
  { id: '8k', label: '8K', frequency: 8000, type: 'peaking', q: 1.05 },
  { id: '16k', label: '16K', frequency: 16000, type: 'highshelf', q: 0.8 }
]);

const PRESET_GAINS = {
  Flat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  Bass: [5, 7, 6, 3, 0, -1, 0, 1, 1, 1],
  Vocal: [-3, -2, -1, 1, 2, 3, 3, 2, 1, 0],
  Clarity: [-2, -1, 0, 1, 1, 2, 3, 4, 3, 2],
  Rock: [4, 3, -1, -2, 1, 2, 3, 2, 3, 3],
  Electronic: [4, 5, 2, 0, -2, 1, 0, 2, 4, 4],
  Acoustic: [2, 2, 1, 0, 1, 2, 2, 2, 1, 1],
  Podcast: [-2, -1, 0, 2, 3, 3, 2, 0, -1, -2]
};

export const PRESETS = Object.freeze(
  Object.entries(PRESET_GAINS).map(([name, values]) => ({
    name,
    gains: Object.freeze(Object.fromEntries(EQ_BANDS.map((band, index) => [band.id, values[index]])))
  }))
);

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function normalizeGain(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? clamp(numeric, MIN_GAIN_DB, MAX_GAIN_DB) : 0;
}

export function normalizePreamp(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? clamp(numeric, -12, 6) : 0;
}

export function normalizeOutput(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? clamp(numeric, 0, 1) : 0.82;
}

export function createDefaultSettings() {
  return {
    gains: Object.fromEntries(EQ_BANDS.map((band) => [band.id, 0])),
    preamp: 0,
    output: 0.82,
    bypass: false,
    preset: 'Flat'
  };
}

export function sanitizeGains(gains = {}) {
  return Object.fromEntries(EQ_BANDS.map((band) => [band.id, normalizeGain(gains?.[band.id])]));
}

export function settingsToPayload(settings) {
  return {
    version: SETTINGS_VERSION,
    app: 'wavecraft-equalizer',
    exportedAt: new Date().toISOString(),
    settings: {
      gains: sanitizeGains(settings.gains),
      preamp: normalizePreamp(settings.preamp),
      output: normalizeOutput(settings.output),
      bypass: Boolean(settings.bypass),
      preset: typeof settings.preset === 'string' ? settings.preset.slice(0, 40) : 'Custom'
    }
  };
}

export function parseSettingsPayload(serialized) {
  let payload;
  try {
    payload = JSON.parse(serialized);
  } catch {
    throw new TypeError('The profile is not valid JSON.');
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new TypeError('The profile must contain a JSON object.');
  }
  if (payload.version !== SETTINGS_VERSION) {
    throw new TypeError(`Unsupported profile version. Expected version ${SETTINGS_VERSION}.`);
  }
  if (!payload.settings || typeof payload.settings !== 'object' || Array.isArray(payload.settings)) {
    throw new TypeError('The profile is missing its settings object.');
  }

  const source = payload.settings;
  return {
    gains: sanitizeGains(source.gains),
    preamp: normalizePreamp(source.preamp),
    output: normalizeOutput(source.output),
    bypass: Boolean(source.bypass),
    preset: typeof source.preset === 'string' ? source.preset.slice(0, 40) : 'Custom'
  };
}

export function dbToLinear(db) {
  return 10 ** (normalizePreamp(db) / 20);
}
