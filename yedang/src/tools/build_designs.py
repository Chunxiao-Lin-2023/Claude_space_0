"""designs for the remake of every older companion + NPCs (mature proportions, makeup, outfits)"""
import json
M = '/madjin/vrm-samples/vroid/'; SH = '/assets_raw/shiki/'
VITA, DARK, VIC, A, B, C = M+'beta/Vita.vrm', M+'beta/Darkness_Shibu.vrm', M+'beta/Victoria_Rubin.vrm', M+'stable/AvatarSample_A.vrm', M+'stable/AvatarSample_B.vrm', M+'stable/AvatarSample_C.vrm'
HSF, HSM, VIVI, SHIBU, SHINO, SAKU = M+'beta/HairSample_Female.vrm', M+'beta/HairSample_Male.vrm', M+'beta/Vivi.vrm', M+'beta/Sendagaya_Shibu.vrm', M+'beta/Sendagaya_Shino.vrm', M+'beta/Sakurada_Fumiriya.vrm'
FLEUR, VULPEK, YUEJI, VAN = SH+'FLEUR_V2.vrm', SH+'VULPEK_V2.vrm', SH+'YUEJI.vrm', SH+'VANASYA_V1.vrm'
T = '/vrmrender/tex/'
def legs(k=1.1): return {"J_Bip_L_UpperLeg": [1, k, 1], "J_Bip_R_UpperLeg": [1, k, 1], "J_Bip_L_Foot": [1, round(1 / k, 3), 1], "J_Bip_R_Foot": [1, round(1 / k, 3), 1]}
def mature(head=0.93, leg=1.1, bust=None, hips=None, neck=None):
    s = legs(leg); s["J_Bip_C_Head"] = [head, head, head]
    if bust: s["J_Sec_L_Bust1"] = s["J_Sec_R_Bust1"] = [bust] * 3
    if hips: s["J_Bip_C_Hips"] = [hips, 1, hips * 1.04]; s["J_Bip_C_Spine"] = [round(1 / hips, 3), 1, round(1 / (hips * 1.04), 3)]
    if neck: s["J_Bip_C_Neck"] = [0.95, neck, 0.95]
    return s
def hair(url, rc=None): return {"url": url, "show": "HAIR", "align": True, "rc": [[rc, "HAIR"]] if rc else []}
def part(url, show, rc=None, align=False): return {"url": url, "show": show, "align": align, "rc": [[rc, show]] if rc else []}
BLACK = "grayscale(1) brightness(0.3)"
D = {
 'shuangli': {"parts": [{"url": VITA, "texs": {"Face_00_SKIN": T+"f_shuangli.png"}}], "pose": {"scale": mature(bust=1.15, hips=1.06)}},
 'yanli': {"parts": [{"url": VITA, "tex": T+"t_yanli.png", "texs": {"Face_00_SKIN": T+"f_yanli.png"}, "rc": [["sepia(0.6) hue-rotate(-30deg) saturate(2.2)", "HAIR|CLOTH|EyeIris"]]}], "pose": {"scale": mature(bust=1.15, hips=1.06)}},
 'feiye': {"parts": [{"url": DARK, "hide": "Tops", "tex": T+"t_feiye.png", "texs": {"Face_00_SKIN": T+"f_feiye.png"}}], "pose": {"scale": mature(bust=1.2, hips=1.08, neck=1.08)}, "pose2": "chest"},
 'rosalyn': {"parts": [{"url": VIC, "texs": {"Face_00_SKIN": T+"f_rosalyn.png"}}], "pose": {"scale": mature(bust=1.12)}, "pose2": "chest"},
 'ziyuan': {"parts": [{"url": B, "texs": {"Face_00_SKIN": T+"f_ziyuan.png"}}], "pose": {"scale": mature(bust=1.12, hips=1.05)}},
 'xuetuan': {"parts": [{"url": HSF, "texs": {"Face_00_SKIN": T+"f_xuetuan.png"}}, part(VULPEK, "CatEar", "grayscale(1) brightness(1.6)", True)], "pose": {"scale": mature(0.95, 1.07)}},
 'lizi': {"parts": [{"url": VIVI, "texs": {"Face_00_SKIN": T+"f_lizi.png"}}], "pose": {"scale": mature(0.94, 1.08, bust=1.12)}},
 'shudeng': {"parts": [{"url": A, "texs": {"Face_00_SKIN": T+"f_shudeng.png"}}], "pose": {"scale": mature(0.94, 1.08)}, "pose2": "chest"},
 'fule': {"parts": [{"url": FLEUR}], "pose": {"scale": mature(0.95, 1.07)}},
 'yeqiang': {"parts": [{"url": YUEJI, "hide": "blinn2SG|材質0|Silk|Onepiece|Bottoms|HAIR", "tex": T+"t_yeqiang.png", "noGlow": "EYE", "texs": {"EyeIris": T+"vic_EyeIris.png", "EyeWhite": T+"vic_EyeWhite.png"},
                 "rc": [["sepia(1) saturate(4) hue-rotate(-60deg) brightness(0.8)", "EyeIris"]]},
               hair(SHINO, "sepia(1) saturate(1.6) hue-rotate(-20deg) brightness(0.5)"), part(VULPEK, "Glasses", None, True), part(B, "Bottoms", BLACK), part(VIC, "Shoes", BLACK)],
             "pose": {"scale": mature(0.93, 1.1, bust=1.25, hips=1.1)}},
 'qingteng': {"parts": [{"url": SHIBU, "hide": "Tops|Bottoms|AccessoryNeck|HAIR|Shoes", "tex": T+"t_qingteng.png", "texs": {"Face_00_SKIN": T+"f_qingteng.png"}, "rc": [["sepia(1) saturate(3) hue-rotate(60deg) brightness(0.9)", "EyeIris"]]},
                hair(SHINO, "sepia(1) saturate(2.5) hue-rotate(50deg) brightness(0.9)"), part(VIVI, "Shoes", "sepia(1) brightness(0.6)")], "pose": {"scale": mature(bust=1.1)}},
 'xi': {"parts": [{"url": HSF, "hide": "Tops|HAIR", "tex": T+"t_xi.png", "texs": {"Face_00_SKIN": T+"f_xi.png"}, "rc": [["sepia(1) saturate(2) hue-rotate(170deg) brightness(1.2)", "EyeIris"]]},
          hair(SHINO, "grayscale(1) brightness(2.2) sepia(0.2) hue-rotate(170deg) saturate(2)")], "pose": {"expr": "relaxed", "exprW": 0.4, "scale": mature(bust=1.1)}},
 'jiaoling': {"parts": [{"url": A, "hide": "Tops|Bottoms|HAIR", "tex": T+"t_jiaoling.png", "texs": {"Face_00_SKIN": T+"f_jiaoling.png"}, "rc": [["sepia(1) saturate(2) hue-rotate(-10deg)", "EyeIris"]]},
                hair(VIVI, "grayscale(1) brightness(2.0) sepia(0.4)"), part(B, "Bottoms", "grayscale(1) brightness(1.5) sepia(0.5)")], "pose": {"scale": mature(0.95, 1.07)}},
 'yingkui': {"parts": [{"url": DARK, "hide": "Tops|HAIR", "tex": T+"t_yingkui.png", "texs": {"Face_00_SKIN": T+"f_yingkui.png"}, "rc": [["sepia(1) saturate(3) hue-rotate(-40deg) brightness(1.1)", "EyeIris"]]},
               hair(VIC, "sepia(1) saturate(3) hue-rotate(-40deg) brightness(1.25)"), part(B, "Bottoms", "sepia(1) saturate(5) hue-rotate(-30deg) brightness(0.7)")], "pose": {"scale": mature(0.94, 1.08)}},
 'tuling': {"parts": [{"url": VIVI, "hide": "Tops|HAIR", "tex": T+"t_tuling.png", "texs": {"Face_00_SKIN": T+"f_tuling.png"}, "rc": [["sepia(1) saturate(3) hue-rotate(-40deg)", "EyeIris"]]},
              hair(B, "grayscale(1) brightness(2.2)")], "pose": {"scale": mature(0.95, 1.07)}},
 'lanjing': {"parts": [{"url": VITA, "hide": "HAIR", "tex": T+"t_lanjing.png", "texs": {"Face_00_SKIN": T+"f_lanjing.png"}, "rc": [["sepia(1) saturate(3) hue-rotate(160deg)", "EyeIris"], ["sepia(1) saturate(2) hue-rotate(-20deg) brightness(0.8)", "CLOTH"]]},
               hair(VAN, "sepia(1) saturate(2.5) hue-rotate(170deg) brightness(0.9)")], "pose": {"scale": mature(bust=1.1)}},
 'moqiang': {"parts": [{"url": HSF, "hide": "Tops|HAIR", "tex": T+"t_moqiang.png", "texs": {"Face_00_SKIN": T+"f_moqiang.png"}, "rc": [["sepia(1) saturate(4) hue-rotate(-50deg)", "EyeIris"]]},
               hair(VITA, "grayscale(1) brightness(0.25)"), part(VITA, "Shoes", BLACK)], "pose": {"scale": mature(bust=1.18, hips=1.08)}},
 'manao': {"parts": [{"url": VAN, "texs": {"Face_00_SKIN": T+"f_manao.png"}}], "pose": {"scale": mature(0.94, 1.08)}, "pose2": "chest"},
 # NPCs
 'zongguan': {"parts": [{"url": C}], "pose": {"scale": mature(0.93, 1.08)}, "tags": "n,h,a,u"},
 'yongzhe': {"parts": [{"url": HSM, "rc": [["sepia(1) saturate(4) hue-rotate(170deg) brightness(0.8)", "CLOTH"]]}], "pose": {"scale": mature(0.92, 1.1)}, "tags": "n,h,a,u"},
 'huxian': {"parts": [{"url": VULPEK}], "pose": {"scale": mature(0.93, 1.1)}, "tags": "n,h,a,s,u"},
 'baiyan': {"parts": [{"url": SAKU, "rc": [["grayscale(1) brightness(1.9)", "HAIR"], ["grayscale(1) brightness(0.75)", "Tops|Bottoms"]]}], "pose": {"scale": mature(0.93, 1.1)}, "tags": "n,h,a,s,u"},
}
json.dump(D, open('designs_all.json', 'w'), ensure_ascii=False, indent=1)
print(len(D))
