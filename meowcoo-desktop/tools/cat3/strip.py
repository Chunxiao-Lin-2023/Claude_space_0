"""strip.py OUT kind action[,action...] [frames] -- render a few frames of actions (test sheets).
FUR=1 for fur, SAMPLES=n."""
import os
import sys

import bpy  # noqa (first: provides mathutils)

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import actions3d as A  # noqa
import catmodel as CM  # noqa
import rig as RG  # noqa
import stage  # noqa
import poser  # noqa

out, kind, names = sys.argv[1], sys.argv[2], sys.argv[3].split(",")
nf = int(sys.argv[4]) if len(sys.argv) > 4 else 6
if names == ["all"]:
    names = list(A.ACTIONS)
os.makedirs(out, exist_ok=True)
stage.setup(samples=int(os.environ.get("SAMPLES", "12")), res=(360, 300), ortho=74)
CM.WHISKERS = False
r = RG.Rig(kind, fur=os.environ.get("FUR") == "1")
ps = poser.Poser(r)
files = []
for n in names:
    T, frames, fn, view = A.ACTIONS[n]
    for i in range(nf):
        t = T * (i + 0.37) / nf
        info = ps.pose(n, t)
        f = os.path.join(out, "%s_%s_%02d.png" % (kind, n, i))
        stage.shoot(f, az=0, target=info["target"])
        files.append(f)
print("done", len(files))
