// The room may change at runtime. An explicit author preference always wins.
const automatic = ['study', 'loft', 'nordic', 'forest', 'garden', 'orbital', 'ink'];
export const themes = [...automatic, 'ocean'];
export function resolveTheme(choice, room) {
  if (choice === 'auto' || !choice) return automatic.includes(room) ? room : 'study';
  if (!themes.includes(choice)) throw Error('Unknown theme ' + choice);
  return choice;
}
export function themeAttributes({ theme, index }) {
  const room = index.studio.room || '';
  return (
    'data-theme="' +
    resolveTheme(theme, room) +
    '" data-choice="' +
    theme +
    '" data-start-room="' +
    room +
    '"'
  );
}
export function applyTheme(root, room) {
  root.dataset.theme = resolveTheme(root.dataset.choice, room);
}
