"""Takes photo-like pictures of the models, with Blender.

    python render.py jobs.json

A job is {"model": file, "picture": file, "camera": {"position", "target",
"angle"}, "width": px, "aspect": number}. With "floating", nothing stands on the
desk, and "small" is for things the size of a switch.
"""

import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector
from PIL import Image, ImageFilter

MM = 0.01  # Blender likes things that are a few units large.


def clean():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.04
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.cycles.max_bounces = 5
    scene.cycles.caustics_reflective = False
    scene.cycles.caustics_refractive = False
    scene.render.film_transparent = True
    # Keeps the colours of the products as they are.
    scene.view_settings.view_transform = "Khronos PBR Neutral"
    scene.view_settings.look = "None"
    return scene


def grain(material, size, strength, rough=0.0):
    """The fine structure of blasted metal and of moulded plastic."""
    tree = material.node_tree
    shader = next(n for n in tree.nodes if n.type == "BSDF_PRINCIPLED")
    place = tree.nodes.new("ShaderNodeTexCoord")
    noise = tree.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = size
    noise.inputs["Detail"].default_value = 3
    bump = tree.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = strength
    bump.inputs["Distance"].default_value = 0.0004
    tree.links.new(place.outputs["Object"], noise.inputs["Vector"])
    tree.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    tree.links.new(bump.outputs["Normal"], shader.inputs["Normal"])
    if rough:
        spread = tree.nodes.new("ShaderNodeMapRange")
        base = shader.inputs["Roughness"].default_value
        spread.inputs["To Min"].default_value = base - rough
        spread.inputs["To Max"].default_value = base + rough
        tree.links.new(noise.outputs["Fac"], spread.inputs["Value"])
        tree.links.new(spread.outputs["Result"], shader.inputs["Roughness"])
    return shader


def finish():
    for material in bpy.data.materials:
        if not material.node_tree:
            continue
        name = material.name.split(".")[0]
        if name == "case":
            grain(material, 90, 0.35, 0.05)
        elif name == "keycaps":
            grain(material, 110, 0.45, 0.05)
        elif name == "switch":
            shader = grain(material, 60, 0.08)
            shader.inputs["Subsurface Weight"].default_value = 0.18
            shader.inputs["Subsurface Radius"].default_value = (0.03, 0.03, 0.03)
        elif name in ("plate", "board"):
            grain(material, 80, 0.15)


def softbox(name, size, place, target, power, colour=(1, 1, 1), near=1):
    size = [each * near for each in size]
    place = [each * near for each in place]
    power *= near**2
    light = bpy.data.lights.new(name, "AREA")
    light.shape = "RECTANGLE"
    light.size, light.size_y = size
    light.energy = power
    light.color = colour
    lamp = bpy.data.objects.new(name, light)
    lamp.location = place
    lamp.rotation_euler = (
        (Vector(target) - Vector(place)).to_track_quat("-Z", "Y").to_euler()
    )
    bpy.context.collection.objects.link(lamp)


def light(floating, near):
    # Blender: x to the right, y away from the typist, z up.
    softbox("top", (5, 3), (-1.2, 1.8, 4.4), (0, 0, 0), 190, (1, 0.985, 0.96), near=near)
    softbox("side", (1.2, 3), (-4.6, -0.6, 1.8), (0, 0, 0.1), 80, near=near)
    softbox("front", (6, 2), (0.8, -5.2, 1.7), (0, 0, 0.1), 170, near=near)
    softbox("edge", (4, 0.5), (0.6, 4.2, 1.5), (0, 0, 0.2), 60, near=near)
    world = bpy.data.worlds.new("room")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (
        *(0.62, 0.68, 0.76),
        1,
    )
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.55
    bpy.context.scene.world = world

    if floating:
        return None
    bpy.ops.mesh.primitive_plane_add(size=60)
    return bpy.context.object


def look(job):
    scene = bpy.context.scene

    def spot(point):
        x, y, z = point
        return Vector((x, -z, y)) * MM

    lens = bpy.data.cameras.new("camera")
    lens.sensor_fit = "VERTICAL"
    lens.angle = math.radians(job["camera"]["angle"])
    camera = bpy.data.objects.new("camera", lens)
    bpy.context.collection.objects.link(camera)
    scene.camera = camera
    camera.location = spot(job["camera"]["position"])
    gaze = spot(job["camera"]["target"]) - camera.location
    camera.rotation_euler = gaze.to_track_quat("-Z", "Y").to_euler()
    lens.dof.use_dof = True
    lens.dof.focus_distance = gaze.length
    lens.dof.aperture_fstop = job.get("aperture", 11)


def faded(alpha):
    """The shadow gets weaker towards the edges, so that no edge shows."""
    share = np.asarray(alpha, dtype=np.float32) / 255
    share = np.clip((share - 0.02) / 0.98, 0, 1)

    def ramp(length, room):
        from_edge = np.minimum(np.arange(length), np.arange(length)[::-1])
        rise = np.clip(from_edge / (length * room), 0, 1)
        return rise * rise * (3 - 2 * rise)

    height, width = share.shape
    share *= ramp(width, 0.05)[None, :] * ramp(height, 0.07)[:, None]
    return Image.fromarray((share * 255).round().astype(np.uint8))


def take(scene, path, width, aspect):
    scene.render.resolution_x, scene.render.resolution_y = width, round(width / aspect)
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def photograph(job, scene, table):
    """The product and its shadow apart, which takes half the time.

    The table is there in both, because it throws light back. A shadow is soft,
    so a quarter of the size is enough for it.
    """
    product, shadow = job["picture"], job["picture"] + ".shadow.png"
    if table:
        table.visible_camera = False
    take(scene, product, job["width"], job["aspect"])
    if not table:
        return Image.open(product)
    for each in scene.objects:
        each.visible_camera = each == table
    table.is_shadow_catcher = True
    take(scene, shadow, job["width"] // 4, job["aspect"])

    front = Image.open(product)
    alpha = Image.open(shadow).getchannel("A").filter(ImageFilter.GaussianBlur(1.5))
    back = Image.new("RGBA", front.size, (0, 0, 0, 255))
    back.putalpha(alpha.resize(front.size, Image.BICUBIC))
    return Image.alpha_composite(back, front)


def save(job, picture):
    """Writes all sizes, and remembers which model they show."""
    if not job.get("cropped"):
        picture.putalpha(faded(picture.getchannel("A")))
    for path in job["files"]:
        width = int(path.rsplit("-", 1)[1].split(".")[0])
        size = (width, round(width / job["aspect"]))
        small = picture.resize(size, Image.LANCZOS)
        small.save(path, quality=84, alpha_quality=100, method=4)
    path = os.path.join(os.path.dirname(job["files"][0]), "versions.json")
    versions = {}
    if os.path.exists(path):
        with open(path) as file:
            versions = json.load(file)
    versions[job["file"]] = job["version"]
    with open(path, "w") as file:
        json.dump(versions, file, indent=2, sort_keys=True)
        file.write("\n")


def main():
    with open(sys.argv[1]) as file:
        jobs = json.load(file)
    for job in jobs:
        scene = clean()
        bpy.ops.import_scene.gltf(filepath=job["model"])
        for each in scene.objects:
            if each.parent is None:
                each.scale = [size * MM for size in each.scale]
                each.location = [place * MM for place in each.location]
        finish()
        table = light(job.get("floating"), 0.3 if job.get("small") else 1)
        look(job)
        settings = scene.render.image_settings
        settings.file_format = "PNG"
        settings.color_mode = "RGBA"
        save(job, photograph(job, scene, table))
        print("made", job["file"], flush=True)


main()
