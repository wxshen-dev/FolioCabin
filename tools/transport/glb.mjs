// Shared zero-copy reader for embedded binary glTF 2.0.
const decoder = new TextDecoder();
export function read(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (v.getUint32(0, true) !== 0x46546c67 || v.getUint32(4, true) !== 2) throw Error('Expected GLB 2');
  const end = 20 + v.getUint32(12, true);
  return { g: JSON.parse(decoder.decode(bytes.subarray(20, end))), bin: bytes.subarray(end + 8) };
}
