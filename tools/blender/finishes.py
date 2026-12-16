"""Small seamless procedural materials. Nothing in this module reads the concept art."""

from math import tau

import bpy
import numpy as np
from surfaces import linear


def texture(name, rgb, data=False):
    h, w, _ = rgb.shape
    im = bpy.data.images.new(name, width=w, height=h, alpha=False)
    if data:
        im.colorspace_settings.name = "Non-Color"
    rgba = np.ones((h, w, 4), dtype=np.float32)
    rgba[:, :, :3] = np.clip(rgb, 0, 1)
    im.pixels.foreach_set(rgba.ravel())
    im.update()
    im.filepath_raw = "//" + name + ".png"
    im.file_format = "PNG"
    im.pack()
    return im


def relief(field, scale):
    x, y = [(np.roll(field, 1, axis=i) - np.roll(field, -1, axis=i)) * scale for i in (1, 0)]
    return np.stack((x, y, np.ones_like(x)), axis=-1) * (0.5 / np.sqrt(1 + x * x + y * y))[:, :, None] + 0.5


def yarn():
    rng = np.random.default_rng(136)
    v, u = np.mgrid[:512, :512] * (tau / 512)
    # Interlocking loops and slightly wandering rows of cotton jersey.
    a = u * 42 + 0.21 * np.sin(4 * v + np.sin(u * 2))
    b = v * 53 + 0.45 * np.cos(3 * u + np.sin(v))
    strand = np.cos(a * 2 + 0.45 * np.sin(b)) + 0.72 * np.sin(b - 2.8 * np.cos(a))
    nap = np.clip(rng.normal(0, 0.5, a.shape), -1, 1)
    h = 0.53 * strand + nap + 0.22 * np.sin(a + b * 2)

    # Slubs of different lengths keep the dyed fabric from reading as smooth
    # plastic when a complete figure is smaller than a thousand pixels.
    def slub(n):
        grain = rng.normal(0, 1, (n, n))

        def stretch(src, axis):
            r = np.arange(512) * n / 512
            f = np.expand_dims(r % 1, 1 - axis)
            return (
                np.take(src, r.astype(int), axis=axis) * (1 - f)
                + np.take(src, (r.astype(int) + 1) % n, axis=axis) * f
            )

        return stretch(stretch(grain, 0), 1)

    pigment = 0.845 + 0.147 * h + 0.058 * nap + 0.077 * slub(154) + 0.021 * slub(67)
    return (
        texture("Jersey", np.repeat(pigment[:, :, None], 3, axis=2)),
        texture("Knit", relief(h, 0.51), True),
    )


def strands(braid=False):
    rng = np.random.default_rng(51)
    v, u = np.mgrid[:128, :1024] * (tau / np.array([128, 1024])[:, None, None])
    a = u + 0.006 * np.sin(3 * u + v) + 0.004 * np.cos(v * 2 - u * 5)
    fibers = np.zeros_like(u)
    for freq in range(15, 130):
        fibers += np.sin(a * freq + rng.uniform(0, tau) + 0.25 * np.sin(v + freq)) * (
            1.3 if freq < 48 else 0.9
        )
    fibers /= fibers.std()
    line = np.cos(97 * a + 1.8 * np.sin(16 * a - v) + np.cos(7 * u))
    grain = 0.65 * fibers + 0.48 * line + 0.35 * np.cos(17 * a + np.sin(3 * u))
    dye = (0.85 if braid else 0.81) + (0.103 if braid else 0.134) * grain + 0.05 * np.sin(4 * a + v)
    return (
        texture("Chestnut", np.stack((dye + 0.03, dye, dye - 0.035), axis=2)),
        texture("Filaments", relief(grain, 0.155 if braid else 0.225), True),
    )


def iris(braid=False, tea=False, who=None):
    y, x = np.mgrid[:512, :512] / 256 - 1
    x, y = x * 46, -y * 46
    r, t = np.hypot(x / 21.65, y / 23.55), np.arctan2(y, x)

    if braid:
        r = np.hypot(x / 19.1, y / 21.2)

    def smooth(lo, hi, value):
        s = np.clip((value - lo) / (hi - lo), 0, 1)
        return (s * s * (3 - 2 * s))[:, :, None]

    def rgb(code):
        return np.array(linear(code))

    c = rgb("39200e") + (rgb("bc803c") - rgb("39200e")) * smooth(-14, 17, y)
    if braid:
        c = rgb("3c230e") + (rgb("ce9042") - rgb("3c230e")) * smooth(-12, 14, y)
    c *= (
        1
        + (0.12 * np.sin(t * 64 + 2 * r) + 0.07 * np.cos(94 * t - r * 5) + 0.08 * np.sin(31 * t + r * 7))[
            :, :, None
        ]
    )
    c = c + (rgb("25130e") - c) * smooth(0.85 if braid else 0.842, 0.98, r)
    pupil = smooth(0.606, 0.548, r) if braid else smooth(0.61, 0.56, r)
    c += (rgb("21100a" if braid else "150e08") - c) * pupil
    c = c + (rgb("fff5e8") - c) * smooth(0.99, 1.014, r)
    if tea or who:
        # Individual iris size and lower reflected colour. Keep the same
        # optical centres as the original binocular tracking calibration.
        rx, ry, low, mid, bounce = {
            "01": (21.4, 23.75, "b88753", "4a2a1d", "79542d"),
            "02": (20.5, 21.9, "a05c38", "44212a", "7d3325"),
            "03": (19.3, 21.2, "939665", "31433b", "89783d"),
            "04": (18.9, 20.0, "a47147", "362125", "6f4124"),
            "05": (18.85, 20.2, "89614f", "27202a", "60332a"),
        }.get(who, (19.5, 21.05, "b67548", "37202a", "71361c"))
        r = np.hypot(x / rx, y / ry)
        # Brown limbal ring, a dark pupil and a soft reflected crescent.
        c = rgb(mid) + (rgb(low) - rgb(mid)) * smooth(-3, 20, y)
        c *= 1 + (0.075 * np.sin(56 * t + 5 * r) + 0.063 * np.sin(97 * t - r * 4))[:, :, None]
        c += rgb(bounce) * smooth(0.49, 0.68, r) * (1 - smooth(0.68, 0.91, r)) * smooth(1, 18, y)
        c += (rgb("22141c") - c) * smooth(0.775, 0.97, r)
        c += (rgb("190f18") - c) * (1 - smooth(0.52, 0.605, r))
        c += rgb("392e42") * (1 - smooth(-12, -4, y)) * (1 - smooth(0.7, 0.96, r))
        c += (rgb("fff7f0") - c) * smooth(0.98, 1.032, r)
    return texture("Honey_iris", c)


def surface(name, roughness, maps=None, specular=0.5, emission=None):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.use_backface_culling = True
    tree = mat.node_tree
    tree.nodes.clear()

    def node(kind, x, y):
        n = tree.nodes.new("ShaderNode" + kind)
        n.location = (x, y)
        return n

    bsdf = node("BsdfPrincipled", 90, 180)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Specular IOR Level"].default_value = specular
    if emission:
        bsdf.inputs["Emission Color"].default_value = (*linear(emission), 1)
    tree.links.new(bsdf.outputs[0], node("OutputMaterial", 420, 160).inputs[0])
    col = node("VertexColor", -660, 320)
    col.layer_name = "Color"
    source = col.outputs[0]
    if maps:
        dye, normal = maps
        image = node("TexImage", -700, 70)
        image.image = dye
        mix = node("MixRGB", -250, 130)
        mix.blend_type = "MULTIPLY"
        mix.inputs[0].default_value = 1.0
        tree.links.new(source, mix.inputs[1])
        tree.links.new(image.outputs[0], mix.inputs[2])
        source = mix.outputs[0]
        if normal:
            bump = node("TexImage", -700, -260)
            bump.image = normal
            decode = node("NormalMap", -250, -220)
            tree.links.new(bump.outputs[0], decode.inputs["Color"])
            tree.links.new(decode.outputs[0], bsdf.inputs["Normal"])
    tree.links.new(source, bsdf.inputs["Base Color"])
    return mat
