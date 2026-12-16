# Room collection

![Seven studios and a night view](preview/rooms.png)

The [room catalog](../tools/study/rooms/catalog.mjs) connects Everyday Studio, Urban Loft, Nordic Atelier, Forest Cabin, Kyoto Retreat, Orbital Lab and Ink & Mist. The rooms have rectangular footprints and level wall tops. Distinct windows, architectural details, materials, pets and desk accessories set the mood.

Run `npm run studio:rooms` and serve `dist/rooms/` over HTTP. Use `?room=forest` to change the setting, or `?preset=forest` to start with a coordinated outfit. The ink setting also has clothing presets such as `ink-pine` and `ink-crane`.

Run `node tests/rooms-preview.mjs` before `node tools/study/rooms/boards.mjs --cards --only-cards` to rebuild the chooser. Use `npm run test:themes` for the full site. See [materials](11-materials.md) and [garment fitting](11-jianghu.md).
