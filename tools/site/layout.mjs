import { themeAttributes } from '../theme/theme.mjs';
import { href, local } from './content.mjs';
import { esc } from './view.mjs';
import { icon } from '../ui/icons.mjs';

export function layout(site, from) {
  const { lang, profile: p, sections } = site;
  const path = (to) => esc(local(from, to));
  const dest = (item) =>
    `href="${esc(href(from, item))}"${item.url ? ' target="_blank" rel="noopener noreferrer"' : ''}`;
  const directory = path('portfolio/index.html'),
    home = path('index.html');
  const topics = ['#ba7145', '#648469', '#9672a0', '#53869c'];
  const entries = sections.map((s, i) => ({
    ...s,
    color: 'color-mix(in srgb, var(--sage) 58%, ' + topics[i % topics.length] + ')',
    brief: s.teaser || s.description || (s.url ? new URL(s.url).hostname : ''),
    attrs: `data-id="${esc(s.id)}" ${dest(s)}`,
    label: icon(s.icon) + esc(s.title) + (s.url ? icon('outbound') : ''),
  }));
  function render({ title, content, scene = '', head = '', after = '', description, hint }) {
    const brand = esc(p.brand);
    return `<!doctype html>
<html lang="${lang}" ${themeAttributes(site)}><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)} · ${brand}</title><meta name="description" content="${esc(description || p.role + ' ' + p.intro)}">
<link rel="icon" href="${path('static/mark.svg')}"><link rel="stylesheet" href="${path('static/portfolio.css')}">
<link rel="stylesheet" href="${path('study/study.css')}">
<link rel="stylesheet" href="${path('static/theme.css')}">
<script defer src="${path('static/enhance.js')}"></script>
<script defer src="${path('static/navigation.js')}"></script>
${head}</head><body data-initial="${scene}">
<a class="skip" href="#main">Skip to content</a><div class="page">
<header><a href="${home}" class="brand"><span class="seal">${icon('cube')}</span><span>${brand} Studio<small>Personal portfolio</small></span></a>
<nav aria-label="Portfolio view"><div class="modes">
<a id="studioMode" href="${home}" ${scene ? 'class="active" aria-current="page"' : ''}>${icon('cube')} Studio</a>
<a id="readMode" href="${directory}" ${scene ? '' : 'class="active" aria-current="page"'}>${icon('layout')} 2D View</a>
</div></nav></header>
<main id="main" tabindex="-1">${content}</main>
<footer>${hint}<span>© ${new Date().getFullYear()} ${brand}</span></footer></div>${after}</body></html>`;
  }
  return { path, dest, entries, directory, home, render };
}
