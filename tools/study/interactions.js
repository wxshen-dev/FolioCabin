import { Vector3 } from 'three';
import { selectRow, glide } from '../ui/motion.ts';
import { icon } from '../ui/icons.mjs';

const $ = (q) => document.querySelector(q);
export function shortcuts(screen, schedule, on) {
  const items = [...document.querySelectorAll('.deskcopy .shortcuts a')];
  const decals = [...$('#decals').children];
  const panel = $('#preview'),
    open = $('#preview-open'),
    name = $('#preview-name'),
    desc = $('#preview-desc'),
    tag = $('#preview-tag');
  if (matchMedia('(pointer:coarse)').matches) desc.textContent = desc.dataset.touch;
  const start = [name.textContent, desc.textContent, tag.textContent];
  let timer,
    active = -1,
    touched = -1;
  const nav = items[0].parentElement;
  function hover(link) {
    screen.hover(link);
    schedule();
  }
  function resetTouch() {
    hover(null);
    touched = -1;
    highlight(-1);
  }
  function highlight(i) {
    clearTimeout(timer);
    if (active === i) return;
    const dir = i < active ? -1 : 1;
    active = i;
    const link = items[i];
    selectRow(nav, link?.dataset.id);
    items.forEach((el, j) => el.classList.toggle('selected', i === j));
    screen.highlight(link);
    open.hidden = !link;
    panel.style.setProperty('--topic', link?.style.getPropertyValue('--topic') || 'var(--rule)');
    name.textContent = link ? decals[i].textContent : start[0];
    desc.textContent = link ? link.dataset.teaser : start[1];
    tag.textContent = link ? String(i + 1).padStart(2, '0') + ' / Portfolio' : start[2];
    for (const n of [tag, name, desc, open]) glide(n, dir * 12, 205);
    if (link) {
      open.setAttribute('aria-label', open.textContent.trim() + ' · ' + name.textContent);
      open.href = link.href;
      open.dataset.id = link.dataset.id;
      open.target = link.target;
      open.rel = link.rel;
      open.querySelector('svg').outerHTML = icon(link.target ? 'outbound' : 'arrow');
    }
    schedule();
  }
  function defer() {
    clearTimeout(timer);
    if (touched < 0) timer = setTimeout(() => highlight(-1), 150);
  }
  for (const group of [items, decals]) {
    group.forEach((el, i) => {
      on(el, 'focus', () => highlight(i));
      on(el, 'pointerenter', (e) => {
        if (e.pointerType !== 'touch') {
          hover(el);
          touched = -1;
          highlight(i);
        }
      });
      on(el, 'pointerleave', (e) => {
        if (e.pointerType === 'touch') return;
        hover(null);
        if (!el.matches(':focus-visible')) defer();
      });
      on(el, 'blur', (e) => {
        if (e.relatedTarget !== open) defer();
      });
      let touch = false;
      on(el, 'pointerdown', (e) => {
        touch = e.pointerType === 'touch';
      });
      on(el, 'click', (e) => {
        if (touch && e.detail > 0 && group === decals && touched !== i) {
          e.preventDefault();
          touched = i;
          highlight(i);
        } else {
          touched = -1;
          highlight(i);
        }
        touch = false;
      });
    });
  }
  for (const type of ['pointerenter', 'focusin']) on(panel, type, () => clearTimeout(timer));
  for (const type of ['pointerleave', 'focusout']) on(panel, type, defer);
  on(window, 'blur', resetTouch);
  on($('#scene'), 'pointerdown', resetTouch);
  on(document, 'folio:route', resetTouch);
  return resetTouch;
}
export function interactions({ screen, room, camera, canvas, view, go, rotate, zoom, on }) {
  const marks = [
    ['computer', screen.target, 0.586, 0.341],
    ['person', [0, 1.138, 0.011], 0.445, 0.486],
    ...room.marks,
    ...(room.pet ? [['cat', room.pet.target, 0.59, 0.365]] : []),
  ].filter(([id]) => ['lamp', 'computer'].includes(id) || $('[data-view="' + id + '"]'));
  const tip = $('#tip');
  const labels = { computer: $('.primary').textContent.trim() };
  const fingers = new Map();
  let drag, pinch;
  function hit(e) {
    const here = view();
    if (!['room', 'person', 'computer'].includes(here)) return;
    if (here === 'room' && (camera.position.z < -1.29 || camera.position.x < -1.53)) return;
    const { left, top, width, height } = canvas.getBoundingClientRect();
    const x = e.clientX - left,
      y = e.clientY - top;
    for (const [id, p, w, h, wall] of marks) {
      if (here !== 'room' && !['person', 'computer'].includes(id)) continue;
      const point = new Vector3(...p);
      const scale =
        (height * camera.userData.distance) /
        (-2 * point.clone().applyMatrix4(camera.matrixWorldInverse).z * camera.userData.field);
      point.project(camera);
      const cx = ((point.x + 1) * width) / 2,
        cy = ((1 - point.y) * height) / 2;
      // A rounded hit area avoids the lamp and the wall art by her hair.
      if (
        id === 'person' &&
        ((x - cx) / Math.max(20, 0.5 * w * scale)) ** 2 + ((y - cy) / Math.max(19, 0.5 * h * scale)) ** 2 > 1
      )
        continue;
      // A painted window can fill most of a wall. Intersect its actual plane
      // so the sun and the pavilion remain tappable even after orbiting.
      if (wall) {
        const ray = new Vector3((2 * x) / width - 1, 1 - (2 * y) / height, 0.5)
          .unproject(camera)
          .sub(camera.position)
          .normalize();
        const axis = wall.axis;
        if (ray[axis] >= -1e-5) continue;
        const center = new Vector3(...p);
        const t = (center[axis] - camera.position[axis]) / ray[axis];
        if (t < 0) continue;
        const local = ray.multiplyScalar(t).add(camera.position).sub(center);
        const u = (2 * local[axis === 'x' ? 'z' : 'x']) / w;
        const v = (2 * local.y) / h;
        if (wall.round ? u * u + v * v > 1 : Math.abs(u) > 1 || Math.abs(v) > 1) continue;
      }
      if (wall || (Math.abs(x - cx) < Math.max(18, w * scale) && Math.abs(y - cy) < Math.max(18, h * scale)))
        return here !== 'room' && id === 'computer'
          ? undefined
          : { id, x: Math.max(64, Math.min(width - 64, cx)), y: Math.max(40, cy - h * scale - 10) };
    }
  }
  function distance() {
    const [a, b] = fingers.values();
    return Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
  }
  on(canvas, 'pointerdown', (e) => {
    if (e.button !== 0) return;
    tip.hidden = true;
    canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, e);
    if (fingers.size === 1) drag = e;
    else {
      drag = null;
      pinch = distance();
    }
  });
  on(canvas, 'pointermove', (e) => {
    if (!fingers.has(e.pointerId)) {
      if (e.pointerType === 'touch') return;
      const obj = hit(e);
      tip.hidden = !obj;
      canvas.style.cursor = obj ? 'pointer' : 'grab';
      if (obj) {
        tip.textContent =
          obj.id === 'lamp'
            ? $('#light').title
            : obj.id === 'person' && $('#motion').getAttribute('aria-pressed') !== 'true'
              ? $('[data-view="person"]').dataset.greet
              : labels[obj.id] || $('[data-view="' + obj.id + '"]').textContent;
        tip.style.left = obj.x + 'px';
        tip.style.top = obj.y + 'px';
      }
      return;
    }
    fingers.set(e.pointerId, e);
    if (fingers.size >= 2) {
      const d = distance();
      if (d > 0 && pinch > 0) zoom(pinch / d);
      pinch = d;
    } else if (drag) {
      const dx = e.clientX - drag.clientX,
        dy = e.clientY - drag.clientY;
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      drag = { clientX: e.clientX, clientY: e.clientY, moved: true };
      rotate(dx, dy);
    }
  });
  on(canvas, 'pointerleave', () => (tip.hidden = true));
  on(canvas, 'lostpointercapture', (e) => {
    if (fingers.delete(e.pointerId)) drag = null;
  });
  on(canvas, 'pointerup', (e) => {
    fingers.delete(e.pointerId);
    if (drag && !drag.moved && view()) {
      const item = hit(e);
      if (item?.id === 'lamp') $('#light').click();
      else if (item || view() === 'room') go(item?.id || 'computer');
    }
    drag = null;
  });
  on(canvas, 'wheel', (e) => {
    if (e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    zoom(Math.exp(Math.min(0.2, Math.max(-0.2, e.deltaY * 0.0014))));
  });
  on(canvas, 'keydown', (e) => {
    const step = { ArrowRight: [-14, 0], ArrowLeft: [14, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key];
    if (step) rotate(...step);
    else if (e.key === 'Enter' || e.key === ' ') go(view() === 'room' ? 'computer' : 'room', true);
    else if (e.key === 'Home') $('#reset').click();
    else if (['+', '=', '-'].includes(e.key)) zoom(e.key === '-' ? 1.14 : 1 / 1.14);
    else return;
    e.preventDefault();
  });
}
