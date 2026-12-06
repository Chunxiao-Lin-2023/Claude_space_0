"""render_test.py OUTDIR kind [samples] -- stills of the rest model: side, 3/4 front, front, 3/4 back."""
import math
import os
import sys
import time

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import catmodel as CM  # noqa: E402

out, kind = sys.argv[1], sys.argv[2]
samples = int(sys.argv[3]) if len(sys.argv) > 3 else 48
os.makedirs(out, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = samples
sc.cycles.use_denoising = True
sc.render.film_transparent = True
sc.render.resolution_x = 640
sc.render.resolution_y = 480
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "None"
sc.view_settings.exposure = 0.6

t = time.time()
parts = CM.build_cat(kind, fur=os.environ.get('FUR') == '1')
print("built", kind, round(time.time() - t, 1), "s", len(parts[0].data.vertices), "verts")

# lights: warm key from front-left-top, cool fill, rim from behind
def light(name, kind_, loc, energy, color, size=None, rot=None):
    ld = bpy.data.lights.new(name, kind_)
    ld.energy = energy
    ld.color = color
    if size is not None and hasattr(ld, "size"):
        ld.size = size
    ob = bpy.data.objects.new(name, ld)
    sc.collection.objects.link(ob)
    ob.location = loc
    if rot is not None:
        ob.rotation_euler = rot
    else:
        d = Vector((0, 0, 18)) - Vector(loc)
        ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return ob

light("key", "AREA", (60, -70, 90), 90000, (1.0, 0.96, 0.9), size=60)
light("fill", "AREA", (-40, -80, 30), 25000, (0.85, 0.9, 1.0), size=80)
light("rim", "AREA", (-60, 60, 70), 45000, (1.0, 1.0, 1.0), size=40)
w = bpy.data.worlds.new("w")
w.use_nodes = True
w.node_tree.nodes["Background"].inputs["Color"].default_value = (0.55, 0.55, 0.58, 1)
w.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.6
sc.world = w

cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
sc.collection.objects.link(cam)
sc.camera = cam
cam.data.type = "ORTHO"
cam.data.ortho_scale = 66

views = {"side": 0, "q34": 40, "front": 90, "back34": -140, "face": 75}
for name, az in views.items():
    a = math.radians(az)
    target = Vector((2, 0, 20))
    cam.data.ortho_scale = 66
    if name == "face":
        target = Vector(CM.joints(kind)["head"]) + Vector((0, 0, 1))
        cam.data.ortho_scale = 26
    pos = target + Vector((math.sin(a) * 200, -math.cos(a) * 200, 30))
    cam.location = pos
    cam.rotation_euler = (target - pos).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = os.path.join(out, "%s_%s.png" % (kind, name))
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print(name, round(time.time() - t, 1), "s")
