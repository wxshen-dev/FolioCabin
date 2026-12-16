export const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const ease = 'cubic-bezier(.22,.72,.2,1)';
const running = new WeakMap<Element, Animation>();

// Movements stay inside their slots and never participate in layout.
export function glide(node: Element, x: number, duration = 320, y = 0, delay = 0) {
  running.get(node)?.cancel();
  if (reduced.matches || !node.getClientRects().length) return;
  const animation = node.animate(
    [
      { opacity: 0, transform: 'translate(' + x + 'px,' + y + 'px)' },
      { opacity: 1, transform: 'translate(0,0)' },
    ],
    { duration, delay, easing: ease, fill: 'backwards' },
  );
  running.set(node, animation);
}

// A full page may have less space than the requested entrance distance.
export function glidePage(node: Element, x: number, duration: number) {
  const bounds = node.getBoundingClientRect();
  const room = x > 0 ? document.documentElement.clientWidth - bounds.right : bounds.left;
  const distance = Math.min(Math.abs(x), Math.max(0, Math.floor(room)));
  glide(node, Math.sign(x) * distance, duration);
}

export function selectRow(nav: HTMLElement, id: string | null) {
  const index = [...nav.querySelectorAll('a[data-id]')].findIndex((s) => s.getAttribute('data-id') === id);
  nav.classList.toggle('has-selection', index >= 0);
  if (index < 0) return;
  const columns = nav.classList.contains('shortcuts') ? 2 : 1;
  const rows = Math.ceil(nav.querySelectorAll('a[data-id]').length / columns);
  nav.style.setProperty('--rows', String(rows));
  nav.style.setProperty('--col', String(index % columns));
  nav.style.setProperty('--row', String(Math.floor(index / columns)));
}

let navigation = 0;
let transition: ViewTransition | undefined;
export function slidePage(from: number, to: number, commit: () => void) {
  const key = ++navigation;
  transition?.skipTransition();
  const root = document.documentElement;
  root.removeAttribute('data-slide');
  if (reduced.matches || from === to || document.hidden || (from < 2 && to < 2)) {
    commit();
    return;
  }
  const reading = from >= 3 && to >= 3 && window.scrollY < 1;
  const dir = to > from ? 1 : -1;
  if (!document.startViewTransition) {
    commit();
    if (!reduced.matches) glidePage(document.querySelector(reading ? 'article' : 'main')!, dir * 36, 360);
    return;
  }
  // Keep the header and the article index live. Only slide the changing
  // surface. The two studio views are always driven by the Three.js camera.
  root.dataset.slide = reading ? 'article' : 'page';
  root.style.setProperty('--direction', String(dir));
  const current = document.startViewTransition(() => {
    if (key === navigation) commit();
  });
  transition = current;
  // Skipping a superseded transition rejects ready but still runs its update.
  void current.ready.catch((error: unknown) => {
    if (!(error instanceof DOMException && error.name === 'AbortError')) throw error;
  });
  void current.finished.finally(() => {
    if (transition === current) {
      root.removeAttribute('data-slide');
      transition = undefined;
    }
  });
}
reduced.addEventListener('change', () => {
  if (reduced.matches) transition?.skipTransition();
});

export function studioMotion(hero: HTMLElement, desk: boolean, hideOrbit: boolean, moving: boolean) {
  const room = hero.querySelector('.room')!;
  const orbit = hero.querySelector<HTMLButtonElement>('#orbit')!;
  const changeCopy = desk !== hero.classList.contains('desk');
  const animate = moving && !reduced.matches;
  const top = room.getBoundingClientRect().top;
  const controls =
    animate && orbit.hidden !== hideOrbit ? [...hero.querySelectorAll('.controls > :not(#orbit)')] : [];
  const left = controls.map((b) => b.getBoundingClientRect().left);
  hero.classList.toggle('desk', desk);
  orbit.hidden = hideOrbit;
  if (!animate) return;
  controls.forEach((b, i) => {
    const dx = left[i] - b.getBoundingClientRect().left;
    if (dx) b.animate([{ translate: dx + 'px 0' }, { translate: '0 0' }], { duration: 300, easing: ease });
  });
  if (!hideOrbit && controls.length) glide(orbit, 0, 250, 5);
  if (changeCopy) {
    room
      .getAnimations()
      .find((a) => a.id === 'room-move')
      ?.cancel();
    const offset = top - room.getBoundingClientRect().top;
    if (Math.abs(offset) > 1)
      room.animate([{ transform: 'translateY(' + offset + 'px)' }, { transform: 'translateY(0)' }], {
        id: 'room-move',
        duration: 640,
        easing: 'cubic-bezier(.22,.7,.32,1)',
      });
    const copy = hero.querySelector(desk ? '.deskcopy' : '.welcome')!;
    if (innerWidth <= 820) glide(copy, 0, 350, Math.sign(offset) * 28, 300);
    else glide(copy, desk ? 26 : -26, 390);
    glide(document.querySelector('#hint')!, 0, 260, 6);
  }
}
