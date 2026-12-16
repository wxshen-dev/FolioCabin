"""Non-publishing clay study. Input is a shared standing GLB, not an artist's open scene."""

import sys
from math import pi
from pathlib import Path

import bpy
import bmesh

sys.path.insert(0, str(Path(__file__).resolve().parent))
import studio
from head_fit import position_head, DROP

base = Path(__file__).resolve().parents[2]
args = sys.argv[sys.argv.index("--") + 1 :]
quick = "--quick" in args
refined = "--refine-hair" in args
out = base / (
    ".cache/blockout/quick" if quick else "artifacts/10/hair-v2" if refined else "artifacts/10/blockout"
)
out.mkdir(parents=True, exist_ok=True)
styles = ("02", "04", "06") if refined else ("02", "04", "05")
drop = DROP
if not bpy.app.background:
    raise RuntimeError("Background Blender required")


def clay(name, value, contact=0.55):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    tree = material.node_tree
    shader = tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = 0.76
    shader.inputs["Specular IOR Level"].default_value = 0.25
    ao = tree.nodes.new("ShaderNodeAmbientOcclusion")
    ao.inputs["Distance"].default_value = 0.034
    ao.samples = 5
    mix = tree.nodes.new("ShaderNodeMixRGB")
    mix.blend_type = "MULTIPLY"
    mix.inputs[0].default_value = contact
    rgb = (value * 1.03, value, value * 0.963, 1.0)
    mix.inputs[1].default_value = rgb
    material.diffuse_color = rgb
    tree.links.new(ao.outputs["Color"], mix.inputs[2])
    tree.links.new(mix.outputs[0], shader.inputs["Base Color"])
    return material


def grey_eye(material):
    tree = material.node_tree
    node = tree.nodes["Principled BSDF"]
    sock = node.inputs["Base Color"]
    pigment = sock.links[0].from_socket
    grey = tree.nodes.new("ShaderNodeRGBToBW")
    tree.links.new(pigment, grey.inputs["Color"])
    tree.links.new(grey.outputs[0], sock)
    node.inputs["Roughness"].default_value = 0.55


def face_marks(obj, ink):
    # The eyelids share the skin clay. Pick just the two nostrils and lip
    # seam by their disconnected components rather than projecting a decal.
    mesh = bmesh.new()
    mesh.from_mesh(obj.data)
    obj.data.materials.append(ink)
    for start in mesh.verts:
        if start.tag:
            continue
        group = [start]
        start.tag = True
        for v in group:
            for edge in v.link_edges:
                candidate = edge.other_vert(v)
                if not candidate.tag:
                    candidate.tag = True
                    group.append(candidate)
        if len(group) < 1200:
            for v in group:
                for f in v.link_faces:
                    f.material_index = 1
    mesh.to_mesh(obj.data)
    mesh.free()


def make_scene(who):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(base / ".cache/blockout" / (who + ".glb")))
    for data in [*bpy.data.objects, *bpy.data.shape_keys]:
        data.animation_data_clear()
    for keys in bpy.data.shape_keys:
        for key in keys.key_blocks:
            key.value = 0
    bpy.data.objects["FolioCabin"].data.pose_position = "REST"
    scene = studio.setup()
    scene.render.film_transparent = False
    scene.render.image_settings.color_mode = "RGB"
    scene.cycles.max_bounces = 3
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.exposure = -0.19
    for lamp in bpy.data.lights:
        lamp.color = (1, 0.993, 0.98)
        if lamp.name == "Hair light":
            lamp.energy *= 0.48
        if lamp.name == "Edge":
            lamp.energy *= 0.61
        if lamp.name == "Fill":
            lamp.energy *= 0.79
    for node in scene.world.node_tree.nodes:
        if node.type == "MIX_RGB":
            node.inputs[2].default_value = (1.075, 1.068, 1.049, 1.0)
    skin = clay("Porcelain", 0.564, 0.45)
    hair = clay("Stone · locks", 0.241, 0.76)
    jumper = clay("Cotton · plain", 0.392, 0.53)
    brow = clay("Stone · brow", 0.152)
    ink = clay("Clay · expression", 0.114)
    glint = clay("Catchlight", 0.93)
    # Work on independent static copies. The rest rig and expression targets
    # supplied by the GLB are not edited or re-exported by this study.
    dg = bpy.context.evaluated_depsgraph_get()
    bpy.context.view_layer.update()
    keep = []
    for obj in list(bpy.data.objects):
        if obj.type != "MESH" or obj.name == "Shadow catcher":
            continue
        label = "Head_skin" if obj.data.name == "Mesh_0" else obj.name.split(".")[0]
        if not label.startswith(("Hair_", "Head_", "Body_", "Ear_", "Top_")):
            continue
        if label == "Head_freckles":
            continue
        data = bpy.data.meshes.new_from_object(obj.evaluated_get(dg), depsgraph=dg)
        data.transform(obj.matrix_world)
        keep.append((label, data))
    for obj in list(bpy.data.objects):
        if obj.name != "Shadow catcher" and obj.type not in ("CAMERA", "LIGHT"):
            bpy.data.objects.remove(obj, do_unlink=True)
    for label, data in keep:
        obj = bpy.data.objects.new(label, data)
        scene.collection.objects.link(obj)
        if label == "Head_eye":
            grey_eye(data.materials[0])
            continue
        data.materials.clear()
        mat = skin
        if label.startswith(("Hair_", "Head_beard")):
            mat = hair
        elif label.startswith("Top_"):
            mat = jumper
        elif label == "Head_brow":
            mat = brow
        elif label == "Head_liner":
            mat = ink
        elif label == "Head_glint":
            mat = glint
        data.materials.append(mat)
        if label == "Head_skin":
            face_marks(obj, ink)
    bpy.context.view_layer.update()
    # The current wardrobe already includes the drop. Reconstruct the old
    # position only for the before/after study and the original clay guides.
    position_head(who, restore=True)
    return scene, hair


def photo(scene, who, name, angle=0, centre=1.193, height=0.631, depth=0):
    factor = 0.615 if quick else 1
    studio.framing(scene, angle, centre, height, int(674 * factor), int(730 * factor), 0)
    scene.camera.location.y -= depth
    scene.camera.data.lens = 70
    studio.still(scene, out / (who + "-" + name + ".png"), 9 if quick else 30)


def build(who):
    scene, hair = make_scene(who)
    previous = refined and "--reference" in args
    replace_hair = who in styles and "--baseline" not in args and not (previous and who == "06")
    if replace_hair:
        if refined and not previous:
            import hair_refinement as hair_forms
        else:
            import hair_forms
        for obj in list(bpy.data.objects):
            if obj.name.startswith("Hair_"):
                bpy.data.objects.remove(obj, do_unlink=True)
        hair_forms.build(who, hair)
    if previous:
        position_head(who, drop)
        photo(scene, who, "v1")
        return
    if "--baseline" in args:
        photo(scene, who, "before")
        if who in ("02", "03", "06"):
            position_head(who, drop)
            photo(scene, who, "after")
        return
    position_head(who, drop)
    photo(scene, who, "front")
    if who in styles:
        photo(scene, who, "profile", pi / 2, depth=-0.047 if who == "05" else 0)
        photo(scene, who, "rear", pi)
        if "--extra" in args:
            photo(scene, who, "opposite", -pi / 2, depth=-0.047 if who == "05" else 0)
            photo(scene, who, "threequarter", -0.69)
    if not quick:
        studio.framing(scene, 0, 1.193, 0.631, 674, 730, 0)
        scene.render.filepath = "//" + who + "-front.png"
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.object.select_all(action="DESELECT")
        bpy.ops.outliner.orphans_purge(do_recursive=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(out / (who + "-clay.blend")), compress=True)


for code in args:
    if code in ("02", "03", "04", "05", "06"):
        build(code)
