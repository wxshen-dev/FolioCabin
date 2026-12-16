"""06 in the warm brown bob. Eyes and lips are kept on the common expression chart."""

import numpy as np
import bpy
from surfaces import linear
from silk import cut


def portrait(guides):
    mesh, fine, mat = cut(guides)
    mesh.build("Hair_tea", "Hair", mat)
    fine.build("Hair_filaments", "Hair", mat)
    for name in (
        "Head_skin",
        "Head_lids",
        "Head_brow",
        "Head_liner",
        "Ear_L",
        "Ear_R",
        "Body_skin",
        "Hand_L",
        "Hand_R",
    ):
        obj = bpy.data.objects.get(name)
        if not obj:
            continue
        m = obj.data
        a = m.color_attributes.active_color
        p = np.empty((len(m.vertices), 3), np.float32)
        m.vertices.foreach_get("co", p.ravel())
        x, y, d = np.abs(p[:, 0]) * 1000, 1492 - p[:, 2] * 1000, -p[:, 1] * 1000
        rgba = np.empty((len(a.data), 4), np.float32)
        a.data.foreach_get("color", rgba.ravel())
        rgb = rgba[:, :3]
        if name == "Head_brow":
            # Soften the inner ends without changing the colour of the fringe.
            idx = slice(None) if a.domain == "POINT" else np.array([l.vertex_index for l in m.loops])
            inner = np.exp(-((x - 25) / 8) ** 2)[idx, None]
            rgb[:] = np.array(linear("603c34")) + inner * np.array([0.045, 0.021, 0.013])
        elif name == "Head_liner":
            rgb[:] = linear("331a23")
        else:
            rgb *= np.array([1.07, 1.18, 1.31])
        if name == "Head_skin":
            front = np.clip((d - 39) / 38, 0, 1)

            def bell(cx, cy, w, h):
                return front * np.exp(-(((x - cx) / w) ** 2) - ((y - cy) / h) ** 2)

            idx = slice(None) if a.domain == "POINT" else np.array([l.vertex_index for l in m.loops])
            cheek = bell(76, 354, 37, 20)
            mid = bell(26, 360, 82, 46)
            tint = (cheek * 0.295 + bell(0, 361, 15, 12) * 0.24)[idx, None]
            rgb += mid[idx, None] * np.array([0.033, 0.036, 0.035])
            rgb += bell(0, 365, 20, 8)[idx, None] * np.array([0.052, 0.028, 0.024])
            rgb += (np.array(linear("ff8b86")) - rgb) * tint
            # Preserve the darkest lip seam inside the blush.
            lip = bell(15, 393, 23, 7)[idx, None]
            rgb[:, 1:] *= 1 - lip * 0.12
            p[:, 1] -= 0.00115 * cheek
            p[:, 0] *= 1 + 0.024 * bell(90, 379, 54, 23)
        m.vertices.foreach_set("co", p.ravel())
        a.data.foreach_set("color", np.clip(rgba, 0, 1).ravel())
        m.update()
