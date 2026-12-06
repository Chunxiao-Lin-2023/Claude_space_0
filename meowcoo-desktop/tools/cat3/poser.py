"""Poses the rig for (action, t) the same way for the test sheets and the sprite renderer: the view's turn, the
fish toy, the hanging cat lifted into the frame. Returns what the renderer needs to know about the frame."""
import math

import bpy
from mathutils import Vector

import actions3d as A
import catmodel as CM

HANG_Z = 30.0          # a dangling cat's scruff is held this high (cm) in its frames


class Poser:
    def __init__(self, rig):
        self.r = rig
        self.fish = None
        if rig.kind == "gugu":
            self.fish = CM.make_fish()
            self.fish.hide_render = True

    def pose(self, name, t):
        T, frames, fn, view = A.ACTIONS[name]
        r = self.r
        P = fn(r, t)
        fish = P.pop("_fish", False)
        hang = P.pop("_hang", False)
        P = {k: v for k, v in P.items() if not k.startswith("_")}
        P["yaw"] = P.get("yaw", 0.0) + A.VIEW_YAW[view]
        if hang:
            P["z"] = P.get("z", 0.0) + HANG_Z
        r.pose(P)
        if self.fish is not None:
            self.fish.hide_render = not fish
            if fish:
                # hugged to the belly by the front paws, the hind paws kicking at its tail end
                fa = (r.world("f_paw_L", "tail") + r.world("f_paw_R", "tail")) / 2
                ha = (r.world("h_paw_L", "tail") + r.world("h_paw_R", "tail")) / 2
                m = fa.lerp(ha, 0.5)
                d = (fa - ha).normalized()
                self.fish.location = m + Vector((0, -3.0, 3.0))
                self.fish.rotation_euler = d.to_track_quat("X", "Z").to_euler()
                self.fish.scale = (1.25, 1.25, 1.25)
        head = r.head_world()[0]
        scruff = r.world("neck", "head")
        return dict(view=view, target=(2, 0, 16) if not hang else (scruff.x, 0, scruff.z - 14), head=head,
                    scruff=scruff, hang=hang)
