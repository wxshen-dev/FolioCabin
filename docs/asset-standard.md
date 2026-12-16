# 3D asset standard

Submit editable source or repeatable generation steps, the exported model, an origin and license record, and a same-camera review. Identify whether the asset is a static study, a wearable piece, a rigged export or a motion-tested item.

## Space and proportions

- Use meters in glTF and Three.js, right-handed, +Y up, +Z facing forward. The standing origin is on the floor between the shoes. Blender uses Z up and faces -Y. Convert only on export. Avoid negative scale. L and R follow the character.
- Character 01 uses the 1024 by 1536 reference with an initial millimeter per pixel, a center near 508 and floor near 1492. The stylized targets are 1.46 m overall, 0.41 m crown to chin and 0.43 m across the shoulders. Allow 1.40 to 1.52 m for the standing study. Shoe contact should agree within 3 mm.
- Keep skin tones consistent across ears, neck, wrists and ankles. Build eyebrows, lids, sclera, iris and pupil as distinct layers. Hair needs a continuous silhouette from behind. Exclude cameras, environments and preview floors.

## Assembly

Use [the wardrobe manifest](../assets/wardrobe/manifest.json) for the exact IDs, hashes and rig version. Each wearable uses the same ordered joints and inverse bind matrices. Preserve the skeleton's local rest transforms. The person supplies the face, hair, hands, ankles and shared motion. The desk supplies matching prop tracks. Combine clips by name.

The seated contact reference has a seat at 346.44 mm and a working surface at 601.9 mm. Use [the seating model](../tools/motion/seating.mjs) and the room desk plan to align keyboard, cup, chair and feet. Check the SeatFit shape at rest and in the seated clips. Keep shadows from adjoining clothing out of interchangeable parts.

| Asset | Check |
| --- | --- |
| Hair | Scalp coverage, ear clearance, temples, back, and shoulder contact during motion |
| Top | Neck opening, sleeve bend, hand clearance, shoulder panel and waist across the greeting |
| Bottom and shoes | Hip support, seat clearance, ankle, toe box, hem and both soles |
| Room | Desk and seat planes, keyboard targets, screen center, cup handle and rim, wall visibility and camera targets |
| Sticker | Artwork, outline, title safety, matching pointer and keyboard target |
| Optional prop | Absence must remove its interaction and unnecessary dependencies |

Aim for fingertip or handle error within 5 mm and lip-to-rim error within 8 mm. Inspect the whole action for intersections even when the distances pass.

## Material and verification

Use sRGB base color, linear vertex colors and non-color normal and roughness data. Verify finite attributes, valid indices, winding and self-contained textures. Recompute contact shading after surface changes. Avoid stacked transparent shells.

A starting budget for a standing study is 350,000 triangles and 12 MiB of raw GLB. Record actual scene triangles, requests, bytes, materials and draw calls separately. Check front, sides, back and close-up views. Run `npm run check` and the relevant browser tests. Lossless transport must reconstruct every original byte.
