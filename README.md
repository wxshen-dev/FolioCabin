<h1 align="center"><img src="tools/site/mark.svg" alt="Open cube" width="32" height="32"> FolioCabin</h1>

<p align="center">
  <strong>Turn your resume into a 3D personal portfolio with Codex.</strong><br>
  Visitors pick a sticker on your laptop to read about you, your projects and your experience.
</p>

<p align="center">
  <a href="https://wxshen-dev.github.io/FolioCabin/">Live demo</a> ·
  <a href="docs/preview/tour.mp4">Watch the 24-second tour</a> ·
  <a href="examples/first/README.md">Read a portfolio</a> ·
  <a href="#make-your-own-with-codex">Get started</a>
</p>

<p align="center">
  <a href="docs/preview/tour.mp4">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="docs/preview/room-loop.svg">
      <source type="image/webp" srcset="docs/preview/room-loop.webp">
      <img src="docs/preview/room-loop.gif" width="100%" alt="Seven 3D portfolio rooms rotate in turn, from Ink &amp; Mist to Orbital Lab. Watch the 24-second walkthrough.">
    </picture>
  </a>
</p>

## How visitors explore your portfolio

[Jun Park](examples/first/README.md) is a fictional book designer. On [Jun’s homepage](docs/preview/first.png), **Explore my studio** brings the laptop into view. Hover over **Work** to light up the sticker and preview two books. Click to open the collection. On a phone, tap a sticker once to preview it and again to open it.

[![Jun’s laptop with Work selected. The preview lists Tide Tables and Fold Index.](docs/preview/desk.webp)](examples/first/README.md#work)

From [Work](examples/first/README.md#work), open [Tide Tables](examples/first/README.md#tide-tables) to see why Jun moved tide times to the page edges. For Jun’s role at Fieldline Press, choose [Experience](examples/first/README.md#experience) in the sidebar or under **All sections** on a phone.

<p align="center">
  <a href="examples/first/README.md#work"><img src="docs/preview/books.png" width="32%" alt="Work — Jun’s field guide and poetry pamphlet"></a>
  <a href="examples/first/README.md#tide-tables"><img src="docs/preview/field-guide.png" width="32%" alt="Tide Tables — design decisions for a field guide"></a>
  <a href="examples/first/README.md#experience"><img src="docs/preview/press.png" width="32%" alt="Experience — book designer at Fieldline Press, 2022–2025"></a>
</p>

**Prefer to read?** Choose **Quick 2D view** on the homepage or **2D View** from the studio. The directory links to [Work](examples/first/README.md#work), [About](examples/first/README.md#about), [Experience](examples/first/README.md#experience), [Education](examples/first/README.md#education) and [Skills](examples/first/README.md#skills). On GitHub, the screenshots above open the same stories in Markdown.

The demo’s **GitHub** and **LinkedIn** stickers lead to the platform homepages. Your own stickers use only the public links you provide.

## Run the demo locally

The demo opens in **Ink & Mist**, the room on the cover. To explore Mina Lin’s fictional portfolio locally, open the project folder with Node.js 22.13 or later and run

```sh
npm ci
npm run demo
```

Open the address printed in the terminal. Choose **Explore my studio**, open the **Work** sticker and select a project. Try a different room or switch to night. Tap the character to wave. **Quick 2D view** opens the reading directory without loading the 3D scene.

The demo uses the bundled example even if you have a personal brief. To explore without installing anything, [read Jun’s portfolio](examples/first/README.md) or [watch the tour](docs/preview/tour.mp4).

## Make your own with Codex

Download and extract the ZIP or clone the repository. Open the folder containing `package.json` in Codex. Attach your resume or paste the parts you want to share, then describe your style in your own language.

```text
Make a site from my resume.
Ink landscape, dark bob, sleeping cat.
Books first. No contact details.
Show me a local preview.
```

Codex follows [the project instructions](AGENTS.md) to write your English copy, style the room and build the site. Open **`dist/mine/index.html`** to see the result. To revise it, try *“Move me into a city loft. Keep my outfit and all my project links.”*

Compare [Jun’s sample resume](examples/first/resume.md) with [the finished brief](examples/first/brief.json). Your editable source lives in `my-portfolio/brief.json`. Git ignores this folder. Keep the original resume outside the repository and review the generated pages before sharing. The site itself needs no AI service or Blender.

## Try it locally

With Node.js 22.13 or later and npm, run these commands in the project folder.

```sh
npm ci
npm start
```

Open the **`file:` link** printed in the terminal. On a fresh download it opens Jun’s example in `dist/first/index.html`. Once you have a brief, `npm start` builds your own site in `dist/mine/` instead. You can always run `npm run personalize:demo` to rebuild just the example.

Prefer to edit the brief yourself? Follow the [short format guide](docs/ai-customization.md).

## Share your portfolio

Run `npm run personalize:web` and publish only the contents of `dist/mine-web/` on a static host. For a site under a subfolder, [set the base path](docs/ai-customization.md). Keep the source resume private.

Share your **homepage** for the studio, **`/portfolio/`** for the reading directory, or copy a **project URL** from your published site. For example, Jun could send `/work/tide-tables/` with a job application. Direct reading links work without loading the 3D room.

## Choose the details

![Six selectable characters with different faces, hair and skin tones](docs/preview/cast.png)

Mix the six characters with hair, clothes, shoes, bags and pets. Switch rooms without losing your outfit. With `theme` set to `auto`, the typography, buttons and reading pages follow the room through day and night.

- **Rebuild** with `npm run personalize`. Open `dist/mine/index.html`.
- **Try on outfits** with `npm run tryon`. Open `dist/tryon/index.html`.
- **Explore rooms** with `npm run studio:rooms`. Serve `dist/rooms/` over HTTP.

## Build on FolioCabin

[Architecture](docs/architecture.md) · [Asset guide](docs/asset-standard.md) · [Contributing](CONTRIBUTING.md) · [Release checks](docs/12-release.md) · [Release notes](CHANGELOG.md)

Run `npm run check` for the project tests. With Chrome installed, `npm run test:personalize` checks the sample from the 3D desk through to an individual project.

## License

The [MIT License](LICENSE) covers FolioCabin’s original code, documentation, 3D models, textures, artwork and demo media. You can use, modify and share them for personal or commercial projects, including paid client work.

Keep the copyright and permission notices with copies or substantial portions. The site builder includes them in the output, so you don’t need a visible footer credit. You keep the rights to your own content. See [asset and dependency notices](ASSET_MANIFEST.md) for third-party terms.
