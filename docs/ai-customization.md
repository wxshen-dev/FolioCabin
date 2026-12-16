# From a resume to a room

Open FolioCabin in Codex, attach a resume or paste the relevant text, and describe a space you would enjoy working in. You can speak in your own language. The generated site is in English.

> Build my portfolio from this resume. I want a quiet room with an ink landscape, a dark bob and a sleeping cat. Put the books first and leave out contact details. Show me the local preview.

Codex reads the resume and writes the public copy. The local builder uses that copy to make the website. It has no AI service dependency. If the assistant cannot read a scanned resume, give it the text. You can remove private information before attaching the document.

[Example resume](../examples/first/resume.md) · [Resulting brief](../examples/first/brief.json) · [Browser screenshot](preview/first.png) · [Codex instructions](../AGENTS.md)

## What you get

- `my-portfolio/brief.json` is the editable source for your personal site. Keep a private backup. Git ignores the folder by default.
- `dist/mine/index.html` opens the studio from disk. Keep the directory intact. The reading directory is `dist/mine/portfolio/index.html`.
- `dist/mine-web/` is the optional static hosting output. Only the files in this folder belong on the host. The builder never publishes anything.

You can keep working in plain language.

> Keep the text and the character. Move the desk into a city loft, remove the bag and let the colors follow the room.

> Lead with the field guide. Cut the introduction to one sentence and keep the existing project links.

> Add this public email. Keep the address in my resume private.

## For the assistant

Use [AGENTS.md](../AGENTS.md) for the complete workflow. A first run needs Node 22.13 or later and npm. An editable brief is enough to rebuild the site. A local test does not require an API key, a model download service or Blender.

```sh
npm ci
npm run personalize:options
npm run personalize
```

On a fresh install, `npm start` builds the fictional example. Once a personal brief exists, the same command builds the personal site. The options command reads the live catalogs. The build reads only the brief and explicitly referenced media, validates the routes and checks the output before replacing the previous preview. Never write directly to `dist/`. The demo command `npm run personalize:demo` uses the fictional brief and writes `dist/first/` separately.

### A small valid brief

```json
{
  "name": "Jun Park",
  "role": "Book designer",
  "intro": "I design poetry books and field guides.",
  "headline": ["A book,", "page by page."],
  "studio": { "preset": "ink-crane", "hair": "tea", "pet": "cat" },
  "projects": [
    {
      "id": "tide-tables",
      "title": "Tide Tables",
      "category": "Field guide",
      "date": "2025",
      "summary": "A pocket guide with tide times you can find by flipping the pages."
    }
  ]
}
```

Only `name`, `role` and `intro` are required. With only those fields the site uses the study and an About page. Write the introduction without a greeting. The homepage supplies the greeting. Never paste the original resume into this file.

| Optional field | How to use it |
| --- | --- |
| `headline`, `roles` | Two short headline lines and a list of short descriptors. Check mobile wrapping. |
| `about` | First-person Markdown. Replace generic praise with one concrete detail about the person's work. |
| `projects` | Each entry has a stable lowercase `id`, a `title` and a plain `summary`. Add `category`, `body` and `date` if known. Supported date formats are YYYY, YYYY-MM and YYYY-MM-DD. |
| `workIntro` | Short opening for the Work page when projects exist. |
| `sections` | Extra pages with `id`, `label` and Markdown `body`. Optional `teaser`, `icon` and `stickerLabel` keep the directory and laptop readable. |
| `publicLinks` | Approved links, each with a `label` and absolute HTTPS `url`. |
| `publicEmail` | The address the owner requests on the site. Exclude it by default. The email field is the only place to write a mailbox address. |
| `studio` | A `preset` and optional `room`, `character`, `hair`, `top`, `bottom`, `shoes`, `bag` or `pet`. Character IDs are two-digit strings. JSON null removes a bag or pet. |
| `theme`, `basePath` | Use `auto` and `/` by default. A fixed palette stays in place when rooms change. For a nested site use a path such as `/jun/`. |

**Projects without artwork** use a type-led layout. For an illustrated project add a local `cover` such as `media/tide.webp`, descriptive `alt` and a distinct Markdown `body`. Store only images approved for sharing. Review their metadata. Do not use example images as evidence of someone's work.

**Writing and routing** use short lowercase IDs with hyphens. Preserve IDs across edits. Reserve `study`, `desk`, `portfolio` and generated section IDs. The laptop fits eight sections including Work, About and Contact or Links. Merge small sections before adding another. Icons include `camera`, `book`, `person`, `mail`, `radio`, `case`, `pencil` and `leaf`. Use Markdown headings, paragraphs and lists in bodies. Put public project URLs in Markdown links with absolute HTTPS destinations.

### Laptop stickers

Each page has a sticker and a matching link in the reading directory. Use `research` for a research section only when the owner has research to share. Notes or Education can take its place. The studio uses the existing sections and never adds placeholder content.

Include only owner-approved destinations in `publicLinks`. The first link to each of GitHub and LinkedIn gets its own sticker when space allows. Other links and email go on a shared Links or Contact page. That page keeps all approved destinations when the laptop is full. The fictional sample uses service homepages for demonstration. Leave these out of personal briefs.

### Translate a feeling into a room

| The owner says | Start with | What changes |
| --- | --- | --- |
| A warm desk by the window | `study` | Cream paper, sage, classic serif |
| Vinyl records and city lights | `loft` | Charcoal, copper and compact type |
| Bright print studio | `nordic` | White, slate blue and light type |
| A cabin among the pines | `forest` | Wood, pine green and clay |
| A quiet garden | `garden` | Olive, warm paper and fine lines |
| Soft retro science fiction | `orbital` | Lavender, violet and rounded controls |
| Misty mountains and old books | `ink` | Ink brown, ivory and a vermilion seal |

Use `ink-pine`, `ink-bamboo` or `ink-crane` for additional ink-room outfits. The `silver` and `tea` fringe options work independently of the base character. `ocean` is an additional fixed palette. A preset supplies starting values. Explicit overrides take precedence. New models or bespoke architecture require separate asset work.

Leave out `studio.bag` to follow the room. Each room has a matching bag, from the silk purse in Ink & Mist to the field pack in Orbital Lab. Set a bag ID to keep it across room changes, or use `null` to keep the hook empty. Choosing a complete look in the demo resets the bag to the room default.

### Verify and hand off

Compare all factual claims and dates with the resume. Check the supplied public links and whether an email should appear. Local verification checks internal destinations. It does not request external sites, establish consent, detect every private detail or confirm that claims are true.

If the owner wants files for hosting, run `npm run personalize:web`. For a nested path run `npm run personalize:web -- --base /jun/`. Serve the result over HTTP. Do not upload the repository, personal workspace or resume.

For larger sites, the [folder profile](../portfolio) supports separate Markdown files, notes and asset directories. Use `node tools/site/build.mjs --studio --profile my-profile --out custom` for that format. The [architecture guide](architecture.md) describes the shared renderer.
