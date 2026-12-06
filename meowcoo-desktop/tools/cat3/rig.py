"""MeowCoo v3: skeleton, skin weights and posing for the Blender cats (catmodel.py).

Rig(kind) builds the cat, an armature fitted to catmodel.joints(), distance-based skin weights, IK legs (each leg:
an IK target at the wrist / hock and a paw target the paw bone turns to) and puts the face parts on the head bone.
Rig.pose(P) poses it from a plain dict of numbers (see POSE below), which the action library fills per frame.
"""
import math

import bpy
from mathutils import Euler, Matrix, Quaternion, Vector

import catmodel as CM

TAIL_BONES = 10

# a pose: everything in cm / degrees; the body frame is the cat's (X forward, Z up) before root yaw / pitch / roll
POSE = dict(
    x=0.0, y=0.0, z=0.0,                     # root offset (bob, jump height, sideways)
    yaw=0.0, pitch=0.0, roll=0.0,            # whole body (pitch + = nose up)
    hips=0.0, spine=0.0, chest=0.0,          # spine bends (pitch, + = arching up / nose up)
    spine_yaw=0.0,                           # sideways bend of the spine (deg, + = towards its left)
    neck=0.0, head=0.0, head_yaw=0.0, head_roll=0.0,
    ears=0.0, ear_turn=0.0,                  # ears back / flat (0..1), turned out (deg)
    eyes=1.0,                                # 1 open .. 0 shut
    mouth=0.0,                               # 0..1 mouth open (meow, yawn)
    tongue=0.0,                              # 0..1 tongue out (lick, pant, groom)
    tail=None,                               # list of TAIL_BONES (pitch, yaw) per bone in degrees, or None = rest
    legs=None,                               # {"fl","fr","hl","hr": (paw xyz world, lift 0..1, reach xyz or None)}
    fk=None,                                 # {"fl"...: (3 angles, deg, + = swung forward towards the head)}:
                                             # those legs posed by angles instead (IK off)
    fflat=0.0, hflat=0.0,                    # forearms / metatarsi laid flat on the floor (loaf, sit, sleep)
)


def bone_chain_points(kind):
    j = CM.joints(kind)
    return j


class Rig:
    def __init__(self, kind, fur=True):
        self.kind = kind
        self.parts = CM.build_cat(kind, fur=False)
        self.body = self.parts[0]
        self.j = CM.joints(kind)
        self._armature()
        self._weights()
        self._attach()
        if fur:
            CM.add_fur(self.body, kind)
            # the armature must deform the skin before the hair is placed on it
            mods = self.body.modifiers
            order = [m.name for m in mods]
            bpy.context.view_layer.objects.active = self.body
            bpy.ops.object.modifier_move_to_index(modifier="arm", index=0)
        self.rest = {b.name: b.matrix_local.copy() for b in self.arm.data.bones}
        self.tongue = next((o for o in self.parts if o.name == "tongue"), None)
        if self.tongue is not None:
            self.tongue_rest = self.tongue.location.copy()
            # the head bone's forward (+X in the world at rest) in the tongue's parent space
            pinv = self.tongue.matrix_parent_inverse.to_3x3()
            self.tongue_fwd = (pinv @ Vector((1, 0, -0.6))).normalized()

    # ---- skeleton ---------------------------------------------------------------------------------------------
    def _armature(self):
        j = self.j
        kind = self.kind
        ad = bpy.data.armatures.new("rig_" + kind)
        ob = bpy.data.objects.new("rig_" + kind, ad)
        bpy.context.scene.collection.objects.link(ob)
        self.arm = ob
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.mode_set(mode="EDIT")
        eb = ad.edit_bones

        def bone(name, head, tail, parent=None, connect=False):
            b = eb.new(name)
            b.head = Vector(head)
            b.tail = Vector(tail)
            b.roll = 0.0
            if parent:
                b.parent = eb[parent]
                b.use_connect = connect
            return b

        root = j["mid"] + Vector((0, 0, -12))
        bone("root", root, root + Vector((6, 0, 0)))
        hips = bone("hips", j["mid"] + Vector((0, 0, 1)), j["rump"] + Vector((0, 0, 1)), "root")
        bone("spine", j["mid"] + Vector((0, 0, 1)), (j["mid"] + j["chest"]) / 2 + Vector((0, 0, 1)), "root")
        bone("chest", (j["mid"] + j["chest"]) / 2 + Vector((0, 0, 1)), j["chest"] + Vector((0, 0, 2)), "spine", True)
        bone("neck", j["chest"] + Vector((0, 0, 2)), j["neck"], "chest", True)
        bone("head", j["neck"], j["head"] + Vector((0, 0, 0)), "neck", True)
        bone("face", j["head"], j["head"] + Vector((6, 0, 0)), "head", True)
        # tail along the rest curve
        tp = CM.tail_points(kind, n=TAIL_BONES)
        prev = "hips"
        for i in range(TAIL_BONES):
            bone("tail%d" % i, tp[i], tp[i + 1], prev, connect=(i > 0))
            prev = "tail%d" % i
        for s in ("l", "r"):
            S = s.upper()
            bone("f_up_" + S, j["sh_" + s] + Vector((0, 0, 4)), j["elb_" + s], "chest")
            bone("f_lo_" + S, j["elb_" + s], j["wr_" + s], "f_up_" + S, True)
            bone("f_paw_" + S, j["wr_" + s], j["fpaw_" + s] + Vector((2.0, 0, -0.4)), "f_lo_" + S, True)
            bone("h_th_" + S, j["hip_" + s] + Vector((0, 0, 2)), j["knee_" + s], "hips")
            bone("h_sh_" + S, j["knee_" + s], j["hock_" + s], "h_th_" + S, True)
            bone("h_mt_" + S, j["hock_" + s], j["hpaw_" + s], "h_sh_" + S, True)
            bone("h_paw_" + S, j["hpaw_" + s], j["hpaw_" + s] + Vector((2.6, 0, -0.3)), "h_mt_" + S, True)
            # ears
            base, n = CM.on_skin(kind, (1 if s == "l" else -1) * 40, 50)
            bone("ear_" + S, base, base + n * 3, "head")
        bpy.ops.object.mode_set(mode="OBJECT")
        # IK: front leg (upper + lower) to a wrist target, hind leg (thigh + shin) to a hock target; the paw /
        # metatarsus bones turn towards a paw target (damped track)
        self.targets = {}
        for s in ("L", "R"):
            for leg, chain_end, n_chain, pole_dir, aim in (("f", "f_lo_", 2, (-1, 0, 0), "f_paw_"),
                                                           ("h", "h_sh_", 2, (1, 0, 0), "h_mt_")):
                t = bpy.data.objects.new("ik_%s%s" % (leg, s), None)
                bpy.context.scene.collection.objects.link(t)
                pt = bpy.data.objects.new("paw_%s%s" % (leg, s), None)
                bpy.context.scene.collection.objects.link(pt)
                pole = bpy.data.objects.new("pole_%s%s" % (leg, s), None)
                bpy.context.scene.collection.objects.link(pole)
                pb = ob.pose.bones[chain_end + s]
                c = pb.constraints.new("IK")
                c.target = t
                c.pole_target = pole
                c.pole_angle = math.radians(180 if leg == "f" else 20)   # elbow back, knee forward
                c.chain_count = n_chain
                c.use_stretch = False
                ab = ob.pose.bones[aim + s]
                dt = ab.constraints.new("DAMPED_TRACK")
                dt.target = pt
                dt.track_axis = "TRACK_Y"
                self.targets[leg + s.lower()] = (t, pt, pole, pole_dir)
        for pb in ob.pose.bones:
            pb.rotation_mode = "XYZ"

    # ---- skin weights -------------------------------------------------------------------------------------------
    def _weights(self):
        """Blender's automatic (bone heat) weights; the hand-made distance weights below are the fallback."""
        body, arm = self.body, self.arm
        for b in arm.data.bones:
            b.use_deform = not (b.name in ("root", "face") or b.name.startswith("ear"))
        bpy.ops.object.select_all(action="DESELECT")
        body.select_set(True)
        arm.select_set(True)
        bpy.context.view_layer.objects.active = arm
        try:
            bpy.ops.object.parent_set(type="ARMATURE_AUTO")
            ok = any(len(g.name) for g in body.vertex_groups if g.name == "hips")
        except Exception as ex:
            print("bone heat failed:", ex)
            ok = False
        mods = [m for m in body.modifiers if m.type == "ARMATURE"]
        if mods:
            mods[0].name = "arm"
        if ok:
            self._fill_unweighted()
            return
        self._weights_distance()

    def _fill_unweighted(self):
        """Bone heat leaves some skin (the muzzle tip behind the eye sockets, the odd fold) without weights, and
        those vertices would stay behind when the bones move: give each one to the nearest deforming bone
        (inside the head radius: the head)."""
        body, arm = self.body, self.arm
        bones = {b.name: (b.head_local.copy(), b.tail_local.copy()) for b in arm.data.bones if b.use_deform}
        gidx = {g.index: g.name for g in body.vertex_groups if g.name in bones}
        h = self.j["head"]
        ha, hb, hc = CM.head_radii(self.kind)
        mw = body.matrix_world
        nx = self.j["neck"].x
        fixed = 0
        for v in body.data.vertices:
            tot = sum(g.weight for g in v.groups if g.group in gidx)
            p = mw @ v.co
            q = p - h
            inside = (q.x / (ha + 1.5)) ** 2 + (q.y / (hb + 1.5)) ** 2 + (q.z / (hc + 1.5)) ** 2 < 1.0
            if inside and p.x > nx + 1.0:
                # the skull is rigid: in front of the neck joint the head bone takes over
                w = max(0.0, min(1.0, (p.x - nx - 1.0) / 4.0))
                w = w * w * (3 - 2 * w)
                if tot < 0.3:
                    w = 1.0
                for g in list(v.groups):
                    if g.group in gidx and gidx[g.group] != "head":
                        g.weight *= (1 - w)
                body.vertex_groups["head"].add([v.index], w + (1 - w) * next(
                    (g.weight for g in v.groups if gidx.get(g.group) == "head"), 0.0), "REPLACE")
                fixed += 1
                continue
            if tot > 0.3:
                continue
            if (q.x / (ha + 2)) ** 2 + (q.y / (hb + 2)) ** 2 + (q.z / (hc + 2)) ** 2 < 1.0:
                best = "head"
            else:
                def dist(ab):
                    a, b = ab
                    d = b - a
                    t = max(0.0, min(1.0, (p - a).dot(d) / max(d.length_squared, 1e-6)))
                    return (a + d * t - p).length
                best = min(bones, key=lambda n: dist(bones[n]))
            body.vertex_groups[best].add([v.index], 1.0, "REPLACE")
            fixed += 1
        print("unweighted vertices fixed:", fixed)

    def _weights_distance(self):
        """Each vertex follows the bones near it, by distance (gaussian), with regions: the head (inside the
        skull) follows the head only, the tail only the tail bones, the legs below the trunk only their leg."""
        body, arm, j = self.body, self.arm, self.j
        bones = [(b.name, b.head_local.copy(), b.tail_local.copy()) for b in arm.data.bones
                 if b.name not in ("root", "face") and not b.name.startswith("ear")]
        groups = {n: body.vertex_groups.new(name=n) for n, _, _ in bones}
        h = j["head"]
        ha, hb, hc = CM.head_radii(self.kind)
        tail0 = j["tail0"]

        def seg_d(p, a, b):
            ab = b - a
            t = max(0.0, min(1.0, (p - a).dot(ab) / max(1e-6, ab.length_squared)))
            return (p - (a + ab * t)).length

        for v in body.data.vertices:
            p = v.co
            q = p - h
            inside_head = (q.x / (ha + 1.0)) ** 2 + (q.y / (hb + 1.0)) ** 2 + (q.z / (hc + 1.0)) ** 2 < 1.0
            if inside_head and p.x > j["neck"].x + 1.0:
                groups["head"].add([v.index], 1.0, "REPLACE")
                continue
            cand = []
            for n, a, b in bones:
                if n.startswith("tail") and p.x > tail0.x + 2.0:
                    continue
                if (n.startswith("f_") or n.startswith("h_")):
                    side = n[-1]
                    if (p.y > 0.3 and side == "R") or (p.y < -0.3 and side == "L"):
                        continue
                d = seg_d(p, a, b)
                if n.startswith("h_th") or n.startswith("f_up"):
                    d *= 1.1
                cand.append((d, n))
            cand.sort()
            best = cand[:3]
            d0 = best[0][0]
            ws = [(math.exp(-((d - d0) / 1.6) ** 2), n) for d, n in best]
            tot = sum(w for w, _ in ws)
            for w, n in ws:
                if w / tot > 0.02:
                    groups[n].add([v.index], w / tot, "REPLACE")
        mod = body.modifiers.new("arm", "ARMATURE")
        mod.object = arm

    def _attach(self):
        """Face parts ride on the head bone (ears on their own ear bones)."""
        arm = self.arm
        for ob in self.parts[1:]:
            bone = "head"
            if ob.name.startswith("ear_l"):
                bone = "ear_L"
            elif ob.name.startswith("ear_r"):
                bone = "ear_R"
            mw = ob.matrix_world.copy()
            ob.parent = arm
            ob.parent_type = "BONE"
            ob.parent_bone = bone
            bpy.context.view_layer.update()
            ob.matrix_world = mw

    # ---- posing -------------------------------------------------------------------------------------------------
    def pose(self, P):
        P = dict(POSE, **P)
        arm = self.arm
        pb = arm.pose.bones
        for b in pb:
            b.rotation_euler = (0, 0, 0)
            b.location = (0, 0, 0)
        # whole body: the armature object moves / turns (around the middle of the trunk)
        arm.location = Vector((P["x"], P["y"], P["z"]))
        pivot = self.j["mid"]
        R = Euler((math.radians(P["roll"]), math.radians(-P["pitch"]), math.radians(P["yaw"])), "XYZ").to_matrix()
        arm.matrix_world = Matrix.Translation(Vector((P["x"], P["y"], P["z"])) + pivot) @ R.to_4x4() @ \
            Matrix.Translation(-pivot)
        # bones rotate about their local X (bone roll 0 => local X is the world Y-ish axis for bones along X)
        def rot(name, pitch=0.0, yaw=0.0, roll=0.0):
            b = pb[name]
            b.rotation_euler = (math.radians(pitch), math.radians(roll), math.radians(yaw))

        rot("hips", -P["hips"], -P["spine_yaw"] * 0.5)
        rot("spine", P["spine"], P["spine_yaw"] * 0.5)
        rot("chest", P["chest"], P["spine_yaw"] * 0.5)
        rot("neck", P["neck"], P["head_yaw"] * 0.4)
        rot("head", P["head"], P["head_yaw"] * 0.6, P["head_roll"])
        for s, sd in (("L", 1), ("R", -1)):
            rot("ear_" + s, -60 * P["ears"], sd * P["ear_turn"])
        CM.set_eyes(self.kind, max(0.0, min(1.0, P["eyes"])))
        CM.set_mouth(self.kind, P["mouth"], P.get("tongue", 0.0))
        tg = self.tongue
        if tg is not None:   # the tongue slides forward out of the mouth as it comes out
            tg.location = self.tongue_rest + self.tongue_fwd * (0.9 * P.get("tongue", 0.0))
        tail = P["tail"]
        if tail:
            for i, (tp, ty) in enumerate(tail[:TAIL_BONES]):
                rot("tail%d" % i, tp, ty)
        bpy.context.view_layer.update()
        self._tail_floor(P.get("floor", 1.1))
        # legs: IK targets in world space
        legs = P["legs"] or self.rest_legs()
        fk = P.get("fk") or {}
        # FK legs (lying, held, kicking): IK off, the bones turned by the given angles (deg): front (upper, lower,
        # paw), hind (thigh, shin, metatarsus)
        for key in ("fl", "fr", "hl", "hr"):
            S = key[1].upper()
            names = (("f_up_", "f_lo_", "f_paw_") if key[0] == "f" else ("h_th_", "h_sh_", "h_mt_"))
            ik = pb[names[1] + S].constraints[0]
            tr = pb[names[2] + S].constraints[0]
            if key in fk:
                ik.influence = tr.influence = 0.0
                for nm, ang in zip(names, fk[key]):
                    pb[nm + S].rotation_euler = (0, 0, -math.radians(ang))   # + = swung forward
            else:
                ik.influence = tr.influence = 1.0
        bpy.context.view_layer.update()
        for key, (paw, lift, reach) in legs.items():
            if key in fk:
                continue
            t, pt, pole, pole_dir = self.targets[key]
            if isinstance(paw, tuple) and paw and paw[0] == "under":
                # ("under", dx, dz[, dy]): below its shoulder / hip as the body is now posed, on the floor
                jn = ("f_up_" if key[0] == "f" else "h_th_") + key[1].upper()
                w = self.world(jn)
                dy = paw[3] if len(paw) > 3 else 0.0
                hf = arm.matrix_world.to_3x3() @ Vector((1, 0, 0))
                hf.z = 0.0
                hf = hf.normalized() if hf.length > 1e-3 else Vector((1, 0, 0))
                hs = Vector((-hf.y, hf.x, 0.0))          # the body's left, level
                p_ = w + hf * paw[1] + hs * dy
                paw = Vector((p_.x, p_.y, paw[2] + 1.4))
            paw = Vector(paw)
            front = key[0] == "f"
            M = arm.matrix_world
            s_ = key[1]
            Rb = M.to_3x3()
            fwd = Rb @ Vector((1, 0, 0))
            fwd.z = 0.0
            fwd = fwd.normalized() if fwd.length > 1e-3 else Vector((1, 0, 0))
            if front:
                off = self.j["wr_" + s_] - self.j["fpaw_" + s_]
                t.location = paw + off + Vector((-1.8 * lift, 0, 1.2 * lift))
                pt.location = paw + Vector((2.4, 0, -0.4 - 0.6 * lift))
                ff = P.get("fflat", 0.0)
                if ff:
                    # forearm down on the floor, the paw curled back under the wrist (loaf, sleep)
                    w_ = paw + Vector((0, 0, 0.9))
                    t.location = t.location.lerp(w_, ff)
                    pt.location = pt.location.lerp(w_ - fwd * 2.5 + Vector((0, 0, -0.6)), ff)
            else:
                off = self.j["hock_" + s_] - self.j["hpaw_" + s_]
                t.location = paw + off + Vector((-1.0 * lift, 0, -1.0 * lift))
                pt.location = paw + Vector((2.6, 0, -0.3))
                hf = P.get("hflat", 0.0)
                if hf:
                    # sitting / lying: the hock down on the floor behind the paw, the metatarsus flat
                    h_ = paw - fwd * off.length + Vector((0, 0, 0.9))
                    t.location = t.location.lerp(h_, hf)
                    pt.location = pt.location.lerp(paw + fwd * 2.6 + Vector((0, 0, -0.3)), hf)
            if reach is not None:            # a reaching / lifted paw: the wrist leads straight at it
                if isinstance(reach, tuple) and reach and isinstance(reach[0], str):
                    # (bone, point in the rest pose): the point carried along by that bone as it is posed now
                    bn, v = reach
                    b = pb[bn]
                    reach = M @ (b.matrix @ self.arm.data.bones[bn].matrix_local.inverted() @ Vector(v))
                    aim = M.to_3x3() @ (b.matrix.to_3x3() @ self.arm.data.bones[bn].matrix_local.to_3x3().inverted()
                                       @ Vector((2.0, 0, 0.5)))
                else:
                    aim = Vector((2.0, 0, 0.5))
                t.location = Vector(reach)
                pt.location = Vector(reach) + aim
            # the pole: in front of the knee (hind) / behind the elbow (front), in the body's frame
            mid = arm.matrix_world @ (pb[("f_up_" if front else "h_th_") + key[1].upper()].head)
            pole.location = mid + arm.matrix_world.to_3x3() @ (Vector(pole_dir) * 20) + Vector((0, 0, -4))
        bpy.context.view_layer.update()

    def _tail_floor(self, floor):
        """Keep the tail on or above the floor: each bone whose end would dip below it is pitched up until it
        just rests on it (so a lying cat's tail lies along the floor instead of going through it)."""
        arm = self.arm
        pb = arm.pose.bones
        M = arm.matrix_world
        parent_m = pb["hips"].matrix.copy()
        parent_rest = arm.data.bones["hips"].matrix_local
        changed = False
        for i in range(TAIL_BONES):
            b = pb["tail%d" % i]
            rel = parent_rest.inverted() @ b.bone.matrix_local
            ln = b.bone.length

            def end_z(pitch):
                e = b.rotation_euler.copy()
                e.x = pitch
                m = parent_m @ rel @ e.to_matrix().to_4x4()
                return (M @ (m @ Vector((0, ln, 0)))).z, m

            z0, m0 = end_z(b.rotation_euler.x)
            if z0 < floor:
                lo, hi = b.rotation_euler.x, b.rotation_euler.x + math.radians(150)
                if end_z(hi)[0] < end_z(b.rotation_euler.x - math.radians(150))[0]:
                    hi = b.rotation_euler.x - math.radians(150)
                for _ in range(18):
                    mid = (lo + hi) / 2
                    if end_z(mid)[0] < floor:
                        lo = mid
                    else:
                        hi = mid
                b.rotation_euler.x = hi
                z0, m0 = end_z(hi)
                changed = True
            parent_m = m0
            parent_rest = b.bone.matrix_local
        if changed:
            bpy.context.view_layer.update()

    def leg(self):
        return CM.CATS[self.kind]["leg"]

    def rest_legs(self):
        j = self.j
        out = {}
        for s in ("l", "r"):
            out["f" + s] = (j["fpaw_" + s], 0.0, None)
            out["h" + s] = (j["hpaw_" + s], 0.0, None)
        return out

    def world(self, bone, at="head"):
        """A bone's head / tail position in the world for the current pose."""
        b = self.arm.pose.bones[bone]
        return self.arm.matrix_world @ (b.head if at == "head" else b.tail)

    def head_world(self):
        """The head centre and its forward direction in the world (for hats / bubbles)."""
        b = self.arm.pose.bones["face"]
        m = self.arm.matrix_world @ b.matrix
        return m.translation.copy(), (m.to_3x3() @ Vector((0, 1, 0))).normalized()
