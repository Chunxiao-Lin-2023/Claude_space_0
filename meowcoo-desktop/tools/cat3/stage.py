"""Scene, lights and camera for the v3 renders (shared by tests and the sprite renderer)."""
import math

import bpy
from mathutils import Vector

CAM = {}


def setup(samples=32, res=(480, 360), ortho=70.0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.render.film_transparent = True
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "None"
    sc.view_settings.exposure = 0.6

    def light(name, kind_, loc, energy, color, size):
        ld = bpy.data.lights.new(name, kind_)
        ld.energy = energy
        ld.color = color
        ld.size = size
        ob = bpy.data.objects.new(name, ld)
        sc.collection.objects.link(ob)
        ob.location = loc
        d = Vector((0, 0, 18)) - Vector(loc)
        ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()

    light("key", "AREA", (60, -70, 90), 90000, (1.0, 0.96, 0.9), 60)
    light("fill", "AREA", (-40, -80, 30), 25000, (0.85, 0.9, 1.0), 80)
    light("rim", "AREA", (-60, 60, 70), 45000, (1.0, 1.0, 1.0), 40)
    w = bpy.data.worlds.new("w")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs["Color"].default_value = (0.55, 0.55, 0.58, 1)
    w.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.6
    sc.world = w
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = ortho
    CAM["ob"] = cam


def shoot(path, az=0.0, target=(2, 0, 20), elev=8.0, ortho=None):
    """Render from azimuth az (0 = the cat's right side, cat facing screen right), slightly from above."""
    sc = bpy.context.scene
    cam = CAM["ob"]
    if ortho:
        cam.data.ortho_scale = ortho
    a = math.radians(az)
    e = math.radians(elev)
    tg = Vector(target)
    pos = tg + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * 200
    cam.location = pos
    cam.rotation_euler = (tg - pos).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
