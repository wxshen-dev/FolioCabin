# Relaxed hands

`Hand_L.glb` and `Hand_R.glb` use the character's left and right. Each file has one continuous mesh and a wrist origin in meters. A character facing +Z has the left hand on +X. The fingers point down. Attach directly without mirroring. The standalone skin is based on 01 and excludes shadows cast by nearby garments.

Use [anatomy.py](../../../tools/blender/anatomy.py) and the [reference assembly](../../../tools/blender/refine.py) to adapt the control points.

```python
obj = anatomy.hand("L", skin, tone="ba7959", scale=0.95, turn=0.14)
obj.parent = body
obj.location = wrist
```

Set `tone` to the wrist's six-digit sRGB color. Scale is relative to 01. Turn is the inward rotation in radians. Supply the wrist in parent-local Blender coordinates. The static hand retains no working animation. Check the rigged version separately during typing and gripping. Run `npm run model` to regenerate the reference exports and `npm run check` to check connectivity, the origin and the assembled mesh.
