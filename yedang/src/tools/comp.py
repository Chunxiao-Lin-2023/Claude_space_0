"""compose VRoid body textures: base skin texture + garment pixels lifted from donor textures (same UV), optional recolor"""
import sys, json, colorsys
import numpy as np
from PIL import Image
T='/tmp/tex/'
def L(n, size=2048): return np.asarray(Image.open(T+n+'.png').convert('RGBA').resize((size,size), Image.LANCZOS)).astype(np.float32)
def garment(donor, ref, thr=70):
    d=np.abs(donor[...,:3]-ref[...,:3]).sum(-1); return d>thr
def recolor(px, mode):
    """mode: ('tint', (r,g,b), keep_light) maps luminance to a colour ramp"""
    lum=(0.3*px[...,0]+0.59*px[...,1]+0.11*px[...,2])/255.0
    kind,a,b=mode
    a=np.array(a,np.float32); b=np.array(b,np.float32)
    out=a[None,:]*(1-lum[...,None])+b[None,:]*lum[...,None]
    return out
def build(spec):
    base=L(spec['base']).copy()
    for layer in spec['layers']:
        don=L(layer['from']); ref=L(layer.get('ref',spec['base']))
        if layer.get('mode')=='dw':   # garment = very dark or near-white pixels (donor skin tone differs from the base)
            px0=don[...,:3]/255.0; lum=0.3*px0[...,0]+0.59*px0[...,1]+0.11*px0[...,2]; mx=px0.max(-1); mn=px0.min(-1); sat=(mx-mn)/np.maximum(mx,1e-3)
            m=(lum<layer.get('dark',0.3))|((sat<0.13)&(lum>0.78)) if layer.get('white',True) else (lum<layer.get('dark',0.3))
        else: m=garment(don,ref,layer.get('thr',70))
        if 'region' in layer:  # restrict to [x0,y0,x1,y1] fractions
            x0,y0,x1,y1=layer['region']; R=np.zeros_like(m); R[int(y0*2048):int(y1*2048),int(x0*2048):int(x1*2048)]=True; m&=R
        if layer.get('only')=='gold': m&=(don[...,0]>150)&(don[...,1]>95)&(don[...,2]<140)&(don[...,0]-don[...,2]>70)
        px=don[m][:, :3]
        if 'ramp' in layer: px=recolor(px,('ramp',layer['ramp'][0],layer['ramp'][1]))
        base[m,:3]=px
    Image.fromarray(base.clip(0,255).astype(np.uint8)).save(spec['out'])
for spec in json.load(open(sys.argv[1])): build(spec); print('ok', spec['out'])
