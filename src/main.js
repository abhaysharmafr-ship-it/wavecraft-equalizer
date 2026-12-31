import { AudioEngine } from './audio/AudioEngine.js';
import {
  EQ_BANDS,
  PRESETS,
  createDefaultSettings,
  parseSettingsPayload,
  settingsToPayload
} from './core/equalizer.js';
import { Visualizer } from './ui/Visualizer.js';

const STORAGE_KEY = 'wavecraft-equalizer-settings-v1';
const AUDIO_EXTENSIONS = /\.(mp3|wav|ogg|m4a|aac|flac|opus|weba)$/i;

const $ = (selector) => document.querySelector(selector);
const elements = {
  audio: $('#audio-player'),
  chooseFile: $('#choose-file'),
  fileInput: $('#file-input'),
  dropZone: $('#drop-zone'),
  trackName: $('#track-name'),
  trackSubtitle: $('#track-subtitle'),
  trackDuration: $('#track-duration'),
  playerHint: $('#player-hint'),
  visualOutput: $('#visual-output'),
  eqBands: $('#eq-bands'),
  presetGrid: $('#preset-grid'),
  reset: $('#reset-eq'),
  bypass: $('#bypass-eq'),
  preamp: $('#preamp-control'),
  preampValue: $('#preamp-value'),
  output: $('#output-control'),
  outputValue: $('#output-value'),
  exportSettings: $('#export-settings'),
  importSettings: $('#import-settings'),
  settingsInput: $('#settings-input'),
  settingsStatus: $('#settings-status')
};

let settings = loadSavedSettings();
let activeObjectUrl = null;
let engineError = null;
const engine = new AudioEngine(elements.audio);
const visualizer = new Visualizer($('#spectrum-canvas'), engine);

function loadSavedSettings() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? parseSettingsPayload(saved) : createDefaultSettings();
  } catch {
    return createDefaultSettings();
  }
}

function saveSettings() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settingsToPayload(settings)));
    elements.settingsStatus.textContent = 'Profile saved in this browser.';
  } catch {
    elements.settingsStatus.textContent = 'Browser storage is unavailable. Export a profile to keep your settings.';
  }
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '--:--';
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  return `${minutes}:${String(remainingSeconds).padStart(2, '0')}`;
}

function renderBands() {
  elements.eqBands.innerHTML = EQ_BANDS.map((band) => `
    <div class="eq-band">
      <output class="band-value" id="value-${band.id}" for="band-${band.id}">0.0</output>
      <input
        class="band-slider"
        id="band-${band.id}"
        type="range"
        min="-12"
        max="12"
        step="0.5"
        value="0"
        data-band="${band.id}"
        aria-label="${band.frequency} hertz equalizer gain"
        aria-valuetext="0 decibels"
      />
      <label class="band-frequency" for="band-${band.id}">${band.label}</label>
    </div>
  `).join('');

  elements.eqBands.querySelectorAll('.band-slider').forEach((slider) => {
    slider.addEventListener('input', () => {
      const id = slider.dataset.band;
      const value = Number(slider.value);
      settings.gains[id] = value;
      settings.preset = 'Custom';
      updateBandReadout(id, value);
      syncEngine();
      updatePresetButtons();
      saveSettings();
    });
  });
}

function renderPresets() {
  elements.presetGrid.innerHTML = PRESETS.map(({ name, gains }) => {
    const values = Object.values(gains);
    const bars = values.map((value) => {
      const height = Math.round(5 + ((value + 12) / 24) * 13);
      return `<i style="height:${height}px"></i>`;
    }).join('');
    return `<button class="preset-button" type="button" data-preset="${name}" aria-pressed="false"><span>${name}</span><span class="preset-bars" aria-hidden="true">${bars}</span></button>`;
  }).join('');

  elements.presetGrid.querySelectorAll('[data-preset]').forEach((button) => {
    button.addEventListener('click', () => applyPreset(button.dataset.preset));
  });
}

function updateBandReadout(id, value) {
  const output = $(`#value-${id}`);
  const slider = $(`#band-${id}`);
  if (output) output.textContent = `${value > 0 ? '+' : ''}${Number(value).toFixed(1)}`;
  if (slider) slider.setAttribute('aria-valuetext', `${Number(value).toFixed(1)} decibels`);
}

function updatePresetButtons() {
  elements.presetGrid.querySelectorAll('[data-preset]').forEach((button) => {
    const active = settings.preset === button.dataset.preset;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

function updateControls() {
  for (const band of EQ_BANDS) {
    const value = settings.gains[band.id] ?? 0;
    const slider = $(`#band-${band.id}`);
    if (slider) slider.value = String(value);
    updateBandReadout(band.id, value);
  }
  elements.preamp.value = String(settings.preamp);
  elements.preampValue.textContent = `${settings.preamp > 0 ? '+' : ''}${settings.preamp.toFixed(1)} dB`;
  elements.output.value = String(settings.output);
  elements.outputValue.textContent = `${Math.round(settings.output * 100)}%`;
  elements.bypass.setAttribute('aria-pressed', String(settings.bypass));
  elements.bypass.innerHTML = settings.bypass
    ? '<span class="button-state-dot"></span> PROCESSING OFF'
    : '<span class="button-state-dot"></span> PROCESSING ON';
  updatePresetButtons();
}

function syncEngine() {
  if (!engine.initialized) return;
  engine.setGains(settings.gains);
  engine.setPreamp(settings.preamp);
  engine.setOutput(settings.output);
  engine.setBypass(settings.bypass);
}

function commitSettings() {
  updateControls();
  syncEngine();
  saveSettings();
}

function applyPreset(name) {
  const selected = PRESETS.find((preset) => preset.name === name);
  if (!selected) return;
  settings.gains = { ...selected.gains };
  settings.preset = selected.name;
  settings.bypass = false;
  commitSettings();
}

function setCustomPreset() {
  settings.preset = 'Custom';
  updatePresetButtons();
}

async function loadAudioFile(file) {
  if (!file || (!file.type.startsWith('audio/') && !AUDIO_EXTENSIONS.test(file.name))) {
    elements.playerHint.textContent = 'That file does not appear to be a supported audio file.';
    return;
  }

  if (activeObjectUrl) URL.revokeObjectURL(activeObjectUrl);
  activeObjectUrl = URL.createObjectURL(file);
  elements.audio.pause();
  elements.audio.src = activeObjectUrl;
  elements.audio.load();
  elements.trackName.textContent = file.name;
  elements.trackSubtitle.textContent = `${(file.size / (1024 * 1024)).toFixed(2)} MB · Local file`;
  elements.trackDuration.textContent = '--:--';
  elements.playerHint.textContent = 'Audio loaded. Press play to listen through the equalizer.';
  elements.visualOutput.textContent = 'READY';

  try {
    await engine.initialize();
    syncEngine();
    elements.playerHint.textContent = 'Audio engine ready. Playback and processing run locally in your browser.';
    engineError = null;
  } catch (error) {
    engineError = error;
    elements.playerHint.textContent = error.message || 'Could not initialize the audio engine.';
    elements.visualOutput.textContent = 'UNAVAILABLE';
  }
}

function exportSettings() {
  const payload = settingsToPayload(settings);
  const blob = new Blob([`${JSON.stringify(payload, null, 2)}\n`], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'wavecraft-profile.json';
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  elements.settingsStatus.textContent = 'Profile exported as wavecraft-profile.json.';
}

async function importSettings(file) {
  if (!file) return;
  try {
    const imported = parseSettingsPayload(await file.text());
    settings = imported;
    commitSettings();
    elements.settingsStatus.textContent = 'Profile imported successfully.';
  } catch (error) {
    elements.settingsStatus.textContent = error.message || 'Could not import this profile.';
  } finally {
    elements.settingsInput.value = '';
  }
}

function bindEvents() {
  elements.chooseFile.addEventListener('click', () => elements.fileInput.click());
  elements.fileInput.addEventListener('change', (event) => loadAudioFile(event.target.files?.[0]));

  for (const eventName of ['dragenter', 'dragover']) {
    elements.dropZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      elements.dropZone.classList.add('is-dragging');
    });
  }
  for (const eventName of ['dragleave', 'drop']) {
    elements.dropZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      elements.dropZone.classList.remove('is-dragging');
    });
  }
  elements.dropZone.addEventListener('drop', (event) => loadAudioFile(event.dataTransfer?.files?.[0]));

  elements.audio.addEventListener('loadedmetadata', () => {
    elements.trackDuration.textContent = formatTime(elements.audio.duration);
  });
  elements.audio.addEventListener('play', async () => {
    try {
      if (!engine.initialized) await engine.initialize();
      syncEngine();
      elements.visualOutput.textContent = 'ACTIVE';
      if (engineError) elements.playerHint.textContent = 'Audio engine ready.';
    } catch (error) {
      elements.playerHint.textContent = error.message;
      elements.visualOutput.textContent = 'UNAVAILABLE';
    }
  });
  elements.audio.addEventListener('pause', () => {
    if (elements.audio.ended) return;
    elements.visualOutput.textContent = 'PAUSED';
  });
  elements.audio.addEventListener('ended', () => { elements.visualOutput.textContent = 'ENDED'; });

  elements.reset.addEventListener('click', () => {
    settings = createDefaultSettings();
    commitSettings();
  });
  elements.bypass.addEventListener('click', () => {
    settings.bypass = !settings.bypass;
    commitSettings();
  });
  elements.preamp.addEventListener('input', () => {
    settings.preamp = Number(elements.preamp.value);
    elements.preampValue.textContent = `${settings.preamp > 0 ? '+' : ''}${settings.preamp.toFixed(1)} dB`;
    setCustomPreset();
    syncEngine();
    saveSettings();
  });
  elements.output.addEventListener('input', () => {
    settings.output = Number(elements.output.value);
    elements.outputValue.textContent = `${Math.round(settings.output * 100)}%`;
    syncEngine();
    saveSettings();
  });
  elements.exportSettings.addEventListener('click', exportSettings);
  elements.importSettings.addEventListener('click', () => elements.settingsInput.click());
  elements.settingsInput.addEventListener('change', (event) => importSettings(event.target.files?.[0]));
}

renderBands();
renderPresets();
updateControls();
bindEvents();

window.addEventListener('beforeunload', () => {
  if (activeObjectUrl) URL.revokeObjectURL(activeObjectUrl);
  visualizer.destroy();
  engine.destroy();
});
