"""Round 18: designs for the 8 captured commanders (route conq), merged into tools/designs.json. Textures: tools/make_tex18.py.
Prims: render.html addPrim2 (round 18 adds spider, sash, collar, bandana, bow, cape, pauldron, crane, saber). Helpers from build_designs17.py."""
import json, os, sys
D0 = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D0)
from build_designs17 import VITA, DARK, VIC, A, B, C, HSF, VIVI, SHIBU, SHINO, BROWS, mature, eye, hair, wear, body
D = {
 # 狼骑营统领: short dark-grey hair, scar over the left brow, dark-green cardigan-coat, brown leather shorts over dark tights, lace-up boots, grey fur cowl, belt, wolf ears + tail
 'langya': {"parts": [body(SHIBU, "HAIR|Tops|Bottoms|AccessoryNeck|Shoes", "b_A", face="f_langya", rc=[eye(55, 3, 0.95), ["grayscale(1) brightness(0.35)", BROWS]]), hair(C, "#5c5e64", "#26282e", boost=2.2),
                      wear(A, "Tops", "#3c5a34", "#162410", rc="grayscale(1) brightness(1.6)"), wear(A, "Bottoms", "#6a4a2c", "#2a1a0c", rc="grayscale(1) brightness(1.8)"), wear(VIVI, "Shoes", "#5a3c22", "#24160a")],
            "pose": {"expr": "angry", "exprW": 0.12, "scale": mature(0.93, 1.1, bust=1.1, hips=1.05)},
            "prims": [{"kind": "ears", "style": "wolf", "color": "#6a6c72", "inner": "#d8d4d0", "line": "#26282e"},
                      {"kind": "tail", "style": "wolf", "color": "#6a6c72", "tip": "#c8c8cc", "line": "#26282e", "phi": 0.1, "s": 1.25},
                      {"kind": "collar", "color": "#7a7a80", "color2": "#a8a8ae", "line": "#3a3a40", "y": -0.03, "roll": 0.02},
                      {"kind": "sash", "color": "#2a1c12", "line": "#0e0804", "h": 0.035, "y": -0.03}]},
 # 鹰崖女王 (harpy queen): long honey-blonde hair, cream gown with brown shading, large golden-brown wings, feather ears, gold circlet
 'qiongyu': {"parts": [body(SHINO, "HAIR|Tops|Bottoms|AccessoryNeck|Shoes", face="f_qiongyu", rc=[eye(30, 4, 1.15)]), hair(SHINO, "#f0c872", "#b07e32"),
                       wear(DARK, "Tops", "#f4e6c8", "#9a7448", rc="grayscale(1) brightness(1.9)"), wear(VIC, "Shoes", "#8a5a30", "#4a2e14")],
             "pose": {"expr": "relaxed", "exprW": 0.2, "scale": mature(0.93, 1.1, bust=1.12, hips=1.05)},
             "prims": [{"kind": "wings", "span": 0.62, "n": 8, "colors": ["#c8903a", "#b07a2c", "#9a6422", "#e0b060"], "cover": "#e8c47a", "line": "#4a2e0e", "back": 0.35, "fan": 1.25},
                       {"kind": "headwings", "color": "#e8c47a", "line": "#6a4a1a", "s": 0.7, "y": -0.02, "x": 0.5},
                       {"kind": "circlet", "color": "#f0c040", "gem": "#30b0a0", "line": "#6a4a10"}]},
 # 沙盗女头领: tanned, dark-red hair + ponytail, sand head-band, crimson jacket over a sand bodysuit, sand shorts, red sash, sand scarf, scimitar at the hip
 'shayue': {"parts": [dict(body(B, "HAIR|Bottoms|Shoes", "lt_sand_tan", rc=[eye(25, 4, 1.1), ["grayscale(1) brightness(1.4)", "Tops"]], tint=[["Tops", "#b8322a", "#5a1210"]]), noGlow="Tops"), hair(SHIBU, "#9a2a22", "#4a0c0a", boost=2.2),
                      wear(A, "Bottoms", "#d8b888", "#8a6a40", rc="grayscale(1) brightness(2.2)"), wear(VIVI, "Shoes", "#7a5232", "#3a2412")],
            "pose": {"scale": mature(0.94, 1.09, bust=1.1, hips=1.05)},
            "prims": [{"kind": "ponytail", "color": "#9a2a22", "line": "#3a0806", "tie": "#e0b050", "y": 0.02, "len": 1.25},
                      {"kind": "bandana", "color": "#d8b480", "color2": "#c89a60", "line": "#5a3a18", "rx": 0.6, "rz": 1.25, "dz": 0.2, "y": 0.36, "h": 0.14, "tilt": 0.05},
                      {"kind": "collar", "color": "#e0bc84", "color2": "#c8a068", "line": "#6a4a20", "y": -0.03, "tails": 0.15},
                      {"kind": "sash", "color": "#c02a24", "color2": "#a01c18", "line": "#4a0806", "h": 0.07, "y": -0.04, "tails": 0.24, "knot": -1},
                      {"kind": "saber", "color": "#5a1c14", "hilt": "#e0b050", "line": "#1a0604", "side": -1, "len": 0.42, "x": 0.17}]},
 # 蛛丝洞女王: silver-white long hair, violet eyes, dark-purple gown, silver spider legs from the back
 'yinzhu': {"parts": [body(DARK, "HAIR|Tops|Shoes", face="f_yinzhu", rc=[eye(230, 4, 1.15)]), hair(SHINO, "#eceef4", "#9a9cb0"),
                      wear(DARK, "Tops", "#4a2a6a", "#1c0c2c", rc="grayscale(1) brightness(1.5)"), wear(DARK, "Shoes", "#2a1a38", "#100818")],
            "pose": {"expr": "relaxed", "exprW": 0.45, "scale": mature(0.92, 1.1, bust=1.16, hips=1.07, neck=1.05)}, "pose2": "chest",
            "prims": [{"kind": "spider", "n": 3, "len": 0.46, "color": "#c8ccd8", "joint": "#8a6aa8", "tip": "#5a4a6a", "line": "#2a2436"},
                      {"kind": "flower", "color": "#8a5ab8", "center": "#e8e8f4", "petals": 6, "at": [[0.44, -0.3, 0.0, 0.8]]}]},
 # 白鹭城弓骑长: high black ponytail, white-and-blue light armour (Vita harness) over navy, blue skirt, white boots, longbow on the back
 'mingxian': {"parts": [dict(body(VITA, "HAIR|Shoes", "lt_navy", face="f_vclean", rc=[eye(200, 3, 1.05)], tint=[["Tops", "#f0f4fa", "#6a86c0"]]), noGlow="Tops"), hair(SHIBU, "#22242c", "#08080c"),
                        wear(B, "Bottoms", "#3a64b4", "#142a5a"), wear(VITA, "Shoes", "#eef2f8", "#7a8cb0")],
              "pose": {"expr": "relaxed", "exprW": 0.05, "scale": mature(0.93, 1.1, bust=1.08)},
              "prims": [{"kind": "ponytail", "color": "#22242c", "line": "#000000", "tie": "#3a64b4", "y": -0.02, "len": 1.35},
                        {"kind": "bow", "color": "#5a3a22", "string": "#f0ece0", "line": "#1a0e06"},
                        {"kind": "circlet", "color": "#dce4f0", "gem": "#3a80e0", "line": "#3a4a66", "s": 0.9}]},
 # 随军女医官: dark-brown hair in a low bun with a crane ornament, white long-sleeved coat-dress, teal sash
 'heyu': {"parts": [body(HSF, "HAIR|Tops|Shoes", rc=[eye(160, 2.5, 1.0)]), hair(SHIBU, "#4a3428", "#1e120c"),
                    wear(HSF, "Tops", "#f6fbfa", "#8ab8b4"), wear(HSF, "Shoes", "#4aa098", "#1e5a54")],
          "pose": {"expr": "relaxed", "exprW": 0.45, "scale": mature(0.93, 1.08, bust=1.1)}, "pose2": "chest",
          "prims": [{"kind": "bun", "color": "#4a3428", "line": "#1a0c06", "pin": "#2a9a90", "bead": "#e8f4f2", "at": [[0, 0.52, -1.0, 0.95]]},
                    {"kind": "crane", "at": [0.5, -0.22, 0.05, 1.25], "line": "#3a4a4a"},
                    {"kind": "sash", "color": "#3aa8a0", "color2": "#2a8a84", "line": "#0e3a36", "h": 0.05, "y": 0.05, "tails": 0.2}]},
 # 圣堂骑士团长: blonde braid, silver-white plate (Vita harness) with gold trim, silver skirt, white cape with gold hem, pauldrons
 'lingshuang': {"parts": [dict(body(VITA, "HAIR|Shoes", "lt_silver", face="f_lingshuang", rc=[eye(195, 3, 1.1)], tint=[["Tops", "#f4f2ea", "#8a8678"]]), noGlow="Tops"), hair(DARK, "#f6d878", "#c09a40"),
                          wear(B, "Bottoms", "#dfe2ea", "#7a7e90", rc="grayscale(1) brightness(1.7)"), wear(VITA, "Shoes", "#e8eaf0", "#8a8e9c")],
                "pose": {"expr": "relaxed", "exprW": 0.1, "scale": mature(0.93, 1.1, bust=1.1)},
                "prims": [{"kind": "braid", "x": 0, "y": 0.35, "z": 0.6, "len": 1.25, "r": 0.12, "color": "#f6d878", "line": "#7a5a18"},
                          {"kind": "cape", "color": "#fbfaf6", "trim": "#e0b040", "line": "#8a8678"},
                          {"kind": "pauldron", "color": "#e8eaf0", "trim": "#e0b040", "line": "#5a5e70", "r": 0.062, "tilt": 0.75},
                          {"kind": "circlet", "color": "#e8c050", "gem": "#4aa0ff", "line": "#6a4a10"}]},
 # 白鹭城城主夫人 (widow): dark hair in an updo with gold pins, crimson gown, gold sash, peony
 'zhuyan': {"parts": [body(SHINO, "HAIR|Tops|Bottoms|AccessoryNeck|Shoes", face="f_zhuyan", rc=[eye(0, 3, 0.85), ["grayscale(1) brightness(0.3)", BROWS]]), hair(A, "#2a1a1c", "#0c0606", boost=2.0),
                      wear(DARK, "Tops", "#b81c2c", "#4a0610", rc="grayscale(1) brightness(1.9)"), wear(VIC, "Shoes", "#7a1018", "#300408")],
            "pose": {"expr": "relaxed", "exprW": 0.5, "scale": mature(0.92, 1.1, bust=1.22, hips=1.1, neck=1.06)}, "pose2": "chest",
            "prims": [{"kind": "bun", "color": "#2a1a1c", "line": "#0a0404", "pin": "#e0b850", "bead": "#e0b850", "at": [[0, 0.02, -0.75, 1.35]]},
                      {"kind": "flower", "color": "#e8506a", "center": "#f0c040", "petals": 8, "at": [[-0.42, -0.2, -0.3, 1.25]]},
                      {"kind": "flower", "color": "#c8203c", "center": "#f0c040", "petals": 6, "at": [[-0.43, -0.2, -0.24, 0.75]]},
                      {"kind": "sash", "color": "#d8a838", "line": "#5a3a08", "h": 0.045, "y": 0.05}]},
}
if __name__ == '__main__':
    os.makedirs('/tmp/r18', exist_ok=True); json.dump(D, open('/tmp/r18/new.json', 'w'), ensure_ascii=False)
    if '--dry' in sys.argv: print(len(D), 'designs -> /tmp/r18/new.json'); sys.exit()
    P = os.path.join(D0, 'designs.json'); A0 = json.load(open(P))
    for k, v in D.items(): A0[k] = v
    json.dump(A0, open(P, 'w'), ensure_ascii=False, indent=1)
    print(len(D), 'new designs;', len(A0), 'total')
