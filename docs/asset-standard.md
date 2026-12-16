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

## Character controls

Use `npm run controls` for the Blender reference rig, `npm run controls:portraits` for the portrait batch and `npm run controls:movie` for the greeting. Keep Blender files in local artifacts. The website uses [exported motion](../tools/motion) and the [runtime actor](../tools/study/actor.js).

- **Face.** Blink drives staged lid shapes. LookSide and LookDown move the irises and highlights together. Check the half-closed eye in profile. The lid should travel over a stable eye volume. Match brows and expressions to each character.
- **Hands.** After `npm ci`, find `Hand_L.glb` and `Hand_R.glb` in `assets/shared/hands/`. Each hand has a wrist origin and points down. Attach without mirroring. Use [anatomy.py](../tools/blender/anatomy.py) and the [reference assembly](../tools/blender/refine.py) to set wrist color, scale and inward rotation. Check connectivity with `npm run check`.
- **Motion.** Compare standing and seated poses. During typing, check both wrists and the gaze toward the screen. During a wave, check the pause, turn, smile and return to typing. Follow the cup from pickup to lip contact and back to its starting position.

## Hair

1. Fix the head, lens and camera. Fit a closed scalp around the hairline, crown, ears and temples. Inspect the silhouette from the front, side and back before adding detail.
2. Block the bangs, sides and back in [hair forms](../tools/blender/hair_forms.py). Follow the forehead in depth. Stagger curl roots and vary the radius, length and direction. Run edge loops along each lock, taper the tips and blend braids into the tie.
3. Use [refinement](../tools/blender/hair_refinement.py) for flow-aligned tangents, subtle color shifts and controlled roughness. Reserve fine strands for the silhouette. Check the broad highlight in daylight and at night.
4. Preserve head binding and tip morphs in [runtime preparation](../tools/blender/hair_runtime.py). Sway and Follow move the tips laterally and in depth. Inspect clearance around the lids, ears, neck and shoulders while turning and waving. Use `npm run test:portraits` for close-ups and `npm run test:tea` for the fringe study with Blender.

## Garment fitting

Try the `ink-pine` and `ink-crane` presets in the studio. Follow the shoulder panel from above as the arm rises and check the underarm from behind. Inspect the waist, bent sleeves and skirt pleats in a seated side view. Keep the hands clear during typing, waving and cup pickup. Recheck weights and corrective shapes after body or desk changes.

Use `npm run wardrobe:jianghu:fit` for fit checks, `npm run wardrobe:jianghu` to regenerate the garments and `npm run wardrobe:jianghu:film` to review motion.

## Room materials

Keep wall caps level. Vary relief, grain scale, seams and roughness across wood, paper, fabric, metal and ceramic. In Forest Cabin, align the cedar grain with each board, vary it between boards and curve fibers around knots. Check angled light for repetition and excess shine.

In Ink & Mist, check the landscape across the paper screens and round window by day and night. Keep the desk clear around the keyboard and cup. Verify the embroidered bag at the right edge of the desk when using the room default.

## Material and verification

Use sRGB base color, linear vertex colors and non-color normal and roughness data. Verify finite attributes, valid indices, winding and self-contained textures. Recompute contact shading after surface changes. Avoid stacked transparent shells.

A starting budget for a standing study is 350,000 triangles and 12 MiB of raw GLB. Record actual scene triangles, requests, bytes, materials and draw calls separately. Check front, sides, back and close-up views. Run `npm run check` and the relevant browser tests. Lossless transport must reconstruct every original byte.
