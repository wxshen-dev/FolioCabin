# Publication checklist

Use a reviewed compact archive for a new public repository. Keep the development workspace and its history private. Building and reviewing a candidate does not authorize publication.

## 13.1 · Audit the source

- Check the [asset inventory](../ASSET_MANIFEST.md) against the files. Include only original work, authorized carryovers and redistributable dependencies with their notices. External images inform style only. Keep the source images out of the site, archive and previews.
- Run the [release checks](12-release.md) and `npm run release:pack`. Verify the ZIP digest against its SHA-256 sidecar, then extract to an empty folder. Compare the file names, sizes and hashes with `inventory.json`. Inspect the actual contents of the artwork, tour, examples, model metadata and compressed assets.
- Check for real names, contact details, personal URLs, private paths, sensitive metadata and credentials. Keep raw inputs, dependency folders, local builds, config files and audit reports out of the public repository. Review links as well as visible text. Demo addresses use example domains.
- Run `npm ci` in the extracted copy and test it. When approved, start with the verified source tree in a fresh repository. Before the first commit, check both author and committer locally and review the staged paths. Use a project display name and an approved no-reply address. Account-linked addresses may show a public handle. Never copy a local Git directory or include identity settings in the source.

## 13.2 · Try the studio

Run `npm run demo` and follow the loopback link. The command builds the fictional Mina Lin site and serves only reviewed files. It does not load a personal brief. The [README sample](../examples/first/README.md) separately shows how a resume becomes Jun Park’s site.

1. Choose a room and character, toggle night mode and click the character to wave.
2. Open the laptop, hover over Work and open a project. Check the direct page link and the route back.
3. On a narrow screen, tap once for a preview, then again to open. Try Quick 2D view with WebGL disabled.
4. Build with `npm run demo:build` for a static host. Serve only the public files under `dist/demo/` at the site root. Exclude the hidden build marker. Serve model payloads as raw binary without adding a gzip content-encoding header to the prepacked data. Keep license files in place.
5. After hosting approval, test the permanent HTTPS address signed out. Replace the README demo anchor with that verified address. Never commit an expiring preview URL, access key or claim link.

## 13.3 · Repository presentation

| Field | Suggested value |
| --- | --- |
| Name | FolioCabin |
| Description | Turn a resume and a style prompt into an interactive 3D portfolio with Codex. Explore seven rooms, open projects from laptop stickers or read in 2D. |
| Topics | `portfolio` `portfolio-template` `personal-website` `threejs` `webgl` `3d-portfolio` `codex` `static-site` `blender` |
| Website | The verified permanent demo URL |
| Social preview | [Ink & Mist cover](preview/social-preview.png) |

Run `npm run release:cover` with Chrome to regenerate the 1280 × 640 cover from the studio frame. Check the README in light and dark modes, at phone width and with reduced motion. Follow the sample article and tour links.

## 13.4 · Review and release

[Continuous integration](../.github/workflows/ci.yml) checks the lockfile installation, contracts, fictional demo, Chrome walkthrough and source archive. It has read-only repository permissions and no release step. See the [contribution guide](../CONTRIBUTING.md) for additional checks by area.

After owner approval, verify the first remote CI run and the permanent demo before announcing a release. Review [release notes](../CHANGELOG.md), finalize the version and date, rebuild from the approved contents and verify the new checksum. Publish only the reviewed version and its matching digest. Record device coverage and known limitations.

## 13.5 · Publish on GitHub

Use the reviewed compact source and the MIT license. Set the repository description, topics, website and [social preview](preview/social-preview.png). Select GitHub Actions as the Pages source. Run [Publish the fictional studio](../.github/workflows/pages.yml) manually on `main`. It builds the demo under the repository path and uploads only the verified web output. A fork can leave this workflow disabled. The website does not need any repository secrets.

Test the public homepage, opening animation, stickers, a direct project link and the 2D directory without signing in. Update the README link only after the site works. Check the final commit in CI and verify that the release tag, source ZIP, checksum and release notes all refer to the same version.
