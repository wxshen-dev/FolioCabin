# Character controls

Use `npm run controls` for the reference rig, `npm run controls:portraits` for the portrait batch and `npm run controls:movie` for the greeting study. Keep generated Blender files under local artifacts. The website plays exported data and browser pose logic.

## Face and hair

Select the head controls in the generated portrait rig. Blink drives staged lid shapes. LookSide and LookDown keep the irises and highlights together. Sway and Follow move hair tips laterally and in depth. Test the half-closed eye in profile. The eyelid should travel over a stable eye volume.

For 01 the reference eye centers are about 58 mm from the midline and the iris centers about 57.6 mm. The resting lip line is about 72 mm across. The small greeting moves each corner outward by about 1.15 mm and up by about 2.7 mm. Lift the cheeks and lower lids with it. Preserve distinct brows and expression shapes across the cast.

## Working poses

1. Inspect the standing bind pose and a seated side view. The shoes should reach the floor and the pelvis should rest against the cushion.
2. Start typing. Verify both wrists, the gaze toward the screen and the gap between torso and desk.
3. Trigger a wave. The actor pauses typing, turns toward the visitor, smiles, waves and returns. Check the forearm, sleeve, shoulder panel, hair and intervening frames.
4. Inspect cup pickup, handle grip, lip contact and release. Return the cup to its starting contact before the next pose.

Change appearance through `studio.character` and the wardrobe fields. Use [the motion code](../tools/motion), [the runtime actor](../tools/study/actor.js) and [the asset checks](asset-standard.md) when changing behavior. A static mesh alone has no interaction controls.
