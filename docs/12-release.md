# Release candidate checklist

## Build and test

Use Node 22.13 or later, npm and a recent Git with archive timestamp support. Chrome must be installed for browser tests. Set `CHROME_PATH` for a custom executable. Blender is optional for ordinary builds.

```sh
npm ci
npm start
npm run check
npm run build
npm run tryon
npm run test:site
npm run test:preview
npm run test:motion
npm run test:study
npm run test:closet
npm run test:orbit
npm run test:themes
npm run personalize:demo
npm run test:personalize
npm run test:release
```

Check the README room loop across all seven camera cuts, including the return to Ink & Mist. For regular motion, check the WebP at 30 fps and the GIF fallback at 20 fps. Both loops run for 11.2 seconds without holds at room changes. With reduced motion enabled, verify the static SVG. Keep these files separate from the site build.

The short tour is a separate video recording. Check it with sound off as well as on. Use `node tools/release/gallery.mjs` after both the theme and personal example checks to update the gallery. Run it with `--portfolio` to refresh only the fictional sample and visitor screenshots. Check that the GitHub and LinkedIn links point to the platform homepages and that the README links to the right sample sections. Check the gallery visually. Intermediate captures and older boards stay local.

## Binary and visual checks

The encoder stores a reversible delta of the original integer bit patterns and separates byte planes before gzip. Repeated buffer views are restored by copy. Multiple item files can share identical embedded images. The decoder also reads the earlier gzip-only GLBs. The encoder does not simplify geometry, quantize coordinates, resize textures, change animation samples or change the renderer.

The ordinary studio provides a local fallback for file URLs. Prefer `npm run studio:web` when hosting a single look over HTTP. Use `npm run studio:rooms` for wardrobe changes. Serve binary files as bytes without declaring the inner gzip stream as HTTP Content-Encoding. A direct reading page must work without loading the model.

Compare a clean browser run on the same device and profile. Record the directory separately from the cold scene including models. Browser tests write the measured payloads to `artifacts/12/browser.json`. These are response body sizes under the test server, independent of a production CDN. Check SHA-256 after decoding. Fix the camera, clock, random seed and viewport before comparing rendered pixels. Isolate compression changes from new copy or theme changes.

## Create the source archive

From a Git checkout, run `node tools/release/candidate.mjs --checkout`. The packer uses a temporary Git object store and includes new, uncommitted project files on its allowlist. It leaves the working index and history alone. The archived source uses `assets/packed/`. An independent checkout is created and checked against the inventory. Run `npm ci` and the checks in that directory. If lifecycle scripts are disabled, run `npm run prepare` explicitly. Missing models are reconstructed locally and hashed. Existing files are preserved.

`npm run release:pack` writes a ZIP, a SHA-256 file and `inventory.json` in a versioned folder under `artifacts/12/`. Confirm that the ZIP and generated sites include the [MIT License](../LICENSE) and retain applicable third-party notices. Review the file list, selected screenshots, demo addresses, private path scan, English text and [rights inventory](../ASSET_MANIFEST.md). Exclude private drafts, previous builds, raw references, production footage, dependencies and build caches.

The [publication checklist](13-release.md) covers the isolated demo build, the share image, release notes and the handoff from a reviewed ZIP.

## Outstanding device and release checks

Desktop Chrome and emulated touch viewports do not establish performance on a physical phone. On iOS Safari and a midrange Android device, test safe areas, rotation, background recovery, memory after repeated swaps and five minutes of motion. Repeat three cold starts and record device, browser, network, time to readable content and time to interaction. Check desktop Safari and Firefox separately. Verify redistribution rights for third-party and reference-derived assets and obtain the owner's publication approval before creating a remote release.
