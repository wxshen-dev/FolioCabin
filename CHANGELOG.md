# Release notes

## 0.1.0 · December 16, 2026

FolioCabin turns a resume and a style request into a personal website. Visitors can explore a 3D studio or go straight to a readable portfolio.

### For portfolio owners

- Give Codex your resume and describe a room. Review the English copy, projects and approved public links in one editable brief.
- Choose from seven rooms and six characters. Mix hairstyles, outfits, bags and pets independently. The reading pages can follow the room and its day or night palette.
- Preview locally or build a static site. The published site needs no AI service, database or Blender installation.

### For visitors

- Watch a different animated illustration for each studio as the room loads. Jump straight to the 2D portfolio at any time.
- Hover over a laptop sticker for a preview. Click through to a section and open a project at its own URL. On a phone, tap once to preview and again to open.
- Choose the 2D directory to skip the 3D view. The reading paths also work without WebGL.

### Try this version

With Node.js 22.13 or later, run `npm ci` and `npm run demo`. For a first site, [follow Jun’s example](examples/first/README.md) or [customize the brief](docs/ai-customization.md). Use `npm run personalize:web` for hosting.

### Compatibility and scope

- The compact source includes model data. The install step restores it locally. Allow extra disk space for unpacked models and build output.
- Use an HTTP server for web builds. The offline build is larger and is intended for local review.
- Complex scenes can take longer on mobile hardware. Desktop browser tests and touch emulation do not measure sustained performance on a physical phone.
- Demo biographies are fictional. Social stickers in the samples link to service homepages. Review every public detail before sharing your own site.

FolioCabin’s original work is available under the [MIT License](LICENSE). See the [asset inventory](ASSET_MANIFEST.md) for provenance and third-party notices.
