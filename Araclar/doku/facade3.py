"""Facade module atlas: 4x4 bays (3.2 m wide). RGB colour + A object mask, and normal.xy / roughness / glass."""
import numpy as np,cv2
from scipy.ndimage import gaussian_filter
MW,MH=1024,1280; rng=np.random.default_rng(4)
def nz(n,s,seed): 
    r=np.random.default_rng(seed); a=cv2.resize(r.random((max(2,n*MH//MW),n)).astype(np.float32),(MW,MH),interpolation=cv2.INTER_CUBIC); return gaussian_filter(a,s)
import sys; sys.path.insert(0,'/home/claude/work3'); from tx import rd,pack
def lum(f,crop=None,rot=False,flat=.9):
    a=rd(f).astype(np.float32).mean(2); a=np.rot90(a) if rot else a; k=min(a.shape[0]/MH,a.shape[1]/MW); a=a[:int(MH*k),:int(MW*k)]; a=cv2.resize(a,(MW,MH),interpolation=cv2.INTER_AREA); a=a/(cv2.GaussianBlur(a,(0,0),120)*flat+a.mean()*(1-flat)); return a
T_='/home/claude/dl2/tex/'; import glob as _g
_w=_g.glob(T_+'weathered_planks_c.*')[0]; _o=_g.glob(T_+'oak_veneer_01_c.*')[0]; w_=rd(_o,(1024,1024)).astype(np.float32).mean(2); vert=np.abs(np.diff(w_,axis=1)).mean()>np.abs(np.diff(w_,axis=0)).mean()
GR=np.clip(.5+(lum(T_+'Travertine009_c.png')-1)*1.5,0,1); BIG=nz(9,8,2); STR=np.clip(.5+(lum(_o,rot=not vert)-1)*2.6,0,1); STRH=np.clip(.5+(lum(_o,rot=vert)-1)*2.6,0,1); print('grain vertical',vert)
_GR=nz(180,1,1); BIG=nz(9,8,2); _STR=cv2.resize(np.random.default_rng(3).random((20,340)).astype(np.float32),(MW,MH),interpolation=cv2.INTER_CUBIC); _STRH=cv2.resize(np.random.default_rng(5).random((420,14)).astype(np.float32),(MW,MH),interpolation=cv2.INTER_CUBIC)
class M:
    def __init__(s,H): s.H=H; s.c=np.full((MH,MW,3),.8,np.float32); s.a=np.zeros((MH,MW),np.float32); s.h=np.zeros((MH,MW),np.float32); s.r=np.full((MH,MW),.9,np.float32); s.g=np.zeros((MH,MW),np.float32)
    def px(s,p): p=np.asarray(p,float); return np.c_[(p[:,0]+1.6)/3.2*MW,(1-p[:,1]/s.H)*MH]
    def mask(s,poly):
        m=np.zeros((MH,MW),np.uint8); cv2.fillPoly(m,[np.round(s.px(poly)*16).astype(np.int32)],255,cv2.LINE_AA,4); return m.astype(np.float32)/255
    def put(s,poly,col,h,rough=.8,glass=0,grain=0,obj=1,tex=None):
        m=s.mask(poly); c=np.array(col,np.float32)[None,None,:]
        t=.80+.40*GR if grain==0 else (.90+.2*BIG) if grain==3 else (.72+.5*STR if grain==1 else .72+.5*STRH)
        if tex is not None: t=t*tex
        s.c=s.c*(1-m[...,None])+c*t[...,None]*m[...,None]; s.a=np.maximum(s.a*(1-m),0)+m*obj; s.h=s.h*(1-m)+h*m; s.r=s.r*(1-m)+rough*m; s.g=s.g*(1-m)+glass*m
    def rect(s,x,y,w,h,col,z,**k): s.put([(x-w/2,y),(x+w/2,y),(x+w/2,y+h),(x-w/2,y+h)],col,z,**k)
    def out(s):
        ppm=MW/3.2; hb=s.h
        occ=np.zeros_like(hb)
        for sg,w in((4,.5),(14,.9),(40,.8)): occ+=np.clip(gaussian_filter(hb,sg)-hb,0,1)*w
        # soft shadow falling down from anything that sticks out
        sh=np.zeros_like(hb)
        for d in range(4,64,4): rl=np.roll(hb,d,0); rl[:d]=0; sh=np.maximum(sh,np.clip(rl-hb-d/ppm*.55,0,.25)*4)
        sh=gaussian_filter(np.clip(sh,0,1),3); k=np.clip(1-3.2*occ,.25,1)*(1-.45*sh)
        c=s.c*k[...,None]; wallsh=1-(1-k)*(1-s.a)  # wall keeps shade through colour
        dx=(np.roll(hb,-1,1)-np.roll(hb,1,1))*ppm*.5; dy=(np.roll(hb,-1,0)-np.roll(hb,1,0))*ppm*.5*(s.H/3.2)**-1*MH/MW
        dx=gaussian_filter(dx,1.2)*.55; dy=gaussian_filter(dy,1.2)*.55; l=1/np.sqrt(dx*dx+dy*dy+1)
        col=np.where(s.a[...,None]>.02,c,np.dstack([k*.8]*3)); 
        rgba=np.dstack([col,s.a]); nr=np.dstack([-dx*l*.5+.5,-dy*l*.5+.5,s.r,s.g])
        return [(np.clip(q,0,1)*255+.5).astype(np.uint8) for q in(rgba,nr)]
def arch(cx,y0,w,h,n=26,k=1.): # rectangle with a round top; h is total height
    r=w/2; yc=y0+h-r*k; return [(cx-r,y0),(cx+r,y0)]+[(cx+r*np.cos(t),yc+r*k*np.sin(t)) for t in np.linspace(0,np.pi,n)]
def ogee(cx,y0,w,h):
    r=w/2; ys=y0+h-w*.95; R=[(cx+r,y0)]; 
    for t in np.linspace(0,1,16): R.append((cx+r*(1-t**2.2*.62) , ys+w*.55*t**.9))
    R+=[(cx+r*.2,ys+w*.70),(cx+r*.07,ys+w*.82),(cx,y0+h)]; L=[(2*cx-x,y) for x,y in reversed(R)]; return R+L
def glass(m,poly,x0,x1,y0,y1,wood,bars=(1,3),z=-.16):
    m.put(poly,wood,z,rough=.55,grain=1); w=x1-x0; h=y1-y0; nx,ny=bars; f=.055
    for i in range(nx+1):
        for j in range(ny):
            gx0=x0+f+i*(w-f)/(nx+1); gx1=gx0+(w-f)/(nx+1)-f; gy0=y0+f+j*(h-f)/ny; gy1=gy0+(h-f)/ny-f
            a=m.mask([(gx0,gy0),(gx1,gy0),(gx1,gy1),(gx0,gy1)])*m.mask(poly); c=np.array([.085,.10,.115],np.float32)
            m.c=m.c*(1-a[...,None])+c*a[...,None]; m.h=m.h*(1-a)+(z-.04)*a; m.r=m.r*(1-a)+.08*a; m.g=np.maximum(m.g,a)
def shutter(m,x,y,w,h,col,z=.05,closed=False):
    m.rect(x,y,w,h,col,z,rough=.65,grain=1); n=int(h/.075)
    for q in(0,1):
        yb=y+.06+q*(h/2); hh=h/2-.09
        k=int(hh/.07)
        for i in range(k):
            yy=yb+i*hh/k; m.rect(x,yy,w-.13,hh/k*.55,np.array(col)*1.12,z-.004,rough=.65,grain=2); m.rect(x,yy+hh/k*.55,w-.13,hh/k*.45,np.array(col)*.42,z-.03,rough=.8)
STONE=[.74,.70,.62]; SER=[.47,.46,.43]; IST=[.86,.85,.80]; GREEN=[.115,.20,.145]; BROWN=[.27,.165,.10]; GREY=[.42,.45,.42]; WOOD=[.30,.19,.11]; WHITE=[.80,.78,.72]
def frame(m,x,y,w,h,col,b=.15,z=.05): m.rect(x,y-.0,w+2*b,h+b,col,z,rough=.8)
def cornice(m,x,y,w,col,z=.16): m.rect(x,y,w,.05,col,z*.5); m.rect(x,y+.05,w+.10,.07,col,z*.8); m.rect(x,y+.12,w+.20,.05,col,z)
def sill(m,x,y,w,col,z=.13): m.rect(x,y-.11,w,.11,col,z)
def reveal(m,poly,z=-.12): m.put(poly,[.42,.40,.36],z)
H=3.4; T=[]
# 0 roman window, open green shutters
m=M(H); w,h,y=1.05,1.85,.85; frame(m,0,y,w,h,STONE); reveal(m,[(-w/2,y),(w/2,y),(w/2,y+h),(-w/2,y+h)]); glass(m,[(-w/2,y),(w/2,y),(w/2,y+h),(-w/2,y+h)],-w/2,w/2,y,y+h,WHITE); cornice(m,0,y+h+.15,w+.35,STONE); sill(m,0,y,w+.4,STONE); shutter(m,-.90,y+.02,.52,h-.04,GREEN); shutter(m,.90,y+.02,.52,h-.04,GREEN); T.append(m)
# 1 piano nobile with pediment
m=M(H); w,h,y=1.15,1.95,.62; frame(m,0,y,w,h,STONE,.19,.07); reveal(m,[(-w/2,y),(w/2,y),(w/2,y+h),(-w/2,y+h)]); glass(m,[(-w/2,y),(w/2,y),(w/2,y+h),(-w/2,y+h)],-w/2,w/2,y,y+h,WOOD); cornice(m,0,y+h+.19,w+.5,STONE,.18); yy=y+h+.36; m.put([(-.95,yy),(.95,yy),(0,yy+.42)],STONE,.17); m.put([(-.72,yy+.05),(.72,yy+.05),(0,yy+.33)],np.array(STONE)*.92,.07); sill(m,0,y,w+.6,STONE,.17); m.rect(-.62,y-.32,.14,.21,STONE,.12); m.rect(.62,y-.32,.14,.21,STONE,.12); T.append(m)
# 2 closed shutters
m=M(H); w,h,y=1.05,1.75,.9; frame(m,0,y,w,h,STONE,.13,.04); shutter(m,-w/4,y,w/2-.01,h,GREY,-.02); shutter(m,w/4,y,w/2-.01,h,GREY,-.02); sill(m,0,y,w+.36,STONE); T.append(m)
# 3 florentine arched window with voussoirs
m=M(H); w,h,y=1.05,2.0,.72
for i in range(9):
    t0,t1=np.pi*i/9+.012,np.pi*(i+1)/9-.012; yc=y+h-w/2; a,b=w/2,w/2+.42; m.put([(a*np.cos(t0),yc+a*np.sin(t0)),(b*np.cos(t0),yc+b*np.sin(t0)*1.08),(b*np.cos(t1),yc+b*np.sin(t1)*1.08),(a*np.cos(t1),yc+a*np.sin(t1))],np.array(SER)*(.92+.16*rng.random()),.07)
for s_ in(-1,1):
    for j in range(4): m.rect(s_*(w/2+.12+.05*(j%2)),y+j*(h-w/2)/4+.01,.24+.1*(j%2),(h-w/2)/4-.02,np.array(SER)*(.92+.16*rng.random()),.06)
reveal(m,arch(0,y,w,h),-.16); glass(m,arch(0,y,w,h),-w/2,w/2,y,y+h,WOOD,(1,4),-.2); sill(m,0,y,w+.7,SER,.16); T.append(m)
# 4 florentine window, green shutters, serena frame
m=M(H); w,h,y=1.0,1.75,.9; frame(m,0,y,w,h,SER,.17,.06); reveal(m,[(-w/2,y),(w/2,y),(w/2,y+h),(-w/2,y+h)]); glass(m,[(-w/2,y),(w/2,y),(w/2,y+h),(-w/2,y+h)],-w/2,w/2,y,y+h,WHITE); cornice(m,0,y+h+.17,w+.38,SER,.13); sill(m,0,y,w+.45,SER); shutter(m,-.88,y+.02,.5,h-.04,[.10,.165,.125]); shutter(m,.88,y+.02,.5,h-.04,[.10,.165,.125]); T.append(m)
# 5 venetian gothic
m=M(H); w,h,y=.92,2.15,.62; g=ogee(0,y,w,h); o=ogee(0,y,w+.34,h+.30); m.put(o,IST,.08); m.put(ogee(0,y,w+.12,h+.10),np.array(IST)*.9,.04); reveal(m,g,-.14); glass(m,g,-w/2,w/2,y,y+h,WOOD,(1,4),-.18); sill(m,0,y,w+.6,IST,.17); m.rect(-w/2-.09,y+1.28,.24,.10,IST,.13); m.rect(w/2+.09,y+1.28,.24,.10,IST,.13); T.append(m)
# 6 venetian white frame + shutters
m=M(H); w,h,y=.95,1.7,.85; frame(m,0,y,w,h,IST,.13,.05); reveal(m,[(-w/2,y),(w/2,y),(w/2,y+h),(-w/2,y+h)]); glass(m,[(-w/2,y),(w/2,y),(w/2,y+h),(-w/2,y+h)],-w/2,w/2,y,y+h,WHITE); sill(m,0,y,w+.46,IST,.15); m.rect(0,y+h+.13,w+.4,.07,IST,.11); shutter(m,-.82,y+.02,.48,h-.04,GREEN); shutter(m,.82,y+.02,.48,h-.04,GREEN); T.append(m)
# 7 bifora with balcony
m=M(H); y=.35; m.rect(0,y,2.05,2.72,IST,.05)
for cx in(-.46,.46): g=arch(cx,y,.76,2.4); reveal(m,g,-.14); glass(m,g,cx-.38,cx+.38,y,y+2.4,WOOD,(0,4),-.18)
m.rect(0,y,.15,1.98,IST,.10); m.rect(0,y+1.98,.24,.12,IST,.14); m.rect(0,y+2.72,2.3,.12,IST,.15); m.rect(0,y-.10,2.5,.15,IST,.26); m.rect(0,y+.82,2.4,.10,IST,.26)
for i in range(15): m.rect(-1.12+i*.16,y+.05,.075,.78,IST,.23)
T.append(m)
H=4.2
def lit(m,poly,z=-.25):
    m.put(poly,[.10,.11,.12],z,rough=.06,glass=1)
# 8 shop front
m=M(H); m.rect(0,0,2.95,3.45,BROWN,.05,grain=1,rough=.45); m.rect(0,2.85,2.8,.45,np.array(BROWN)*.8,.09,rough=.4); lit(m,[(-1.32,.62),(-.42,.62),(-.42,2.72),(-1.32,2.72)]); lit(m,[(1.32,.62),(.42,.62),(.42,2.72),(1.32,2.72)]); m.rect(0,0,.74,2.72,np.array(BROWN)*1.15,-.10,grain=1,rough=.4); lit(m,[(-.28,.35),(.28,.35),(.28,2.6),(-.28,2.6)],-.18); m.rect(.23,1.05,.03,.3,[.75,.62,.3],-.05,rough=.3); m.rect(0,3.45,3.05,.09,STONE,.14); T.append(m)
# 9 portal: rusticated arch, wooden doors
m=M(H)
for i in range(11):
    t0,t1=np.pi*i/11+.01,np.pi*(i+1)/11-.01; a,b,yc=.95,1.42,2.35; m.put([(a*np.cos(t0),yc+a*np.sin(t0)),(b*np.cos(t0),yc+b*np.sin(t0)),(b*np.cos(t1),yc+b*np.sin(t1)),(a*np.cos(t1),yc+a*np.sin(t1))],np.array(STONE)*(.9+.2*rng.random()),.09)
for s_ in(-1,1):
    for j in range(6): m.rect(s_*(1.18),j*2.35/6+.01,.45+.06*(j%2),2.35/6-.025,np.array(STONE)*(.9+.2*rng.random()),.09)
m.put(arch(0,0,1.9,3.30),WOOD,-.22,grain=1,rough=.5)
for s_ in(-1,1):
    for j,(yy,hh) in enumerate(((.14,.62),(.88,.62),(1.62,.62))): m.rect(s_*.46,yy,.68,hh,np.array(WOOD)*1.25,-.19,grain=1,rough=.45); m.rect(s_*.46,yy+.08,.52,hh-.16,np.array(WOOD)*.9,-.21,grain=1,rough=.45)
m.rect(0,2.33,1.9,.08,np.array(WOOD)*1.3,-.16,grain=2); m.rect(0,0,.02,2.33,[.05,.03,.02],-.27); m.rect(-.12,1.12,.09,.09,[.8,.65,.3],-.10,rough=.25); m.rect(.12,1.12,.09,.09,[.8,.65,.3],-.10,rough=.25); m.rect(0,3.62,.34,.42,STONE,.17); T.append(m)
# 10 closed roller shutter
m=M(H); frame(m,0,0,2.3,2.95,STONE,.18,.05); m.rect(0,0,2.3,2.95,[.46,.47,.47],-.12,rough=.5,grain=3)
for i in range(28): m.rect(0,i*2.95/28,2.3,.045,[.56,.57,.57],-.10,rough=.45,grain=3)
T.append(m)
# 11 barred ground-floor window
m=M(H); w,h,y=1.05,1.5,1.35; frame(m,0,y,w,h,STONE,.15,.05); reveal(m,[(-w/2,y),(w/2,y),(w/2,y+h),(-w/2,y+h)]); glass(m,[(-w/2,y),(w/2,y),(w/2,y+h),(-w/2,y+h)],-w/2,w/2,y,y+h,WOOD); sill(m,0,y,w+.4,STONE)
for i in range(7): m.rect(-w/2+.08+i*(w-.16)/6,y,.026,h,[.07,.07,.07],.03,rough=.5)
for i in range(3): m.rect(0,y+.3+i*.42,w,.03,[.07,.07,.07],.035,rough=.5)
T.append(m)
# 12 arched shop
m=M(H); o=arch(0,0,2.75,3.72); m.put(o,STONE,.08); g=arch(0,0,2.3,3.45); m.put(g,np.array(GREEN)*1.0,-.12,grain=1,rough=.4)
for a in([(-1.02,.55),(-.36,.55),(-.36,2.25),(-1.02,2.25)],[(1.02,.55),(.36,.55),(.36,2.25),(1.02,2.25)],[(-.25,.3),(.25,.3),(.25,2.25),(-.25,2.25)]): lit(m,a)
lit(m,arch(0,2.38,2.02,1.0)); T.append(m)
# 13 cafe / bar: glazed doors, dark metal
m=M(H); frame(m,0,0,2.4,3.1,STONE,.16,.05); m.rect(0,0,2.4,3.1,[.10,.10,.10],-.10,rough=.35,grain=3)
for x in(-.79,0,.79): lit(m,[(x-.34,.12),(x+.34,.12),(x+.34,2.35),(x-.34,2.35)]); lit(m,[(x-.34,2.45),(x+.34,2.45),(x+.34,3.0),(x-.34,3.0)])
T.append(m)
# 14 house door
m=M(H); w=1.05; frame(m,0,0,w,2.55,STONE,.17,.06); m.rect(0,0,w,2.55,np.array(GREEN)*1.05,-.16,grain=1,rough=.45)
for s_ in(-1,1):
    for yy,hh in((.15,.8),(1.05,.85)): m.rect(s_*.26,yy,.38,hh,np.array(GREEN)*1.35,-.14,grain=1,rough=.4); m.rect(s_*.26,yy+.06,.28,hh-.12,np.array(GREEN)*.95,-.155,grain=1,rough=.4)
lit(m,[(-.45,2.02),(.45,2.02),(.45,2.46),(-.45,2.46)],-.2); cornice(m,0,2.72,w+.45,STONE,.15); m.rect(.08,1.05,.05,.05,[.8,.65,.3],-.06,rough=.25); m.rect(0,0,w+.4,.12,STONE,.18); T.append(m)
# 15 blank wall with vent + street plaque
m=M(H); m.rect(.55,3.0,.62,.36,[.86,.85,.80],.02,rough=.5); m.rect(.55,3.03,.56,.30,[.80,.79,.74],.018,rough=.5); m.rect(.55,3.20,.42,.035,[.18,.17,.16],.019); m.rect(.55,3.10,.34,.035,[.18,.17,.16],.019); T.append(m)
o=[m.out() for m in T]; C=np.vstack([np.hstack([o[r*4+c][0] for c in range(4)]) for r in range(4)]); Nn=np.vstack([np.hstack([o[r*4+c][1] for c in range(4)]) for r in range(4)])
print(C.shape); pack('facade_c',np.flipud(C[...,:3]),True,6,60,2048); pack('facade_n',np.flipud(Nn[...,:3]),False,6,60,2048); m=np.dstack([C[...,3],Nn[...,3],np.zeros_like(C[...,3])]); pack('facade_m',np.flipud(cv2.resize(m,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)),False,6,60,2048)
cv2.imwrite('/tmp/fa.jpg',cv2.cvtColor(cv2.resize(C[1280:3840,:2048,:3],None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA),cv2.COLOR_RGB2BGR))
