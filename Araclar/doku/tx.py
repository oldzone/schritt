"""Texture packer: mip chain + ASTC for the phone (.tx) and a WebP twin for desktop tests."""
import numpy as np,cv2,json,struct,os,astc_encoder as A,sys,time
OUT='/home/claude/work3/out/'
def lin(a): a=a.astype(np.float32)/255; return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
def srgb(a): a=np.clip(a,0,1); return np.where(a<=.0031308,a*12.92,1.055*a**(1/2.4)-.055)
_ctx={}
def ctx(b,s,q):
    k=(b,s,q)
    if k not in _ctx: _ctx[k]=A.ASTCContext(A.ASTCConfig(A.ASTCProfile.LDR_SRGB if s else A.ASTCProfile.LDR,b,b,1,quality=q),2)
    return _ctx[k]
SW=A.ASTCSwizzle.from_str('RGBA')
def enc(im,b,s,q=60):
    c=ctx(b,s,q); h,w=im.shape[:2]; r=c.compress(A.ASTCImage(A.ASTCType.U8,w,h,1,np.ascontiguousarray(im).tobytes()),SW); return bytes(r)
def pack(name,im,color,block=6,q=60,web=1024,alpha=False):
    """im: uint8 RGB(A). color: sRGB albedo (mips in linear light) or data (normal xy, rough, ...)."""
    if im.shape[2]==3: im=np.dstack([im,np.full(im.shape[:2],255,np.uint8)])
    lv=[];cur=im; f=None
    while True:
        lv.append(cur); h,w=cur.shape[:2]
        if max(h,w)<=4: break
        nw,nh=max(1,w//2),max(1,h//2)
        if color:
            f=np.dstack([lin(cur[...,:3]),cur[...,3:].astype(np.float32)/255]) if f is None else f
            if alpha: f[...,:3]*=np.maximum(f[...,3:],1e-3)
            f=cv2.resize(f,(nw,nh),interpolation=cv2.INTER_AREA)
            if alpha:
                f[...,:3]/=np.maximum(f[...,3:],1e-3)
            cur=np.clip(np.dstack([srgb(f[...,:3]),f[...,3:]])*255+.5,0,255).astype(np.uint8)
        else:
            f=cur.astype(np.float32)/255 if f is None else f; f=cv2.resize(f,(nw,nh),interpolation=cv2.INTER_AREA); cur=np.clip(f*255+.5,0,255).astype(np.uint8)
    B=[enc(l,block,color,q) for l in lv]; hd=json.dumps(dict(b=block,s=int(color),l=[[l.shape[1],l.shape[0],len(b)] for l,b in zip(lv,B)])).encode(); hd+=b' '*((-len(hd)-4)%16)
    open(OUT+f'tx/{name}.tx','wb').write(struct.pack('<I',len(hd))+hd+b''.join(B))
    k=max(1,max(im.shape[:2])/web); wb=cv2.resize(im,(int(im.shape[1]/k),int(im.shape[0]/k)),interpolation=cv2.INTER_AREA); cv2.imwrite(OUT+f'web/{name}.webp',cv2.cvtColor(wb,cv2.COLOR_RGBA2BGRA) if alpha else cv2.cvtColor(wb[...,:3],cv2.COLOR_RGB2BGR),[cv2.IMWRITE_WEBP_QUALITY,88])
    return sum(map(len,B))
def rd(f,size=None,gray=False):
    i=cv2.imread(f,cv2.IMREAD_GRAYSCALE if gray else cv2.IMREAD_COLOR)
    if i is None: raise SystemExit('no '+f)
    if size and i.shape[:2]!=(size[1],size[0]): i=cv2.resize(i,size,interpolation=cv2.INTER_AREA if i.shape[1]>size[0] else cv2.INTER_CUBIC)
    return i if gray else cv2.cvtColor(i,cv2.COLOR_BGR2RGB)
