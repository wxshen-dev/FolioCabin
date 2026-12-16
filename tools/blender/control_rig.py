"""Add an animator-facing control layer above the original 55 weighted glTF joints."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Quaternion, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import studio

root = Path(__file__).resolve().parents[2]
out = root / "artifacts/controls"
out.mkdir(parents=True, exist_ok=True)
args = sys.argv[sys.argv.index("--") + 1 :]
who = args[0]
if not bpy.app.background or who not in {"01", "02", "03", "04", "05"}:
    raise RuntimeError("Use npm run controls with a fresh background Blender process.")

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 30
bpy.ops.import_scene.gltf(filepath=str(root / ".cache/control" / f"{who}.glb"))
arm = bpy.data.objects["FolioCabin"]
assert len(arm.data.bones) == 55
# The original takes are kept in the source GLBs. Start a clean standing action.
for obj in [*bpy.data.objects, *bpy.data.shape_keys]:
    obj.animation_data_clear()
for key in bpy.data.shape_keys:
    for block in key.key_blocks[1:]:
        block.value = 0.0
for pb in arm.pose.bones:
    pb.matrix_basis.identity()
for act in list(bpy.data.actions):
    bpy.data.actions.remove(act)
bpy.context.view_layer.update()
bpy.context.view_layer.objects.active = arm
bpy.ops.object.select_all(action="DESELECT")
arm.select_set(True)
arm.show_in_front = True
arm.data.display_type = "STICK"
rig = arm.data
deform = rig.collections.new("Skin • 55")
mechanism = rig.collections.new("IK mechanism")
controls = rig.collections.new("Controls")
deform.is_visible = mechanism.is_visible = False
src = {b.name: b.head_local.copy() for b in rig.bones}
for bone in rig.bones:
    for c in list(bone.collections):
        c.unassign(bone)
    deform.assign(bone)
bpy.ops.object.mode_set(mode="EDIT")
bones = rig.edit_bones
X, Y, Z = (Vector(axis) for axis in [(1, 0, 0), (0, 1, 0), (0, 0, 1)])
sides = {"R": -1, "L": 1}
shapes, ik, followers = {}, [], []


def add(name, pos, parent=None, end=None, shape=None):
    b = bones.new(name)
    b.head = pos
    b.tail = end if end is not None else Vector(pos) + 0.085 * Z
    if parent:
        b.parent = bones[parent]
    b.use_deform = False
    (controls if shape else mechanism).assign(b)
    if shape:
        shapes[name] = shape
    return b


add("Root", (0, 0, 0.008), shape=("ring", 0.34))
for name, parent, radius in (
    ("Pelvis", "Root", 0.175),
    ("Spine", "Pelvis", 0.16),
    ("Chest", "Spine", 0.192),
    ("Neck", "Chest", 0.085),
    ("HeadPivot", "Neck", 0.232),
):
    control = "Head" if name == "HeadPivot" else "Body." + name
    add(control, src[name], parent if parent == "Root" else "Body." + parent, shape=("ring", radius))
    followers.append((name, control))

for side, sign in sides.items():
    collar = "Shoulder." + side
    add(collar, src["Clavicle" + side], "Body.Chest", shape=("diamond", 0.039))
    followers.append(("Clavicle" + side, collar))
    for upper, lower, tip, parent, effector, pole in [
        ("Arm", "Forearm", "Wrist", collar, "Hand", "Elbow"),
        ("Thigh", "Shin", "Foot", "Body.Pelvis", "Foot", "Knee"),
    ]:
        a, b, c = (src[n + side] for n in (upper, lower, tip))
        n = (c - a).normalized()
        axis = (b - a - n * (b - a).dot(n)).normalized()
        target = effector + ".IK." + side
        guide = pole + ".Pole." + side
        add(target, c, "Root", shape=("box", 0.068 if effector == "Hand" else 0.094))
        add(guide, b + axis * 0.245, "Root", shape=("diamond", 0.035))
        chain = []
        for name, start, end in [(upper + side, a, b), (lower + side, b, c)]:
            link = add("Solve." + name, start, chain[-1] if chain else parent, end)
            link.use_connect = bool(chain)
            link.align_roll(axis.cross(end - start))
            chain.append(link.name)
            # The GLB joint axes are all vertical. Keep their rest bases intact.
            add("Follow." + name, start, link.name)
            followers.append((name, "Follow." + name))
        ik.append((chain[-1], target, guide, tip + side))
    add("Toe." + side, src["Toe" + side], "Foot.IK." + side, shape=("diamond", 0.032))

bpy.ops.object.mode_set(mode="POSE")
pose = arm.pose.bones


def constrain(name, kind, target, influence=1.0):
    op = pose[name].constraints.new(kind)
    op.target = arm
    op.subtarget = target
    if kind != "IK":
        op.owner_space = op.target_space = "POSE"
    op.influence = influence
    return op


for name, driver in followers:
    constrain(name, "COPY_TRANSFORMS", driver)
for name, target, pole, tip in ik:
    solver = constrain(name, "IK", target)
    solver.pole_target = arm
    solver.pole_subtarget = pole
    solver.chain_count = 2
    solver.use_stretch = False
    solver.iterations = 128
    constrain(tip, "COPY_ROTATION", target)
for s in sides:
    constrain("Elbow" + s, "COPY_ROTATION", "Forearm" + s, 0.5)
    constrain("Cuff" + s, "COPY_ROTATION", "Wrist" + s, 0.32)
    constrain("Toe" + s, "COPY_ROTATION", "Toe." + s)
bpy.context.view_layer.update()
for name in ("ArmR", "ForearmR", "ThighL", "ShinL", "WristR", "FootL"):
    assert (pose[name].head - src[name]).length < 0.000025, name


def slider(bone, name, desc, low=0.0):
    bone[name] = 0.0
    bone.id_properties_ui(name).update(min=low, max=1.0, default=0.0, description=desc)


def drive(curve, bone, props, formula):
    d = curve.driver
    d.type = "SCRIPTED"
    for label in props:
        var = d.variables.new()
        var.name = label.lower()
        var.type = "SINGLE_PROP"
        var.targets[0].id = arm
        var.targets[0].data_path = bone.path_from_id() + '["' + label + '"]'
    d.expression = formula


for s, sign in sides.items():
    hand = pose["Hand.IK." + s]
    slider(hand, "Grip", "Close the fingers around a prop")
    slider(hand, "Spread", "Fan the fingers apart", -1.0)
    for i, digit in enumerate(["Thumb", "Index", "Middle", "Ring", "Little"]):
        slider(hand, digit, "Additional bend for " + digit, -1.0)
        for j, amount in enumerate((0.66, 0.92, 0.54)):
            joint = pose[digit + str(j) + s]
            joint.rotation_mode = "XYZ"
            weight = -sign * amount * (0.44 if i == 0 else 1.0)
            drive(
                joint.driver_add("rotation_euler", 2),
                hand,
                ["Grip", digit],
                f"{weight}*min(1,max(-0.25,grip+{digit.lower()}))",
            )
            if not j:
                drive(joint.driver_add("rotation_euler", 0), hand, ["Spread"], f"{(i - 2.5) * 0.115}*spread")

head = pose["Head"]
features = {
    "Blink": "Close the eyelids",
    "LookSide": "Eye direction",
    "LookDown": "Lower the gaze",
    "Smile": "Lift the corners of the mouth",
    "Sip": "Purse the lips",
    "Sway": "Swing the hair tips sideways",
    "Follow": "Swing the hair tips in depth",
}
for label, desc in features.items():
    blocks = [k.key_blocks[label] for k in bpy.data.shape_keys if label in k.key_blocks]
    if blocks:
        slider(head, label, desc, -1.0 if label.startswith("Look") or label in ("Sway", "Follow") else 0.0)
        for block in blocks:
            if label.startswith("Look") or label in ("Sway", "Follow"):
                block.slider_min = -1
            drive(block.driver_add("value"), head, [label], label.lower())


# Use the same four in-between poses as tools/motion/lid-pose.mjs.
# The eyeball stays fixed. Let the upper lid track a downward gaze.
def lid_controls():
    rest = "min(.36,max(0,.263*lookdown+.057*smile))"
    closed = f"(blink+(1-blink)*{rest})"
    for index, label in enumerate(["LidQuarter", "LidHalf", "LidThreeQuarter", "LidClosed"], 1):
        for key in bpy.data.shape_keys:
            if label in key.key_blocks:
                drive(
                    key.key_blocks[label].driver_add("value"),
                    head,
                    ["Blink", "LookDown", "Smile"],
                    f"max(0,1-abs(4*{closed}-{index}))",
                )


lid_controls()


def iris_controls():
    # The web player shifts the iris UVs, with the V axis inverted in glTF.
    # Keep the highlight mesh and the iris moving together in Cycles as well.
    tree = bpy.data.materials["eye"].node_tree
    textures = [node for node in tree.nodes if node.type == "TEX_IMAGE"]
    assert textures
    for tex in textures:
        uv = tex.inputs["Vector"]
        if uv.is_linked:
            source = uv.links[0].from_socket
        else:
            coord = tree.nodes.new("ShaderNodeTexCoord")
            coord.location = tex.location + Vector((-460, 0))
            source = coord.outputs["UV"]
        add = tree.nodes.new("ShaderNodeVectorMath")
        add.operation = "ADD"
        add.label = "Iris gaze"
        add.location = tex.location + Vector((-210, 0))
        tree.links.new(source, add.inputs[0])
        tree.links.new(add.outputs[0], uv)
        for axis, label, travel in [(0, "LookSide", 6.4), (1, "LookDown", 10.6)]:
            drive(
                add.inputs[1].driver_add("default_value", axis), head, [label], f"{travel}*{label.lower()}/92"
            )


iris_controls()


# Wire outlines stay editable in pose mode without adding geometry to the render.
def widget(name, vertices, edges):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, edges, [])
    return bpy.data.objects.new(name, mesh)


ring = [math.tau * i / 48 for i in range(48)]
box = [(x, y, z) for x in (-0.84, 0.84) for y in (-0.65, 0.65) for z in (-0.94, 0.94)]
widgets = {
    "ring": widget(
        "Circle", [(math.cos(t), 0, math.sin(t)) for t in ring], [(i, (i + 1) % 48) for i in range(48)]
    ),
    "box": widget("IK", box, [(i, i ^ j) for i in range(8) for j in (1, 2, 4) if not i & j]),
    "diamond": widget(
        "Pole", [X, -X, Y, -Y, Z, -Z], [(i, j) for i in range(6) for j in range(i) if i // 2 != j // 2]
    ),
}
for name, (kind, radius) in shapes.items():
    p = pose[name]
    p.rotation_mode = "XYZ"
    p.custom_shape = widgets[kind]
    p.use_custom_shape_bone_size = False
    p.custom_shape_scale_xyz = (radius,) * 3
    p.bone.color.palette = (
        "THEME04" if name.endswith(".L") else "THEME02" if name.endswith(".R") else "THEME03"
    )
    p.lock_scale = (True,) * 3
    if ".Pole." in name:
        p.lock_rotation = (True,) * 3
    elif not (".IK." in name or name in ("Body.Pelvis", "Root")):
        p.lock_location = (True,) * 3


def local_basis(p):
    return p.bone.matrix_local.to_3x3().transposed()


# A neutral limb is almost fully extended. Test the IK targets in reachable space.
for name, tip, delta in [("Hand", "Wrist", Z * 0.018 - Y * 0.01), ("Foot", "Foot", Z * 0.018)]:
    for side in sides:
        p = pose[name + ".IK." + side]
        p.location = local_basis(p) @ delta
        bpy.context.view_layer.update()
        error = (pose[tip + side].head - src[tip + side] - delta).length
        assert error < 0.00025, (tip, side, error)
        p.location = (0, 0, 0)
        bpy.context.view_layer.update()


def set_key(p, field, value, frame):
    setattr(p, field, value)
    p.keyframe_insert(data_path=field, frame=frame, group=p.name)


def prop(p, field, value, frame):
    if field in p:
        p[field] = float(value)
        p.keyframe_insert(data_path='["' + field + '"]', frame=frame, group=p.name)


def point(name, position, frame):
    p = pose[name]
    set_key(p, "location", local_basis(p) @ (Vector(position) - src[name]), frame)


def rotate(name, delta, frame):
    p = pose[name]
    base = p.bone.matrix_local.to_quaternion()
    q = base.inverted() @ delta @ base
    if p.rotation_mode == "QUATERNION" and p.rotation_quaternion.dot(q) < 0:
        q.negate()
    p.rotation_mode = "QUATERNION"
    set_key(p, "rotation_quaternion", q, frame)


for name in shapes:
    src[name] = pose[name].bone.head_local.copy()
scene.frame_start, scene.frame_end = 1, 109
for frame, name in [(1, "Rest"), (15, "Notice"), (40, "Hello"), (69, "Wave"), (98, "Settle")]:
    scene.timeline_markers.new(name, frame=frame)
# Weight shifts slightly onto the planted left leg before lifting the right hand.
for frame, amount, pitch, yaw, tilt in [
    (1, 0, -0.113, 0.19, 0.032),
    (10, 0.04, -0.139, 0.18, 0.03),
    (23, 0.48, 0.025, -0.06, -0.028),
    (35, 0.96, -0.01, -0.02, 0.009),
    (47, 1, 0.012, 0.026, 0.092),
    (62, 0.94, -0.015, 0.024, 0.108),
    (74, 0.93, 0.02, 0.008, 0.062),
    (87, 0.6, -0.062, 0.068, 0.022),
    (100, 0.08, -0.118, 0.179, 0.032),
    (109, 0, -0.113, 0.19, 0.032),
]:
    set_key(pose["Body.Pelvis"], "location", (0.009 * amount, -0.006 + 0.002 * amount, 0), frame)
    set_key(pose["Body.Spine"], "rotation_euler", (-0.015, 0.03 * (1 - amount), -0.018 * amount), frame)
    set_key(pose["Body.Chest"], "rotation_euler", (0.03 * amount, 0.045 * amount, -0.03 * amount), frame)
    set_key(pose["Shoulder.R"], "rotation_euler", (0, 0.088 * amount, 0.145 * amount), frame)
    set_key(pose["Body.Neck"], "rotation_euler", (pitch * 0.28, yaw * 0.25, tilt * 0.28), frame)
    set_key(head, "rotation_euler", (pitch * 0.72, yaw * 0.75 - 0.042 * amount, tilt * 0.72), frame)
    point("Hand.IK.L", (0.22 + 0.014 * amount, -0.049 - 0.018 * amount, 0.61 + 0.005 * amount), frame)
    prop(pose["Hand.IK.L"], "Grip", 0.13 + 0.037 * amount, frame)
for frame, value in [
    (1, 0),
    (11, 0),
    (13, 1),
    (14, 1),
    (17, 0),
    (78, 0),
    (80, 1),
    (81, 1),
    (84, 0),
    (109, 0),
]:
    prop(head, "Blink", value, frame)
for frame, sway, depth in [
    (1, 0, 0),
    (10, 0, 0),
    (17, -0.32, 0.24),
    (26, 0.09, -0.09),
    (34, 0, 0),
    (46, 0.095, -0.08),
    (55, -0.055, 0.04),
    (69, 0, 0),
    (83, 0.22, -0.24),
    (93, -0.07, 0.08),
    (104, 0, 0),
    (109, 0, 0),
]:
    prop(head, "Sway", sway, frame)
    prop(head, "Follow", depth, frame)
for frame, down, side, smile in [
    (1, 0.72, 0.23, 0.22),
    (10, 0.75, 0.22, 0.21),
    (15, 0.06, -0.26, 0.3),
    (25, 0.05, 0.1, 0.51),
    (39, 0.05, -0.012, 0.82),
    (56, 0.032, -0.05, 1),
    (73, 0.078, 0.04, 0.93),
    (83, 0.45, 0.21, 0.83),
    (100, 0.73, 0.22, 0.31),
    (109, 0.72, 0.23, 0.22),
]:
    for label, value in [("LookDown", down), ("LookSide", side), ("Smile", smile)]:
        prop(head, label, value, frame)

hand = pose["Hand.IK.R"]
# An arc forward, followed by two smaller oscillations that lead with the wrist.
for frame, position, lift, tilt in [
    (1, (-0.222, -0.061, 0.619), 0, 0),
    (12, (-0.219, -0.056, 0.617), 0, 0),
    (19, (-0.232, -0.103, 0.636), 0.109, -0.04),
    (25, (-0.244, -0.198, 0.722), 0.359, 0.015),
    (31, (-0.269, -0.234, 0.879), 0.668, 0.12),
    (39, (-0.29, -0.153, 1.01), 0.966, 0.205),
    (45, (-0.276, -0.131, 1.035), 1, 0.315),
    (53, (-0.322, -0.126, 1.018), 1, -0.31),
    (61, (-0.268, -0.135, 1.038), 1, 0.281),
    (69, (-0.316, -0.134, 1.015), 1, -0.23),
    (76, (-0.284, -0.153, 0.992), 0.962, 0.156),
    (83, (-0.264, -0.22, 0.846), 0.641, 0.072),
    (91, (-0.241, -0.153, 0.683), 0.257, -0.041),
    (101, (-0.218, -0.05, 0.617), 0, 0.01),
    (109, (-0.222, -0.061, 0.619), 0, 0),
]:
    point("Hand.IK.R", position, frame)
    point("Elbow.Pole.R", (-0.495 + 0.14 * lift, 0.105 - 0.13 * lift, 0.73 - 0.16 * lift), frame)
    rotate(
        "Hand.IK.R",
        Quaternion(Y, tilt) @ Quaternion(X, -0.135 - 2.94 * lift) @ Quaternion(Z, 1.47 * lift),
        frame,
    )
    prop(hand, "Grip", 0.145 - 0.139 * lift, frame)
    prop(hand, "Spread", 0.78 * lift, frame)
    prop(hand, "Little", 0.065 - 0.035 * lift, frame)
    prop(hand, "Thumb", -0.093 * lift, frame)
arm.animation_data.action.name = "Greeting"
scene.frame_set(45)
for frame in range(scene.frame_start, scene.frame_end + 1):
    scene.frame_set(frame)
    for section, tip in [("Hand", "Wrist"), ("Foot", "Foot")]:
        for side in sides:
            distance = (pose[tip + side].head - pose[section + ".IK." + side].head).length
            assert distance < 0.001, (frame, tip, side, distance)
    if frame in (13, 45):
        for key in bpy.data.shape_keys:
            if frame == 13 and "LidClosed" in key.key_blocks:
                assert key.key_blocks["LidClosed"].value > 0.999
            for field in features:
                if field in key.key_blocks:
                    assert abs(key.key_blocks[field].value - head[field]) < 0.001, field
scene.frame_set(45)
bpy.ops.object.mode_set(mode="OBJECT")
studio.setup()
scene.render.use_persistent_data = True
for obj in bpy.data.collections["Studio"].objects:
    obj.hide_set(True)
for area in bpy.context.screen.areas:
    if area.type == "VIEW_3D":
        view = area.spaces.active
        view.overlay.show_overlays = True
        view.overlay.show_extras = view.overlay.show_floor = view.overlay.show_cursor = False
        view.overlay.show_axis_x = view.overlay.show_axis_y = False
        view.region_3d.view_camera_zoom = 0
studio.framing(scene, -0.11, 0.736, 1.64, 800, 960, 0.34)
bpy.context.view_layer.objects.active = arm
arm.select_set(True)
bpy.ops.object.mode_set(mode="POSE")
bpy.ops.pose.select_all(action="DESELECT")
rig.bones.active = head.bone
head.select = True
bpy.data.texts.new("START HERE").write("""FolioCabin  /  Greeting
Press Space to play. Use G to translate hands or feet and R to rotate the wrist. Diamonds control elbow and knee direction.
Select Head or Hand.IK.R, then use Item > Custom Properties in the N panel for expressions and hand poses.
Hover over a slider and press I to set a keyframe. Duplicate Greeting or save a copy before editing.
The original 55 deform joints are in Skin • 55. Animate the Controls collection.
""")
bpy.ops.file.pack_all()
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(out / f"{who}-controls.blend"), compress=True)
studio.still(scene, out / f"{who}-wave.png", 12)
studio.framing(scene, -0.07, 1.06, 0.98, 864, 864, 0.215)
studio.still(scene, out / f"{who}-hello.png", 15)
# Store the front elevation as an editable pose, outside the greeting.
greeting = arm.animation_data.action
greeting.use_fake_user = True
arm.animation_data.action = None
for name in shapes:
    control = pose[name]
    control.matrix_basis.identity()
    for prop_name in control.keys():
        if isinstance(control[prop_name], (float, int)):
            control[prop_name] = 0.0
for side, sign in sides.items():
    point("Hand.IK." + side, (sign * 0.218, -0.042, 0.615), 1)
    rotate("Hand.IK." + side, Quaternion(Z, -sign * 0.44), 1)
    rotate("Foot.IK." + side, Quaternion(Z, sign * 0.09), 1)
    hand = pose["Hand.IK." + side]
    prop(hand, "Grip", 0.125, 1)
    prop(hand, "Little", 0.091, 1)
prop(head, "Smile", 0.595, 1)
arm.animation_data.action.name = "Standing"
scene.frame_set(1)
high = who in {"02", "03"}
studio.framing(scene, 0, 0.726 if high else 0.734, 1.544 if high else 1.561, 1176, 1764, 0.15)
bpy.ops.wm.save_as_mainfile(filepath=str(out / f"{who}-standing.blend"), compress=True, copy=True)
studio.still(scene, out / f"{who}-front.png", 30)
studio.framing(scene, 0, 1.199 if high else 1.253, 0.555 if high else 0.586, 920, 1024, 0.01)
studio.still(scene, out / f"{who}-face.png", 24)
studio.framing(scene, -0.64, 1.134, 0.736, 800, 980, 0.08)
studio.still(scene, out / f"{who}-angle.png", 20)
for side in sides:
    pose["Foot.IK." + side].matrix_basis.identity()
    pose["Hand.IK." + side].matrix_basis.identity()
    pose["Hand.IK." + side]["Little"] = 0.0
arm.animation_data.action = greeting
scene.frame_set(45)
if "--probe" in args:
    for frame in (1, 12, 13, 15, 16, 30, 35, 53, 86):
        scene.frame_set(frame)
        studio.framing(scene, -0.07, 1.00, 1.10, 512, 512, 0.23)
        studio.still(scene, root / f".cache/greet-{frame}.png", 5)

if "--movie" in args:
    # Render the actual mesh and its skin, without the viewport control guides.
    for material in bpy.data.materials:
        if material.node_tree:
            for node in material.node_tree.nodes:
                if node.type == "AMBIENT_OCCLUSION":
                    node.samples = 2
    studio.framing(scene, -0.07, 1.04, 1.015, 768, 768, 0.21)
    scene.cycles.samples = 9
    scene.render.image_settings.media_type = "VIDEO"
    scene.render.image_settings.file_format = "FFMPEG"
    scene.render.ffmpeg.format = "MPEG4"
    scene.render.ffmpeg.codec = "H264"
    scene.render.ffmpeg.constant_rate_factor = "HIGH"
    scene.render.filepath = str(out / f"{who}-greeting.mp4")
    bpy.ops.render.render(animation=True)
