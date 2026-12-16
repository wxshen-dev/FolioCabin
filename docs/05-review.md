# Rig and desk interactions

The reference workbench combines the skinned character, the upholstered chair and desk, the laptop and the cup. [Motion](../tools/motion) contains the skeleton, sampling, seated pose and contact logic. Run `npm run motion` after editing the source model, then `npm run build`. Open `dist/motion.html` and use the timeline to inspect individual frames.

Watch the idle breath, keystrokes, grip, lift, lip contact and release. Check both soles and the seat from the side. Keep the wrist naturally aligned when the fingers reach the keys. Verify cup return before switching actions. Use `npm run test:motion` for controls, multiple cameras, scrubbing, slow playback and narrow viewports. See the [contact tolerances](asset-standard.md).
