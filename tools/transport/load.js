import { unpackModel } from './unpack.mjs';

export async function binary(url, signal, report) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw Error('Missing asset ' + url);
  const size = Number(response.headers.get('content-length'));
  if (!report || !size || response.headers.has('content-encoding')) return response.body;
  let received = 0;
  return response.body.pipeThrough(
    new TransformStream({
      transform(chunk, controller) {
        received += chunk.byteLength;
        report(Math.min(1, received / size));
        controller.enqueue(chunk);
      },
    }),
  );
}
export function base64(text) {
  const bytes = Uint8Array.fromBase64 ? Uint8Array.fromBase64(text) : legacy(text);
  return new Blob([bytes]).stream();
}
function legacy(text) {
  const raw = atob(text),
    bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}
export async function inflate(stream) {
  const data = await new Response(stream.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  return new Uint8Array(data);
}

// Only the small shared image table persists across try-ons. Rejected requests
// are evicted so an intermittent network error can be retried.
export function modelLoader(open, sharedId) {
  const shared = new Map();
  function images(id) {
    if (!shared.has(id))
      shared.set(
        id,
        open(id)
          .then(inflate)
          .catch((e) => {
            shared.delete(id);
            throw e;
          }),
      );
    return shared.get(id);
  }
  // Bundled outfits use a known texture bank. Start it beside the clothing
  // requests and let the normal cache retry if this speculative read failed.
  if (sharedId) images(sharedId).catch(() => {});
  return async (id) => unpackModel(await inflate(await open(id)), images);
}
