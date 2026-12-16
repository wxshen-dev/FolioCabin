export const slots = [
  {
    key: 'person',
    label: 'Character',
    items: [
      { id: '01', name: 'Chestnut waves' },
      { id: '02', name: 'Cocoa twists' },
      { id: '03', name: 'Copper braid' },
      { id: '04', name: 'Curls & beard' },
      { id: '05', name: 'Ink bun' },
      { id: '06', name: 'Silver pixie' },
    ],
  },
  {
    key: 'top',
    label: 'Tops',
    items: [
      { id: 'hoodie', name: 'Navy hoodie' },
      { id: 'bomber', name: 'Clay bomber' },
      { id: 'cable', name: 'Cable knit' },
      { id: 'worker', name: 'Moss jacket' },
      { id: 'cardigan', name: 'Blue cardigan' },
      { id: 'stripe', name: 'Breton top' },
      { id: 'bamboo', name: 'Bamboo linen' },
      { id: 'plum', name: 'Plum jacket' },
      { id: 'pine', name: 'Pine wrap' },
      { id: 'lilac', name: 'Lilac wrap' },
    ],
  },
  {
    key: 'bottom',
    label: 'Bottoms',
    items: [
      { id: 'joggers', name: 'Joggers' },
      { id: 'denim', name: 'Pale jeans' },
      { id: 'cargo', name: 'Olive cargo' },
      { id: 'indigo', name: 'Indigo denim' },
      { id: 'wide', name: 'Wide khakis' },
      { id: 'pleats', name: 'Oat pleats' },
      { id: 'slate', name: 'Slate pants' },
      { id: 'pearl', name: 'Moon pants' },
      { id: 'ranger', name: 'Ranger pants' },
      { id: 'crane', name: 'Crane skirt' },
    ],
  },
  {
    key: 'shoes',
    label: 'Shoes',
    items: [
      { id: 'trainers', name: 'Trainers' },
      { id: 'loafers', name: 'Loafers' },
      { id: 'canvas', name: 'Canvas' },
      { id: 'runners', name: 'Runners' },
      { id: 'boots', name: 'Honey boots' },
      { id: 'hightops', name: 'High tops' },
      { id: 'linen', name: 'Cloth shoes' },
      { id: 'petal', name: 'Petal flats' },
      { id: 'wraps', name: 'Wrap boots' },
      { id: 'cloud', name: 'Cloud boots' },
    ],
  },
];
export const looks = slots.reduce(
  (sets, slot) => sets.flatMap((set) => slot.items.map((item) => ({ ...set, [slot.key]: item.id }))),
  [{}],
);
export const code = (look) => slots.map((slot) => look[slot.key]).join('-');
export const ids = slots.flatMap((slot) => slot.items.map((item) => item.id)).concat('desk', 'fringe');
export const getItem = (slot, id) => slot.items.find((item) => item.id === id);
export const highHead = (person) => ['02', '03', '06'].includes(person);
export const hairstyles = {
  key: 'hair',
  label: 'Hair',
  items: [
    ...slots[0].items.map(({ id, name }, i) => ({
      source: id,
      id: ['wave', 'coils', 'braid', 'crop', 'bun', 'bob'][i],
      name: i === 3 ? 'Short curls' : name,
    })),
    { id: 'silver', name: 'Silver bob', source: 'fringe', head: '06' },
    { id: 'tea', name: 'Tea bob', source: 'fringe', head: '06' },
  ],
};
export const bags = {
  key: 'bag',
  label: 'Bags',
  items: [
    { id: 'satchel', name: 'Satchel' },
    { id: 'daypack', name: 'Backpack' },
    { id: 'tote', name: 'Tote' },
    { id: 'scout', name: 'Weekender' },
    { id: 'camera', name: 'Camera bag' },
    { id: 'mini', name: 'Clay purse' },
    { id: 'jade', name: 'Plum blossom silk purse' },
    { id: 'kinchaku', name: 'Indigo kinchaku' },
    { id: 'capsule', name: 'Orbital field pack' },
  ],
};
export const naturalHair = (person) => hairstyles.items.find((x) => x.source === person).id;
export function wardrobeChoice({ person, character, top, bottom, shoes, hair }) {
  const choice = { person: person ?? character, top, bottom, shoes };
  if (hair && hair !== naturalHair(choice.person)) choice.hair = hair;
  return choice;
}
export function assetIds(choice, desk = false) {
  const { hair, ...clothes } = choice;
  const source = hair && getItem(hairstyles, hair)?.source;
  if (hair && !source) throw Error('Unknown hair ' + hair);
  return [...new Set([...Object.values(clothes), ...(source ? [source] : []), ...(desk ? ['desk'] : [])])];
}
// A Latin square covers all 10 × 10 waist and hem pairs. Cycle the six
// portraits over rows, so each of them also meets every top and bottom.
// Body/waist and leg/foot are independent under the common bind matrices.
export const fitCases = slots[3].items.flatMap(({ id: shoes }, a) =>
  slots[1].items.map(({ id: top }, b) => ({
    person: slots[0].items[a % slots[0].items.length].id,
    top,
    bottom: slots[2].items[(a + b) % slots[2].items.length].id,
    shoes,
  })),
);
export const outfits = [
  ['01', 'hoodie', 'joggers', 'trainers'],
  ['02', 'bomber', 'cargo', 'runners'],
  ['03', 'cable', 'denim', 'loafers'],
  ['04', 'worker', 'indigo', 'boots'],
  ['05', 'cardigan', 'pleats', 'hightops'],
  ['06', 'stripe', 'wide', 'canvas'],
].map(([person, top, bottom, shoes]) => ({ person, top, bottom, shoes }));
export function parseLook(input) {
  if (!input) return;
  const [key, hair, bag, ...rest] = input.split('~');
  const look = looks.find((l) => code(l) === key);
  if (!look || rest.length || (hair && !getItem(hairstyles, hair)) || (bag && !getItem(bags, bag))) return;
  return { ...look, hair: hair || undefined, ...(bag && { bag }) };
}
