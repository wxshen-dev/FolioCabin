# Implementation history

FolioCabin grew from one reference portrait into a modular studio. The first twelve stages describe the engineering milestones. A local release candidate still requires owner approval and device testing.

| Stage | Result | Review |
| --- | --- | --- |
| 01 | Separate reusable rendering work from private portfolio content | [Migration audit](docs/migration-audit.md) |
| 02 | Split content, catalog, assembly, motion, room and web concerns | [Architecture](docs/architecture.md) |
| 03 | Set scale, axes, material and contact conventions | [Asset standard](docs/asset-standard.md) |
| 04 | Model character 01 and reusable hands | [Character review](docs/01-review.md) |
| 05 | Add a shared rig and working desk interactions | [Motion](docs/05-review.md) |
| 06 | Fit a second portrait and interchangeable clothing | [Fitting room](docs/06-review.md) |
| 07 | Generate a static portfolio from a profile and Markdown | [Content](docs/07-review.md) |
| 08 | Connect the room to navigation, articles and fallback views | [Studio](docs/08-review.md) |
| 09 | Exercise the same interactions in the orbital room | [Interchange](docs/09-review.md) |
| 10 | Complete six people and their shared wardrobe | [Cast](docs/10-review.md) |
| 10.5 | Refine and compare faces, lighting, hair and eyelids | [Portraits](docs/10-5-review.md) |
| 11 | Build the room collection, ink setting and alternate garments | [Environments](docs/11-review.md) |
| 12 | Check the candidate, compress assets and share room themes across the English site | [Release](docs/12-release.md) |

## Preparing the GitHub edition

The [agent workflow](AGENTS.md) turns approved resume details and a style description into [one editable brief](docs/ai-customization.md). Its isolated build and browser walkthrough use [a fictional book designer](examples/first/resume.md). GitHub issue and contribution templates request redacted examples.

## 13 · Publication review

Follow the [publication checklist](docs/13-release.md) for provenance and privacy, the isolated demo, repository artwork, continuous integration and release notes.

## 13.5 · Public release

The first public version is 0.1.0. The compact source, checksums and GitHub Pages demo follow the [release procedure](docs/13-release.md#135--publish-on-github).

## Ongoing release checks

Keep third-party notices and the [asset inventory](ASSET_MANIFEST.md) current. The project's original work uses the [MIT License](LICENSE). Repeat the interaction tour on physical devices and other browser engines. Verify the final archive in a clean directory, then obtain owner approval before publishing.
