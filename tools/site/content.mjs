import { themes } from '../theme/theme.mjs';
import { lstatSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import MarkdownIt from 'markdown-it';
import { resolveStudio, roomById } from '../study/rooms/catalog.mjs';
import { slots, hairstyles, bags } from '../closet/catalog.mjs';

export function ensure(ok, where) {
  if (!ok) throw Error('Check ' + where);
}
function str(s, field) {
  ensure(typeof s === 'string' && s.trim(), field);
  return s.trim();
}
function external(url, where) {
  str(url, where);
  ensure(
    /^https:\/\/[^/]/.test(url) && !/[\s\\]/.test(url) && URL.canParse(url),
    where + ' requires an absolute HTTPS URL',
  );
  const parsed = new URL(url);
  ensure(!parsed.username && !parsed.password, where + ' must not include credentials');
  return parsed.href;
}
function checkPath(p, where) {
  const id = /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/i;
  ensure(
    p === '/' ||
      (typeof p === 'string' &&
        p.startsWith('/') &&
        p.endsWith('/') &&
        p
          .slice(1, -1)
          .split('/')
          .every((x) => id.test(x))),
    where,
  );
  return p;
}

// Only the named, regular files in the public profile may enter a build.
export function file(root, path) {
  let cursor = root;
  for (const part of path.split('/')) {
    cursor = join(cursor, part);
    const info = lstatSync(cursor, { throwIfNoEntry: false });
    ensure(info && !info.isSymbolicLink(), path + ' missing or symlink');
  }
  ensure(lstatSync(cursor).isFile(), path);
  return readFileSync(cursor);
}

export const local = (from, to) => posix.relative(posix.dirname(from), to);
export function href(from, item) {
  return item.url ?? local(from, item.path);
}

export function loadProfile(root, base) {
  let site;
  const raw = file(root, 'site.json').toString('utf8');
  try {
    site = JSON.parse(raw.replace(/^\uFEFF/, ''));
  } catch (e) {
    throw Error('site.json is invalid. ' + e.message);
  }
  return compileProfile(root, base, site, (name) => file(root, name).toString('utf8'));
}

// Folder profiles and in-memory briefs share validation, routing and Markdown.
export function compileProfile(root, base, site, pageSource) {
  ensure(site?.schemaVersion === 1, 'site.json schemaVersion');
  ensure(site.demo === undefined || typeof site.demo === 'boolean', 'demo');
  const basePath = checkPath(base ?? site.basePath, 'basePath such as / or /portfolio/');
  const { profile: p, navigation, theme = 'auto', lang = 'en' } = site;
  const studio = resolveStudio(site.studio);
  ensure(lang === 'en', 'lang');
  ensure(theme === 'auto' || themes.includes(theme), 'theme');
  for (const key of ['name', 'brand', 'role', 'intro']) str(p?.[key], 'profile.' + key);
  if (p.email !== undefined)
    ensure(
      typeof p.email === 'string' && /^[a-z0-9._+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(p.email),
      'profile.email',
    );
  for (const field of ['headline', 'roles']) {
    if (p[field] !== undefined) {
      ensure(
        Array.isArray(p[field]) && (field === 'headline' ? p[field].length === 2 : p[field].length > 0),
        'profile.' + field,
      );
      p[field] = p[field].map((s) => str(s, 'profile.' + field));
    }
  }
  const socials = p.links ?? [];
  ensure(Array.isArray(socials), 'profile.links');
  const links = socials.map((x, i) => ({
    label: str(x?.label, 'links[' + i + '].label'),
    url: external(x.url, 'links[' + i + '].url'),
  }));
  ensure(studio && typeof studio === 'object', 'studio');
  const selection = {};
  for (const slot of slots) {
    const key = slot.key === 'person' ? 'character' : slot.key;
    ensure(
      slot.items.some((x) => x.id === studio[key]),
      'studio.' + key + ' must be one of ' + slot.items.map((x) => x.id).join(', '),
    );
    selection[key] = studio[key];
  }
  for (const k of ['room', 'pet']) {
    ensure(
      studio[k] === null || (typeof studio[k] === 'string' && /^[a-z0-9-]+$/.test(studio[k])),
      'studio.' + k,
    );
    selection[k] = studio[k];
  }

  const art = studio.paintings === undefined ? ['hills', 'bird'] : (studio.paintings ?? []);
  ensure(Array.isArray(art) && art.every((key) => ['hills', 'bird'].includes(key)), 'studio.paintings');
  selection.paintings = [...new Set(art)];
  selection.bag = studio.bag === undefined ? roomById(studio.room)?.bag ?? null : studio.bag;
  if (site.studio.bag !== undefined) selection.bagPinned = true;
  ensure(selection.bag === null || bags.items.some((i) => i.id === selection.bag), 'studio.bag');
  if (studio.hair != null) {
    ensure(
      hairstyles.items.some((i) => i.id === studio.hair),
      'studio.hair',
    );
    selection.hair = studio.hair;
  }

  const media = new Map(),
    pages = new Map(),
    paths = new Set(),
    sections = [];
  function image(ref) {
    ensure(
      typeof ref === 'string' && /^media\/[a-zA-Z0-9_-]+\.(png|jpe?g|webp|avif)$/i.test(ref),
      'Image path ' + ref,
    );
    if (!media.has(ref)) {
      ensure(
        ![...media.keys()].some((name) => name.toLowerCase() === ref.toLowerCase()),
        'Conflicting image name ' + ref,
      );
      const bytes = file(root, ref);
      const mime = ref.split('.').pop().toLowerCase();
      const ok =
        mime === 'png'
          ? bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a'
          : mime === 'webp'
            ? bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP'
            : mime === 'avif'
              ? bytes.toString('ascii', 4, 12) === 'ftypavif'
              : bytes.subarray(0, 3).toString('hex') === 'ffd8ff';
      ensure(ok, ref + ' image format mismatch');
      media.set(ref, bytes);
    }
    return ref;
  }
  if (p.art !== undefined || p.alt !== undefined) {
    image(p.art);
    str(p.alt, 'profile.alt');
  }
  function entry(o, parent, where) {
    const id = str(o?.id, where + '.id');
    ensure(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) && !/^(?:con|aux|prn|nul|com\d|lpt\d|media|static)$/.test(id),
      where + '.id ' + id,
    );
    const path = (parent ? parent.id + '/' : '') + id + '/index.html';
    ensure(!paths.has(path), where + ' duplicate ID ' + id);
    paths.add(path);
    ensure((o.page !== undefined) !== (o.url !== undefined), where + ' requires exactly one of page or url');
    const item = { id, title: str(parent ? o.title : o.label, where + '.title / label'), parent };
    if (o.url !== undefined) item.url = external(o.url, where + '.url');
    else {
      ensure(typeof o.page === 'string' && /^pages\/[a-z0-9-]+\.md$/.test(o.page), where + '.page');
      ensure(!pages.has(o.page), 'Duplicate reference to ' + o.page);
      item.path = path;
      pages.set(o.page, item);
    }
    if (parent) {
      item.summary = str(o.summary, where + '.summary');
      item.category = str(o.category, where + '.category');
      // A project can have a year, a month or no public date. Notes retain their full date.
      if (parent.type !== 'work' || o.date !== undefined) {
        const date = o.date;
        const full =
          typeof date === 'string' &&
          /^\d{4}-\d\d-\d\d$/.test(date) &&
          Number.isFinite(Date.parse(date)) &&
          new Date(date).toISOString().slice(0, 10) === date;
        const partial =
          parent.type === 'work' && typeof date === 'string' && /^\d{4}(-(?:0[1-9]|1[0-2]))?$/.test(date);
        ensure(full || partial, where + '.date');
        item.date = date;
      }
      if (o.cover !== undefined || o.alt !== undefined) {
        item.cover = image(o.cover);
        item.alt = str(o.alt, where + '.alt');
      }
    }
    return item;
  }
  ensure(Array.isArray(navigation) && navigation.length, 'navigation');
  for (const [i, row] of navigation.entries()) {
    const where = 'navigation[' + i + ']',
      sec = entry(row, null, where);
    sec.type = row.type;
    if (row.type === 'contact') ensure(p.email || links.length, 'contact requires an email or link');
    if (row.teaser !== undefined) sec.teaser = str(row.teaser, where + '.teaser');
    ensure(['work', 'notes', 'about', 'contact', 'page', 'link'].includes(row.type), where + '.type');
    ensure((row.type === 'link') === !!sec.url, where + ' link requires url and other types require page');
    sec.icon = str(row.icon, where + '.icon');
    if (row.stickerLabel !== undefined) sec.stickerLabel = str(row.stickerLabel, where + '.stickerLabel');
    ensure(/^[a-z][a-z0-9-]*$/.test(sec.icon), where + '.icon');
    if (!['link', 'page'].includes(row.type))
      ensure(!sections.some((s) => s.type === sec.type), where + ' duplicate section type');
    const collection = ['work', 'notes'].includes(row.type);
    ensure(collection ? Array.isArray(row.items) : row.items === undefined, where + '.items');
    sec.items = (row.items ?? []).map((o, j) => entry(o, sec, where + '.items[' + j + ']'));
    sections.push(sec);
  }

  const md = new MarkdownIt({ html: false, linkify: false, typographer: false, maxNesting: 24 });
  // Inspect every explicit link, including those the default renderer would silently drop.
  md.validateLink = () => true;
  for (const [name, item] of pages) {
    const body = str(pageSource(name), name);
    const tokens = md.parse(body, {});
    function walk(list) {
      for (const t of list) {
        if (t.type === 'image') {
          ensure(t.content.trim(), name + ' images need alternative text');
          t.attrSet('src', local(item.path, image(t.attrGet('src'))));
          t.attrSet('loading', 'lazy');
        }
        if (t.type === 'link_open') {
          const dest = t.attrGet('href');
          const page = pages.get(dest);
          if (page) t.attrSet('href', local(item.path, page.path));
          else t.attrSet('href', external(dest, name + ' link ' + dest));
        }
        if (t.tag === 'h1') t.tag = 'h2';
        if (t.children) walk(t.children);
      }
    }
    walk(tokens);
    if (!item.parent) {
      const lead = tokens.find((t) => t.type === 'inline');
      item.description =
        lead?.children
          ?.filter((t) => t.type === 'text' || t.type === 'code_inline')
          .map((t) => t.content)
          .join('') || '';
    }
    item.html = md.renderer.render(tokens, md.options, {});
  }
  // The 3D room will use this public projection. Do not serialize the raw profile.
  const index = {
    schemaVersion: 1,
    lang,
    basePath,
    studio: selection,
    navigation: sections.map(({ id, title, icon, url, path, stickerLabel }) => ({
      id,
      label: title,
      ...(stickerLabel ? { stickerLabel } : {}),
      icon,
      href: url ?? basePath + path,
      external: !!url,
    })),
  };
  return {
    lang,
    theme,
    demo: site.demo,
    profile: { ...p, links },
    sections,
    pages: [...pages.values()],
    media,
    index,
  };
}
