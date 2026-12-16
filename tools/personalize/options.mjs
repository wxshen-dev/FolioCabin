import { slots, hairstyles, bags } from '../closet/catalog.mjs';
import { roomLooks, rooms } from '../study/rooms/catalog.mjs';
import { themes } from '../theme/theme.mjs';

const choices = (group) => Object.fromEntries(group.items.map(({ id, name }) => [id, name]));
const catalog = {
  rooms: Object.fromEntries(rooms.map(({ id, title }) => [id, title])),
  presets: roomLooks,
  overrides: {
    ...Object.fromEntries(
      slots.map((slot) => [slot.key === 'person' ? 'character' : slot.key, choices(slot)]),
    ),
    hair: choices(hairstyles),
    bag: { ...choices(bags), null: 'No bag' },
    pet: ['cat', 'shiba', 'retriever', null],
  },
  themes: ['auto', ...themes],
};
console.log(JSON.stringify(catalog, null, 2));
