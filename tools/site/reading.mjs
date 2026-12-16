import { layout } from './layout.mjs';
import { esc, projectMeta } from './view.mjs';
import { icon } from '../ui/icons.mjs';

function directoryPage(site, { home, entries }) {
  const p = site.profile;
  const [first, ...last] = p.name.split(' ');
  const title = last.length ? esc(first) + ' <em>' + esc(last.join(' ')) + '.</em>' : esc(first);
  return `<div class="index"><div class="bio"><div><h1>${title}</h1><p class="byline">${esc(p.role)}</p></div>
 <div><p>${esc(p.intro)}</p><a href="${home}" class="textlink">${icon('cube')} Visit the studio</a></div></div>
 <div class="rule"><h2>Portfolio</h2><button id="clearIndex" hidden>Reset explored sections</button></div>
 <nav class="directory" aria-label="Portfolio sections">${entries
   .map(
     (s) => `
 <a class="entry" ${s.attrs} style="--topic:${s.color}"><span class="stamp">${icon(s.icon)}</span>
 <span class="row"><span class="name">${esc(s.title)}</span><span class="summary"><span>${esc(s.description || s.brief)}</span><span class="brief">${esc(s.brief)}</span></span></span>
 ${icon(s.url ? 'outbound' : 'arrow')}</a>`,
   )
   .join('')}</nav></div>`;
}
function collection(section, { path, dest }) {
  if (!section.items.length) return `<p>Nothing here yet.</p>`;
  const gallery = section.type === 'work';
  const cats = [...new Set(section.items.map((i) => i.category))];
  const filters =
    cats.length < 2
      ? ''
      : `<div class="filters" role="group" aria-label="Filter by category" hidden>
 ${['', ...cats].map((v) => `<button data-value="${esc(v)}" aria-pressed="${!v}">${esc(v || 'All')}</button>`).join('')}</div>`;
  return `${filters}<ul class="${gallery ? 'gallery' : 'journal'}">${section.items
    .map(
      (i) => `
 <li data-category="${esc(i.category)}"><a ${dest(i)}${gallery && !i.cover ? ' class="project-text"' : ''}>
 ${gallery ? (i.cover ? `<img src="${path(i.cover)}" alt="${esc(i.alt)}" width="1200" height="850">` : `<span class="project-meta">${esc(projectMeta(i))}</span>`) : `<time datetime="${i.date}">${i.date.replaceAll('-', '.')}</time>`}
 <div><h2>${esc(i.title)}</h2><p>${esc(gallery && i.cover ? projectMeta(i) : i.summary)}</p></div>${icon(i.url ? 'outbound' : 'arrow')}</a></li>`,
    )
    .join('')}</ul>`;
}
function contact(site) {
  const p = site.profile;
  return `<section class="article-row"><h2>${p.email ? 'Email' : 'Links'}</h2><div>${
    p.email
      ? `<div class="address"><a href="mailto:${esc(p.email)}">${esc(p.email)}</a>
 <button class="copy" hidden aria-label="Copy email" data-done="Email copied" data-error="Select the address to copy it">${icon('copy')}</button></div>
 <p role="status">${site.demo ? 'This example address does not receive mail.' : ''}</p>`
      : ''
  }
 ${p.links.map((x) => `<a class="textlink" href="${esc(x.url)}">${esc(x.label)} ${icon('outbound')}</a>`).join(' ')}</div></section>`;
}
// Only split on headings emitted by Markdown. Profile HTML is escaped by markdown-it.
function body(html) {
  const [lead, ...blocks] = html.split(/^<h2>/m);
  return (
    `<div class="intro prose">${lead}</div>` +
    blocks
      .map((block) => {
        const end = block.indexOf('</h2>');
        return `<section class="article-row"><h2>${block.slice(0, end)}</h2><div class="prose">${block.slice(end + 5)}</div></section>`;
      })
      .join('')
  );
}
function article(site, page, ui) {
  const { path, dest, directory, entries } = ui;
  const section = page.parent || page;
  const n = entries.findIndex((s) => s.id === section.id);
  const current = entries[n];
  const menu = entries
    .map((s, i) => `<a ${s.attrs}${i === n ? ' aria-current="page"' : ''}>${s.label}</a>`)
    .join('');
  const back = `<a class="back" href="${directory}" data-desk="${path('desk/index.html')}" data-label="Back to my desk">${icon('back')}<span>Back to 2D portfolio</span></a>`;
  let content = body(page.html),
    next = '';
  if (page.parent) {
    const items = section.items.filter((i) => !i.url);
    const i = items.indexOf(page);
    content =
      `<div class="metadata"><a ${dest(section)}>${icon('back')} ${esc(section.title)}</a> · ${esc(page.category)}${page.date ? ` · <time>${page.date}</time>` : ''}</div>` +
      (page.cover
        ? `<p class="intro">${esc(page.summary)}</p><img class="feature" src="${path(page.cover)}" alt="${esc(page.alt)}">`
        : '') +
      content;
    next = `${items[i - 1] ? `<a rel="prev" ${dest(items[i - 1])}>${icon('back')} ${esc(items[i - 1].title)}</a>` : `<a class="back" ${dest(section)}>${icon('back')} ${esc(section.title)}</a>`}
 ${items[i + 1] ? `<a rel="next" ${dest(items[i + 1])}>${esc(items[i + 1].title)} ${icon('arrow')}</a>` : ''}`;
  } else {
    if (['work', 'notes'].includes(section.type)) content += collection(section, ui);
    if (section.type === 'contact') content += contact(site);
    const following = entries[(n + 1) % entries.length];
    next =
      back +
      (entries.length === 1
        ? ''
        : `<a ${following.attrs}>Next · ${esc(following.title)} ${icon(following.url ? 'outbound' : 'arrow')}</a>`);
  }
  return `<div class="article-layout"><aside>${back}<nav aria-label="All sections">${menu}</nav>
 <details><summary>All sections ${icon('chevron')}</summary><div class="section-menu">${menu}</div></details></aside>
 <article style="--topic:${current.color}"><div class="kicker"><span class="stamp">${icon(section.icon)}</span> ${String(n + 1).padStart(2, '0')} / ${esc(section.title)}</div>
 <h1>${esc(page.title)}</h1>${content}<nav class="next" aria-label="Article navigation">${next}</nav></article></div>`;
}
export function readingPage(site, page) {
  const ui = layout(site, page?.path || 'portfolio/index.html');
  const { render, path, directory, home } = ui;
  return render({
    title: page?.title || 'Portfolio',
    description: page?.summary || page?.description,

    content: `<section id="reading" data-order="${page ? 3 + site.sections.indexOf(page.parent ?? page) + (page.parent?.items.indexOf(page) + 1 || 0) / 1000 : 2}">${page ? article(site, page, ui) : directoryPage(site, ui)}</section>`,
    hint: page
      ? `<a class="back" href="${directory}" data-desk="${path('desk/index.html')}" data-label="Back to my desk">${icon('back')}<span>Back to 2D portfolio</span></a>`
      : `<a class="back" href="${home}">${icon('cube')} Studio</a>`,
  });
}
