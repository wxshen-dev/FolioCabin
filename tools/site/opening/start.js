import { requestedLook } from '../../study/rooms/request.mjs';
import { applyTheme } from '../../theme/theme.mjs';

// Inline the opening so it can move and offer a real 2D link while viewer.js downloads.
const cover = document.getElementById('opening');
const page = document.querySelector('.page');
const skip = document.querySelector('.skip');
const label = cover.querySelector('[role=status]');
const meter = cover.querySelector('[role=progressbar]');
const bar = cover.querySelector('.level');
const amount = cover.querySelector('.amount');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
const initial = root.dataset.startRoom;
let saved;
try {
  saved = JSON.parse(sessionStorage.getItem('folio:' + document.getElementById('studioMode').href));
} catch {}
const request = requestedLook(initial, new URL(location.href), saved || {});
const presets = __PRESET_ROOMS__;
const preset =
  cover.hasAttribute('data-shared') && Object.hasOwn(presets, request.preset)
    ? presets[request.preset]
    : initial;
const art = new Map([...cover.querySelectorAll('template')].map((t) => [t.dataset.art, t]));
const room = art.has(request.room) ? request.room : preset;
cover.dataset.room = room;
const setting = {
  loft: 'Setting up the turntable…',
  nordic: 'Setting up the easel…',
  forest: 'Warming the cabin…',
  garden: 'Preparing the tea…',
  orbital: 'Entering orbit…',
  ink: 'Opening the moon window…',
};
cover.querySelector('.sheet').prepend(art.get(room).content);
for (const template of art.values()) template.remove();
applyTheme(root, room);
document.body.classList.toggle('night', !!saved?.night);

let target = 0,
  value = 0,
  tick = 0;
function advance(to, status) {
  if (to <= target) return;
  target = to;
  if (status) label.textContent = status;
  const from = value,
    start = performance.now();
  const duration = reduced.matches || to === 100 ? 0 : 360;
  bar.style.transition = 'transform ' + duration + 'ms cubic-bezier(.28,.67,.38,1)';
  bar.style.transform = 'scaleX(' + to / 100 + ')';
  cancelAnimationFrame(tick);
  function draw() {
    const t = duration ? Math.min(1, (performance.now() - start) / duration) : 1;
    value = from + (to - from) * (1 - Math.pow(1 - t, 2.6));
    const percent = String(Math.floor(value));
    if (percent !== meter.getAttribute('aria-valuenow')) {
      amount.textContent = percent + '%';
      meter.setAttribute('aria-valuenow', percent);
    }
    if (t < 1) tick = requestAnimationFrame(draw);
  }
  draw();
}

function finish(ready) {
  clearTimeout(slow);
  document.removeEventListener('folio:loading', progress);
  cancelAnimationFrame(tick);
  page.inert = skip.inert = false;
  if (cover.contains(document.activeElement)) document.getElementById('main').focus({ preventScroll: true });
  if (!ready) return cover.remove();
  advance(100, 'Welcome in.');
  if (reduced.matches || !cover.animate) return cover.remove();
  cover.inert = true;
  const options = { duration: 410, easing: 'cubic-bezier(.35,0,.22,1)', fill: 'forwards' };
  cover.querySelector('.sheet').animate(
    [
      { opacity: 1, transform: 'none' },
      { opacity: 0, transform: 'translateY(-10px)' },
    ],
    options,
  );
  const fade = cover.animate([{ opacity: 1 }, { opacity: 0 }], options);
  fade.onfinish = fade.oncancel = () => cover.remove();
}
let started = false;
function progress({ detail: { percent, status } }) {
  started = true;
  if (percent === 100 || percent < 0) finish(percent === 100);
  else advance(percent, percent === 18 ? (setting[room] ?? status) : status);
}
document.addEventListener('folio:loading', progress);
// Deferred scripts must have started by this event, even on a slow network.
document.addEventListener(
  'DOMContentLoaded',
  () => {
    if (started) return;
    document.body.classList.add('fallback');
    document.getElementById('hero').classList.remove('desk');
    document.getElementById('error').hidden = false;
    finish(false);
  },
  { once: true },
);
cover.querySelector('a').addEventListener('click', (event) => event.stopPropagation());
const slow = setTimeout(() => {
  label.textContent = 'Still preparing the studio…';
}, 9500);
page.inert = skip.inert = true;
cover.hidden = false;
advance(6);
