import { rooms, roomLooks, roomById, presetById } from './catalog.mjs';
import { requestedLook } from './request.mjs';
import { parseLook } from '../../closet/catalog.mjs';

// Bags are room props. A pinned choice (including null) survives a room change.
// Only the shared-asset demo can request a different outfit.
export function applySelection(studio, url, saved, shared) {
  const request = requestedLook(studio.room, url, saved);
  const preset = shared && presetById(request.preset) && request.preset;
  const look = shared && parseLook(request.look);
  if (preset) Object.assign(studio, { hair: undefined }, roomLooks[preset]);
  if (look) {
    const { person, ...wear } = look;
    Object.assign(studio, { character: person, ...wear });
  }
  const room = roomById(request.room);
  if (room) {
    studio.room = room.id;
    if (!look?.bag && (preset || !studio.bagPinned)) studio.bag = room.bag;
  }
  return { preset: preset || undefined, look: look ? request.look : undefined };
}

export function setupRooms(studio, viewerURL, on, shared, selection) {
  const current = roomById(studio.room);
  const q = (selector) => document.querySelector(selector);
  q('.caption').textContent = current.title;
  const objects = q('.objects');
  for (const el of objects.querySelectorAll('[data-shell]'))
    if (el.dataset.shell !== studio.room || el.dataset.view === 'cat') el.remove();
  function focus(id, caption) {
    const b = document.createElement('button');
    b.dataset.view = id;
    b.textContent = caption;
    objects.append(b);
  }
  if (studio.pet)
    focus(
      'cat',
      studio.pet === 'shiba'
        ? 'Shiba'
        : studio.pet === 'retriever'
          ? 'Retriever'
          : studio.room === 'orbital'
            ? 'Rover cat'
            : 'Cat',
    );
  if (current.detail) {
    focus('vista', current.id === 'ink' ? 'Moon window' : 'View outside');
    focus('feature', current.detail);
  }
  const picker = q('#rooms'),
    options = picker.querySelector('.roomCards');
  const modes = picker.querySelector('.roomModes');
  modes.hidden = !shared;
  const note = picker.querySelector('p');
  let full = false;
  function mode(all) {
    full = all;
    for (const el of modes.children)
      el.setAttribute('aria-pressed', String((el.dataset.change === 'preset') === all));
    note.textContent = all
      ? 'Use the suggested character, outfit, bag and pet.'
      : studio.bagPinned && !selection.preset
        ? 'Keep your character, outfit and bag choice.'
        : 'Keep your character and outfit. Each room has its own bag.';
    options.classList.toggle('presets', all);
    const ids = all ? Object.keys(roomLooks) : rooms.map((r) => r.id);
    options.replaceChildren(
      ...ids.map((id, i) => {
        const preset = roomLooks[id],
          r = roomById(preset.room),
          b = card(id);
        b.querySelector('b').textContent =
          all && r.id === 'ink'
            ? {
                ink: 'Plum Blossom',
                'ink-bamboo': 'Bamboo',
                'ink-pine': 'Pine & Ink',
                'ink-crane': 'Cranes',
              }[id]
            : r.title;
        const currentId =
          all && selection.preset && roomLooks[selection.preset].room === current.id
            ? selection.preset
            : current.id;
        if (id === currentId) b.setAttribute('aria-current', 'true');
        else b.removeAttribute('aria-current');
        b.querySelector('small').textContent = all
          ? 'Character ' + preset.character
          : id === current.id
            ? 'Current'
            : String(i + 1).padStart(2, '0');
        return b;
      }),
    );
  }
  const cards = new Map();
  function card(id) {
    if (cards.has(id)) return cards.get(id);
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.roomId = id;
    b.innerHTML = '<img alt=""><b></b><small></small>';
    b.querySelector('img').src = new URL('cards/' + id + '.webp', viewerURL).href;
    on(b, 'click', () => go(id));
    cards.set(id, b);
    return b;
  }
  function go(room) {
    const url = new URL(location.href);
    if (full) {
      url.searchParams.delete('look');
      url.searchParams.set('preset', room);
    } else if (shared) {
      // Keep the outfit after returning from a reading route without its query.
      if (selection?.preset) url.searchParams.set('preset', selection.preset);
      if (selection?.look) url.searchParams.set('look', selection.look);
    }
    url.searchParams.set('room', full ? roomLooks[room].room : room);
    if (!['', '#room', '#computer', '#person', '#screen'].includes(url.hash)) url.hash = 'room';
    picker.close();
    if (url.href !== location.href) location.assign(url.href);
  }
  for (const b of modes.children) on(b, 'click', () => mode(b.dataset.change === 'preset'));
  on(q('.closeRooms'), 'click', () => picker.close());
  on(picker, 'click', (e) => {
    if (e.target === picker) {
      const a = picker.getBoundingClientRect();
      if (e.clientX < a.left || e.clientX > a.right || e.clientY < a.top || e.clientY > a.bottom)
        picker.close();
    }
  });
  on(q('#swapRoom'), 'click', () => {
    mode(false);
    picker.showModal();
    options.querySelector('[aria-current]').focus({ preventScroll: true });
  });
}
