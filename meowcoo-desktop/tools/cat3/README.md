# tools/cat3 — the 3D cat model (第三版 · 真猫)

Blender scripts that build Maomao (猫猫, calico) and Gugu (咕咕, mackerel tabby) after the photos and video of the
real cats, pose them through the same action library as the 2D model, and render the sprite sheets the app plays
(`desktopcats/sprites3d/<cat>/<action>.webp` + `.json`, drawn by `desktopcats/real3d.py`).

Runs with the `bpy` module (Blender 5.x as a Python package, Python 3.13) and Pillow:

    python -m venv bvenv && bvenv/bin/pip install bpy pillow
    bvenv/bin/python sprites.py OUT maomao all        # every action of one cat (about 30 min on 2 CPU cores)
    bvenv/bin/python sprites.py OUT gugu walk,sit      # just some actions (merged into OUT/gugu/meta.json)

then copy `OUT/maomao` and `OUT/gugu` into `desktopcats/sprites3d/`.

| file | what |
| --- | --- |
| `catmodel.py` | the cats: proportions (`CATS`, `joints`), metaball body → remeshed skin, coat painted procedurally per cat (`coat_maomao`, `coat_gugu`), particle fur, eyes in sockets with lids (`set_eyes`), mouth and tongue (`set_mouth`), ears, nose, whiskers, Gugu's blue fish toy |
| `rig.py` | the armature, bone-heat skin weights (+ the skull made rigid), IK legs with paw aim, FK legs for lying / held poses, `Rig.pose(P)` from a plain dict (`POSE`), the tail kept on the floor |
| `actions3d.py` | every action as `fn(rig, t) -> pose`, same names and cycle times as `desktopcats/real_poses.py`; the cats' own moves (`drape`, `chinrub`, `sprawl`, `fishkick`, `sniff`) |
| `poser.py` | poses an action at time t for the renders (view turn, the fish, a dangling cat lifted into frame) |
| `stage.py` | lights, camera, Cycles settings |
| `sprites.py` | renders and packs the sprite sheets with per-frame anchors (ground origin, head, scruff, front paws) |
| `strip.py`, `sweep.py`, `grid.py`, `montage.py`, `render_test.py` | review renders: a few frames of actions, pose variants, contact sheets, static views |

Conventions: cm, Z up, the cat faces +X; camera azimuth 0 looks at the cat's right side. Pose angles in degrees:
`pitch` + = nose up, `hips` + = rump down, `roll` + = rolls its back towards the viewer, `spine_yaw` / `head_yaw`
+ = towards its left (away from the viewer); FK leg angles + = swung forward.
