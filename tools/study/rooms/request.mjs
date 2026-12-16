// Both the inline opening and the 3D viewer must agree before any asset is fetched.
export function requestedLook(configured, url, saved) {
  const q = url.searchParams;
  const restore = saved.configuredRoom === configured && !['room', 'look', 'preset'].some((k) => q.has(k));
  const value = (name) => (restore ? saved[name] : q.get(name));
  return { room: value('room'), preset: value('preset'), look: value('look') };
}
