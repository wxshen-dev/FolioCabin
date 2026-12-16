# Interchangeable clothing

Characters 01 and 03 established the first shared fit. A standing export is a reference mesh. A wearable part also needs the shared joint order and compatible inverse bind transforms. The [linker](../tools/closet/assemble.mjs) rewrites glTF indices, combines matching animation targets and retains one skeleton.

Run `npm run tryon`. Open `dist/tryon/index.html`, change a single slot, try both standing and typing, then compare two looks at the same time. Use Copy look to transfer IDs to a profile. Export a GLB and inspect it outside the viewer. `npm run test:closet` exercises the offline UI and exports. Inspect sleeves, the braid, the waistband, bent knees and the shoe opening. A valid file can still have a visual collision.
