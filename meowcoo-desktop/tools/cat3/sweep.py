"""sweep.py OUT kind JSONFILE -- render named pose dicts (keys from actions3d via "base") side-on, no fur, quick."""
import json, os, sys
import bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import actions3d as A, catmodel as CM, rig as RG, stage
out, kind, jf = sys.argv[1:4]
os.makedirs(out, exist_ok=True)
stage.setup(samples=int(os.environ.get("SAMPLES", "8")), res=(320, 260), ortho=74)
CM.WHISKERS = False
r = RG.Rig(kind, fur=os.environ.get("FUR") == "1")
for name, spec in json.load(open(jf)).items():
    P = {}
    if "base" in spec:
        P = A.ACTIONS[spec.pop("base")][2](r, spec.pop("t", 1.0))
        P = {k: v for k, v in P.items() if not k.startswith("_")}
    shot = spec.pop("_shot", {})
    if "fk" in spec:
        spec["fk"] = {k: tuple(v) for k, v in spec["fk"].items()}
    if "tail" in spec and isinstance(spec["tail"], dict):
        spec["tail"] = A.tail_curve(**spec["tail"])
    if "_U" in spec:
        P["legs"] = {k: A.U(*v) for k, v in spec.pop("_U").items()}
    P.update(spec)
    r.pose(P)
    if shot.get("head"):
        h = r.head_world()[0]
        stage.shoot(os.path.join(out, name + ".png"), az=shot.get("az", 0), target=tuple(h), ortho=shot.get("ortho", 26), elev=shot.get("elev", 8))
    else:
        stage.shoot(os.path.join(out, name + ".png"), az=shot.get("az", 0), target=tuple(shot.get("target", (2, 0, 16))), elev=shot.get("elev", 8), ortho=74)
