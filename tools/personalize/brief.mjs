import { lstatSync } from 'node:fs';
import { compileProfile, ensure, file } from '../site/content.mjs';

function fields(value, allowed, where) {
  ensure(value && typeof value === 'object' && !Array.isArray(value), where + ' must be an object');
  const keys = allowed.split(' ');
  for (const key of Object.keys(value))
    ensure(keys.includes(key), where + '.' + key + ' is not a public field');
}
function list(value, where) {
  if (value === undefined) return [];
  ensure(Array.isArray(value), where + ' must be a list');
  return value;
}

// Only promote an explicitly published destination. A label alone cannot
// turn another host into a branded link. compileProfile validates every URL.
function addLinks(navigation, links, email, page, demo) {
  const platforms = new Map();
  for (const link of links) {
    if (!URL.canParse(link.url)) continue;
    const host = new URL(link.url).hostname.replace(/^www\./, '');
    const label = host === 'github.com' ? 'GitHub' : host === 'linkedin.com' ? 'LinkedIn' : null;
    if (!label) continue;
    const id = label.toLowerCase();
    if (navigation.some((s) => s.id === id) || platforms.has(id)) continue;
    const teaser = demo ? 'Demo link to the ' + label + ' homepage.' : 'Open ' + label + ' in a new tab.';
    platforms.set(id, { id, type: 'link', icon: id, label, url: link.url, teaser });
  }
  // If there are more destinations than spaces, the shared page retains them all.
  if (email !== undefined || links.length > platforms.size || navigation.length + platforms.size > 8) {
    const label = email ? 'Contact' : 'Links';
    const text = email ? 'Get in touch by email.' : 'Find my work online.';
    navigation.push({ id: 'contact', label, type: 'contact', icon: 'mail', page: page(text), teaser: text });
  }
  for (const link of platforms.values()) {
    if (navigation.length < 8) navigation.push(link);
  }
}

// Codex edits one public brief. No resume parser, private input folder scan,
// network lookup, or copy of the example portfolio is involved.
export function compileBrief(root, base, brief, demo = false) {
  fields(
    brief,
    'name role intro headline roles studio theme basePath about sections projects workIntro publicEmail publicLinks',
    'brief',
  );
  // Email belongs only in the explicit contact slot. The source brief is
  // public copy, never a place for private notes or the original document.
  const { publicEmail, ...copy } = brief;
  const serialized = JSON.stringify(copy);
  ensure(
    !/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(serialized),
    'email found in copy. Use publicEmail only when approved.',
  );
  ensure(!/\p{Script=Han}/u.test(serialized), 'translate portfolio copy to English before building.');
  const { name, role, intro, headline, roles, theme = 'auto', studio = {} } = brief;
  fields(studio, 'preset room character hair top bottom shoes bag pet paintings', 'studio');
  const links = list(brief.publicLinks, 'publicLinks');
  links.forEach((link, i) => fields(link, 'label url', 'publicLinks[' + i + ']'));
  if (studio.room !== undefined)
    ensure(typeof studio.room === 'string' && studio.room, 'studio.room must be a room ID');
  const projects = list(brief.projects, 'projects');
  const sections = list(brief.sections, 'sections');
  const pages = new Map();
  function page(body) {
    const name = 'pages/entry-' + pages.size + '.md';
    pages.set(name, body);
    return name;
  }
  const navigation = [];
  if (projects.length) {
    const items = projects.map((p, i) => {
      fields(p, 'id title summary category date body cover alt', 'projects[' + i + ']');
      const { id, title, summary, category = 'Project', date, cover, alt, body } = p;
      // A single summary is enough. With a cover the detail template
      // displays the summary itself, so use a distinct caption as the body.
      if (cover !== undefined) ensure(body !== undefined, 'projects[' + i + '].body for illustrated work');
      return {
        id,
        title,
        summary,
        category,
        date,
        cover,
        alt,
        page: page(body === undefined ? summary : body),
      };
    });
    navigation.push({
      id: 'work',
      type: 'work',
      label: 'Work',
      icon: 'camera',
      page: page(brief.workIntro ?? 'Selected projects'),
      teaser: items
        .slice(0, 2)
        .map((p) => p.title)
        .join(' · '),
      items,
    });
  } else ensure(brief.workIntro === undefined, 'workIntro requires projects');
  if (brief.about !== undefined || (!projects.length && !sections.length)) {
    navigation.push({
      id: 'about',
      type: 'about',
      label: 'About',
      icon: 'person',
      page: page(brief.about ?? intro),
      teaser: role,
    });
  }
  for (const [i, s] of sections.entries()) {
    fields(s, 'id label icon body teaser stickerLabel', 'sections[' + i + ']');
    const { id, label, icon = 'book', body, teaser, stickerLabel } = s;
    navigation.push({ id, label, icon, teaser, stickerLabel, type: 'page', page: page(body) });
  }
  addLinks(navigation, links, publicEmail, page, demo);
  ensure(navigation.length <= 8, 'the laptop has eight stickers. Combine related sections.');
  const site = {
    schemaVersion: 1,
    lang: 'en',
    demo,
    theme,
    basePath: brief.basePath ?? '/',
    profile: { name, brand: name, role, intro, roles, headline, email: publicEmail, links },
    studio: { preset: studio.room ?? 'study', ...studio },
    navigation,
  };
  return compileProfile(root, base, site, (name) => pages.get(name));
}

export function loadBrief(root, base, demo = false) {
  ensure(!lstatSync(root).isSymbolicLink(), 'personal profile must be a directory, not a symlink');
  const text = file(root, 'brief.json')
    .toString('utf8')
    .replace(/^\uFEFF/, '');
  let brief;
  try {
    brief = JSON.parse(text);
  } catch {
    throw Error('Check brief.json for invalid JSON, trailing commas or unescaped line breaks.');
  }
  return compileBrief(root, base, brief, demo);
}
