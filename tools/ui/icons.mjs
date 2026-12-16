// The small navigation marks and printed vinyl share the same 24-unit paths.
export const githubMark =
  'M12 .4a11.9 11.9 0 0 0-3.76 23.19c.6.11.82-.26.82-.57v-2.27c-3.33.73-4.02-1.41-4.02-1.41-.53-1.37-1.33-1.72-1.33-1.72-1.08-.75.08-.73.08-.73 1.2.08 1.84 1.24 1.84 1.24 1.07 1.82 2.8 1.29 3.48.98.11-.78.42-1.29.76-1.59-2.65-.31-5.43-1.34-5.43-5.9 0-1.31.46-2.39 1.22-3.23-.12-.31-.53-1.55.12-3.18 0 0 1-.32 3.3 1.23a11.8 11.8 0 0 1 6 0c2.28-1.55 3.29-1.23 3.29-1.23.65 1.63.24 2.87.12 3.18.77.84 1.23 1.92 1.23 3.23 0 4.58-2.8 5.59-5.46 5.9.43.38.81 1.09.81 2.22v3.28c0 .32.21.68.83.56A11.9 11.9 0 0 0 12 .4Z';
export const linkedInMark =
  'M3.5 9H7v11H3.5ZM5.25 3.2a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM9.4 9h3.3v1.5c.65-1.16 1.85-1.84 3.5-1.84 3.5 0 4.23 2.22 4.23 5.2V20H17v-5.52c0-1.51-.23-2.8-1.94-2.8-1.84 0-2.2 1.38-2.2 2.9V20H9.4Z';
const shapes = {
  github: '<path fill="currentColor" stroke="none" d="' + githubMark + '"/>',
  linkedin:
    '<rect x="1.5" y="1.5" width="21" height="21" rx="4"/><path fill="currentColor" stroke="none" d="' +
    linkedInMark +
    '"/>',
  pencil: '<path d="M4 16 16 4q2-2 4 0t0 4L8 20l-5 1ZM14 6l4 4M4 16l4 4"/>',
  book: '<path d="M3 5q4-2 9 0 5-2 9 0v15q-4-2-9 0-5-2-9 0ZM12 5v15"/>',
  camera: '<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
  radio: '<path d="M3 8h18v12H3zM6 8l12-6M15 12h3m-3 4h3"/><circle cx="9" cy="14" r="3"/>',
  cat: '<path d="M4 4 9 7q3-1 6 0l5-3 1 9C21 24 3 24 3 13ZM8 12v1m8-1v1m-5 3h2"/>',
  play: '<path d="M6 4 19 12 6 20Z"/>',
  pause: '<path d="M8 5v14m8-14v14"/>',
  copy: '<path d="M9 8h11v13H9zM5 15H3V3h11v2"/>',
  outbound: '<path d="M5 19 19 5M7 5h12v12"/>',
  person: '<circle cx="12" cy="8" r="3.3"/><path d="M5 20v-2a7 7 0 0 1 14 0v2"/>',
  atom: '<ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  code: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 8h18m-12 3-3 3 3 3m6-6 3 3-3 3"/>',
  case: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V4h8v3M3 12l9 3 9-3m-9 0v4"/>',
  paper: '<path d="M6 3h10l3 3v15H6zM15 3v4h4M9 11h7M9 14h7M9 17h5"/>',
  notes: '<path d="M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3zM12 6v15M6 8h3M6 12h3M15 8h3M15 12h3"/>',
  leaf: '<path d="M2 19 9 8l5 7 3-5 5 9zM6 13l3 2 2-2"/><circle cx="17" cy="5" r="2.3"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  back: '<path d="M20 12H5m6-6-6 6 6 6"/>',
  cube: '<path d="m12 3 9 5v8l-9 5-9-5V8zM3 8l9 5 9-5M12 13v8"/>',
  layout: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  cursor: '<path d="m4 3 15 9-7 2-2 7z"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  spark: '<path d="M12 2 14 9l7 3-7 2-2 8-2-8-7-2 7-3z"/>',
  moon: '<path d="M21 13.5a9 9 0 1 1-10.6-10A8 8 0 0 0 21 13.5Z"/><path d="M17 2v6m-3-3h6"/>',
  sun: '<circle cx="12" cy="12" r="4.4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2.3 2.3M18 18l2 2M4 20l2-2M18 6l2-2"/>',
  orbit: '<path d="M6 7c-6 3-5 10 6 10 13 0 13-11 0-11m3-3-3 3 3 3"/><circle cx="12" cy="12" r="1"/>',
  coffee:
    '<path d="M3 9h14v5a7 7 0 0 1-14 0zM17 10h1.5a3 3 0 0 1 0 6h-1.8M6 2c-2 2 2 2 0 4m4-4c-2 2 2 2 0 4m4-4c-2 2 2 2 0 4"/>',
  close: '<path d="M6 6l12 12M6 18 18 6"/>',
};

export const icon = (key) =>
  `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">${Object.hasOwn(shapes, key) ? shapes[key] : shapes.paper}</svg>`;
