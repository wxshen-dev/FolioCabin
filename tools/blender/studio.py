"""A portable portrait studio. The GLB is exported before adding these objects."""

from math import cos, sin

import bpy
from mathutils import Vector


def framing(scene, angle, center, height, width, pixels, tilt=0):
    camera = scene.camera
    scene.render.resolution_x, scene.render.resolution_y = width, pixels
    camera.data.ortho_scale = height * max(1, width / pixels)
    target = Vector((0, 0, center))
    camera.location = target + Vector((4 * sin(angle), -4 * cos(angle), tilt))
    camera.rotation_euler = (target - camera.location).to_track_quat("-Z", "Y").to_euler()


def gpu(scene):
    device = bpy.context.preferences.addons["cycles"].preferences
    for backend in ("OPTIX", "CUDA", "HIP", "METAL", "ONEAPI"):
        try:
            device.compute_device_type = backend
            device.refresh_devices()
        except (TypeError, RuntimeError):
            continue
        if any(d.type == backend for d in device.devices):
            for d in device.devices:
                d.use = d.type == backend
            scene.cycles.device = "GPU"
            print("Cycles device", backend)
            return
    scene.cycles.device = "CPU"


def contact_shading(soft=False):
    # Smaller, local self-shadows keep weave, curls and recessed folds legible
    # under a very large softbox. Only the studio uses this Cycles node.
    for name, distance, strength in [
        ("fabric", 0.052, 0.95),
        ("black_tea" if bpy.data.materials.get("black_tea") else "chestnut", 0.046, 0.96),
        ("skin", 0.036, 0.52),
        ("eye", 0.017, 0.44),
    ]:
        tree = bpy.data.materials[name].node_tree
        socket = tree.nodes["Principled BSDF"].inputs["Base Color"]
        pigment = socket.links[0].from_socket
        ao = tree.nodes.new("ShaderNodeAmbientOcclusion")
        ao.location = (-300, 570)
        ao.samples = 6
        ao.inputs["Distance"].default_value = distance
        mix = tree.nodes.new("ShaderNodeMixRGB")
        mix.location = (-10, 500)
        mix.blend_type = "MULTIPLY"
        mix.inputs[0].default_value = strength * (0.61 if soft else 1.0)
        tree.links.new(pigment, mix.inputs[1])
        tree.links.new(ao.outputs["Color"], mix.inputs[2])
        tree.links.new(mix.outputs[0], socket)


def setup():
    soft = any(o.name.startswith(("Hair_plait", "Hair_quiff", "Hair_roots", "Hair_tea")) for o in bpy.context.scene.objects)
    contact_shading(soft)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.max_bounces = 5
    scene.cycles.samples = 96
    scene.cycles.adaptive_threshold = 0.012
    scene.cycles.use_denoising = True
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.view_settings.view_transform = "Standard"
    studio = bpy.data.collections.new("Studio")
    scene.collection.children.link(studio)

    def light(name, location, power, size, tint):
        data = bpy.data.lights.new(name, "AREA")
        data.shape = "DISK"
        data.energy, data.size, data.color = power * 0.33, size, tint
        obj = bpy.data.objects.new(name, data)
        studio.objects.link(obj)
        obj.location = location
        obj.rotation_euler = (Vector((0, 0, 0.98)) - obj.location).to_track_quat("-Z", "Y").to_euler()

    light("Window", (-1.6, -2.1, 2.95), 207, 1.63, (1, 0.922, 0.84))
    light("Fill", (1.5, -2.25, 1.6), 79, 2.1, (0.95, 0.935, 1))
    light("Reflector", (-0.05, -2, 0.84), 54 if soft else 43, 1.76, (1, 0.855, 0.74))
    light("Edge", (1.1, 0.85, 2.33), 185, 1.15, (1, 0.8, 0.625))
    light("Bounce", (-1.25, 0.41, 1.33), 32, 1.45, (1, 0.86, 0.72))
    light("Hair light", (-0.61, 0.38, 2.26), 94, 0.72, (1, 0.76, 0.52))
    scene.world = bpy.data.worlds.new("Warm white")
    scene.world.use_nodes = True
    tree = scene.world.node_tree
    sky = tree.nodes["Background"]
    sky.inputs[0].default_value = (0.40, 0.364, 0.336, 1)
    # Use a warm paper backdrop for the camera, and softer diffuse
    # lighting for the material response.
    path = tree.nodes.new("ShaderNodeLightPath")
    mix = tree.nodes.new("ShaderNodeMixRGB")
    mix.inputs[1].default_value = (0.084, 0.079, 0.074, 1)
    mix.inputs[2].default_value = (0.965, 0.914, 0.848, 1)
    tree.links.new(path.outputs[0], mix.inputs[0])
    tree.links.new(mix.outputs[0], sky.inputs[0])
    path.location = (-800, 60)
    mix.location = (-510, 35)
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.0003))
    plane = bpy.context.object
    plane.name = "Shadow catcher"
    studio.objects.link(plane)
    bpy.context.collection.objects.unlink(plane)
    floor = bpy.data.materials.new("Ivory")
    floor.use_nodes = True
    floor.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.93, 0.865, 0.785, 1)
    plane.data.materials.append(floor)
    plane.visible_diffuse = False
    ft = floor.node_tree
    ao = ft.nodes.new("ShaderNodeAmbientOcclusion")
    ao.inputs["Distance"].default_value = 0.25
    ao.inputs["Color"].default_value = (0.965, 0.914, 0.848, 1)
    ao.samples = 8
    emit = ft.nodes.new("ShaderNodeEmission")
    ft.links.new(ao.outputs["Color"], emit.inputs["Color"])
    ft.links.new(emit.outputs[0], ft.nodes["Material Output"].inputs[0])
    floor.cycles.emission_sampling = "NONE"
    light("Low fill", (0.24, -1, 0.34), 13, 1.6, (1, 0.93, 0.84))
    scene.camera = bpy.data.objects.new("Portrait", bpy.data.cameras.new("01"))
    studio.objects.link(scene.camera)
    scene.camera.data.type = "ORTHO"
    framing(scene, 0, 0.731, 1.558, 1200, 1800, 0.145)
    bpy.ops.object.select_all(action="DESELECT")
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            view = area.spaces.active
            view.region_3d.view_perspective = "CAMERA"
            view.region_3d.view_camera_zoom = 10
            view.region_3d.view_distance = 2.2
            view.region_3d.view_location = (0, 0, 0.78)
            view.overlay.show_overlays = False
            view.shading.type = "MATERIAL"
    return scene


def details(scene, output, samples):
    for key, angle, target, height in [
        ("hand-side", 1.68, (0.2, -0.029, 0.537), 0.187),
        ("hand-front", 0.04, (0.2, -0.029, 0.537), 0.187),
        ("hand-back", 2.58, (0.2, -0.029, 0.537), 0.187),
        ("ear", 0.49, (0.134, 0, 1.16), 0.155),
        ("ear-side", 1.44, (0.134, 0, 1.16), 0.165),
    ]:
        framing(scene, angle, 0, height, 464, 528, 0)
        scene.camera.location += Vector(target)
        still(scene, output / (key + ".png"), samples)


def still(scene, dest, samples):
    gpu(scene)
    scene.cycles.samples = samples
    # Do not embed the absolute .blend project path in exported thumbnails.
    scene.render.use_stamp_filename = False
    scene.render.filepath = str(dest.resolve())
    bpy.ops.render.render(write_still=True)
