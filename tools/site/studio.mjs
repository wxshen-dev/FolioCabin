import { layout } from './layout.mjs';
import { esc } from './view.mjs';
import { icon } from '../ui/icons.mjs';
import { opening, openingStyles } from './opening/index.mjs';

export function studioPage(site, from, shared = false) {
  const { profile: p, index } = site;
  const { path, directory, render, entries } = layout(site, from);
  const desk = from === 'desk/index.html';
  const heading = p.headline ?? ['A little space', 'for big ideas.'];
  const accent = heading[1].startsWith('for ') ? 'for ' : '';
  const roles = (p.roles ?? [p.role])
    .map((v, i) => (i ? esc(v) : `<b>${esc(v)}</b>`))
    .join(' <span>/</span> ');
  const links = entries
    .map((s) => `<a ${s.attrs} data-teaser="${esc(s.brief)}" style="--topic:${s.color}">${s.label}</a>`)
    .join('');
  const decals = entries.map((s) => `<a ${s.attrs}><span>${esc(s.title)}</span></a>`).join('');
  const control = (id, key, label, alternate, second) =>
    `<button class="round" id="${id}" title="${label}" aria-label="${label}" ${alternate ? `data-off="${label}" data-on="${alternate}"` : ''}>${icon(key)}${second ? icon(second) : ''}</button>`;
  const stickers = 'Laptop stickers';
  const explore = 'Explore my studio';
  const roomHint = 'Drag to rotate · Click to explore';
  const deskHint = 'Choose a sticker to explore';
  const touchHint = 'Tap to preview · Tap again to open';
  const fallback = `<nav class="shortcuts" aria-label="${stickers}">${links}</nav>`;
  return render({
    scene: desk ? 'computer' : 'room',
    title: desk ? 'Desk' : 'Personal portfolio',
    after: opening(esc(p.brand), directory, shared),
    head: `${openingStyles}<script type="application/json" id="manifest">${JSON.stringify(index).replaceAll('<', '\\u003c')}</script>
<script defer src="${path('study/viewer.js')}"></script>`,
    content: `<section id="hero" aria-label="${explore}" class="${desk ? 'desk' : ''}">
 <div class="copy welcome">
 <div class="kicker"><i aria-hidden="true"></i> Welcome to my digital workspace</div>
 <h1>${esc(heading[0])}<br>${accent}<em>${esc(heading[1].slice(accent.length))}</em></h1>
 <p>Hi, I’m ${esc(p.name)}. ${esc(p.intro)}</p>
 <div class="calls"><a class="primary" data-view="computer" href="${path('desk/index.html')}">${explore} ${icon('arrow')}</a><a class="textlink" href="${directory}">Quick 2D view</a></div>
 <div class="signature">${roles}</div></div>
 <div class="copy deskcopy">
 <h1>Pick a sticker.<br><em>Get to know&nbsp;me.</em></h1>
 <div id="preview" aria-live="polite"><div class="kicker" id="preview-tag">Desk notes</div>
 <h2 id="preview-name">The laptop is the map.</h2>
 <p id="preview-desc" data-touch="${touchHint}">Hover or tap a sticker to explore.</p>
 <a id="preview-open" hidden>Open ${icon('arrow')}</a></div>
 <nav class="shortcuts" aria-label="${stickers}">${links}</nav></div>
 <div class="room"><div id="stage">
 <div class="objects"><button data-view="person" data-greet="Say hello">Portrait</button>${index.studio.pet ? '<button data-shell="study" data-view="cat">' + 'Cat' + '</button><button data-shell="orbital" data-view="cat">' + 'Rover cat' + '</button>' : ''}${index.studio.paintings.map((id) => '<button data-shell="study" data-view="' + esc(id) + '">' + (id === 'hills' ? 'Hills' : 'Bird') + '</button>').join('')}<button data-shell="orbital" data-view="earth">Earth view</button><button data-shell="orbital" data-view="orrery">Orrery</button></div>
 <canvas id="scene" tabindex="0" role="button" aria-label="${explore}" aria-describedby="hint"></canvas>
 <div id="error" hidden><p>3D is unavailable. Browse the sections below.</p>${fallback}</div>
 <noscript>${fallback}</noscript>
 <div id="tip" hidden></div><nav id="decals" aria-label="${stickers}">${decals}</nav>
 <div id="extras" inert><button id="leave">${icon('back')} <span><span class="prefix">Back to </span><span class="place">studio</span></span></button></div></div>
 <div class="controls" role="group" aria-label="Studio controls">
 <span class="caption">Everyday Studio</span>
 <button id="swapRoom" class="round" aria-haspopup="dialog" title="Rooms" aria-label="Rooms">${icon('cube')}<span>Rooms</span></button>
 ${control('light', 'moon', 'Switch to night', 'Switch to day', 'sun')}
 ${control('orbit', 'orbit', 'Orbit studio', 'Stop orbit')}
 ${control('coffee', 'coffee', 'Computer and coffee', 'Return to studio')}
 ${control('motion', 'pause', 'Pause animation', 'Play animation', 'play')}
 <span class="separator"></span>${control('out', 'minus', 'Zoom out')}${control('in', 'plus', 'Zoom in')}${control('reset', 'reset', 'Reset camera')}
 </div></div>
 <dialog id="rooms" aria-labelledby="roomsTitle" aria-describedby="roomsNote">
  <div class="roomTitle"><h2 id="roomsTitle">Choose a room</h2><button type="button" aria-label="Close" class="closeRooms">×</button></div>
  <div class="roomModes" hidden><button data-change="room" aria-pressed="true">Room only</button><button data-change="preset" aria-pressed="false">Full preset</button></div>
  <p id="roomsNote"></p><div class="roomCards"></div>
 </dialog></section>`,
    hint: `<div id="hint">${icon('cursor')}<span data-room="${roomHint}" data-desk="${deskHint}" data-touch="${touchHint}">${desk ? deskHint : roomHint}</span></div>`,
  });
}
