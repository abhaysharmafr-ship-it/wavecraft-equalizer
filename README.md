# Wavecraft Equalizer

A local-first, browser-based 10-band music equalizer with a live frequency spectrum visualizer. Wavecraft uses the **Web Audio API** and vanilla JavaScript modules; it has no framework runtime, external audio service, or third-party package dependencies.

![Wavecraft Equalizer](assets/preview.svg)

## Features

- **10-band EQ:** 31 Hz, 62 Hz, 125 Hz, 250 Hz, 500 Hz, 1 kHz, 2 kHz, 4 kHz, 8 kHz, and 16 kHz.
- **Live processing:** cascading biquad filters with smoothed parameter changes to reduce abrupt audio transitions.
- **Frequency visualizer:** real-time analyser data displayed on a logarithmic frequency scale.
- **Quick presets:** Flat, Bass, Vocal, Clarity, Rock, Electronic, Acoustic, and Podcast.
- **Processing bypass:** compare the equalized signal with the direct signal without rebuilding the audio graph.
- **Preamp and output controls:** manage input gain and final output level independently.
- **Portable profiles:** import and export versioned JSON settings.
- **Local-first playback:** audio files are opened by the browser and are not uploaded to a server.
- **Responsive and accessible controls:** semantic buttons, slider labels, focus indicators, and reduced-motion support.
- **No runtime dependencies:** uses browser APIs and Node.js built-ins only.

## Getting started

### Requirements

- A current desktop or mobile browser with Web Audio API support.
- Node.js 20 or newer to run the included local development server and tests.

### Run locally

```bash
git clone https://github.com/YOUR_USERNAME/wavecraft-equalizer.git
cd wavecraft-equalizer
npm run dev
```

Open the local URL printed in the terminal (default: `http://127.0.0.1:5173`). The development server binds to loopback only.

You can also serve the project with another static HTTP server. Do not open `index.html` directly with a `file://` URL because browsers commonly restrict ES modules in that context.

### Use the equalizer

1. Choose an audio file or drop it into the source panel.
2. Press play using the native audio controls.
3. Adjust the ten frequency sliders, or select a preset.
4. Use **Processing On/Off** to compare the processed and direct signal paths.
5. Export your settings to a JSON profile. Use Import Profile to restore them later.

Supported formats depend on the browser and operating system. Common formats include MP3, WAV, OGG, M4A/AAC, FLAC, and Opus.

## Architecture

```text
wavecraft-equalizer/
├── .github/workflows/ci.yml   # GitHub Actions checks
├── assets/                    # Static assets
├── src/
│   ├── audio/AudioEngine.js   # Web Audio graph and filter controls
│   ├── core/equalizer.js      # EQ definitions, presets, profile validation
│   ├── ui/Visualizer.js       # Canvas spectrum renderer
│   ├── main.js                # UI state and event wiring
│   └── styles.css             # Responsive interface
├── tests/equalizer.test.js    # Node.js built-in test suite
├── index.html
├── server.mjs                # Dependency-free local static server
└── package.json
```

### Audio signal flow

```text
                         ┌── Direct gain ──────────────┐
Audio element → Preamp ──┤                              ├→ Analyser → Output → Speakers
                         └→ 10 biquad EQ filters → Wet gain ┘
```

The bypass control crossfades between the direct and equalized branches. The analyser sits after the branches, so its spectrum reflects the signal being sent to the output stage.

## Development

```bash
npm run dev       # Start local server at 127.0.0.1:5173
npm run check     # Run JavaScript syntax checks
npm test          # Run unit tests
```

The project deliberately uses Node's built-in test runner. No `npm install` step is required.

## Profile format

Profiles are JSON files with a versioned envelope. Unknown band keys are ignored, missing bands default to 0 dB, and gain values are clamped to the supported range.

```json
{
  "version": 1,
  "app": "wavecraft-equalizer",
  "exportedAt": "2027-01-01T00:00:00.000Z",
  "settings": {
    "gains": {
      "31": 0,
      "62": 2,
      "125": 1,
      "250": 0,
      "500": 0,
      "1k": 0,
      "2k": 1,
      "4k": 1,
      "8k": 0,
      "16k": 0
    },
    "preamp": 0,
    "output": 0.82,
    "bypass": false,
    "preset": "Custom"
  }
}
```

## Privacy and limitations

- Audio files are processed by the browser and are not sent to a Wavecraft backend.
- EQ preferences are stored in the browser's `localStorage` on the device where the app is used.
- Imported profiles are parsed and validated as data; they are never executed as code.
- The equalizer processes audio in the browser tab. Closing the tab stops playback and processing.
- Playback format support depends on browser codecs. The app does not decode every possible audio format itself.
- Browser output levels, hardware volume, and operating-system audio processing can affect the final sound.

## Browser support

Wavecraft requires `AudioContext`, `createMediaElementSource`, `BiquadFilterNode`, and `AnalyserNode`. Use a current release of Chrome, Edge, Firefox, or Safari. A secure context is recommended; `localhost` is treated as a trustworthy origin by modern browsers.

## Contributing

Bug reports and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Please include a concise reproduction for bugs and run `npm run check` and `npm test` before submitting changes.

## License

Released under the [MIT License](LICENSE).
