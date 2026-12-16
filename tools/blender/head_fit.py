"""Place the small heads in the common bind pose. All distances in metres."""

import bpy
from mathutils import Matrix

DROP = 0.032


def weight(z, neck):
    if neck:
        return min(1, max(0, (z - 1.009) / 0.169))
    t = min(1, max(0, (z - 0.947) / 0.184))
    return t * t * (3 - 2 * t)


def position_head(who, amount=DROP, *, restore=False):
    if who not in ("02", "03", "06"):
        return
    for obj in bpy.data.objects:
        if obj.type not in ("MESH", "CURVE"):
            continue
        neck = obj.name == "Body_skin"
        if neck or (
            who == "03"
            and obj.name.startswith(("Hair_plait", "Hair_band", "Hair_tassel", "Hair_gather", "Hair_waves"))
        ):
            # Preserve the low end of the plait and the shoulder seam.
            for v in obj.data.vertices:
                base = z = v.co.z
                if restore:
                    for _ in range(12):
                        z = base + amount * weight(z, neck)
                else:
                    z -= amount * weight(z, neck)
                v.co.z = z
            obj.data.update()
        elif obj.name.startswith(("Head_", "Ear_", "Hair_")):
            delta = amount if restore else -amount
            if obj.name.startswith("Ear_") or obj.type == "CURVE":
                obj.location.z += delta
            else:
                # Expression binding samples mesh coordinates before node transforms.
                obj.data.transform(Matrix.Translation((0, 0, delta)))
    bpy.context.view_layer.update()
