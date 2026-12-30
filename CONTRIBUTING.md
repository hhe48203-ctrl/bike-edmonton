# Contributing to Bike Edmonton

Local knowledge matters as much as code. Help make the streets and buildings feel like Edmonton.

## Suggest a place or report a problem

- [Suggest a landmark](https://github.com/hhe48203-ctrl/bike-edmonton/issues/new?template=landmark.md) with the name, public location or nearest intersection, and a description of what is missing or inaccurate.
- [Report a game bug](https://github.com/hhe48203-ctrl/bike-edmonton/issues/new?template=bug_report.md) with the game URL, browser and OS/device class, how to reproduce it, and what happened.
- Search [open issues](https://github.com/hhe48203-ctrl/bike-edmonton/issues) first. If you want to work on an issue, leave a note before starting so contributors do not duplicate work.

Never post passwords, access tokens, account or home addresses, or private logs. Crop or redact screenshots and logs before attaching them. For reference photos, link to publicly available material and identify its licence; do not copy photos, models, recordings or textures you do not have permission to distribute.

## Make a change

1. Fork the repository when it is publicly available (or create a branch if you have access), clone it, and use Node.js 24.
2. Run `npm ci` and `npm run dev`. Open the local URL printed by Vite.
3. Keep the change focused; see the code map in the [README](README.md).
   - Landmarks: following existing examples under `src/places`.
   - Streets/map: `src/world` and `src/map`.
   - Riding: `src/ride` and `src/bike`.
   - Graphics and performance: `src/core`, `src/sky`, `src/light`, and `src/post`.
4. Run the checks below and include before/after screenshots for visual changes. Do not include private locations or unrelated screenshots.
5. Open a pull request against `main`. Link the issue and explain what changed, how you checked it, attribution for new material, and any limits of your testing.

```sh
npm test
npm run build:pages
npm run preview
```

During the manual preview, try the affected area, start and ride the bike, open the map (`M`), and check the controls and loading at your chosen quality setting. Note the browser/device and whether WebGPU or WebGL2 was available. Report any scenario you did not test; a successful build does not guarantee the renderer works on every device.

For changes to packed assets, the hashed filenames in `public/files` and corresponding entries in `src/core/file-manifest.js` must agree. The build verifies the size/hash and Pages limits. The game decompresses its own `.gz` data; do not configure the server to send `Content-Encoding: gzip` for those files.

## Review and permissions

Both pull requests and deployments run `npm test` before the Pages build. Name new test files `tools/test-*.mjs` so the test runner picks them up automatically. The pull-request workflow uses read-only credentials. Contributors do not need production access, tokens or Cloudflare credentials.

Only contribute material you have permission to submit, with source and licence information. The NYC engine, third-party art, and datasets are not automatically covered by an Edmonton code licence. If your contribution changes imported map data or artwork, discuss the applicable terms in the issue before submitting it.

Be respectful, welcome new contributors and focus feedback on the work. Do not publish someone else’s personal information or request login credentials in an issue.
