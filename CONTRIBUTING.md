# Contributing to FolioCabin

Start with a small change that someone can try. For a new room or character, open a [design proposal](.github/ISSUE_TEMPLATE/idea.md) with the intended interaction, references you can share and an outline of the new assets. For a bug, use [the reproduction checklist](.github/ISSUE_TEMPLATE/bug.md).

## From fork to pull request

1. Run `npm ci` with Node 22.13 or later. Use a separate profile for personal work.
2. Keep edits in the [owning layer](docs/architecture.md). Preserve stable catalog IDs and direct article URLs. Keep user-facing text, source comments, docs and demo data in English.
3. Run `npm run check` and test the changed surface. For the reader use `npm run test:site`. For a room use `npm run test:themes` and `node tests/rooms-preview.mjs`. For clothing use `npm run test:closet` and check the seated and standing poses.
4. Include reproducible steps, device coverage, known limitations, source attribution and permission for new art. Keep inspection renders and before/after captures in `artifacts/`. The README screenshots and sample portfolio are generated with `node tools/release/gallery.mjs` after the theme and personalization browser tests.

5. Build the fictional demo with `npm run demo`. Open a sticker, read a project and return to the studio. Test a narrow screen and the 2D route. Avoid using a personal profile in screenshots.
6. Open a focused pull request with the [review checklist](.github/PULL_REQUEST_TEMPLATE.md). Explain how to reproduce the change. Report any skipped checks. CI runs the contracts, fictional demo build, browser walkthrough and package audit without publishing.

## Permission to contribute

Submit only work you can share under the [MIT License](LICENSE). Indicate any third-party components and their separate licenses. Do not submit a personal resume, unapproved reference material or an image with private metadata.

## Personalization changes

Use [the fictional resume](examples/first/resume.md) to reproduce an issue. Run `npm run test:personalize` to check the offline homepage, sticker navigation, project pages and narrow layouts. Update [the Codex workflow](AGENTS.md) and [brief reference](docs/ai-customization.md) together if an input or command changes. Do not include personal profiles in issues, commits or test fixtures.

## Working with compact assets

Restored model files are ignored in a compact checkout. Editing one changes local builds. To distribute a model change, update the source and wardrobe manifest, run the checks, then generate a fresh candidate and review the changed `assets/packed/` entries in that archive. Keep the packed index and its payloads together. Installing again preserves existing GLBs, including local edits. Use a fresh checkout to review a new packed set.

For any change to the rig, export or encoder, record the affected hashes, compare the same camera and action, and explain any deliberate visual differences. Follow the [asset standard](docs/asset-standard.md) and [release procedure](docs/12-release.md).
