"""Round 17: designs for the 28 new companions (merged into tools/designs.json). Textures: tools/make_tex17.py. Prims: render.html addPrim2."""
import json, os
D0 = os.path.dirname(os.path.abspath(__file__))
M = '/madjin/vrm-samples/vroid/'
VITA, DARK, VIC, A, B = M+'beta/Vita.vrm', M+'beta/Darkness_Shibu.vrm', M+'beta/Victoria_Rubin.vrm', M+'stable/AvatarSample_A.vrm', M+'stable/AvatarSample_B.vrm'
HSF, VIVI, SHIBU, SHINO, C = M+'beta/HairSample_Female.vrm', M+'beta/Vivi.vrm', M+'beta/Sendagaya_Shibu.vrm', M+'beta/Sendagaya_Shino.vrm', M+'stable/AvatarSample_C.vrm'
T = '/vrmrender/tex/'
def legs(k=1.1): return {"J_Bip_L_UpperLeg": [1, k, 1], "J_Bip_R_UpperLeg": [1, k, 1], "J_Bip_L_Foot": [1, round(1 / k, 3), 1], "J_Bip_R_Foot": [1, round(1 / k, 3), 1]}
def mature(head=0.93, leg=1.1, bust=None, hips=None, neck=None):
    s = legs(leg); s["J_Bip_C_Head"] = [head, head, head]
    if bust: s["J_Sec_L_Bust1"] = s["J_Sec_R_Bust1"] = [bust] * 3
    if hips: s["J_Bip_C_Hips"] = [hips, 1, hips * 1.04]; s["J_Bip_C_Spine"] = [round(1 / hips, 3), 1, round(1 / (hips * 1.04), 3)]
    if neck: s["J_Bip_C_Neck"] = [0.95, neck, 0.95]
    return s
def cute(): return mature(0.95, 1.07)
def eye(h, s=3, b=1.0): return [f"sepia(1) saturate({s}) hue-rotate({h}deg) brightness({b})", "EyeIris"]
def hair(url, lit, shade=None, show="HAIR", hide=None, boost=None):
    p = {"url": url, "show": show, "align": True, "tint": [["HAIR", lit, shade or lit]]}
    if boost: p["rc"] = [[f"grayscale(1) brightness({boost})", "HAIR"]]   # dark hair textures: lighten first, the tint then only sets the colour factors
    if hide: p["hide"] = hide
    return p
def wear(url, show, lit=None, shade=None, rc=None):
    p = {"url": url, "show": show}
    if lit: p["tint"] = [[show, lit, shade or lit]]
    if rc: p["rc"] = [[rc, show]]   # with lit: applied first (e.g. lighten a dark texture), then tinted
    return p
def body(url, hide="HAIR", tex=None, face=None, rc=(), tint=()):
    p = {"url": url, "hide": hide, "rc": list(rc)}
    if tex: p["tex"] = T + tex + ".png"
    if face: p["texs"] = {"Face_00_SKIN": T + face + ".png"}
    if tint: p["tint"] = list(tint)
    return p
BROWS = "FaceBrow|FaceEyeline|FaceEyelash"
D = {
 # 森精灵弓手: honey-blonde long hair, forest-green leotard + brown shorts + lace-up boots, elf ears
 'ailin': {"parts": [body(SHIBU, "HAIR|Tops|Bottoms|AccessoryNeck|Shoes", "lt_green", rc=[eye(70, 3, 1.1)]), hair(B, "#f2dc90", "#c8a860"),
                     wear(A, "Bottoms", "#6a4a2a", "#3a2614"), wear(VIVI, "Shoes", "#7a5232", "#4a3018")],
           "pose": {"scale": mature(0.94, 1.09, bust=1.08)}, "prims": [{"kind": "elf", "color": "#f6d6c0", "line": "#a86a58"}, {"kind": "flower", "color": "#ffffff", "center": "#9ad060", "at": [[-0.44, -0.3, 0.05, 0.8]]}]},
 # 暗精灵刺客: grey-violet skin, silver bob, violet-black leotard + dark thigh boots, red eyes
 'yelan': {"parts": [body(VITA, "HAIR|Tops|Shoes", "lt_violet_dk", "f_yelan", rc=[eye(-40, 4, 0.9)]), hair(DARK, "#eceaf6", "#a8a4c4"),
                     wear(VITA, "Shoes", "#2a1c3a", "#140c1e"), wear(A, "Bottoms", "#1e1828", "#0c0a12")],
           "pose": {"expr": "relaxed", "exprW": 0.15, "scale": mature(0.93, 1.1, bust=1.1, hips=1.05)}, "prims": [{"kind": "elf", "color": "#8a7a96", "line": "#3a2a40", "len": 0.42}]},
 # 火龙公主: crimson side-pony, red frilly princess dress, dragon horns + tail, gold tiara
 'chilin': {"parts": [body(VIC, "HAIR", rc=[eye(5, 4, 1.15)], tint=[["Tops", "#f04a34", "#8a1410"], ["Shoes", "#e04030", "#701010"]]), hair(VIC, "#e2382e", "#8c1410")],
            "pose": {"scale": mature(0.94, 1.08, bust=1.08)},
            "prims": [{"kind": "dragon", "color": "#3a1612", "line": "#120404"}, {"kind": "tail", "style": "dragon", "color": "#c8281e", "line": "#4a0806", "phi": 0.3}, {"kind": "circlet", "color": "#f0c040", "gem": "#ff3020", "line": "#6a4a10"}]},
 # 九尾狐仙: pale-gold long hair, red floral gown (Darkness dress hue-shifted), fox ears + nine tails
 'yuzao': {"parts": [body(SHINO, "HAIR|Tops|Bottoms|AccessoryNeck|Shoes", face="f_yuzao", rc=[eye(10, 4, 1.15)]), hair(SHINO, "#f6d888", "#c89a48"),
                     wear(DARK, "Tops", "#c8243a", "#5a0814", rc="grayscale(1) brightness(1.9)"), wear(VIC, "Shoes", "#c02030", "#701018")],
           "pose": {"expr": "relaxed", "exprW": 0.45, "scale": mature(0.92, 1.1, bust=1.18, hips=1.07, neck=1.06)}, "pose2": "chest",
           "prims": [{"kind": "ears", "style": "fox", "color": "#f4cf78", "inner": "#fff4e8", "tip": "#fffaf0", "line": "#7a5420"},
                     {"kind": "tail", "style": "fox", "n": 9, "spread": 2.5, "color": "#f4cf78", "tip": "#fffaf0", "tipT": 0.84, "line": "#7a5420", "s": 1.1}]},
 # 狼族猎手: short silver hair, grey-blue cardigan + navy shorts, wolf ears + tail
 'cangyue': {"parts": [body(VIVI, "HAIR|Tops|Shoes", "lt_navy", rc=[eye(150, 3, 1.1)]), hair(C, "#dfe4ee", "#9aa4b8", boost=2.6),
                       wear(A, "Tops", "#7a8ca8", "#3c4a62"), wear(A, "Bottoms", "#26304a", "#10162a"), wear(DARK, "Shoes", "#3a3028", "#1a1410")],
             "pose": {"scale": mature(0.94, 1.09)},
             "prims": [{"kind": "ears", "style": "wolf", "color": "#c8d0dc", "inner": "#eef0f4", "line": "#4a5466"}, {"kind": "tail", "style": "wolf", "color": "#c8d0dc", "tip": "#f4f6fa", "line": "#4a5466", "phi": 0.45}]},
 # 见习天使: platinum bob, white frilly dress, halo + small white wings
 'baiyu': {"parts": [body(HSF, "HAIR|Tops|Shoes", rc=[eye(170, 2.5, 1.2)]), hair(A, "#fff4cc", "#d4c08a", boost=2.6),
                     wear(VIC, "Tops", "#fffaf2", "#d8d0e0"), wear(VIC, "Shoes", "#fffaf2", "#d0c8d8")],
           "pose": {"scale": cute()},
           "prims": [{"kind": "halo", "color": "#ffd860", "glow": "#806010", "line": "#a07818"}, {"kind": "wings", "color": "#fbfbff", "line": "#8890a8", "span": 0.32}]},
 # 堕天剑士: charcoal long side-pony, black long-sleeved dress + black boots, cracked halo + black wings, violet eyes
 'anling': {"parts": [body(DARK, "HAIR|Tops|Shoes", face="f_anling", rc=[eye(230, 3, 1.0)]), hair(VIC, "#3a3644", "#16141c"),
                      wear(HSF, "Tops", "#34303c", "#120f16"), wear(VITA, "Shoes", "#1c1a20", "#0a080c")],
            "pose": {"expr": "relaxed", "exprW": 0.1, "scale": mature(0.93, 1.1, bust=1.1)},
            "prims": [{"kind": "halo", "broken": 1, "color": "#c8b066", "line": "#4a3a10"}, {"kind": "wings", "color": "#221e2a", "line": "#000000", "span": 0.5}]},
 # 人鱼歌姬: coral side-pony, teal swimsuit + turquoise sarong skirt, barefoot, fin ears + shell clip
 'shanhu': {"parts": [body(A, "HAIR|Tops|Bottoms|Shoes", "lt_teal", rc=[eye(160, 3, 1.15)]), hair(VIC, "#ff9484", "#d05050"), wear(B, "Bottoms", "#58d0d0", "#1a7a8a")],
            "pose": {"scale": mature(0.94, 1.09, bust=1.1)},
            "prims": [{"kind": "elf", "style": "fin", "color": "#3ab8c8", "inner": "#a8ecf0", "line": "#105060"}, {"kind": "shell", "color": "#ffd8c8", "pearl": "#ffffff", "x": -0.45}]},
 # 史莱姆娘: aqua fluffy bob, pale-aqua skin, aqua apron dress, slime drop on top
 'bobo': {"parts": [body(VIVI, "HAIR|Tops", "b_slime", "f_bobo", rc=[eye(150, 3, 1.25)], tint=[["Shoes", "#5ac8e8", "#2a88b0"]]), hair(VIVI, "#78d8f8", "#3a9ad0"),
                    wear(VIVI, "Tops", "#a0e8ff", "#4aa8d8")],
          "pose": {"scale": cute()}, "prims": [{"kind": "drop", "color": "#7ad4f6", "line": "#2a7aa8"}]},
 # 古宅幽灵: blue-black long hair, pale skin, pale lilac long-sleeved dress, ghost triangle + soul wisps
 'youlan': {"parts": [body(HSF, "HAIR|Tops|Shoes", "b_ghost", "f_youlan", rc=[eye(200, 2, 1.1)]), hair(SHINO, "#2c3654", "#10141e"),
                      wear(HSF, "Tops", "#e2dcf0", "#a49cc0"), wear(HSF, "Shoes", "#e8e4f4", "#b0a8c8")],
            "pose": {"expr": "relaxed", "exprW": 0.35, "scale": mature(0.94, 1.08)},
            "prims": [{"kind": "tenkan", "color": "#ffffff"}, {"kind": "wisp", "color": "#b8dcff", "glow": "#3050a0"}]},
 # 双子魔术师 (姐 warm / 妹 cool): same body + short bob with a side tail on opposite sides, black leotard + tailcoat jacket, mini top hat
 'jinling': {"parts": [body(VIC, "HAIR|Tops|Shoes", "lt_black", rc=[eye(0, 4, 1.2)]), hair(SHIBU, "#ffb848", "#c87418"),
                       wear(B, "Tops", "#d03030", "#701414"), wear(VIC, "Shoes", "#d03030", "#701414")],
             "pose": {"scale": mature(0.95, 1.08)},
             "prims": [{"kind": "ponytail", "sides": [-1], "x": 0.5, "y": 0.25, "z": 0.45, "len": 0.9, "r": 0.11, "color": "#ffb848", "line": "#7a4a10", "tie": "#d03030"},
                       {"kind": "tophat", "sides": [1], "color": "#2a1a1a", "color2": "#d03030", "s": 0.9}]},
 'yinling': {"parts": [body(VIC, "HAIR|Tops|Shoes", "lt_black", rc=[eye(180, 3, 1.15)]), hair(SHIBU, "#b4cbee", "#6a84b0"),
                       wear(B, "Tops", "#2a3e80", "#101a3a"), wear(VIC, "Shoes", "#2a3e80", "#101a3a")],
             "pose": {"scale": mature(0.95, 1.08)},
             "prims": [{"kind": "ponytail", "sides": [1], "x": 0.5, "y": 0.25, "z": 0.45, "len": 0.9, "r": 0.11, "color": "#b4cbee", "line": "#3a4a6a", "tie": "#2a3e80"},
                       {"kind": "tophat", "sides": [-1], "color": "#1a1a2a", "color2": "#8aa8e0", "s": 0.9}]},
 # 女武神: golden bob + braids, silver harness (Vita) over a navy leotard, steel skirt, winged circlet
 'bulin': {"parts": [dict(body(VITA, "HAIR|Shoes", "lt_navy", rc=[eye(180, 3, 1.1)], tint=[["Tops", "#e4e8f2", "#7a86a0"]]), noGlow="Tops"), hair(DARK, "#ffd468", "#c8902a"),
                     wear(B, "Bottoms", "#8a9ab8", "#3a4664", rc="grayscale(1) brightness(1.6)"), wear(VITA, "Shoes", "#d8dce8", "#6a7690")],
           "pose": {"scale": mature(0.93, 1.1, bust=1.1)},
           "prims": [{"kind": "braid", "sides": [1, -1], "x": 0.5, "y": 0.4, "z": 0.35, "len": 1.0, "r": 0.1, "color": "#ffd468", "line": "#7a5418"},
                     {"kind": "circlet", "color": "#d0d8e8", "gem": "#4aa0ff", "line": "#4a5466"}, {"kind": "headwings", "color": "#ffffff", "line": "#7a8094"}]},
 # 鬼族酒豪: vermilion hair + high ponytail, crimson jacket over crop top, black skirt, one horn
 'hongye': {"parts": [body(A, "HAIR|Tops|Bottoms|Shoes", rc=[eye(10, 4, 1.1)]), hair(A, "#f0602c", "#a02a10", boost=2.4),
                      wear(B, "Tops", "#b81e24", "#5a0a0e"), wear(B, "Bottoms", "#262022", "#0e0a0c"), wear(DARK, "Shoes", "#3a2a22", "#160e0a")],
            "pose": {"scale": mature(0.94, 1.1, bust=1.12, hips=1.04)},
            "prims": [{"kind": "demon", "sides": [1], "color": "#f0e4c8", "line": "#5a3a20", "x": 0.34, "len": 0.48, "r0": 0.085},
                      {"kind": "ponytail", "color": "#e8582c", "line": "#7a2a10", "tie": "#f0d050", "y": 0.05, "len": 1.2}]},
 # 雪女: ice-white side-pony, ice-blue gown, snowflakes
 'xueqi': {"parts": [body(SHINO, "HAIR|Tops|Bottoms|AccessoryNeck|Shoes", face="f_xueqi", rc=[eye(170, 2.5, 1.3)]), hair(VIC, "#eef6ff", "#a8c4e0"),
                     wear(DARK, "Tops", "#e4f2ff", "#90b4dc", rc="grayscale(1) brightness(2.3)"), wear(HSF, "Shoes", "#e8f4ff", "#a0bcd8")],
           "pose": {"expr": "relaxed", "exprW": 0.1, "scale": mature(0.93, 1.1, bust=1.1)},
           "prims": [{"kind": "snow", "color": "#d4f0ff", "line": "#5a88b0", "at": [[0.46, -0.3, 0.0, 1], [0.5, -0.5, -0.2, 0.6]]}]},
 # 天狗剑客: black bob + high ponytail, crimson leotard under a black cardigan, black shorts + boots, black wings, red tengu mask on the side
 'yayu': {"parts": [body(DARK, "HAIR|Tops|Shoes", "lt_red", rc=[eye(-30, 4, 1.05)]), hair(SHIBU, "#24222a", "#0a090c"),
                    wear(A, "Tops", "#2a262e", "#0c0a0e"), wear(A, "Bottoms", "#1a181c", "#08080a"), wear(VIVI, "Shoes", "#222024", "#0a090a")],
          "pose": {"scale": mature(0.94, 1.09)},
          "prims": [{"kind": "ponytail", "color": "#24222a", "line": "#000000", "tie": "#c02028", "y": 0.0, "len": 1.3},
                    {"kind": "wings", "color": "#1c1a20", "line": "#000000", "span": 0.44}, {"kind": "sidemask", "sides": [-1], "color": "#d42424", "line": "#3a0808"}]},
 # 哈比信使: sunny twin-tails, orange-and-blue apron dress, rainbow little wings
 'jiujiu': {"parts": [body(VIVI, "HAIR|Tops", rc=[eye(60, 3, 1.2), ["hue-rotate(-70deg) saturate(1.5)", "Shoes"]]), hair(SHIBU, "#ffd23c", "#d08a10"),
                      wear(VIVI, "Tops", "#8ad0ff", "#3a80c8")],
            "pose": {"scale": cute()},
            "prims": [{"kind": "ponytail", "sides": [1, -1], "x": 0.5, "y": 0.22, "z": 0.45, "len": 0.75, "r": 0.1, "color": "#ffd23c", "line": "#7a5010", "tie": "#ff5a5a"},
                     {"kind": "wings", "span": 0.28, "colors": ["#ff5a5a", "#ffb43a", "#6ac85a", "#4a9aff", "#b070f0"], "cover": "#ffe080", "line": "#5a3a1a"}]},
 # 奈何汤铺掌柜: dark grey-silver hair in a bun with a gold pin, deep plum gown, mature
 'mengniang': {"parts": [body(DARK, "HAIR|Tops|Shoes", face="f_mengniang", rc=[eye(-20, 3, 0.8), ["grayscale(1) brightness(0.3)", BROWS]]), hair(A, "#9a9098", "#4a3e46", boost=2.0),
                         wear(DARK, "Tops", "#5a2a44", "#2a0e1e"), wear(DARK, "Shoes", "#2a1a20", "#100a0c")],
               "pose": {"expr": "relaxed", "exprW": 0.55, "scale": mature(0.92, 1.08, bust=1.2, hips=1.1, neck=1.06)}, "pose2": "chest",
               "prims": [{"kind": "bun", "color": "#9a9098", "line": "#2a1e24", "pin": "#d8b050", "bead": "#3aa080", "at": [[0, 0.16, -0.9, 1.5]]}]},
 # 花仙子: soft pink fluffy bob, mint frilly dress, petal wings + lily-of-the-valley bells
 'linglan': {"parts": [body(HSF, "HAIR|Tops|Shoes", rc=[eye(90, 2.5, 1.2)]), hair(VIVI, "#f8cce0", "#d888b0"),
                       wear(VIC, "Tops", rc="hue-rotate(115deg) saturate(1.1) brightness(1.05)"), wear(VIC, "Shoes", rc="hue-rotate(115deg)")],
             "pose": {"scale": cute()},
             "prims": [{"kind": "petals", "color": "#fff4fa", "color2": "#dcf4dc", "line": "#8aa890", "span": 0.38}, {"kind": "bells", "color": "#ffffff", "line": "#6a8a6a"}]},
 # 海盗船长: tanned, dark-brown long hair, navy captain jacket over a wine leotard, dark shorts + boots, tricorn
 'kalin': {"parts": [body(B, "HAIR|Bottoms|Shoes", "lt_wine_tan", face="f_kalin", rc=[eye(150, 3, 1.1)], tint=[["Tops", "#2a3458", "#0e1428"]]), hair(B, "#6a3c26", "#2e160c"),
                     wear(A, "Bottoms", "#2a2420", "#0e0a08"), wear(DARK, "Shoes", "#3a2418", "#160c06")],
           "pose": {"expr": "relaxed", "exprW": 0.3, "scale": mature(0.93, 1.1, bust=1.15, hips=1.06)},
           "prims": [{"kind": "tricorn", "color": "#1e1a1c", "color2": "#d8b050", "badge": "#f4f0e8", "line": "#000000"}]},
 # 茶馆老板娘: dark chestnut bob with a low bun + flower pin, dusty-blue long-sleeved dress
 'wenwan': {"parts": [body(A, "HAIR|Tops|Bottoms|Shoes", face="f_wenwan", rc=[eye(20, 2, 0.9)]), hair(SHIBU, "#4e2e22", "#1e0e08"),
                      wear(HSF, "Tops", "#94acc8", "#44587a"), wear(HSF, "Shoes", "#6a5040", "#34241a")],
            "pose": {"expr": "relaxed", "exprW": 0.45, "scale": mature(0.93, 1.08, bust=1.12)}, "pose2": "chest",
            "prims": [{"kind": "bun", "color": "#4e2e22", "line": "#1a0a04", "at": [[0, 0.42, -1.0, 0.9]]}, {"kind": "flower", "color": "#f8f0f4", "center": "#e8b040", "at": [[0.4, -0.38, -0.2, 0.9]]}]},
 # 僵尸道姑: blue-black bob, indigo cardigan (AvatarSample_A outfit) + tights, Qing hat + talisman
 'xiaofu': {"parts": [body(A, "HAIR", rc=[eye(200, 2, 1.0)], tint=[["Tops", "#4656b4", "#1c2464"], ["Bottoms", "#1e1e30", "#0a0a12"], ["Shoes", "#1e1e30", "#0a0a12"]]), hair(DARK, "#2e3046", "#0c0c16")],
            "pose": {"scale": cute()},
            "prims": [{"kind": "qinghat", "color": "#2a3478", "color2": "#141830", "color3": "#d02020"}, {"kind": "talisman", "h": 0.42, "x": 0.12, "w": 0.22}]},
 # 狸猫妖: warm-brown bob, brown apron dress, round ears, striped thick tail, leaf
 'tuanzi': {"parts": [body(VIVI, "HAIR", rc=[eye(20, 3, 0.95)], tint=[["Tops", "#d09a62", "#6a4422"]]), hair(DARK, "#a8703e", "#5a3618")],
            "pose": {"scale": cute()},
            "prims": [{"kind": "ears", "style": "round", "color": "#9a6436", "inner": "#3a2618", "line": "#3a2210"}, {"kind": "tail", "style": "round", "color": "#a8703e", "color2": "#4a3020", "bands": 5, "line": "#3a2210", "phi": 0.4},
                      {"kind": "leaf", "color": "#6ab84a"}]},
 # 占星师: lavender-silver long hair, the original starry-blue Darkness gown, star ornaments
 'xingyao': {"parts": [body(VITA, "HAIR|Tops|Shoes", "lt_navy", "f_xingyao", rc=[eye(220, 3, 1.2)]), hair(SHINO, "#cac2f2", "#7c70b4"), wear(DARK, "Tops"), wear(DARK, "Shoes")],
             "pose": {"expr": "relaxed", "exprW": 0.1, "scale": mature(0.93, 1.1, bust=1.08)},
             "prims": [{"kind": "star", "color": "#ffd860", "glow": "#4a3a00", "at": [[0.46, -0.26, 0.0, 1], [0.52, -0.46, -0.2, 0.6], [-0.5, -0.3, -0.1, 0.5]]}]},
 # 狼族族长 (苍月的母亲): long silver-blue hair, white fur-like jacket, navy skirt + boots, wolf ears + big tail
 'canglan': {"parts": [body(SHINO, "HAIR|Tops|Bottoms|AccessoryNeck|Shoes", "lt_navy", "f_canglan", rc=[eye(150, 3, 1.0)]), hair(SHINO, "#8e9cba", "#46526e"),
                       wear(B, "Tops", "#eef0f4", "#9ca4b4"), wear(B, "Bottoms", "#1e2a4a", "#0a1024"), wear(VITA, "Shoes", "#2a3456", "#0e1428")],
             "pose": {"expr": "relaxed", "exprW": 0.15, "scale": mature(0.92, 1.1, bust=1.18, hips=1.08, neck=1.05)},
             "prims": [{"kind": "ears", "style": "wolf", "color": "#8e9cba", "inner": "#f0f2f6", "line": "#3c4a66", "s": 1.05}, {"kind": "tail", "style": "wolf", "color": "#8e9cba", "tip": "#f4f6fa", "line": "#3c4a66", "s": 1.2, "phi": -0.45}]},
 # 商会会长: dark wine hair with gold hairpins, burgundy long-sleeved dress, heels
 'liuruyan': {"parts": [body(SHIBU, "HAIR|Tops|Bottoms|AccessoryNeck|Shoes", "lt_red", "f_liuruyan", rc=[eye(-25, 3, 0.85), ["grayscale(1) brightness(0.3)", BROWS]]), hair(A, "#4e1c2a", "#1e060e"),
                          wear(HSF, "Tops", "#86202e", "#38080e"), wear(VIC, "Shoes", "#3a0e14", "#160406")],
              "pose": {"expr": "relaxed", "exprW": 0.4, "scale": mature(0.92, 1.1, bust=1.2, hips=1.08, neck=1.06)}, "pose2": "chest",
              "prims": [{"kind": "bun", "color": "#4e1c2a", "line": "#1a040a", "pin": "#e0b850", "bead": "#e03040", "at": [[0.2, 0.12, -0.85, 1.25]]}]},
 # 猫又: near-black long hair, black frilly dress, crimson eyes, black cat ears + two tails with red ribbon tips
 'maoyou': {"parts": [body(DARK, "HAIR|Tops|Shoes", face="f_maoyou", rc=[eye(-40, 5, 1.0)]), hair(B, "#2c2228", "#0c080a"),
                      wear(VIC, "Tops", "#3a2c34", "#120a0e"), wear(VIC, "Shoes", "#a01830", "#4a0814")],
            "pose": {"expr": "relaxed", "exprW": 0.4, "scale": mature(0.93, 1.1, bust=1.18, hips=1.08)},
            "prims": [{"kind": "ears", "style": "cat", "color": "#2a2228", "inner": "#c84a68", "line": "#000000"},
                      {"kind": "tail", "style": "cat", "n": 2, "mirror": 1, "spread": 0.9, "color": "#2a2228", "tip": "#c01838", "tipT": 0.93, "line": "#000000", "s": 1.15}]},
 # 青蛇舞姬: jade long hair, jade leotard + sheer green skirt, golden snake eyes
 'biyi': {"parts": [body(SHIBU, "HAIR|Tops|Bottoms|AccessoryNeck|Shoes", "lt_jade", "f_biyi", rc=[eye(25, 6, 1.3)]), hair(B, "#2aa070", "#0c4a30"),
                    wear(B, "Bottoms", "#6ad0a0", "#1a7a50"), wear(VIC, "Shoes", "#1a6a4a", "#0a3020")],
          "pose": {"expr": "relaxed", "exprW": 0.4, "scale": mature(0.93, 1.1, bust=1.15, hips=1.08)},
          "prims": [{"kind": "bun", "color": "#2aa070", "line": "#063020", "pin": "#e0c060", "bead": "#40e0a0", "at": [[-0.3, 0.1, -0.7, 0.6]]}]},
}
if __name__ == '__main__':
    import sys
    os.makedirs('/tmp/r17', exist_ok=True); json.dump(D, open('/tmp/r17/new.json', 'w'), ensure_ascii=False)
    if '--dry' in sys.argv: print(len(D), 'designs -> /tmp/r17/new.json'); sys.exit()
    P = os.path.join(D0, 'designs.json'); A0 = json.load(open(P))
    for k, v in D.items(): A0[k] = v
    json.dump(A0, open(P, 'w'), ensure_ascii=False, indent=1)
    print(len(D), 'new designs;', len(A0), 'total')
