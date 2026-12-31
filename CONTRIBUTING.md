# Contributing

Thanks for considering a contribution to Wavecraft Equalizer.

## Before opening an issue

- Check existing issues to avoid duplicates.
- Include your browser name/version and operating system for playback or Web Audio API bugs.
- Do not attach copyrighted audio unless you have permission to share it. A short synthetic test tone or a description is usually enough.

## Pull requests

1. Keep changes focused and explain the user-visible behavior being changed.
2. Preserve the no-runtime-dependencies approach unless a dependency is justified and discussed first.
3. Keep audio processing in `src/audio/`, pure data and validation in `src/core/`, and UI wiring in `src/main.js` or `src/ui/`.
4. Add or update tests for pure logic and profile validation.
5. Run `npm run check` and `npm test`.
6. Describe browser testing performed in the pull request.

## Code style

- Use ES modules and modern browser APIs.
- Prefer small functions with clear responsibilities.
- Validate imported data at the boundary.
- Keep controls keyboard-accessible and label interactive inputs.
- Avoid logging user file names or audio content unnecessarily.
