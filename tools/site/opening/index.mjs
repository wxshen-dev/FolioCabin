import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildSync, transformSync } from 'esbuild';
import { rooms, roomLooks } from '../../study/rooms/catalog.mjs';
import { icon } from '../../ui/icons.mjs';
import { illustrations } from './illustrations.mjs';

const templates = rooms
  .map(({ id }) => {
    if (!illustrations[id]) throw Error('Missing opening art for ' + id);
    return `<template data-art="${id}">${illustrations[id]}</template>`;
  })
  .join('');
const presets = Object.fromEntries(Object.entries(roomLooks).map(([id, look]) => [id, look.room]));
const css = transformSync(readFileSync(new URL('./opening.css', import.meta.url), 'utf8'), {
  loader: 'css',
  minify: true,
}).code;
const script = buildSync({
  entryPoints: [fileURLToPath(new URL('./start.js', import.meta.url))],
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  target: 'es2022',
  define: { __PRESET_ROOMS__: JSON.stringify(presets) },
}).outputFiles[0].text;

export const openingStyles = `<style>${css}</style>`;
export function opening(brand, directory, shared) {
  return `<section hidden id="opening" aria-label="Opening the studio"${shared ? ' data-shared' : ''}>
  <div class="sheet">
    ${templates}
    <div>
      <div class="wordmark">${brand}</div>
      <div class="meter">
        <div class="track" role="progressbar" aria-label="Studio loading progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span class="level"></span></div>
        <div class="under"><span role="status">Opening the studio…</span><span class="amount" aria-hidden="true">0%</span></div>
      </div>
      <a href="${directory}">${icon('layout')}View 2D portfolio</a>
    </div>
  </div>
</section><script id="studio-entry">${script}</script>`;
}
