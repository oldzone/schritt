import sys; sys.path.insert(0,'/home/claude/work3'); from tx import *
import glob; T='/home/claude/dl2/tex/'; OLD='/home/claude/app/tex/'
def F(n,k):
    g=glob.glob(f'{T}{n}_{k}.*'); return g[0] if g else None
def L(n,k,s,arm=None):
    i=rd(F(n,k),(s,s)); return i if arm is None else i[...,arm].astype(np.float32)/255
def grade(im,mean,sat=1.,con=1.,hue=(1,1,1)):
    a=lin(im); g=a.mean(2,keepdims=True); a=g+(a-g)*sat; a=np.maximum(a,1e-4); m=a.mean((0,1)); a=(a/m.mean())**con; a=a/a.mean()*mean*np.array(hue,np.float32); return (srgb(np.clip(a,0,.92))*255+.5).astype(np.uint8)
def even(im,k=.8,s=None):
    """flatten large blotches so that repeats do not show"""
    a=im.astype(np.float32); h=im.shape[0]; b=cv2.GaussianBlur(np.tile(cv2.resize(a,(h//8,h//8),interpolation=cv2.INTER_AREA),(3,3,1)),(0,0),s or h/64)[h//8:h//4,h//8:h//4]; b=cv2.resize(b,(h,h)); return np.clip(a+(a.mean((0,1))-b)*k,0,255).astype(np.uint8)
def go(name,c,nor,rough,height=None,ao=None,web=1024,bn=6,flipg=False):
    n=np.zeros(c.shape[:2]+(4,),np.uint8); n[...,:2]=nor[...,:2]; 
    if flipg: n[...,1]=255-n[...,1]
    n[...,2]=np.clip(rough*255,0,255); n[...,3]=255 if height is None else np.clip(height*255,0,255)
    if ao is not None: c=(srgb(lin(c)*(.35+.65*ao[...,None]))*255).astype(np.uint8)
    a=pack(name+'_c',np.flipud(c),True,6,60,web); b=pack(name+'_n',np.flipud(n),False,bn,60,web,alpha=height is not None); print(name,c.shape[1],(a+b)//1024,'K',flush=True)
def norm01(h,lo=2,hi=98): a,b=np.percentile(h,[lo,hi]); return np.clip((h-a)/(b-a),0,1)
def nrm(h,k): dx=(np.roll(h,-1,1)-np.roll(h,1,1))*k; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*k; l=1/np.sqrt(dx*dx+dy*dy+1); return np.dstack([(-dx*l*.5+.5)*255,(dy*l*.5+.5)*255]).astype(np.uint8) # GL: y up
def ncomb(a,b,k=1.):
    x=(a[...,:2].astype(np.float32)/127.5-1)+(b[...,:2].astype(np.float32)/127.5-1)*k; l=np.sqrt((x**2).sum(2,keepdims=True)); x=np.where(l>.97,x/l*.97,x); return ((x*.5+.5)*255).astype(np.uint8)
W=set(sys.argv[1:]); do=lambda n: not W or n in W
S=2048
if do('sampietrini'):
    c=even(L('PavingStones070','c',S),.6); g=lin(c); green=np.clip((g[...,1]-np.maximum(g[...,0],g[...,2]))*9,0,1)[...,None]; c=(c*(1-green*.8)+c.mean(2,keepdims=True)*green*.55).astype(np.uint8)
    h=norm01(cv2.resize(L('PavingStones070','h',1024,0),(S,S),interpolation=cv2.INTER_CUBIC)); go('sampietrini',grade(c,.115,.55,1.12,(1.02,1.0,.985)),L('PavingStones070','n',S),L('PavingStones070','r',S,0)*.85,h,L('PavingStones070','a',S,0),bn=5)
if do('cobble'):
    c=even(L('cobblestone_floor_08','c',S),.6); h=norm01(L('cobblestone_floor_08','h',S,0)); go('cobble',grade(c,.15,.6,1.1,(1.03,1.,.95)),L('cobblestone_floor_08','n',S),L('cobblestone_floor_08','r',S,0),h,.4+.6*h**.5,bn=6)
if do('serena') or do('istria'):
    # worn paving slabs: rows of uneven stones, each cut from another part of the photographed surface
    src=even(L('plastered_wall','c',S),.8); sn=L('plastered_wall','n',S); fine=rd(F('Asphalt026C','h'),(1024,1024),True).astype(np.float32); fine=np.tile(fine/fine.mean(),(2,2)); fnm=nrm(cv2.GaussianBlur(fine,(0,0),1.),6.)
    def slabs(rows,cols,seed,mean,sat,hue,chis,var):
        rng=np.random.default_rng(seed); c=np.zeros((S,S,3),np.float32); n=np.zeros((S,S,2),np.uint8); E=np.zeros((S,S),np.float32); hs=rng.uniform(.82,1.18,rows); ys=np.round(np.r_[0,np.cumsum(hs/hs.sum())]*S).astype(int); yy,xx=np.mgrid[0:S,0:S].astype(np.float32); ch=np.zeros((S,S),np.float32); hh=np.zeros((S,S),np.float32)
        for j in range(rows):
            w=rng.uniform(.62,1.45,cols); xs=np.round((np.r_[0,np.cumsum(w/w.sum())])*S+rng.integers(0,S)).astype(int); y0,y1=ys[j],ys[j+1]
            for i in range(cols):
                X=np.arange(xs[i],xs[i+1])%S; oy,ox=rng.integers(0,S,2); Y=(np.arange(y0,y1)+oy)%S; Q=(np.arange(len(X))+ox)%S; t=np.exp(rng.normal(0,var)); hu=1+rng.normal(0,.03,3); c[y0:y1,X]=lin(src[Y][:,Q])*t*hu; n[y0:y1,X]=sn[Y][:,Q][...,:2]; r=min(18,(y1-y0)//5); jx=np.minimum(np.arange(len(X)),len(X)-1-np.arange(len(X)))[None]*1.; jy=np.minimum(np.arange(y1-y0),y1-y0-1-np.arange(y1-y0))[:,None]*1.; e=np.minimum(jx,jy); k=np.maximum(r-jx,0)**2+np.maximum(r-jy,0)**2; e=np.where((jx<r)&(jy<r),r-np.sqrt(k),e); E[y0:y1,X]=e; an=rng.uniform(.6,.95); ch[y0:y1,X]=np.sin((xx[y0:y1,:len(X)]*np.cos(an)+yy[y0:y1,:len(X)]*np.sin(an))*.55+rng.random()*6); hh[y0:y1,X]=rng.uniform(-.12,.12)
        wob=cv2.GaussianBlur(rng.random((S,S)).astype(np.float32),(0,0),9); wob=(wob-wob.mean())/wob.std()*2.2; E=E+wob; j=np.clip((E-3)/5,0,1); dish=np.clip(E/60,0,1)**.5; gr=np.clip(.72+.28*fine,.4,1.4)
        alb=c*gr[...,None]*(1+chis*.10*ch[...,None])*(.80+.20*dish[...,None]); alb=alb*j[...,None]+np.array([.045,.042,.036])*(1-j[...,None])*(alb.mean()/.12); H_=cv2.GaussianBlur((dish*.55+j*.45+hh*j).astype(np.float32),(0,0),1.6)+ch*chis*.012*j
        return grade((srgb(np.clip(alb,0,1))*255).astype(np.uint8),mean,sat,1.05,hue),ncomb(ncomb(nrm(H_,9.),n,.5),fnm,.8),np.clip(.66+.18*(1-dish)+.12*(1-j),0,1),np.clip(.25+.6*j+.15*dish+hh*j*.6,0,1)
    if do('serena'): c,n,r,h=slabs(9,5,5,.20,.40,(1.03,1.,.95),1.,.13); go('serena',c,n,r,h)
    if do('istria'): c,n,r,h=slabs(9,5,9,.23,.22,(1.0,1.,.99),.45,.10); go('istria',c,n,r,h)
if do('asphalt'): c=even(cv2.resize(L('Asphalt026C','c',1024),(1024,1024))); go('asphalt',grade(c,.055,.3,.7),L('Asphalt026C','n',1024),L('Asphalt026C','r',1024,0),norm01(L('Asphalt026C','h',1024,0)),None)
if do('coppi'):
    c=even(L('clay_roof_tiles_02','c',S),.5); go('coppi',grade(c,.20,.62,1.05,(1.02,1.,1.)),L('clay_roof_tiles_02','n',S),np.clip(L('clay_roof_tiles_02','r',S,1),.55,1),None,cv2.resize(L('clay_roof_tiles_02','a',1024,0),(S,S)))
if do('brick'): c=even(L('medieval_red_brick','c',S),.5); go('brick',grade(c,.17,.80,1.1,(1.02,1,1.02)),L('medieval_red_brick','n',S),L('medieval_red_brick','r',S,1),norm01(cv2.resize(L('medieval_red_brick','h',1024,0),(S,S))),L('medieval_red_brick','r',S,0))
if do('romanbrick'): c=even(L('medieval_red_brick','c',S),.6); go('romanbrick',grade(c[:, ::-1],.19,.55,1.05,(1.06,1,.86)),np.dstack([255-L('medieval_red_brick','n',S)[:, ::-1,0],L('medieval_red_brick','n',S)[:, ::-1,1]]),L('medieval_red_brick','r',S,1)[:, ::-1],None,L('medieval_red_brick','r',S,0)[:, ::-1])
if do('stucco'): # neutral: multiplies the house colour
    c=even(L('painted_plaster_wall','c',S),.35); e=L('plastered_wall','c',S); d=lin(e).mean(2,keepdims=True); d/=d.mean(); a=lin(grade(c,.62,.35,1.5))*(.6+.4*d); go('stucco',(srgb(np.clip(a/a.mean()*.60,0,.95))*255).astype(np.uint8),ncomb(L('painted_plaster_wall','n',S),L('plastered_wall','n',S),.8),np.clip(L('painted_plaster_wall','r',S,1)*.6+.42,0,1),None,None)
if do('damaged'): # c.a unused; height channel = plaster mask (1 plaster, 0 bare brick)
    s=1024; c=L('damaged_plaster','c',s); l=lin(c); red=(l[...,0]/(l.sum(2)+1e-4)); m=np.clip((red-.41)/.05,0,1); m=1-cv2.GaussianBlur(cv2.morphologyEx(m.astype(np.float32),cv2.MORPH_CLOSE,np.ones((9,9))),(0,0),1.2); go('damaged',grade(c,.30,.85,1.0),L('damaged_plaster','n',s),np.clip(L('damaged_plaster','r',s,0),.5,1),m)
if do('travertine') or do('marble'):
    t=L('Travertine009','c',S); tn=L('Travertine009','n',S); th=L('Travertine009','h',S,0); rng=np.random.default_rng(4)
    def blocks(rows,cols,seed,jw):
        rng=np.random.default_rng(seed); c=np.zeros_like(t); n=np.zeros_like(tn); H=np.zeros((S,S),np.float32); E=np.zeros((S,S),np.float32); tone=np.zeros((S,S),np.float32); rh=S//rows; yy=np.arange(rh)[:,None]
        for j in range(rows):
            cw=S//cols; off=(j%2)*cw//2
            for i in range(cols+1):
                x0=i*cw-off; xs=np.arange(x0,x0+cw)%S; oy,ox=rng.integers(0,S,2); ys=(np.arange(rh)+oy)%S; fl=rng.random()<.5; sx=(np.arange(cw)+ox)%S; sx=sx[::-1] if fl else sx; blk=t[ys][:,sx]; bn=tn[ys][:,sx].copy(); 
                if fl: bn[...,0]=255-bn[...,0]
                r=slice(j*rh,(j+1)*rh); c[r,xs]=blk if False else blk; n[r,xs]=bn; H[r,xs]=th[ys][:,sx]; tone[r,xs]=rng.normal(0,1); d=np.minimum(np.minimum(yy,rh-1-yy),np.minimum(np.arange(cw),cw-1-np.arange(cw))[None]); E[r,xs]=d
        for a in(c,n):
            a[rows*rh:]=a[rows*rh-1:rows*rh]
        return c,n,np.clip(E/jw,0,1),tone,H
    if do('travertine'):
        c,n,e,tone,H=blocks(6,3,1,7); l=lin(c)*np.exp(.07*tone[...,None])*(.45+.55*e[...,None]**.6); pit=np.clip((.42-norm01(H))*3,0,1)[...,None]; l*=1-.45*pit; go('travertine',grade((srgb(l)*255).astype(np.uint8),.46,.55,1.15,(1.02,1.,.95)),ncomb(np.dstack([n[...,0],255-n[...,1]]),nrm(cv2.GaussianBlur(e.astype(np.float32),(0,0),2),5.),1.),.55+.3*pit[...,0]+.1*(1-e))
    if do('marble'):
        c,n,e,tone,H=blocks(4,2,7,4); l=lin(c)*np.exp(.03*tone[...,None])*(.7+.3*e[...,None]); go('marble',grade((srgb(l)*255).astype(np.uint8),.66,.18,.7,(1.0,1.,.985)),nrm(cv2.GaussianBlur(e.astype(np.float32),(0,0),1.5),2.),.34+.15*(1-e))
if do('blocks'): c=even(L('large_sandstone_blocks','c',S),.3); go('blocks',grade(c,.24,.6,.85,(1.06,1.,.9)),L('large_sandstone_blocks','n',S),L('large_sandstone_blocks','r',S,1))
if do('rubble'): c=even(L('rough_block_wall','c',S),.4); go('rubble',grade(c,.27,.7,.95,(1.03,1.,.94)),L('rough_block_wall','n',S),L('rough_block_wall','r',S,1),None,.35+.65*norm01(L('rough_block_wall','h',S,0))**.6)
if do('grass'): c=even(L('leafy_grass','c',1024),.6); go('grass',grade(c,.085,.95,1.1,(.92,1.05,.85)),L('leafy_grass','n',1024),L('leafy_grass','r',1024,0))
if do('gravel'): c=even(L('cobblestone_floor_08','c',S),.8); g=rd(OLD+'gravel_c.webp',(1024,1024)); go('gravel',grade(np.flipud(g),.26,.7,1.2,(1.05,1,.9)),L('Asphalt026C','n',1024),np.full((1024,1024),.92,np.float32))
if do('bark'): c=even(L('bark_brown_02','c',1024),.7); go('bark',grade(c,.10,.5,1.1),L('bark_brown_02','n',1024),np.full((1024,1024),.92,np.float32))
