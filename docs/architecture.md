# Architecture

The profile describes a person's work. The room supplies a setting. Clothing, motion and navigation stay interchangeable. Node builds ordinary HTML and local assets. Only the interactive view needs Three.js and WebGL.

## Code tree

```text
FolioCabin/
├── AGENTS.md                  Codex workflow for portfolio owners
├── my-portfolio/              Private workspace, created on demand and ignored
│   ├── brief.json             Editable public copy and style choices
│   └── media/                 Optional approved images
├── portfolio/                 Default fictional profile
│   ├── site.json              Identity, theme, studio and sections
│   ├── pages/                 Public Markdown
│   └── media/                 Referenced images
├── examples/                  first/, sound/, river/, orbital/
├── assets/                    Authoring and runtime data
│   ├── characters/            Standing characters and the reference workbench
│   ├── wardrobe/              Slot GLBs, hashes and thumbnails
│   ├── rooms/                 Panoramas, finishes and room cards
│   ├── furniture/             Material maps
│   ├── shared/                Reusable anatomy
│   ├── studies/               Alternate portrait
│   └── packed/                Compact distribution only
├── tools/
│   ├── personalize/           Resume-based authoring
│   │   ├── start.mjs          Personal preview or fictional first run
│   │   ├── brief.mjs          Convert approved copy to a validated profile
│   │   ├── options.mjs        List real catalog IDs for an assistant
│   │   ├── verify.mjs         Check emitted pages and links
│   │   └── build.mjs          Build personal and sample sites separately
│   ├── model/                 Procedural meshes and garment construction
│   ├── blender/               Refinement, materials, rig controls and export
│   ├── motion/                Skeleton, poses, gaze, contacts and clips
│   ├── closet/                Catalog, assembly and fitting room
│   │   ├── catalog.mjs        Slot IDs and defaults
│   │   ├── assemble.mjs       Merge skins, morph tracks and animation
│   │   └── load.js            Item selection and loading
│   ├── study/                 Interactive studio
│   │   ├── rooms/             Room catalog, presets and builders
│   │   ├── library/           Shared room components
│   │   ├── orbital/           Space-specific environment
│   │   ├── room.js            Scene composition
│   │   ├── sticker-art.js     Die-cut illustrations, paper and lettering
│   │   ├── stickers.js        Placement, hit areas and hover lighting
│   │   ├── actor.js           Character playback
│   │   └── viewer.js          Selection, camera and lifecycle
│   ├── ui/                    Browser interaction primitives
│   │   ├── icons.mjs          Reusable vector symbols
│   │   └── motion.ts          Focus, highlights and page transitions
│   ├── theme/                 Visual language shared by both views
│   │   ├── theme.mjs          Resolve auto or a fixed theme
│   │   ├── palettes.mjs       Day and night color tokens
│   │   └── surfaces.css       Typography, controls and shapes
│   ├── site/                  Web and build entry points
│   │   ├── content.mjs        Validate profile, pages and URLs
│   │   ├── build.mjs          Write site, media and navigation
│   │   ├── studio.mjs         Homepage and laptop HTML
│   │   ├── view.mjs           Standalone HTML portfolio
│   │   ├── reading.mjs        Studio directory and articles
│   │   ├── opening/           Room illustrations and the inline loading screen
│   │   └── navigation.js      History, focus and reading state
│   ├── transport/             Asset encoding independent of the scene
│   │   ├── glb.mjs            Embedded glTF binary reader
│   │   ├── pack.mjs           Node encoder and shared image bank
│   │   ├── unpack.mjs         Reversible transform
│   │   └── load.js            Browser fetch and request reuse
│   ├── preview/               Offline model viewer
│   └── release/               Candidate packaging, restore and gallery
├── tests/                     Node contracts and Chrome interaction tests
└── docs/                      Guides and selected screenshots
```

## Boundaries

| Layer | Input | Owns |
| --- | --- | --- |
| Content | Public profile directory and base path | Validation, Markdown, navigation order, safe links, referenced media |
| Catalog | Preset plus explicit fields | Stable item IDs, compatibility, default look, optional pet and bag |
| Assembly and motion | Selected GLBs and room contacts | One compatible joint tree, inverse bind matrices, lid and cloth tracks, desk interaction |
| Room | Room ID and contact heights | Surfaces, lights, landmarks, visibility, update and disposal |
| Studio | Selection, camera and public navigation | Animation clock, picking, keyboard controls and view transitions |
| Theme | Theme choice and active room ID | Color pairs, typography, geometry of UI controls and brand mark |
| Website | Validated profile and navigation | HTML, article URLs, history, focus, fallback and static assets |
| Transport | Binary data and an optional bank of identical images | Lossless byte transform, request reuse and retries |
| Distribution | Reviewed source and model files | File allowlist, archive, per-file checksums and restoration |

The theme and transport modules do not import the website, scene, wardrobe or Blender code. Both clients can share them. The studio receives the navigation index and emits its runtime assets. The website owns all HTML templates. Both layers consume UI primitives without the studio importing website code. The site builder joins these layers at build time. The gallery reads actual browser captures and has no runtime role.

## From resume to website

Codex uses [the agent guide](../AGENTS.md) to interpret the owner's resume and style in the conversation. Only the approved content goes into a local brief. The command line builder does not read or upload the original resume.

```text
Resume + style → Codex → my-portfolio/brief.json → in-memory sections
                                                      ↓
Folder profile + Markdown ────────────────→ shared profile validation
                                                      ↓
                                  HTML + navigation + selected studio
                                                      ↓
                                      local link checks → dist/mine/
```

The brief adapter and folder reader share Markdown, media handling and URL validation. The site builder stages output in a separate directory. A failed validation preserves the existing preview. The ignored personal workspace is excluded from the framework archive. See [the authoring guide](ai-customization.md).

## What happens on a visit

1. The browser receives readable HTML with a theme resolved at build time. Direct article visits work without the model.
2. A 3D visit starts the selected model request and builds the scene. HTTP uses binary payloads and ordinary WebP files. A standalone offline build includes a local script fallback for file URLs.
3. The closet links selected items against one skeleton. The scene binds its desk, keyboard, coffee and camera targets. A room change preserves clothing unless the visitor chooses a complete look. An explicit field overrides a preset. An optional null removes its item.
4. The theme resolver maps the active room to the site palette. A fixed setting takes precedence. Reading navigation restores the selection across reloads. Night mode changes the palette and the room light.
5. A sticker points to the same section as its keyboard counterpart. If WebGL fails, visitors can still navigate the HTML directory and articles.

## Change one thing

- Add a project in the profile and link its Markdown. Check the directory, direct URL and history.
- Add clothing to the wardrobe catalog after checking the shared rig. A room must never infer clothing from a character.
- Add a room in [the room catalog](../tools/study/rooms/catalog.mjs), implement its builder, check contact planes and add both palettes. Exercise day, night, mobile, camera and return from an article.
- Change the website in [theme](../tools/theme) without changing the skin, cloth or scene lighting. See [release checks](../CONTRIBUTING.md#release-checks) for visual comparisons.

Generated `dist/`, private `.cache/`, working boards, raw references and `artifacts/` stay outside the candidate.

## Studio opening

Only 3D entry pages include the opening. Build-time templates keep the artwork local, including offline. The inline script mounts one scene using the same room request as the viewer. The room controls the drawing even when the owner fixes the page palette. The 2D link works during a slow download without waiting for the viewer.

The viewer reports weighted loading milestones through `folio:loading`. A known response length enables finer progress during model transfer. The final tick follows the first rendered frame. The opening releases focus on success or failure. Without JavaScript it stays hidden. Use `npm run test:opening` for slow network, motion, theme selection and fallback checks.
