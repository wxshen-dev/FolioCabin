# Six people, one wardrobe

![Six base characters](preview/cast.png)

The [catalog](../tools/closet/catalog.mjs) owns stable IDs for six people. The fitting room can replace hair separately. The silver and dark tea fringe variants reuse shape and motion with distinct color treatment. Neither creates an additional character.

The [wardrobe manifest](../assets/wardrobe/manifest.json) records rig version, slot, file size and SHA-256. An outfit combines a person, top, bottom and shoes with optional hair and a bag. Desk tracks follow the same clip names. Test the result in motion and from the back. A valid catalog combination does not guarantee a manual inspection of every frame.

Run `npm run check` and `npm run test:closet` after a change. Use `npm run wardrobe:fit` in the Blender authoring environment for the fitting pass. Keep diagnostic renders in local artifacts.
