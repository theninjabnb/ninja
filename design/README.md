# Ninja design kit

- `art-originals/`: full-size renders. The site uses the WebP copies in `public/images`.
- `art-source/`: the Three.js scenes behind every render (three 0.170.0, three-gpu-pathtracer 0.0.23). Each entry in `scenes.js` and `scenes2.js` holds geometry, materials, lights, camera and size. Rendered at 0.66 scale with 110 to 380 samples.
- `prompts.json`: art briefs for OpenAI image generation. Run `node scripts/generate-art.mjs` to list them; add `--confirm` with `OPENAI_API_KEY` set to generate. Every image is saved with its prompt and settings. None of the current art came from OpenAI.
- `logo/`: the Ninja logo traced from the supplied artwork (`ninja-logo.svg`), a yellow version for dark backgrounds, a one-colour version, and `wordmark-*` files. The supplied file is in `logo/original`; earlier marks are in `logo/earlier`. The site uses `public/brand/ninja.svg` and `app/icon.svg`.
- `social/`: ten finished graphics.

## System

Phases: commit is opaque yellow, reveal is clear ice blue, settle is neutral, open is lime.
The 3D star is the logo's outline given depth: a black face, a yellow edge and a diamond cut through the centre. It splits into four blades when opened. Yellow and black are the brand pair. The stepped corner on large panels predates the rename and still marks the main panels. Use it on one or two panels per page.
Type is Instrument Sans: slightly condensed at 600 for headings, tabular figures for every number.
