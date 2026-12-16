"""Offline stills for the 2D site. Stage all output outside the user's profile."""

import bpy
import sys
from math import pi, cos, sin
from mathutils import Vector
from pathlib import Path

sys.path.insert(0, str(Path("tools/blender").resolve()))
import studio


def reset():
    global mats, sc
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    mats = {}


def mat(col):
    if col in mats:
        return mats[col]
    a = bpy.data.materials.new(col)
    a.use_nodes = True
    rgb = tuple(((int(col[j : j + 2], 16) / 255 + 0.055) / 1.055) ** 2.4 for j in (0, 2, 4))
    a.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*rgb, 1)
    mats[col] = a
    return a


def obj(c, p, s, rot=(0, 0, 0), par=None, bevel=0, flat=False):
    o = bpy.context.object
    o.data.materials.append(mat(c))
    o.parent = par
    o.location = p
    o.rotation_euler = rot
    if hasattr(o.data, "vertices"):
        for v in o.data.vertices:
            v.co = Vector((v.co.x * s[0], v.co.y * s[1], v.co.z * s[2]))
        for f in o.data.polygons:
            f.use_smooth = not flat
    else:
        o.scale = s
    if bevel:
        b = o.modifiers.new("edge", "BEVEL")
        b.width = bevel
        b.segments = 6
        b.harden_normals = True
        o.modifiers.new("weighted", "WEIGHTED_NORMAL")
    return o


def ball(c, p, s, rot=(0, 0, 0), par=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=26)
    return obj(c, p, s, rot, par)


def box(c, p, s, b, rot=(0, 0, 0), par=None):
    bpy.ops.mesh.primitive_cube_add(size=1)
    return obj(c, p, s, rot, par, b)


def cyl(c, p, r, h, b=0.005, rot=(0, 0, 0), par=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=r, depth=h)
    return obj(c, p, (1, 1, 1), rot, par, b)


def pencil(c, pts, w, par=None, cycle=False):
    d = bpy.data.curves.new("line", "CURVE")
    d.dimensions = "3D"
    d.resolution_u = 16
    d.bevel_depth = w
    d.bevel_resolution = 4
    d.use_fill_caps = True
    s = d.splines.new("BEZIER")
    s.bezier_points.add(len(pts) - 1)
    s.use_cyclic_u = cycle
    for i, p in enumerate(pts):
        f = s.bezier_points[i]
        f.co = p
        f.handle_left_type = f.handle_right_type = "AUTO"
    o = bpy.data.objects.new("line", d)
    o.parent = par
    sc.collection.objects.link(o)
    d.materials.append(mat(c))
    return o


def group(p=(0, 0, 0), rot=(0, 0, 0)):
    o = bpy.data.objects.new("group", None)
    sc.collection.objects.link(o)
    o.location = p
    o.rotation_euler = rot
    return o


def render(path, w, h, n=32):
    sc.render.resolution_x = w
    sc.render.resolution_y = h
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = "WEBP"
    sc.render.image_settings.quality = 93
    sc.render.image_settings.color_mode = "RGBA" if sc.render.film_transparent else "RGB"
    sc.cycles.samples = n
    sc.render.use_stamp_filename = False
    sc.render.filepath = str(Path(path).resolve())
    bpy.ops.render.render(write_still=True)


def kitten():
    orange = "e68b44"
    honey = "fcc475"
    cream = "fff3d6"
    dark = "5f3828"
    g = group((0.64, -0.90, 0.025), (0, 0, -0.26))

    def b(col, x, y, z, w, d, h, rot=(0, 0, 0)):
        return ball(col, (x, y, z), (w, d, h), rot, g)

    b(honey, 0.066, 0.018, 0.103, 0.235, 0.165, 0.135)
    b(cream, -0.141, -0.107, 0.056, 0.11, 0.065, 0.049)
    b(cream, -0.048, -0.142, 0.044, 0.088, 0.056, 0.039)
    for i in range(3):
        x = 0.08 + 0.055 * i
        b(orange, x, 0.003, 0.201 - i * 0.008, 0.017, 0.080, 0.038, (0, 0.22, 0))
    b(honey, -0.134, -0.032, 0.153, 0.153, 0.13, 0.131)
    for a in [-1, 1]:
        x = -0.134 + a * 0.103
        bpy.ops.mesh.primitive_cone_add(vertices=40, radius1=0.067, radius2=0.008, depth=0.128)
        obj(honey, (x, -0.02, 0.254), (1, 0.66, 1), (0, a * 0.34, 0), g, 0.012)
        b("d7744a", x, -0.051, 0.265, 0.03, 0.009, 0.037, (-0.26, a * 0.34, 0))
        b(cream, -0.134 + a * 0.035, -0.143, 0.132, 0.059, 0.021, 0.043)
        x = -0.134 + a * 0.065
        pencil(
            dark,
            [
                (x - 0.026, -0.153 + a * 0.009, 0.177),
                (x, -0.153, 0.166),
                (x + 0.026, -0.153 - a * 0.009, 0.177),
            ],
            0.005,
            g,
        )
        b("ed8b60", -0.134 + a * 0.095, -0.135, 0.145, 0.021, 0.007, 0.012)
    b(dark, -0.134, -0.169, 0.145, 0.013, 0.007, 0.009)
    for a in [-1, 0, 1]:
        b(orange, -0.134 + a * 0.036, -0.12, 0.233, 0.011, 0.012, 0.038, (-0.65, a * 0.16, 0))
    pencil(
        orange,
        [
            (0.228, -0.006, 0.14),
            (0.28, -0.082, 0.082),
            (0.21, -0.153, 0.06),
            (0.106, -0.178, 0.058),
            (0.054, -0.18, 0.056),
        ],
        0.044,
        g,
    )
    b(cream, 0.039, -0.18, 0.055, 0.06, 0.045, 0.045)


def hero(person, pet):
    reset()
    sc.render.fps = 30
    bpy.ops.import_scene.gltf(filepath=".cache/07/portrait.glb")
    for ob in [*bpy.data.objects, *bpy.data.shape_keys]:
        data = ob.animation_data
        if data and data.nla_tracks:
            data.action = None
            for tr in data.nla_tracks:
                tr.mute = tr.strips[0].action.name != "Typing"
    sc.frame_set(24)
    studio.setup()
    bpy.data.objects["Shadow catcher"].hide_render = True
    sc.render.film_transparent = True
    rug = ["75ad94", "89a9c1"][person == "01"]
    m = mat(rug)
    nodes = m.node_tree.nodes
    tex = nodes.new("ShaderNodeTexNoise")
    tex.inputs["Scale"].default_value = 370
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.43
    bump.inputs["Distance"].default_value = 0.009
    m.node_tree.links.new(tex.outputs["Fac"], bump.inputs["Height"])
    m.node_tree.links.new(bump.outputs[0], nodes["Principled BSDF"].inputs["Normal"])
    floor = cyl(rug, (0, -0.36, -0.016), 1, 0.032, 0.014)
    floor.scale = (1.26, 0.94, 1)
    for r, col, w in [(1, "467261", 0.007), (0.954, "f5dfa6", 0.007), (0.917, "efd39a", 0.003)]:
        pencil(
            col,
            [
                (
                    1.26 * r * cos(j * pi / 20),
                    -0.36 + 0.94 * r * sin(j * pi / 20),
                    -0.006 if r == 1 else 0.0003,
                )
                for j in range(40)
            ],
            w,
            None,
            True,
        )
    if pet == "cat":
        kitten()
    studio.framing(sc, -0.51, 0.582, 1.85, 1540, 1100, 1.23)
    sc.camera.location += Vector((0, -0.35, 0))
    render("artifacts/07/art/studio.webp", 1540, 1100, 34)


front = (pi / 2, 0, 0)
cream = "fff3d2"
green = "22735d"
yellow = "ffac1d"
red = "e94e2a"


def start(bg):
    reset()
    sc.render.engine = "CYCLES"
    sc.cycles.max_bounces = 5
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = "Standard"
    studio.gpu(sc)
    sc.world = bpy.data.worlds.new("sky")
    sc.world.use_nodes = True
    sc.world.node_tree.nodes["Background"].inputs[0].default_value = (0.38, 0.366, 0.34, 1)
    sc.camera = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    sc.collection.objects.link(sc.camera)
    sc.camera.data.type = "ORTHO"
    for p, e, size in [((-3, -4, 5), 620, 4), ((3, 1, 4), 440, 3), ((1, -2, 2), 36, 3)]:
        bpy.ops.object.light_add(type="AREA", location=p)
        o = bpy.context.object
        o.data.energy = e * 0.53
        o.data.size = size
        o.rotation_euler = (-Vector(p)).to_track_quat("-Z", "Y").to_euler()
    studio.framing(sc, 0, 0, 2.53, 1200, 850, 1.34)
    sc.camera.location.z += 0.956
    box(bg, (0, 0, -0.16), (24, 24, 0.32), 0.05)


def face(g, x, y, z, s):
    for a in [-1, 1]:
        ball("542d21", (x + a * 0.18 * s, y, z), (0.034 * s, 0.025 * s, 0.05 * s), par=g)
        ball(
            "fa7962",
            (x + a * 0.26 * s, y + 0.005, z - 0.06 * s),
            (0.046 * s, 0.016 * s, 0.023 * s),
            par=g,
        )
    pencil(
        "542d21",
        [
            (x - 0.064 * s, y, z - 0.043 * s),
            (x, y - 0.01, z - 0.078 * s),
            (x + 0.064 * s, y, z - 0.043 * s),
        ],
        0.012 * s,
        g,
    )


def flower(g, p, s):
    x, y, z = p
    for i in range(7):
        a = 2 * pi * i / 7
        ball(
            "fff9ea",
            (x + s * 0.62 * cos(a), y, z + s * 0.62 * sin(a)),
            (0.49 * s, 0.18 * s, 0.31 * s),
            (0, -a, 0),
            g,
        )
    ball(yellow, (x, y - 0.18 * s, z), (0.425 * s, 0.17 * s, 0.425 * s), par=g)


def star(g, p, s, col):
    x, y, z = p
    for a in range(4):
        v = a * pi / 2 + 0.23
        ball(
            col,
            (x + 0.45 * s * cos(v), y, z + 0.45 * s * sin(v)),
            (0.53 * s, 0.152 * s, 0.14 * s),
            (0, -v, 0),
            g,
        )


def cam():
    start("a1cfb0")
    g = group((-0.01, 0, 0.97), (0.008, -0.15, 0.37))
    box("f9eed7", (0, 0, 0), (2.0, 0.61, 1.26), 0.165, par=g)
    box("45977c", (0, -0.011, -0.15), (2.01, 0.638, 0.74), 0.095, par=g)
    box("287360", (-0.80, -0.238, -0.15), (0.38, 0.326, 0.75), 0.14, par=g)
    for x in [-0.908, -0.846, -0.784, -0.722]:
        box("195845", (x, -0.40, -0.15), (0.019, 0.022, 0.53), 0.007, par=g)
    for x, c, r, h in [
        (-0.61, "b53512", 0.167, 0.11),
        (-0.61, "fa6628", 0.147, 0.16),
        (0.65, "38715d", 0.182, 0.11),
    ]:
        cyl(c, (x, 0, 0.645), r, h, 0.024, par=g)
    box("34695e", (-0.02, -0.31, 0.411), (0.41, 0.119, 0.268), 0.052, par=g)
    box("213644", (-0.02, -0.36, 0.411), (0.31, 0.085, 0.192), 0.035, par=g)
    box("23343a", (0.655, -0.31, 0.39), (0.41, 0.074, 0.194), 0.05, par=g)
    for i in range(6):
        box(cream, (0.523 + i * 0.052, -0.354, 0.39), (0.047, 0.019, 0.143), 0.008, par=g)
    for c, r, d, h in [
        ("f4d384", 0.551, 0.33, 0.086),
        ("18292a", 0.507, 0.41, 0.154),
        ("367663", 0.478, 0.484, 0.143),
        ("16353a", 0.437, 0.532, 0.143),
        ("9cb6ae", 0.369, 0.586, 0.059),
        ("1c3438", 0.332, 0.59, 0.087),
    ]:
        cyl(c, (0.055, -d, -0.126), r, h, 0.023, front, g)
    ball("213850", (0.055, -0.63, -0.126), (0.302, 0.131, 0.302), par=g)
    ball("7798b6", (-0.048, -0.745, -0.013), (0.096, 0.027, 0.065), (0, 0.44, 0), g)
    ball(cream, (-0.15, -0.72, 0.005), (0.034, 0.021, 0.034), par=g)
    ball("8fcaac", (0.188, -0.742, -0.25), (0.039, 0.022, 0.026), par=g)
    flower(g, (0.758, -0.345, -0.221), 0.148)
    for i, c in enumerate([red, yellow, green]):
        box(c, (-0.52 + 0.065 * i, -0.318, 0.425), (0.049, 0.033, 0.191), 0.01, (0, 0.0, 0), g)
    pencil(
        "24614b",
        [
            (0.93, 0, 0.12),
            (1.32, 0.07, 0.21),
            (1.3, 0.08, -0.41),
            (0.82, -0.2, -0.86),
            (0.26, -1.05, -0.87),
            (0.84, -1.12, -0.80),
            (1.234, -0.54, -0.59),
            (1.25, -0.096, -0.1),
            (0.934, 0, 0.069),
        ],
        0.041,
        g,
    )
    flower(None, (-1.16, -0.46, 0.24), 0.257)
    star(None, (1.142, 0, 1.5), 0.223, "fff0a0")
    star(None, (-1.27, 0.11, 1.15), 0.117, cream)
    render("artifacts/07/art/snap.webp", 1200, 850)


def toast():
    start("ffb468")
    # Milk carton with a folded gable and printed stripes
    g = group((-0.392, 0.2, 1), (0.0, -0.09, -0.28))
    box("ffedc6", (0, 0, -0.18), (1.08, 0.84, 1.47), 0.046, par=g)
    for a in [-1, 1]:
        box("e5552c", (0, a * 0.207, 0.729), (1.08, 0.558, 0.065), 0.024, (-a * 0.696, 0, 0), g)
    box("ffebe2", (0, 0, 0.953), (1.073, 0.07, 0.148), 0.025, par=g)
    for i in range(9):
        box("f47640", (-0.48 + 0.12 * i, -0.421, -0.75), (0.062, 0.014, 0.31), 0.005, par=g)

    def words(word, z, h):
        bpy.ops.object.text_add()
        o = bpy.context.object
        o.data.body = word
        o.data.align_x = "CENTER"
        o.data.align_y = "CENTER"
        o.data.size = h
        o.data.extrude = 0.003
        o.data.bevel_depth = 0.0025
        obj("d94821", (0, -0.431, z), (1, 1, 1), front, g)

    words("Sunny", 0.312, 0.318)
    words("M I L K", -0.485, 0.12)
    ball("f9a226", (0, -0.429, -0.108), (0.19, 0.012, 0.19), par=g)
    face(g, 0, -0.45, -0.09, 0.6)
    for i in range(12):
        a = i * pi / 6
        box(
            "ed7830",
            (0.255 * cos(a), -0.43, -0.108 + 0.255 * sin(a)),
            (0.072, 0.012, 0.027),
            0.005,
            (0, -a, 0),
            g,
        )
    for i in range(3):
        box("f3733d", (-0.544, -0.205 + i * 0.21, -0.192), (0.008, 0.10, 1.391), 0.003, par=g)
    h = group((0.512, -0.38, 0.65), (-0.18, 0.206, 0.103))
    for c, w, d, t in [
        ("ad4b17", 1.037, 0.382, 0),
        ("e78331", 1.014, 0.38, -0.04),
        ("ffd279", 0.904, 0.367, -0.069),
    ]:
        box(c, (0, t, -0.088), (w, d, 1), 0.164, par=h)
        for a in [-1, 0, 1]:
            ball(c, (a * w * 0.322, t, 0.336), (0.295 * w, d / 2, 0.265 * w), par=h)
    box("ffbf18", (0.074, -0.247, 0.273), (0.342, 0.112, 0.289), 0.049, (0, -0.28, 0), h)
    face(h, 0, -0.26, -0.102, 1.3)
    for i in range(3):
        x = 1.075 + 0.096 * i
        ball("ba3819", (x, -0.482 + 0.171 * i, 0.117), (0.106, 0.102, 0.114), par=None)
        pencil(
            "29502b",
            [(x, -0.48 + 0.17 * i, 0.19), (x - 0.07, -0.45 + 0.14 * i, 0.38), (1.082, -0.18, 0.45)],
            0.011,
        )
    flower(None, (1.15, 0, 1.546), 0.208)
    star(None, (-1.27, -0.152, 1.14), 0.144, "fff1b0")
    render("artifacts/07/art/breakfast.webp", 1200, 850)


def sound():
    start("8bbfee")
    g = group((-0.05, 0, 0.914), (-0.28, 0.197, -0.3))
    box("3663ad", (0, 0, 0), (1.54, 0.52, 1.544), 0.25, par=g)
    box("e5eef0", (0, -0.072, 0), (1.507, 0.486, 1.498), 0.22, par=g)
    box("254c85", (0, -0.281, 0.184), (1.227, 0.197, 0.814), 0.098, par=g)
    box("84d8d6", (0, -0.368, 0.184), (1.052, 0.124, 0.662), 0.059, par=g)
    for i in range(19):
        box(
            "186078",
            (-0.425 + i * 0.047, -0.435, 0.18),
            (0.024, 0.023, 0.062 + 0.049 * (1 + sin(i * 0.98)) * 3.4),
            0.01,
            par=g,
        )
    cyl("fbd16c", (-0.42, 0, 0.78), 0.154, 0.104, 0.032, par=g)
    for i, c in enumerate(["f17958", "eab448", "5da9ab", "3a6cbc"]):
        box(c, (-0.48 + 0.195 * i, -0.35, -0.425), (0.13, 0.137, 0.152), 0.039, par=g)
    for c, y, r in [("274880", -0.336, 0.198), ("527ad3", -0.41, 0.175), ("c5dce3", -0.449, 0.119)]:
        cyl(c, (0.404, y, -0.41), r, 0.127, 0.026, front, g)
    for p in [(-0.964, -0.11, 0.326), (0.985, 0, 0.34)]:
        for x, r in [(-0.251, 0.226), (-0.022, 0.293), (0.233, 0.214)]:
            ball("e2f3fa", (p[0] + x, p[1] - r, p[2] + r - 0.225), (r + 0.036, r, r))
    for x, y, z, w in [(-1.022, 0, 1.223, 0.89), (0.996, 0, 1.048, 0.82)]:
        g = group((x, y, z), (0, 0.17 if x > 0 else -0.234, 0))
        g.scale = (w,) * 3
        ball("ffb527", (-0.099, 0, 0), (0.152, 0.073, 0.111), (0, -0.4, 0), g)
        pencil("ffb527", [(0, 0, 0), (0, 0, 0.477), (0.148, 0, 0.401), (0.198, 0, 0.288)], 0.043, g)
    star(None, (1.27, 0, 1.648), 0.151, "fffcef")
    star(None, (-1.3, 0, 0.916), 0.095, cream)
    render("artifacts/07/art/radio.webp", 1200, 850)


if __name__ == "__main__":
    if not bpy.app.background:
        raise RuntimeError("Use Blender in background mode.")
    args = sys.argv[sys.argv.index("--") + 1 :]
    hero(*args[:2])
    if "--covers" in args:
        cam()
        toast()
        sound()
