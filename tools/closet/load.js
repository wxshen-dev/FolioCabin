import { binary, base64, modelLoader } from '../transport/load.js';
import { read } from './assemble.mjs';
const requests = new Map();
export const files = {};
const resolveLocal = new Map();
if (!__ITEMS__) window.fcItem = (id, text) => resolveLocal.get(id)?.(text);

const fetchModel = modelLoader(async (id) => {
  if (__ITEMS__) return binary(__ITEMS__ + id + '.bin');
  const script = document.createElement('script');
  script.src = 'items/' + id + '.js';
  try {
    const text = await new Promise((resolve, reject) => {
      resolveLocal.set(id, resolve);
      script.onerror = () => reject(Error('Missing asset ' + id));
      document.head.append(script);
    });
    return base64(text);
  } finally {
    script.remove();
    resolveLocal.delete(id);
  }
});
async function load(id) {
  files[id] = read(await fetchModel(id));
}
export function ensureItems(ids) {
  return Promise.all(
    ids.map((id) => {
      if (files[id]) return;
      if (!requests.has(id))
        requests.set(
          id,
          load(id).finally(() => requests.delete(id)),
        );
      return requests.get(id);
    }),
  );
}
