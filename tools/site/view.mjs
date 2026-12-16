import { themeAttributes } from '../theme/theme.mjs';
import { href, local } from './content.mjs';

export const esc = (x) =>
  String(x).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const drawings = {
  mail: 'M2.5 6.5Q2.5 4.5 5 4.5H19Q21.5 4.5 21.5 6.5V17Q21.5 19 19 19H5Q2.5 19 2.5 17Z M3 6l9 7 9-7',
  go: 'M4 12h16m-7-7 7 7-7 7',
  out: 'M5 19 18 6M6 6h12v12',
  left: 'M20 12H4m7-7-7 7 7 7',
  up: 'M12 20V4m-7 7 7-7 7 7',
  copy: 'M8 8h12v13H8zM16 5V3H4v13h1',
  book: 'M3 5q4-3 9 0 5-3 9 0v15q-4-3-9 0-5-3-9 0ZM12 5v15',
  folder: 'M2 7V5q0-2 2-2h6l3 3h7q2 0 2 2v10q0 2-2 2H4q-2 0-2-2ZM2 10h20',
};
const icon = (id) =>
  `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${drawings[id]}"/></svg>`;
const underline = `<svg aria-hidden="true" viewBox="0 0 206 23" preserveAspectRatio="none"><path d="M4 18Q112 -4 201 11L198 16Q116 8 8 22Z" fill="currentColor"/><path d="M2 16Q90 -5 203 9" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
const doodles = `<svg class="sketch" viewBox="0 0 560 400" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
<path d="M126 57q11-4 13-18 0 13 11 18-12 2-14 16-1-12-10-16Z" fill="#ffca56" stroke="#ce8724" stroke-width="2"/>
<path d="M95 84q7 0 8-9 0 8 7 9-7 1-8 9 0-7-7-9ZM434 150q10-1 11-14 1 12 10 14-10 1-11 14-1-12-10-14" stroke="#ef9453" stroke-width="2.3"/>
<g stroke="#437c69" transform="translate(369 69) rotate(11)"><path d="M0 20V1l22-7v20M0 6l22-7"/><ellipse cx="-4" cy="21" rx="5" ry="3.6" fill="#437c69"/><ellipse cx="18" cy="15" rx="5" ry="3.6" fill="#437c69"/></g>
<path d="M336 91q7 1 4-7l-3-13q4 5 8 4" stroke="#4b7869"/><path d="M35 189q-7 2-13 11t-12 10M29 205l-4 6" stroke="#ebad4c"/>
</svg>`;

export function projectMeta(item) {
  return [item.category, item.date?.slice(0, 4)].filter(Boolean).join(' · ');
}

const words = [
  'Home',
  'Skip to content',
  'Hi, I’m ',
  'See my work',
  'Selected work',
  'All work',
  'Latest notes',
  'All notes',
  'All',
  'Previous',
  'Next',
  'Back to top',
  'Copy email',
  'Email copied',
  'Select the address to copy it',
  'Nothing here yet.',
  'Navigation',
  'Filter by category',
  'Previous',
  'Next',
];
export function pageHTML(site, page = null) {
  const { profile: p, sections, lang } = site;
  const [
    home,
    skip,
    hello,
    see,
    chosen,
    allWorks,
    recent,
    allNotes,
    all,
    prev,
    next,
    top,
    copy,
    copied,
    manual,
    empty,
    nav,
    filter,
    prevProject,
    nextProject,
  ] = words;
  const from = page?.path ?? 'index.html';
  const path = (to) => esc(local(from, to));
  const link = (item) => esc(href(from, item));
  const section = (kind) => sections.find((x) => x.type === kind);
  const work = section('work'),
    notes = section('notes'),
    about = section('about'),
    contact = section('contact');
  const active = page?.parent ?? page;
  const current = (x) => (active === x ? ` aria-current="${x === page ? 'page' : 'location'}"` : '');
  const goHome = path('index.html');
  const brand = `<a class="brand" href="${goHome}"><img src="${path('static/flower.svg')}" alt="" width="42" height="42">${esc(p.brand)}</a>`;
  const header = `<a class="skip" href="#main">${skip}</a><header class="bar wrap" id="top">${brand}
    <nav aria-label="${nav}"><a href="${goHome}"${current(null)}>${home}</a>
    ${sections
      .filter((x) => x !== contact)
      .map((x) => `<a href="${link(x)}"${current(x)}>${esc(x.title)}${x.url ? icon('out') : ''}</a>`)
      .join('')}</nav>
    ${contact ? `<a class="contact" href="${link(contact)}"${current(contact)}>${icon('mail')}${esc(contact.title)}</a>` : ''}
    </header>`;
  const demo = site.demo ? 'Fictional demo' : '';
  const footer = `<footer class="wrap"><span>© ${esc(p.brand)}${demo ? ' · ' + demo : ''}</span><a href="#top">${top} ${icon('up')}</a></footer>`;
  const itemHeading = page ? 'h2' : 'h3';
  function card(item) {
    if (!item.cover)
      return `<li data-category="${esc(item.category)}"><a class="project-text" href="${link(item)}">
     <span class="project-meta">${esc(projectMeta(item))}</span>
     <div class="caption"><${itemHeading}>${esc(item.title)}</${itemHeading}>${icon(item.url ? 'out' : 'go')}</div>
     <p>${esc(item.summary)}</p></a></li>`;
    return `<li data-category="${esc(item.category)}"><a href="${link(item)}">
    <div class="cover"><img src="${path(item.cover)}" alt="${esc(item.alt)}" width="1200" height="850"></div>
    <div class="caption"><${itemHeading}>${esc(item.title)}</${itemHeading}>${icon('out')}</div><span class="category">${esc(projectMeta(item))}</span></a></li>`;
  }
  function note(item) {
    return `<li data-category="${esc(item.category)}"><a href="${link(item)}"><time datetime="${item.date}">${item.date.replaceAll('-', '.')}</time>
    <div><${itemHeading}>${esc(item.title)}</${itemHeading}><p>${esc(item.summary)}</p></div>${icon(item.url ? 'out' : 'go')}</a></li>`;
  }
  function list(s, featured = false) {
    const gallery = s.type === 'work';
    const cats = [...new Set(s.items.map((item) => item.category))];
    const buttons =
      !featured && cats.length > 1
        ? `<div hidden class="filters" role="group" aria-label="${filter}">${['', ...cats].map((c) => `<button data-value="${esc(c)}" aria-pressed="${!c}">${esc(c || all)}</button>`).join('')}</div>`
        : '';
    if (!s.items.length) return featured ? '' : `<p>${empty}</p>`;
    const title = featured
      ? `<div class="section-top"><h2>${icon(gallery ? 'folder' : 'book')}${gallery ? chosen : recent}</h2>
        <a href="${link(s)}">${gallery ? allWorks : allNotes} ${icon('go')}</a></div>`
      : '';
    return `<section class="shelf" id="${gallery ? 'selected' : 'recent'}">${title}${buttons}<ul class="${gallery ? 'gallery' : 'journal'}">
      ${s.items
        .slice(0, featured ? 3 : undefined)
        .map(gallery ? card : note)
        .join('')}</ul></section>`;
  }
  function portrait() {
    if (!p.art) return '';
    return `<div class="art"><img src="${path(p.art)}" width="1540" height="1100" alt="${esc(p.alt)}" fetchpriority="high">${doodles}</div>`;
  }
  function landing() {
    return `<section class="hero">
      <div class="welcome">
        <h1><svg class="rays" viewBox="0 0 46 44" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" aria-hidden="true"><path d="M7 9l16 15M33 3l3 14M4 34l14 3"/></svg>${hello}<span>${esc(p.name)}${underline}</span></h1>
        <p>${esc(p.role)}<br>${esc(p.intro)}</p>
        <div class="actions">${work?.items.length ? `<a class="button" href="#selected">${see} ${icon('go')}</a>` : ''}
        ${about ? `<a class="text-link" href="${link(about)}">${esc(about.title)} ${icon('out')}</a>` : ''}</div>
      </div>${portrait()}</section>${sections
        .filter((s) => s.items.length)
        .map((s) => list(s, true))
        .join('')}`;
  }
  function detail(item) {
    const s = item.parent,
      items = s.items.filter((i) => !i.url),
      i = items.indexOf(item);
    const prevText = s === work ? prevProject : prev,
      nextText = s === work ? nextProject : next;
    return `<article class="story"><a class="back" href="${link(s)}">${icon('left')}${esc(s.title)}</a>
      <div class="meta">${esc(item.category)}${item.date ? ` · <time datetime="${item.date}">${item.date.replaceAll('-', '.')}</time>` : ''}</div>
      <h1>${esc(item.title)}</h1>
      ${item.cover ? `<p class="dek">${esc(item.summary)}</p><img class="feature" src="${path(item.cover)}" alt="${esc(item.alt)}">` : ''}
      <div class="prose">${item.html}</div>
      <nav class="siblings" aria-label="${esc(s.title)}">
      ${i > 0 ? `<a rel="prev" href="${link(items[i - 1])}"><small>${icon('left')} ${prevText}</small>${esc(items[i - 1].title)}</a>` : ''}
      ${i + 1 < items.length ? `<a rel="next" href="${link(items[i + 1])}"><small>${nextText} ${icon('go')}</small>${esc(items[i + 1].title)}</a>` : ''}
      </nav></article>`;
  }
  function inside(s) {
    if (s.parent) return detail(s);
    const collection = s === work || s === notes;
    const contacts =
      s === contact && p.email
        ? `<div class="address"><a href="mailto:${esc(p.email)}">${esc(p.email)}</a>
      <button class="copy" hidden aria-label="${copy}" title="${copy}" data-done="${copied}" data-error="${manual}">${icon('copy')}</button></div><div role="status">${site.demo ? 'This example address does not receive mail.' : ''}</div>
      `
        : '';
    return `<div class="inner ${collection ? 'collection' : s === about || s === contact ? 'profile' : 'story'}">
      <div><h1>${esc(s.title)}</h1><div class="prose">${s.html}</div>${contacts}${s === contact ? p.links.map((x) => `<a class="text-link" href="${esc(x.url)}">${esc(x.label)} ${icon('out')}</a>`).join(' ') : ''}</div>
      ${collection ? list(s) : s === about || s === contact ? portrait() : ''}</div>`;
  }
  const title = page ? `${page.title} · ${p.name}` : `${p.name} · ${p.brand}`;
  return `<!doctype html>
<html lang="${lang}" ${themeAttributes(site)}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(page?.summary ?? p.role + ' ' + p.intro)}">
<link rel="icon" href="${path('static/flower.svg')}"><link rel="stylesheet" href="${path('static/site.css')}">
<link rel="stylesheet" href="${path('static/theme.css')}">
<script defer src="${path('static/enhance.js')}"></script></head><body>${header}<main tabindex="-1" class="wrap" id="main">${page ? inside(page) : landing()}</main>${footer}</body></html>`;
}
