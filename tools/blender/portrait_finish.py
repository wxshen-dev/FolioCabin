"""Wearable portrait finishes. All fibre paths follow the actual rest sculpt."""

from math import pi, tau
import numpy as np
import bpy
from surfaces import linear
from finishes import texture, relief

# Cross-section roughness, anisotropy, fibre contrast and normal strength.
# The tighter curl has a wider reflection than the long, combed sections.
PROFILES = {
    "01": (0.415, 0.57, 0.133, 0.13),
    "02": (0.476, 0.43, 0.104, 0.135),
    "03": (0.408, 0.64, 0.129, 0.12),
    "04": (0.465, 0.47, 0.118, 0.133),
    "05": (0.385, 0.69, 0.091, 0.091),
}


def fibre_maps(who):
    rng = np.random.default_rng(300 + int(who))
    v, u = np.mgrid[:80, :896] * (tau / np.array([80, 896])[:, None, None])
    grain = np.zeros_like(u)
    rough, skew, contrast, height = PROFILES[who]
    bend = 0.008 if who in ("02", "04") else 0.003
    # Both axes loop. Fine fibres share the parent wave but do not share a phase.
    path = u + bend * np.sin(v + 2 * u) + 0.0025 * np.cos(3 * v - 5 * u)
    for freq in range(12, 213):
        grain += np.sin(freq * path + rng.uniform(0, tau) + 0.22 * np.cos(2 * v + freq))
    grain = (
        0.74 * grain / grain.std()
        + 0.68 * np.sin(19 * path + np.sin(v))
        + 0.51 * np.cos(31 * path + 0.45 * np.sin(v + 2 * u))
        + 0.29 * np.sin(47 * path + 0.4 * np.cos(2 * v))
    )
    dye = 0.872 + contrast * grain + 0.037 * np.cos(7 * path - v)
    return (
        texture("Chestnut", np.stack((dye + 0.016, dye, dye - 0.014), axis=2)),
        texture("Filaments", relief(grain, height), True),
    )


def finish(who):
    rough, skew, _, _ = PROFILES[who]
    shader = bpy.data.materials["chestnut"].node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = rough
    shader.inputs["Anisotropic"].default_value = skew
    shader.inputs["Anisotropic Rotation"].default_value = 0.25
    shader.inputs["Specular IOR Level"].default_value = 0.24
    # The web rig bakes short contact shadows separately. Keep a little
    # soft colour over the nose, cheek and ear, not on the lip and nostril ink.
    face = bpy.data.objects["Head_skin"].data
    attr = face.color_attributes.active_color
    positions = np.empty((len(face.vertices), 3), np.float32)
    face.vertices.foreach_get("co", positions.ravel())
    if attr.domain != "POINT":
        positions = positions[[l.vertex_index for l in face.loops]]
    x, d, h = positions.T * 1000
    y = (1532 if who in ("02", "03") else 1492) - h
    colors = np.empty((len(attr.data), 4), np.float32)
    attr.data.foreach_get("color", colors.ravel())
    rgb = colors[:, :3]
    mask = np.clip((-d - 55) / 38, 0, 1) * np.clip((rgb[:, 0] - 0.125) / 0.16, 0, 1)

    def field(a, b, w, r):
        return (mask * np.exp(-(((np.abs(x) - a) / w) ** 2) - ((y - b) / r) ** 2))[:, None]

    dark = who in ("02", "04")
    warmth = np.array([0.43, 0.119, 0.083] if dark else [1, 0.268, 0.235])
    rgb += (warmth - rgb) * field(72, 355, 36, 19) * (0.19 if dark else 0.22)
    rgb += field(0, 365, 21, 12) * np.array([0.028, 0.028, 0.022] if dark else [0.038, 0.047, 0.033])
    rgb += field(35, 357, 59, 48) * np.array([0.015, 0.013, 0.012] if dark else [0.021, 0.019, 0.014])
    attr.data.foreach_set("color", np.clip(colors, 0, 1).ravel())
    face.update()


def edge_strand(mesh, rail, hue, phase, radius, height, turns=0):
    """Peel a fine tapered lock from a section, then tuck both ends into it."""
    count, sides = rail.shape[:2]
    t = np.linspace(0, 1, count)
    centre = rail.mean(axis=1)
    # Choose an exposed track facing away from the skull, using a single
    # section index along the entire curl to avoid jumping at a bend.
    mid = count // 2
    outward = centre[mid] - [0, 215, -30]
    outward[2] += 80
    start = np.argmax((rail[mid] - centre[mid]) @ outward)
    angle = start + sides * (0.087 * np.sin(phase + 4 * t) + turns * (t - 0.5))
    lo = np.floor(angle).astype(int)
    f = (angle - lo)[:, None]
    line = (1 - f) * rail[np.arange(count), lo % sides] + f * rail[np.arange(count), (lo + 1) % sides]
    delta = line - centre
    delta /= np.maximum(0.01, np.linalg.norm(delta, axis=1, keepdims=True))
    envelope = np.sin(pi * t) ** 0.72
    lift = (height + 0.9) * envelope + 0.7 * np.sin(phase + 8 * t) * envelope - 0.94
    hair = line + lift[:, None] * delta
    width = radius * (0.045 + envelope)
    take = np.rint(np.linspace(0, count - 1, min(count, 13))).astype(int)
    mesh.sweep(
        np.column_stack((hair, width, width * 0.84))[take],
        hue,
        n=5,
        steps=17,
        uv=lambda u, v: (u * 0.053 + phase, v),
    )


def groom_waves(surface, name, paths, n, detail, who):
    """Add loose, fine geometry only on the exposed side of selected locks."""
    if who == "01":
        if name not in {"quiff", "parting", "sweep", "temple", "accents"}:
            return
    elif not name.startswith("waves_") or "wisps" in name:
        return
    offset = 0
    for j, (tint, rows) in enumerate(paths):
        end = offset + n * ((len(rows) - 1) * detail + 1)
        p = np.asarray(surface.points[offset:end]).reshape(-1, n, 3)
        offset = end
        if j > 4 or max(r[3] for r in rows) < 6:
            continue
        rail = p[:, :, [0, 2, 1]] * 1000
        rail[:, :, 1] = 1492 - rail[:, :, 1]
        rail[:, :, 2] *= -1
        phase = j * 1.71 + sum(map(ord, name)) * 0.119
        hue = linear(tint).lerp(linear("d99469" if who == "01" else "ffbc80"), 0.077)
        edge_strand(surface, rail, hue, phase, 1.07 if who == "01" else 0.95, 1.95 + 1.7 * np.cos(phase) ** 2)
