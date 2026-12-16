import { outfits } from '../../closet/catalog.mjs';

// A room carries its own architecture. The outfit is only a starting point.
export const rooms = [
  { id: 'study', name: 'Study', title: 'Everyday Studio', pet: 'cat', bag: 'satchel' },
  {
    id: 'loft',
    name: 'Loft',
    title: 'Urban Loft',
    bag: 'camera',
    pet: null,
    detail: 'Turntable',
    height: 0.59,
  },
  {
    id: 'nordic',
    name: 'Atelier',
    title: 'Nordic Atelier',
    bag: 'tote',
    pet: null,
    detail: 'Easel',
    height: 0.597,
  },
  {
    id: 'forest',
    name: 'Cabin',
    title: 'Forest Cabin',
    bag: 'scout',
    pet: 'retriever',
    detail: 'Wood stove',
    height: 0.583,
  },
  {
    id: 'garden',
    name: 'Retreat',
    title: 'Kyoto Retreat',
    bag: 'kinchaku',
    pet: 'shiba',
    detail: 'Tokonoma',
    height: 0.566,
  },
  { id: 'orbital', name: 'Lab', title: 'Orbital Lab', pet: 'cat', bag: 'capsule' },
  {
    id: 'ink',
    name: 'Ink & Mist',
    title: 'Ink & Mist',
    bag: 'jade',
    pet: 'cat',
    detail: 'Silk screen',
    height: 0.588,
  },
];
export const roomById = (id) => rooms.find((r) => r.id === id);
export const roomLooks = Object.fromEntries(
  rooms.map(({ id, pet, bag }, i) => {
    if (id === 'ink')
      return [
        id,
        {
          room: id,
          character: '06',
          hair: 'tea',
          top: 'plum',
          bottom: 'pearl',
          shoes: 'petal',
          bag,
          pet,
        },
      ];
    const { person, ...clothes } = outfits[i];
    return [id, { room: id, character: person, ...clothes, bag, pet }];
  }),
);
// All ink presets use the same room. No eighth shell or duplicate assets.
roomLooks['ink-bamboo'] = {
  room: 'ink',
  character: '05',
  top: 'bamboo',
  bottom: 'slate',
  shoes: 'linen',
  bag: roomLooks.ink.bag,
  pet: 'cat',
};
roomLooks['ink-pine'] = { ...roomLooks['ink-bamboo'], top: 'pine', bottom: 'ranger', shoes: 'wraps' };
roomLooks['ink-crane'] = { ...roomLooks.ink, top: 'lilac', bottom: 'crane', shoes: 'cloud' };
export const presetById = (id) => (Object.hasOwn(roomLooks, id) ? roomLooks[id] : undefined);
export function resolveStudio(studio) {
  if (studio?.preset === undefined) return studio;
  if (!presetById(studio.preset)) throw Error('studio.preset must be one of ' + Object.keys(roomLooks).join(', '));
  const { preset, ...fields } = studio;
  const look = { ...roomLooks[preset], ...fields };
  if (fields.bag === undefined && fields.room) look.bag = roomById(fields.room)?.bag;
  return look;
}

// Preserve the rig's contact plane on a desk pad / fitted writing board.
// All physical dimensions here are metres, the exported rig stores mm.
export function deskPlan(id, contacts) {
  const work = contacts.desk / 1000;
  const top = roomById(id)?.height ?? work;
  const under = top - (id === 'forest' ? 0.052 : 0.037);
  if (
    top > work ||
    work - top > 0.04 ||
    under - contacts.seat / 1000 < 0.17 ||
    Math.abs(contacts.keysTop / 1000 - work - 0.023) > 0.001 ||
    Math.abs(contacts.cupHome[1] / 1000 - work - 0.057) > 0.001
  )
    throw Error('Desk or cup is out of reach: ' + id);
  return { top, work, pad: work - top, under };
}
