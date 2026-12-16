import * as T from 'three';
import { notebook } from './notebook.js';
import { plane } from './model.js';
import { paper } from './paint.js';
import { cutWidth, cutHeight, decal } from './sticker-art.js';

const bleed = 64;
const navy = { paper: '#fff0d6', tab: '#234967', text: '#fff2cf' };
const apricot = { paper: '#fff0d3', tab: '#ffe3ba', text: '#392134' };
// Only a pointer hovering over a sticker can illuminate its edge.
function shine(mask) {
  const width = cutWidth + bleed * 2,
    height = cutHeight + bleed * 2;
  return paper(width, height, (c) => {
    c.shadowColor = '#ffb324';
    c.shadowBlur = 29;
    for (let j = 0; j < 3; j++) c.drawImage(mask, bleed, bleed);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = '#ffbc38';
    c.fillRect(0, 0, width, height);
    c.globalCompositeOperation = 'source-over';
    c.shadowColor = '#fff8aa';
    c.shadowBlur = 11;
    for (let i = 0; i < 9; i++)
      c.drawImage(mask, bleed + 6 * Math.cos(i * 0.698), bleed + 6 * Math.sin(i * 0.698));
    c.globalCompositeOperation = 'destination-out';
    c.shadowBlur = 0;
    c.drawImage(mask, bleed, bleed);
  });
}

// Slots follow the lid, not the navigation order. Keep the reader and keyboard
// order intact when a section is absent or a social link moves into the last row.
const layouts = {
  1: [[0, 0, 191, 0.09]],
  2: [
    [-99, 13, 181, 0.12],
    [98, -12, 183, -0.1],
  ],
  3: [
    [-95, 55, 170, 0.09],
    [92, 45, 182, -0.09],
    [-4, -57, 182, 0.12],
  ],
  4: [
    [-111, 51, 184, 0.106],
    [99, 61, 173, -0.085],
    [-81, -56, 172, 0.134],
    [107, -48, 180, -0.119],
  ],
  5: [
    [-165, 58, 170, 0.115],
    [-3, 67, 172, 0.079],
    [162, 48, 164, 0.1],
    [-112, -52, 179, 0.113],
    [91, -62, 182, -0.129],
  ],
  6: [
    [-159, 64, 162, 0.111],
    [-4, 73, 160, 0.09],
    [151, 56, 163, 0.11],
    [-156, -40, 166, 0.13],
    [-4, -62, 163, 0.07],
    [152, -51, 161, -0.123],
  ],
  7: [
    [-162, 88, 155, 0.105],
    [-3, 92, 154, 0.083],
    [151, 88, 156, 0.097],
    [-132, -5, 165, 0.126],
    [139, -10, 155, -0.12],
    [-83, -94, 166, 0.063],
    [79, -99, 158, -0.121],
  ],
  8: [
    [-165, 92, 154, 0.102],
    [-2, 96, 149, 0.1],
    [154, 90, 156, 0.098],
    [-166, -4, 158, 0.127],
    [5, -2, 154, 0.052],
    [168, -9, 150, -0.119],
    [-109, -95, 163, 0.079],
    [90, -99, 159, -0.125],
  ],
};
function illustrationFor({ id, icon, label }) {
  if (id === 'projects' || (id === 'work' && icon === 'camera')) return 'code';
  if (id === 'about') return 'person';
  if (id === 'research' || /^research$/i.test(label)) return 'atom';
  if (id === 'education') return 'cap';
  if (id === 'experience') return 'case';
  if (id === 'skills' || id === 'toolkit') return 'badge';
  return icon;
}

function layout(items) {
  const icons = items.map(illustrationFor);
  const n = items.length;
  const order = new Array(n).fill(-1);
  if (n >= 5) {
    // Use a real section in the navy slot. Never invent a Research page.
    const prefer = (slot, ...choices) => {
      if (order[slot] !== -1) return;
      for (const icon of choices) {
        const i = icons.indexOf(icon);
        if (i >= 0 && !order.includes(i)) {
          order[slot] = i;
          break;
        }
      }
    };
    prefer(0, 'person');
    prefer(2, 'code', 'camera');
    prefer(n - 1, 'linkedin');
    prefer(n === 8 ? 5 : n - 2, 'github');
    prefer(1, 'atom', 'book', 'cap', 'radio', 'pencil');
    prefer(3, 'case');
    if (n >= 6) prefer(n === 7 ? 5 : 4, 'badge');
  }
  const rest = items.map((_, i) => i).filter((i) => !order.includes(i));
  const slots = order.map((i) => (i < 0 ? rest.shift() : i));
  return icons.map((icon, i) => {
    const slot = slots.indexOf(i);
    const [x, y, size, angle] = layouts[n][slot];
    const accent =
      icon === 'code'
        ? apricot
        : icon === 'atom' || (slot === 1 && ['book', 'cap', 'radio', 'pencil'].includes(icon))
          ? navy
          : null;
    return { icon, x: x / 1000, y: y / 1000, w: size / 1000, angle, accent };
  });
}

// One transparent sheet holds the contact shadows and printed gold stars.
function foil(decals) {
  return paper(1152, 624, (c) => {
    c.translate(576, 312);
    c.scale(2, 2);
    for (const { mesh, w, h } of decals) {
      const image = mesh.material.map.image;
      c.save();
      c.translate(mesh.position.x * 1000, -mesh.position.y * 1000);
      c.rotate(-mesh.rotation.z);
      c.shadowColor = '#41253299';
      c.shadowBlur = 6;
      c.shadowOffsetY = 4;
      c.drawImage(image, -w * 500, -h * 500, w * 1000, h * 1000);
      c.restore();
    }
    const star = new Path2D('M0 -1Q.2 -.25 1 0Q.24 .18 0 1Q-.22 .22 -1 0Q-.23 -.22 0 -1Z');
    function glint(x, y, r, color = '#ffc22b') {
      c.save();
      c.translate(x, y);
      c.scale(r, r * 1.08);
      c.fillStyle = color;
      c.fill(star);
      c.restore();
    }
    if (decals.length >= 5) {
      const dense = decals.length > 6;
      const y = dense ? -90 : -59;
      glint(-77, y + 8, 6);
      glint(-67, y - 4, 2.8);
      glint(64, y - 12, 6);
      glint(46, y - 41, 3.5, '#ffdf71');
      glint(146, y - 45, 3.8);
      glint(76, y + 29, 3.5, '#fff0ac');
      if (dense) {
        glint(-5, decals.length === 7 ? 59 : 88, 9);
        glint(-18, decals.length === 7 ? 53 : 97, 3);
        if (decals.length === 7) {
          glint(-22, 1, 11);
          glint(7, -11, 5);
          glint(18, 21, 4, '#fff9cb');
        }
      } else {
        glint(13, 4, 7.5);
        glint(22, -4, 3);
        glint(70, 90, 4);
      }
      c.strokeStyle = '#ffdc81';
      c.lineCap = 'round';
      c.lineWidth = 3.3;
      for (const [x, dy, dx, rise] of [
        [97, -13, -11, -6],
        [96, -3, -13, 1],
        [207, -15, 11, -8],
        [210, -6, 13, -4],
        [213, 2, 9, 2],
      ]) {
        c.beginPath();
        c.moveTo(x, y + dy);
        c.lineTo(x + dx, y + dy + rise);
        c.stroke();
      }
    } else {
      glint(-50, 4, 8);
      glint(69, -5, 5);
      glint(62, -16, 3);
    }
  });
}

// Expand the outside rows away from the middle on small touch screens.
// Each projected link stays attached to its own mesh, even after reordering.
const tapSize = 45;
// At three rows, fill the gaps between the staggered silhouettes without
// moving the touch target past its printed icon.
const pitch = 39;
function spreadTargets(targets) {
  for (const t of targets) {
    const above = targets.filter((o) => o.row > t.row && Math.abs(o.x - t.x) < tapSize);
    const below = targets.filter((o) => o.row < t.row && Math.abs(o.x - t.x) < tapSize);
    if (!above.length && below.length) t.y = Math.min(t.y, ...below.map((o) => o.y - pitch));
    if (!below.length && above.length) t.y = Math.max(t.y, ...above.map((o) => o.y + pitch));
  }
}

export function computer(scene, contacts, items, studio) {
  const { cover, draw, focus } = notebook(scene, contacts);
  const placements = layout(items);
  const decals = items.map((item, i) => {
    const { x, y, w, angle, accent, icon } = placements[i];
    const h = (w * cutHeight) / cutWidth;
    const map = decal(item, icon, studio, accent);
    const mesh = plane(
      cover,
      x,
      y,
      0.0008,
      w,
      h,
      new T.MeshBasicMaterial({ map, toneMapped: false, transparent: true, depthWrite: false }),
    );
    const glow = plane(
      cover,
      x,
      y,
      0.0004,
      (w * (cutWidth + 2 * bleed)) / cutWidth,
      (h * (cutHeight + 2 * bleed)) / cutHeight,
      new T.MeshBasicMaterial({
        map: shine(map.image),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    glow.rotation.z = mesh.rotation.z = angle;
    glow.renderOrder = 2;
    mesh.renderOrder = 3;
    return { id: item.id, mesh, glow, w, h, level: 0 };
  });
  const underlay = new T.MeshBasicMaterial({
    map: foil(decals),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  plane(cover, 0, 0, 0.0003, 0.576, 0.312, underlay).renderOrder = 1;
  const point = (o) => o.getWorldPosition(new T.Vector3());
  const target = point(cover).toArray();
  let active, hovered, night = false;
  return {
    target,
    draw,
    focus,
    highlight(link) {
      active = link?.dataset.id;
    },
    hover(link) {
      hovered = link?.dataset.id;
    },
    night(enabled) {
      night = enabled;
    },
    shade(dt) {
      let moving = false;
      for (const d of decals) {
        const goal = d.id === hovered ? 1 : 0;
        const delta = goal - d.level;
        d.level += Math.sign(delta) * Math.min(Math.abs(delta), dt * (delta > 0 ? 7 : 5));
        if (Math.abs(d.level - goal) > 0.001) moving = true;
        d.glow.visible = d.level > 0.001;
        d.glow.material.opacity = d.level;
        const base = 1 - night * 0.58;
        d.mesh.material.color.setRGB(base + d.level * 0.69, base + d.level * 0.52, base + d.level * 0.23);
        const lift = 1 + 0.046 * Math.max(d.level, d.id === active ? 0.65 : 0);
        d.mesh.scale.setScalar(lift);
        d.glow.scale.setScalar(lift);
      }
      return moving;
    },
    place(camera, links, width, height) {
      const targets = decals.map(({ mesh, w, h }) => {
        const pos = point(mesh).applyMatrix4(camera.matrixWorldInverse);
        const scale = (height * camera.userData.distance) / (-pos.z * camera.userData.field);
        pos.applyMatrix4(camera.projectionMatrix);
        return {
          x: ((pos.x + 1) * width) / 2,
          y: ((1 - pos.y) * height) / 2,
          w: w * scale * 0.88,
          h: h * scale * 0.92,
          row: Math.round(mesh.position.y * 10),
          angle: -mesh.rotation.z,
        };
      });
      spreadTargets(targets);
      targets.forEach(({ x, y, w, h, angle }, i) => {
        Object.assign(links[i].style, {
          left: x + 'px',
          top: y + 'px',
          width: Math.max(tapSize, w) + 'px',
          height: Math.max(tapSize, h) + 'px',
          transform: `translate(-50%,-50%) rotate(${h < tapSize ? 0 : angle}rad)`,
        });
      });
    },
  };
}
