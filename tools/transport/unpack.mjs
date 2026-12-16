const GLB = 0x46546c67;
export const PACKED = 0x315a4346; // FCZ1, little-endian
const check = (ok) => {
  if (!ok) throw Error('Invalid FolioCabin model stream');
};

function undoFilter(data, offset, size, width, stride, scratch) {
  const Type = width === 4 ? Uint32Array : Uint16Array;
  const words = new Type(data.buffer, data.byteOffset + offset, size / width);
  scratch.set(data.subarray(offset, offset + size));
  const count = words.length / stride;
  for (let c = 0; c < stride; c++) {
    let word = 0;
    for (let j = 0; j < count; j++) {
      const start = c * width * count + j;
      let bits = scratch[start] | (scratch[start + count] << 8);
      if (width === 4) bits |= (scratch[start + 2 * count] << 16) | (scratch[start + 3 * count] << 24);
      word = (word + ((bits >>> 1) ^ -(bits & 1))) | 0;
      words[j * stride + c] = word;
    }
  }
}

// Restore in place after gunzip. Operations run in encoder order, so a local
// reference (0) always points to already restored bytes. 1 = shared image,
// 2 and 4 = component widths in bytes.
export async function unpackModel(data, fetchShared) {
  check(data.byteLength >= 28);
  const header = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const magic = header.getUint32(0, true),
    len = header.getUint32(8, true);
  if (magic === GLB && len === data.length) return data; // earlier gzip-only wardrobes
  check(magic === PACKED && len >= 28 && len < data.length);
  const { shared, ops } = JSON.parse(new TextDecoder().decode(data.subarray(len)));
  check(Array.isArray(ops) && (!shared || /^shared-[a-f0-9]{16}$/.test(shared)));
  const images = shared ? await fetchShared(shared) : null;
  let scratch = new Uint8Array();
  for (const [off, n, kind, arg] of ops) {
    check(
      [off, n, kind, arg].every(Number.isSafeInteger) && off >= 28 && n > 0 && off + n <= len && arg >= 0,
    );
    if (kind === 0 || kind === 1) {
      const source = kind === 0 ? data : images;
      check(source && arg + n <= (kind === 0 ? len : source.length));
      data.set(source.subarray(arg, arg + n), off);
    } else {
      check((kind === 2 || kind === 4) && arg >= 1 && arg <= 4 && n % (arg * kind) === 0);
      if (scratch.length < n) scratch = new Uint8Array(n);
      undoFilter(data, off, n, kind, arg, scratch);
    }
  }
  header.setUint32(0, GLB, true);
  // GLTFLoader and the desk viewer both consume the entire ArrayBuffer.
  if (!data.byteOffset && data.buffer.byteLength === data.length && data.buffer.transferToFixedLength)
    return new Uint8Array(data.buffer.transferToFixedLength(len));
  return new Uint8Array(data.subarray(0, len));
}
