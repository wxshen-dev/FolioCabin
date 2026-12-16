import { applyTheme } from '../theme/theme.mjs';
import { glidePage, selectRow, slidePage, reduced } from '../ui/motion.ts';

const $ = (s) => document.querySelector(s);
const hero = $('#hero'),
  main = $('main'),
  home = $('#studioMode'),
  read = $('#readMode');
const base = new URL('.', home.href);
const key = 'folio:' + home.href;
const footer = $('footer');
const title = document.title,
  description = $('meta[name=description]'),
  summary = description.content;
const pages = new Map();
let current = location.pathname,
  request = 0;
const isFile = location.protocol === 'file:';

function get(attr, initial) {
  try {
    return JSON.parse(sessionStorage.getItem(key + attr)) ?? initial;
  } catch {
    return initial;
  }
}
function save(attr, value) {
  try {
    sessionStorage.setItem(key + attr, JSON.stringify(value));
  } catch {}
}
function absolute(root, url) {
  for (const a of root.querySelectorAll('a[href]')) a.href = new URL(a.getAttribute('href'), url);
  for (const a of root.querySelectorAll('a[data-desk]')) a.dataset.desk = new URL(a.dataset.desk, url).href;
  for (const img of root.querySelectorAll('img[src]')) img.src = new URL(img.getAttribute('src'), url);
}
function redraw() {
  const seen = get(':seen', []);
  document.querySelectorAll('.entry,.shortcuts a,#decals a').forEach((a) => {
    const done = seen.includes(a.dataset.id);
    a.classList.toggle('explored', done);
    a.toggleAttribute('data-last', seen.at(-1) === a.dataset.id);
    if (done) a.setAttribute('aria-description', 'Explored');
    else a.removeAttribute('aria-description');
  });
  if ($('#clearIndex')) $('#clearIndex').hidden = !seen.length;
  document.dispatchEvent(new CustomEvent('folio:explored', { detail: seen }));
}
function sync() {
  const directory = $('.directory');
  const desk = !!$('article') && get(':source') === 'desk';
  if (desk)
    for (const a of document.querySelectorAll('a[data-desk]')) {
      a.href = a.dataset.desk;
      a.querySelector('span').textContent = a.dataset.label;
    }
  const studio = !$('#reading') || desk;
  for (const b of [home, read]) {
    const active = (b === home) === studio;
    b.classList.toggle('active', active);
    if (active) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
  const nav = $('aside nav');
  if (nav) selectRow(nav, nav.querySelector('[aria-current]')?.dataset.id);
  if (directory)
    $('#clearIndex').onclick = () => {
      save(':seen', []);
      redraw();
    };
  redraw();
}
function visit(link) {
  if (!link.dataset.id) return;
  if ($('.directory')) save(':source', 'directory');
  else if (hero && !hero.hidden) save(':source', 'desk');
  const seen = get(':seen', []).filter((id) => id !== link.dataset.id);
  save(':seen', [...seen, link.dataset.id]);
  redraw();
}
// Direct article URLs require no scene JavaScript. After entering the studio,
// keep its WebGL context and scroll-independent header alive between pages.
// A same-document navigation also rebases relative favicons in Chrome.
const favicon = $('head link[rel="icon"]');
if (favicon) favicon.href = new URL(favicon.getAttribute('href'), location.href).href;
absolute($('.page'), location.href);
const studioHint = hero ? $('#hint') : null;
if (!hero) {
  const saved = get('', {});
  if (saved.configuredRoom === document.documentElement.dataset.startRoom)
    applyTheme(document.documentElement, saved.room);
  document.body.classList.toggle('night', !!saved.night);
}
const sceneAt = (url) => {
  if (!hero) return '';
  if (
    url.pathname === base.pathname ||
    url.pathname === home.pathname ||
    url.pathname === base.pathname + 'study/index.html'
  )
    return 'room';
  if (url.pathname === base.pathname + 'desk/index.html') return 'computer';
  return '';
};
async function load(url) {
  if (!pages.has(url.pathname)) {
    const result = await fetch(url, { credentials: 'same-origin' });
    if (!result.ok) throw Error('Page unavailable');
    const text = await result.text();
    if (pages.size >= 12) pages.delete(pages.keys().next().value);
    pages.set(url.pathname, text);
  }
  const template = document.createElement('template');
  template.innerHTML = pages.get(url.pathname);
  const fragment = template.content;
  const reading = fragment.querySelector('#reading'),
    bottom = fragment.querySelector('footer');
  if (!reading || !bottom) throw Error('Expected portfolio page');
  absolute(reading, url);
  absolute(bottom, url);
  return {
    reading,
    bottom,
    title: fragment.querySelector('title').textContent,
    description: fragment.querySelector('meta[name=description]').content,
  };
}
function showPage(page) {
  const old = $('#reading');
  if (hero) hero.hidden = true;
  if (old?.querySelector('article') && page.reading.querySelector('article')) {
    old.querySelector('article').replaceWith(page.reading.querySelector('article'));
    old.dataset.order = page.reading.dataset.order;
    old.querySelector('details').open = false;
    const active = page.reading.querySelector('aside a[aria-current]').dataset.id;
    for (const a of old.querySelectorAll('aside a[data-id]')) {
      if (a.dataset.id === active) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
  } else if (old) old.replaceWith(page.reading);
  else main.append(page.reading);
  footer.replaceChildren(...page.bottom.childNodes);
  document.title = page.title;
  description.content = page.description;
  document.dispatchEvent(new Event('folio:content'));
}
async function navigate(url, pop, delay = 0) {
  const id = ++request,
    scene = sceneAt(url);
  let page;
  try {
    [page] = await Promise.all([scene ? null : load(url), new Promise((r) => setTimeout(r, delay))]);
  } catch {
    if (id === request) pop ? location.reload() : location.assign(url.href);
    return;
  }
  if (id !== request) return;
  const from = Number($('#reading')?.dataset.order ?? (document.body.dataset.view === 'computer' ? 1 : 0));
  const to = page ? Number(page.reading.dataset.order) : scene === 'computer' ? 1 : 0;
  slidePage(from, to, () => {
    if (id !== request) return;
    if (!pop) history.pushState({}, '', url);
    current = url.pathname;
    if (page) showPage(page);
    else {
      $('#reading')?.remove();
      hero.hidden = false;
      document.body.dataset.initial = scene;
      if (!studioHint.isConnected) footer.replaceChildren(studioHint, footer.lastElementChild);
      document.title = title;
      description.content = summary;
    }
    sync();
    document.dispatchEvent(new Event('folio:route'));
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  });
}
document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href]');
  if (!link || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)
    return;
  visit(link);
  if (isFile || link.target === '_blank' || link.hasAttribute('download') || link.hasAttribute('data-view'))
    return;
  const url = new URL(link.href);
  if (
    url.origin !== base.origin ||
    !url.pathname.startsWith(base.pathname) ||
    !url.pathname.endsWith('/index.html') ||
    url.hash
  )
    return;
  if (!hero && (url.href === home.href || link.dataset.desk === url.href)) return;
  if (hero && !document.body.dataset.ready) return;
  e.preventDefault();
  navigate(url, false, !reduced.matches && link.closest('#decals,.deskcopy') ? 150 : 0);
});
window.addEventListener('popstate', () => {
  if (!isFile && location.pathname !== current) navigate(new URL(location.href), true);
});
window.addEventListener('pageshow', redraw);
sync();
if (isFile || !hero) glidePage($('article') || main, 24, 320);
