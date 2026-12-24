"""Builds one city's binary from open map data. usage: city.py rome|florence|venice"""
import sys,json,math,random,subprocess,struct,os,numpy as np
from collections import defaultdict
from shapely.geometry import Polygon,MultiPolygon,LineString,MultiLineString,Point,box
from shapely.ops import unary_union,linemerge,polygonize
from shapely.strtree import STRtree
from shapely import prepare,segmentize
from scipy.interpolate import LinearNDInterpolator,NearestNDInterpolator
from scipy.ndimage import gaussian_filter
import mapbox_earcut as earcut
import load
from load import polys,fix
C=sys.argv[1]; random.seed(7); rng=np.random.default_rng(7)
OUT='/home/claude/work/out/'; os.makedirs(OUT,exist_ok=True)
def log(*a): print(*a,flush=True)
S={}   # city state
CELL=20
# ------------------------------------------------------------------ sources
if C=='rome':
    LAT0,LON0=41.8960,12.4823; MX=111320*math.cos(math.radians(LAT0)); MY=111320.
    ll=lambda la,lo:((lo-LON0)*MX,-(la-LAT0)*MY)
    BB=(-3140,-2600,2600,2600); d=load.rome(); BASE=0.
    ele=[(41.8960,12.4823,20),(41.8952,12.4826,21),(41.8934,12.4828,37),(41.8940,12.4836,42),(41.8926,12.4850,15),(41.8932,12.4838,24),(41.8935,12.4872,21),(41.8902,12.4922,21),(41.8912,12.4905,22),(41.8925,12.4882,24),(41.8890,12.4872,48),(41.8880,12.4862,46),(41.8897,12.4888,42),(41.8893,12.4838,17),(41.8861,12.4851,15),(41.8872,12.4835,15),(41.8845,12.4888,18),(41.8840,12.4798,43),(41.8850,12.4808,38),(41.8815,12.4825,42),(41.8785,12.4848,38),(41.8800,12.4868,20),(41.8765,12.4810,17),(41.8785,12.4755,16),(41.8860,12.4948,44),(41.8845,12.4975,48),(41.8862,12.4905,21),(41.8790,12.4925,22),(41.8860,12.5055,46),(41.8858,12.5095,40),(41.8925,12.4968,47),(41.8915,12.4950,42),(41.8938,12.4930,44),(41.8940,12.4896,27),(41.8950,12.4912,28),(41.8976,12.4985,55),(41.9010,12.5018,58),(41.9028,12.4962,57),(41.8995,12.4872,48),(41.9017,12.4907,57),(41.8995,12.4935,50),(41.8985,12.4900,38),(41.8957,12.4858,27),(41.8962,12.4872,37),(41.9009,12.4833,19),(41.9030,12.4860,25),(41.9038,12.4885,32),(41.9085,12.4895,58),(41.9057,12.4823,21),(41.9061,12.4838,44),(41.9068,12.4810,21),(41.9080,12.4832,50),(41.9111,12.4783,46),(41.9107,12.4763,17),(41.9108,12.4771,19),(41.9130,12.4850,55),(41.9142,12.4921,62),(41.9175,12.4860,44),(41.9150,12.4740,17),(41.9183,12.4775,25),(41.9190,12.4905,50),(41.9092,12.5005,58),(41.9060,12.5110,50),(41.8975,12.5120,48),(41.8915,12.5140,43),(41.8945,12.5040,50),(41.8900,12.5060,45),(41.9030,12.4795,17),(41.8986,12.4768,14),(41.8992,12.4731,15),(41.8955,12.4722,15),(41.8957,12.4768,15),(41.8920,12.4798,15),(41.8885,12.4815,13),(41.8910,12.4812,14),(41.9100,12.4720,17),(41.9060,12.4745,17),(41.9022,12.4705,17),(41.9015,12.4650,17),(41.8970,12.4640,17),(41.8930,12.4690,16),(41.8900,12.4760,16),(41.8905,12.4778,16),(41.8830,12.4770,16),(41.8760,12.4720,16),(41.9080,12.4620,18),(41.9100,12.4560,20),(41.9150,12.4600,18),(41.9022,12.4585,19),(41.902216,12.456727,20.0),(41.902216,12.457995,19.8),(41.901543,12.457632,20),(41.901390,12.456727,20),(41.901543,12.455822,20.3),(41.901947,12.455424,21),(41.902486,12.455424,21),(41.902890,12.455822,20.3),(41.903043,12.456727,20),(41.902890,12.457632,20),(41.901857,12.458417,19.6),(41.902576,12.458417,19.6),(41.902216,12.455098,22.2),(41.901812,12.454917,23),(41.902621,12.454917,23),(41.9022,12.4538,27),(41.9035,12.4500,58),(41.9065,12.4535,33),(41.9000,12.4545,30),(41.9028,12.4475,76),(41.9040,12.4490,66),(41.9050,12.4500,56),(41.9016,12.4461,73),(41.9022,12.4505,46),(41.9055,12.4515,46),(41.9005,12.4505,42),(41.9008,12.4470,58),(41.9040,12.4465,66),(41.9062,12.4490,44),(41.8990,12.4480,46),(41.9030,12.4440,62),(41.9074,12.4550,24),(41.8918,12.4611,82),(41.8950,12.4612,74),(41.8980,12.4615,50),(41.8995,12.4625,24),(41.8887,12.4640,70),(41.8886,12.4665,58),(41.8893,12.4695,17),(41.8865,12.4730,15),(41.8880,12.4520,75),(41.8830,12.4580,68),(41.8800,12.4650,38),(41.8780,12.4560,60),(41.8740,12.4640,30),(41.8830,12.4690,17),(41.8740,12.5020,40),(41.8760,12.4960,30),(41.8800,12.5030,45),(41.8830,12.5140,45),(41.9180,12.5050,55),(41.9185,12.4980,58),(41.9180,12.4520,25),(41.9190,12.4690,17),(41.8980,12.4560,32)]
    WL=6.; YREF=0.
elif C=='florence':
    import flor; LAT0,LON0=flor.LAT0,flor.LON0; ll=lambda la,lo:flor.xy(lo,la)
    BB=(-1500,-1300,1700,1660); WL=42.5
    ele=[(43.7731,11.2560,50),(43.7693,11.2562,50),(43.7746,11.2492,48),(43.7765,11.2480,49),(43.7685,11.2628,48),(43.7652,11.2500,56),(43.7665,11.2490,51),(43.7672,11.2520,51),(43.7640,11.2488,70),(43.7625,11.2475,78),(43.7630,11.2535,100),(43.7640,11.2525,92),(43.7655,11.2548,74),(43.7665,11.2545,58),(43.7672,11.2535,51),(43.7662,11.2600,51),(43.7655,11.2620,51),(43.7650,11.2640,55),(43.7629,11.2650,104),(43.7636,11.2665,92),(43.7594,11.2650,132),(43.7590,11.2590,110),(43.7615,11.2630,108),(43.7605,11.2420,60),(43.7580,11.2480,95),(43.7640,11.2430,52),(43.7680,11.2430,48),(43.7635,11.2740,52),(43.7650,11.2700,51),(43.7590,11.2750,80),(43.7612,11.2700,70),(43.7850,11.2560,55),(43.7850,11.2700,55),(43.7850,11.2380,50),(43.7720,11.2750,49),(43.7720,11.2360,46),(43.7800,11.2800,53),(43.7560,11.2600,100),(43.7560,11.2420,75),(43.7645,11.2580,60),(43.7630,11.2570,85),(43.7600,11.2350,62),(43.7700,11.2350,46)]
else:
    from pyproj import Transformer
    _P=Transformer.from_crs('EPSG:4326','EPSG:32633',always_xy=True)
    def ll(la,lo):
        e,n=_P.transform(lo,la); return (e-291839.403,-(n-5034609.585))
    BB=(-2350,-1750,2450,1500); WL=-1.0; ele=None; d=load.venice()
bb=box(*BB)
# ------------------------------------------------------------------ terrain
gx=int((BB[2]-BB[0])/CELL)+1; gz=int((BB[3]-BB[1])/CELL)+1
if ele:
    P=np.array([ll(a,b) for a,b,_ in ele]); E=np.array([e for *_,e in ele],float)
    X,Z=np.meshgrid(BB[0]+np.arange(gx)*CELL,BB[1]+np.arange(gz)*CELL)
    T=LinearNDInterpolator(P,E)(X,Z); N=NearestNDInterpolator(P,E)(X,Z); T=np.where(np.isnan(T),N,T)
    T=.55*gaussian_filter(T,1.4)+.45*gaussian_filter(T,3.2)
else: T=np.zeros((gz,gx))
def hgt(x,z):
    x=np.asarray(x,float);z=np.asarray(z,float)
    u=np.clip((x-BB[0])/CELL,0,gx-1.001);v=np.clip((z-BB[1])/CELL,0,gz-1.001); i=u.astype(int);j=v.astype(int);u=u-i;v=v-j
    a,b,c,e=T[j,i],T[j,i+1],T[j+1,i],T[j+1,i+1]
    return np.where(u+v<=1,a+(b-a)*u+(c-a)*v,e+(c-e)*(1-u)+(b-e)*(1-v))
# ------------------------------------------------------------------ per-city sets: B[{p,h,b,k}], W, G, car, walk
B=[];bridges=[];names=[];green=[];plaza=[]
def rect_axis(p):
    o=p.minimum_rotated_rectangle; c=np.array(o.exterior.coords)[:4]; a,b=c[1]-c[0],c[2]-c[1]
    if np.hypot(*a)<np.hypot(*b): a,b=b,a
    return (o.centroid.x,o.centroid.y),a/np.hypot(*a),np.hypot(*a),np.hypot(*b)
def add_bridge(p,ax,L,W,rise,typ,name='',y0=None,y1=None):
    cx,cz=p; ax=np.array(ax)
    e0=(cx-ax[0]*L/2,cz-ax[1]*L/2); e1=(cx+ax[0]*L/2,cz+ax[1]*L/2)
    bridges.append(dict(x=round(float(cx),2),z=round(float(cz),2),dx=round(float(ax[0]),5),dz=round(float(ax[1]),5),L=round(float(L),2),W=round(float(W),2),rise=round(rise,2),t=typ,n=name,y0=round(float(hgt(*e0)) if y0 is None else y0,2),y1=round(float(hgt(*e1)) if y1 is None else y1,2)))
if C=='rome':
    tib=unary_union([p for p in d['W'] if p.area>6000]).intersection(bb.buffer(60))
    ponds=[p for p in d['W'] if 25<p.area<=6000]
    tib=unary_union([p for p in polys(tib) if p.area>40000])
    isl=box(-460,440,-230,700)  # Tiber island stays land: footprint hull of its buildings
    ib=[b[0] for b in d['B'] if b[0].centroid.within(tib.buffer(5)) and b[0].centroid.within(isl)]
    if ib: tib=tib.difference(unary_union(ib).buffer(26).buffer(-14))
    W=tib.simplify(.4)
    ctr=Point(-250,-250); forum=Polygon([ll(*q) for q in [(41.8935,12.4838),(41.8938,12.4866),(41.8915,12.4900),(41.8905,12.4908),(41.8870,12.4895),(41.8865,12.4860),(41.8890,12.4846),(41.8918,12.4846)]])
    carac=Point(*ll(41.8790,12.4925)).buffer(190)
    for p,h,c,_ in d['B']:
        ce=p.representative_point()
        if not ce.within(bb) or p.area<14: continue
        if W.contains(ce) or ce.distance(Point(728,571))<18: continue
        k=1 if c==1 else 0; dist=ce.distance(ctr); a=p.area; r=random.random(); borgo=-2560<ce.x<-1250 and -1330<ce.y<-380
        if c==2: pass
        elif forum.contains(ce) or carac.contains(ce):
            k=3; h=h or (2+r*5 if a<200 else 4+r*6)
        elif not h:
            if c: h=13+min(12,a**.5*.22)
            elif a<45: h=3.6+r*3
            elif a<130: h=(9 if dist<1500 else 6)+r*7
            elif dist<1500: h=15+r*7
            else: h=16+r*9
        if h>60: h=22
        if borgo and not c and h and a>1500 and ce.x<-2050: h=max(h,21)
        if c==2: k=3
        if k==0 and dist>1750 and a>140 and not borgo: k=2 if r<.55 else 0
        B.append(dict(p=p,h=h,b=0,k=k))
    green=[p for p in d['G'] if p.area>60]+[]
    CAR=[(w,LineString(q)) for w,k,q in d['roads'] if k and len(q)>1]
    green+=polys(forum.buffer(-4))
    WALK=[(w,LineString(q)) for w,k,q in d['roads'] if not k and len(q)>1]
    TRAM=[LineString(q) for q in d['trams'] if len(q)>1]
    # river crossings -> flat bridges: every road that enters and leaves the water
    cs=[]
    for w,l in [x for x in CAR]+[x for x in WALK if x[0]>=2]:
        if not l.intersects(W): continue
        cs.append((w,l))
    lm_=linemerge([l for w,l in cs]); segs=[]
    for l in getattr(lm_,'geoms',[lm_]):
        for q in getattr(l.intersection(W.buffer(.5)),'geoms',[l.intersection(W.buffer(.5))]):
            if q.geom_type!='LineString' or q.length<22 or q.length>220: continue
            a_,b_=np.array(q.coords[0]),np.array(q.coords[-1]); L=np.hypot(*(b_-a_))
            if L<.8*q.length or W.contains(Point(a_).buffer(3)) or W.contains(Point(b_).buffer(3)): continue
            ww=max(w for w,k in cs if k.distance(q.interpolate(.5,normalized=True))<1.5) if any(k.distance(q.interpolate(.5,normalized=True))<1.5 for w,k in cs) else 5
            segs.append(((a_+b_)/2,(b_-a_)/L,L,ww))
    cand=[]
    for c,ax,L,w in sorted(segs,key=lambda t:-t[3]):
        for g in cand:
            if math.dist(g[0],c)<30 and abs(g[1]@ax)>.9:
                n=np.array([-g[1][1],g[1][0]]); o=(c-g[0])@n; g[3]=min(g[3],o-w/2-2); g[4]=max(g[4],o+w/2+2); break
        else: cand.append([c,ax,L,-w/2-2.2,w/2+2.2])
    cand=[(c+np.array([-ax[1],ax[0]])*(lo+hi)/2,ax,L+8,min(30,hi-lo),None) for c,ax,L,lo,hi in cand]
    BN=[('Ponte Sant’Angelo',41.90180,12.46645),('Ponte Vittorio Emanuele II',41.90085,12.46420),('Ponte Umberto I',41.90210,12.47075),('Ponte Cavour',41.90485,12.47435),('Ponte Regina Margherita',41.90990,12.47275),('Ponte Principe Amedeo',41.90030,12.46290),('Ponte Mazzini',41.89600,12.46650),('Ponte Sisto',41.89240,12.47080),('Ponte Garibaldi',41.89100,12.47570),('Ponte Cestio',41.89030,12.47660),('Ponte Fabricio',41.89110,12.47860),('Ponte Palatino',41.88870,12.47930),('Ponte Sublicio',41.88320,12.47560),('Ponte Testaccio',41.87870,12.47010),('Ponte Matteotti',41.91390,12.47030),('Ponte Nenni',41.91160,12.47180)]
    for c,ax,L,w,p in cand:
        nm=min(BN,key=lambda n:math.dist(ll(n[1],n[2]),c)); dd=math.dist(ll(nm[1],nm[2]),c); add_bridge(c,ax,L,w,.6,2,nm[0] if dd<130 else '')
    add_bridge((-403,655),(.5,-.866),66,9,.8,2,'Ponte Cestio')
elif C=='venice':
    region=bb
    wat=[p.intersection(region) for p in d['water'] if p.intersects(region) and p.area>8]
    WU=unary_union([q for p in wat for q in polys(p)]); BU=[b for b in d['B'] if b[0].intersects(region) and b[0].area>7]
    brs=[(g,i) for g,i in d['bridges'] if g.intersects(region)]
    bu=unary_union([b[0].buffer(.05) for b in BU])
    lands=[]
    for p in d['land']:
        if not p.intersects(region): continue
        q=p.intersection(region); cov=bu.intersection(q).area/max(q.area,1)
        if (q.area<60000 and q.distance(bu)<25) or cov>.10: lands.append(q)
    core=unary_union([bu.buffer(26).buffer(-21.5)]+[l.buffer(.5) for l in lands]).buffer(6).buffer(-6)
    core=unary_union([core,box(*ll(45.4325,12.3388),*ll(45.4325,12.3388)).buffer(1)])
    riva=LineString([ll(*q) for q in [(45.43318,12.33965),(45.43352,12.34130),(45.43388,12.34400),(45.43382,12.34650),(45.43345,12.34860),(45.43262,12.35060),(45.43150,12.35310),(45.42995,12.35570),(45.42915,12.35690)]]).buffer(10)
    core=unary_union([core,riva])
    core=unary_union([core,unary_union([core,WU]).buffer(15).buffer(-15).difference(WU).intersection(core.buffer(32))])
    holes=[Polygon(h) for p in polys(core) for h in p.interiors]
    core=unary_union([core]+[h for h in holes if WU.intersection(h).area<.25*h.area])
    land=core.difference(WU.buffer(-.05)); land=unary_union([p for p in polys(land) if p.area>150]).simplify(.3)
    land=unary_union([Polygon(p.exterior,[h for h in p.interiors if Polygon(h).area>25]) for p in polys(land)])
    W=region.buffer(200).difference(land)
    names_w=json.load(open(load.R+'maximosovsky/venice-by-building/web/data/names.json'))
    chg={q['gid'] for q in json.load(open(load.R+'maximosovsky/venice-by-building/web/data/church-buildings.json'))['buildings']}
    for p,h,_,b,gid,yr in BU:
        if b>3 and not (h>27 and p.area<170): continue
        ce=p.representative_point()
        if not ce.within(region): continue
        if b<.5 and not land.buffer(1.5).contains(ce): continue
        if b<.5 and h<2.3: h=2.6
        B.append(dict(p=p,h=h,b=b if b>.5 else 0,k=4 if h>27 and p.area<170 and p.area>9 else 1 if gid in chg and p.area>60 else 0,gid=gid))
    green=[p for p in lands if 60000>p.area>5200 and bu.intersection(p).area/p.area<.22 and p.distance(Point(-20,0))>120]
    CAR=[];WALK=[];TRAM=[]
    LB=[l for l in d['labels']]
    bl=[(l['name'],q[0],q[1]) for l in LB for q in l['pts'] if l['name'].lower().startswith('ponte')]
    for g,i in brs:
        c=g.centroid
        if g.area>9000 or not c.within(region): continue
        # crossing direction: from one bank to the other
        t=[q for q in polys(g.buffer(1.2).intersection(land)) if q.area>.4]
        cc,ax,L,Wd=rect_axis(g)
        if len(t)>=2:
            t.sort(key=lambda q:-q.area); v=np.array([t[1].centroid.x-t[0].centroid.x,t[1].centroid.y-t[0].centroid.y]); n=np.hypot(*v)
            if n>1.5:
                v/=n; e=np.array([-ax[1],ax[0]])
                if abs(v@e)>abs(v@ax): ax=e; L,Wd=Wd,L
        W_=g.area/L if g.area/(L*Wd)<.8 else Wd
        nm=min(bl,key=lambda n:math.dist(n[1:],(c.x,c.y))) if bl else None
        nm=nm[0] if nm and math.dist(nm[1:],(c.x,c.y))<14 else ''
        L=L+2.4; rise=float(np.clip(.55+.115*L,1.1,3.0)); typ=1
        if g.area>380 and L>40: rise=min(6.5,L*.085)
        if L>130: rise=.4; typ=2
        add_bridge((c.x if len(t)<2 else cc[0],c.y if len(t)<2 else cc[1]),ax,L,max(1.7,W_),rise,typ,nm)
    add_bridge((-201.7,-457.4),(.7501,.6613),53,22.9,6.4,1,'Ponte di Rialto')
    names=[(l['name'],1 if l['water'] else 0,round(q[0],1),round(q[1],1),round(q[2],1),round(q[3],1)) for l in LB for q in l['pts'] if BB[0]<q[0]<BB[2] and BB[1]<q[1]<BB[3]]
else:
    ST,ARNO,_=flor.load((BB[0]-60,BB[1]-60,BB[2]+60,BB[3]+60))
    def wid(n):
        n=n.lower()
        for k,w in (('viale',19),('lungarno',11),('vicolo',3.2),('chiasso',2.8),('volta',3),('costa',5),('corte',4),('borgo',7.5),('corso',7.5),('piazzetta',7),('piazza',9),('piazzale',12),('ponte',12),('via de\' tornabuoni',12),('via dei calzaiuoli',11),('via de\' calzaiuoli',11),('via cavour',11),('via martelli',11),('via roma',11),('via calimala',10),('via por santa maria',11),('via de\' cerretani',12)):
            if n.startswith(k): return w
        return 7.2
    LN=[(n,o,LineString(q),wid(n)) for n,o,q in ST]
    river=unary_union([LineString(q) for q in ARNO if len(q)>1]); 
    pts=sorted([c for l in getattr(river,'geoms',[river]) for c in l.coords]); cl=LineString([p for i,p in enumerate(pts) if i%3==0 and BB[0]-200<p[0]<BB[2]+200])
    lung=unary_union([l.buffer(w/2+1.2) for n,o,l,w in LN if not n.lower().startswith('ponte') and l.distance(cl)>14])
    W=cl.buffer(56).difference(lung); W=max(polys(W.buffer(-6).buffer(6)),key=lambda p:p.area).intersection(bb.buffer(60)).simplify(.5)
    names=[]
    for n,o,l,w in LN:
        if n.lower().startswith('ponte') and l.intersects(cl):
            a,b=np.array(l.coords[0]),np.array(l.coords[-1]); seg=l.intersection(W.buffer(3)); 
            if seg.is_empty or seg.length<40: continue
            seg=max(getattr(seg,'geoms',[seg]),key=lambda s:s.length); a,b=np.array(seg.coords[0]),np.array(seg.coords[-1]); v=b-a; L=np.hypot(*v); c=(a+b)/2
            if any(math.dist(c,(q['x'],q['z']))<30 for q in bridges): continue
            add_bridge(c,v/L,L+7,{'Ponte Vecchio':17,'Ponte Santa Trinita':17}.get(n,18),1.3,3 if n=='Ponte Vecchio' else 2,n)
        else: names.append((n,0)+tuple(round(v,1) for v in (l.interpolate(.5,True).x,l.interpolate(.5,True).y))+(0,round(l.length,1)))
    log([ (b['n'],b['L']) for b in bridges])
    street=unary_union([l.buffer(w/2,cap_style='flat',join_style='mitre') for n,o,l,w in LN if not n.lower().startswith('ponte')]).buffer(.4).buffer(-.4)
    pz=unary_union([l.buffer(w/2+1.5) for n,o,l,w in LN if n.lower().startswith(('piazza','largo','piazzale'))])
    clear=[]  # special zones: (polygon, what)
    Z=lambda *q:Polygon([ll(*c) for c in q])
    duomo=Polygon([(-48,-41),(0,-41),(43,-40),(68,-60),(87,-60),(98,-53),(135,-2),(150,59),(108,54),(65,53),(24,50),(-16,48),(-46,33)]); signoria=Point(*ll(43.7696,11.2556)).buffer(48)
    hill=Z((43.7668,11.2535),(43.7655,11.2560),(43.7650,11.2600),(43.7647,11.2640),(43.7643,11.2690),(43.7625,11.2720),(43.7590,11.2760),(43.7550,11.2790),(43.7540,11.2400),(43.7605,11.2425),(43.7632,11.2470),(43.7655,11.2508))
    fort=Z((43.7822,11.2455),(43.7818,11.2515),(43.7795,11.2520),(43.7785,11.2470),(43.7800,11.2445))
    rail=Z((43.7830,11.2440),(43.7768,11.2470),(43.7764,11.2492),(43.7790,11.2480),(43.7850,11.2450))
    faces=polys(bb.difference(unary_union([street,W.buffer(5)])))
    NB=0
    def plots(block,depth):
        inner=block.buffer(-depth,join_style='mitre'); ring=block.difference(inner) if not inner.is_empty else block
        cuts=[]
        for r in [block.exterior]:
            L=r.length; s=random.uniform(0,8)
            while s<L-5:
                a=r.interpolate(s); b=r.interpolate(min(L,s+.5)); vx,vz=b.x-a.x,b.y-a.y; n=math.hypot(vx,vz) or 1; vx/=n;vz/=n
                sg=1 if Polygon(r).contains(Point(a.x-vz*.3,a.y+vx*.3)) else -1
                nx,nz=-vz*sg,vx*sg
                cuts.append(LineString([(a.x-nx*.6,a.y-nz*.6),(a.x+nx*(depth+6),a.y+nz*(depth+6))]))
                s+=random.choice([9,11,13,15,18,24])*random.uniform(.85,1.15)
        out=[]
        for rg in polys(ring):
            lines=unary_union([rg.boundary]+[c for c in cuts])
            for q in polygonize(lines):
                if rg.contains(q.representative_point()): out.append(q)
        return out,inner
    for f in faces:
        f=max(polys(f.buffer(-.3).buffer(.3)) or [f],key=lambda p:p.area)
        if f.area<40: continue
        ce=f.representative_point(); share=f.exterior.intersection(pz).length/f.exterior.length
        if duomo.contains(ce) or signoria.contains(ce): plaza.append(f); continue
        if share>.55 and f.area<30000 and not (0<ce.x<152 and 56<ce.y<130) and not (-6<ce.x<95 and 452<ce.y<650): plaza.append(f); continue
        if hill.contains(ce) and (f.area>9000):
            green.append(f)
            for _ in range(int(f.area/9000)):
                x0,z0,x1,z1=f.bounds; q=Point(random.uniform(x0,x1),random.uniform(z0,z1))
                if f.buffer(-18).contains(q):
                    a=random.uniform(0,math.pi); w_,h_=random.uniform(9,16),random.uniform(8,12); c,s=math.cos(a),math.sin(a)
                    B.append(dict(p=Polygon([(q.x+c*u-s*v,q.y+s*u+c*v) for u,v in ((-w_/2,-h_/2),(w_/2,-h_/2),(w_/2,h_/2),(-w_/2,h_/2))]),h=random.uniform(6,10),b=0,k=0))
            continue
        if fort.contains(ce) and f.area>20000: green.append(f); continue
        if rail.contains(ce) and f.area>12000: plaza.append(f); continue
        dist=ce.distance(Point(0,150)); block=f.simplify(.4)
        ps,inner=plots(block,13 if dist<900 else 12)
        hb=random.uniform(14,18) if dist<800 else random.uniform(11,16)
        for q in ps:
            q=fix(q.simplify(.25))
            for q in polys(q):
                if q.area<22: continue
                h=hb+random.uniform(-3.2,3.6)
                if q.area<60: h*=.8
                if random.random()<.015 and dist<900: h=random.uniform(24,34)   # surviving tower houses
                B.append(dict(p=q,h=h,b=0,k=0))
        for q in polys(inner):
            if q.area>900: green.append(q.buffer(-1.5))
            if dist<900 and q.area>260:
                q2=q.buffer(-7); 
                for q3 in polys(q2):
                    if q3.area>120 and random.random()<.6: B.append(dict(p=q3.simplify(.8),h=random.uniform(6,12),b=0,k=0))
    CAR=[(max(6,w-3.4 if w>10 else w-2.6),l) for n,o,l,w in LN if w>=7.2 and not (l.distance(Point(0,120))<560 and not n.lower().startswith(('viale','lungarno')))]
    WALK=[(3,l) for n,o,l,w in LN]; TRAM=[]
    log('florence plots',len(B))
    json.dump([[n,o] for n,o in {n:o for n,o,_,_ in LN}.items()],open(OUT+'florence_names.json','w'),ensure_ascii=False)
# ------------------------------------------------------------------ landmarks: what the generic city must leave room for
from places import CLEAR
for spec in CLEAR.get(C,[]):
    mode=spec['m']; shape=Point(*spec['c']).buffer(spec['r']) if 'r' in spec else Polygon(spec['poly'])
    for b in B:
        if b['k']>=9: continue
        rp=b['p'].representative_point()
        if shape.contains(rp) or b['p'].intersection(shape).area>.55*b['p'].area: b['k']=9 if mode=='ghost' else 10
    for s in spec.get('solid',[]): B.append(dict(p=Polygon(s),h=10,b=0,k=9))
    if spec.get('nogreen'): green=[q for g in green for q in polys(g.difference(shape))]
B=[b for b in B if b['k']!=10]
# ------------------------------------------------------------------ clean footprints, heights on terrain
nb=[]
for b in B:
    for p in polys(fix(b['p'].simplify(.32))):
        if p.area<9: continue
        p=Polygon(p.exterior,[h for h in p.interiors if Polygon(h).area>9])
        p=Polygon(p.exterior.coords if p.exterior.is_ccw else p.exterior.coords[::-1],[h.coords if not h.is_ccw else h.coords[::-1] for h in p.interiors])
        c=np.array(p.exterior.coords); y=hgt(c[:,0],c[:,1]); q=dict(b); q.update(p=p,y0=float(y.min()),y1=float(np.median(y))); nb.append(q)
B=nb; log(C,'buildings',len(B)); log([(b['n'],round(b['L']),round(b['W'])) for b in bridges][:24])
tree=STRtree([b['p'] for b in B]); 
def near_line_tree(L): return STRtree(L) if L else None
stl=[l for w,l in CAR+WALK]; stT=near_line_tree(stl)
for i,b in enumerate(B):
    fl=[]; top=b['y1']+b['h']
    for ri,r in enumerate([b['p'].exterior,*b['p'].interiors]):
        c=np.array(r.coords); 
        for a,e in zip(c[:-1],c[1:]):
            v=e-a; L=np.hypot(*v); 
            if L<1e-3: fl.append(0); continue
            n=np.array([v[1],-v[0]])/L; cov=0; tall=1e9
            for t in (.15,.5,.85):
                q=Point(*(a+v*t+n*.45)); hit=[B[j] for j in tree.query(q,predicate='within') if j!=i and B[j]['b']<1]
                if hit: cov+=1; tall=min(tall,max(h['y1']+h['h'] if h['k']<9 else 0 for h in hit))
            f=0
            if cov==3 and b['b']<1: f=2 if tall>=top-.6 else 1
            elif cov==2: f=1
            else:
                m=a+v/2+n*.5
                if ri==0 and L>3:
                    if stT is not None:
                        j=stT.nearest(Point(*m)); 
                        if stl[j].distance(Point(*m))<11: f=4
                    else:
                        q=Point(*(m+n*1.2)); 
                        if not len(tree.query(Point(*(m+n*3.2)),predicate='within')): f=4
            fl.append(f)
    b['f']=fl
log('flags',np.bincount([f for b in B for f in b['f']]))
# ------------------------------------------------------------------ roofs (straight skeleton in wasm)
json.dump([[ [list(map(lambda v:round(v,2),c)) for c in r.coords] for r in [b['p'].exterior,*b['p'].interiors]] if b['k']!=9 else [] for b in B],open(OUT+C+'_polys.json','w'))
subprocess.run(['node','roofs.mjs',C],check=True,cwd='/home/claude/work/b')
roofs=json.load(open(OUT+C+'_roofs.json'))
# ------------------------------------------------------------------ surfaces
def tri(p):
    rs=[np.array(r.coords)[:-1] for r in [p.exterior,*p.interiors]]; v=np.concatenate(rs); e=np.cumsum([len(r) for r in rs]).astype(np.uint32)
    return v,earcut.triangulate_float64(v,e)
class Mesh:
    def __init__(s): s.v=[];s.i=[];s.n=0
    def add(s,g):
        for p in polys(g):
            if p.area<.3: continue
            v,i=tri(p); s.v.append(v); s.i.append(i.astype(np.uint32)+s.n); s.n+=len(v)
    def out(s): return (np.concatenate(s.v) if s.v else np.zeros((0,2))),(np.concatenate(s.i) if s.i else np.zeros(0,np.uint32))
BUall=unary_union([b['p'] for b in B if b['b']<1 and b['k']!=9 or b['k']==9])
LAND=bb.difference(W); prepare(LAND)
carU=unary_union([l.buffer(w/2,quad_segs=3) for w,l in CAR if l.intersects(bb)]).intersection(LAND.buffer(8)).buffer(1.5).buffer(-1.5).simplify(.15) if CAR else Polygon()
trU=unary_union([l.buffer(.09,cap_style='flat') for l in TRAM]+[]) if TRAM else Polygon()
greenU=unary_union([fix(g) for g in green]).intersection(LAND).difference(carU.buffer(1.2) if not carU.is_empty else Polygon()) if green else Polygon()
if C=='rome':
    paths=unary_union([l.buffer(max(1.1,w/2)) for w,l in WALK if l.intersects(greenU)]); greenU=greenU.difference(paths).difference(unary_union([b['p'] for b in B if b['k']==3]).buffer(.6))
if C=='florence':
    greenU=greenU.difference(unary_union([l.buffer(w/2+.6) for n,o,l,w in LN]))
mR,mG=Mesh(),Mesh(); mR.add(carU); mG.add(greenU.simplify(.25))
log('car tris',sum(map(len,mR.i))//3,'green tris',sum(map(len,mG.i))//3)
# markings: centre dashes on wide roads, zebra crossings where a footpath meets a road
marks=[];zeb=[]
for w,l in CAR:
    if w>=8 and l.length>12:
        s=3
        while s<l.length-4:
            a,b=l.interpolate(s),l.interpolate(s+2.6); marks.append((a.x,a.y,b.x,b.y)); s+=6.5
if C=='rome':
    big=[(w,l) for w,l in CAR if w>=8]; T2=STRtree([l for w,l in big]); seen=[]
    for w,l in WALK:
        if w>3 or l.length>60: continue
        for j in T2.query(l,predicate='intersects'):
            q=l.intersection(big[j][1])
            if q.geom_type!='Point' or any(math.dist((q.x,q.y),s)<9 for s in seen[-400:]): continue
            seen.append((q.x,q.y)); b=big[j][1]; s=b.project(q); a,e=b.interpolate(max(0,s-1)),b.interpolate(min(b.length,s+1)); zeb.append((q.x,q.y,math.atan2(e.y-a.y,e.x-a.x),big[j][0]))
elif C=='florence':
    for w,l in CAR:
        if l.length>45 and w>=6:
            s=9; a,e=l.interpolate(s-1),l.interpolate(s+1); q=l.interpolate(s); zeb.append((q.x,q.y,math.atan2(e.y-a.y,e.x-a.x),w))
log('marks',len(marks),'zebra',len(zeb))
# ground mesh: full cells as a bitmask, shoreline cells as triangles
mask=np.zeros((gz-1,gx-1),np.uint8); gm=Mesh()
for j in range(gz-1):
    for i in range(gx-1):
        x,z=BB[0]+i*CELL,BB[1]+j*CELL; c=box(x,z,x+CELL,z+CELL)
        if LAND.contains(c): mask[j,i]=1
        elif LAND.intersects(c):
            if ele:
                for t in (Polygon([(x,z),(x+CELL,z),(x,z+CELL)]),Polygon([(x+CELL,z),(x+CELL,z+CELL),(x,z+CELL)])): gm.add(LAND.intersection(t))
            else: gm.add(LAND.intersection(c))
log('ground full',int(mask.sum()),'edge tris',sum(map(len,gm.i))//3)
# quay lines (land/water border), walk graph, lamps, trees, parked things
quay=[]
for p in polys(W):
    for r in [p.exterior,*p.interiors]:
        c=np.array(r.coords)
        for a,e in zip(c[:-1],c[1:]):
            m=(a+e)/2
            if BB[0]+2<m[0]<BB[2]-2 and BB[1]+2<m[1]<BB[3]-2 and np.hypot(*(e-a))>.05: quay.append((*a,*e))
log('quay segs',len(quay))
def graph(lines,avoid=None,minlen=1.):
    key=lambda p:(round(p[0]*2),round(p[1]*2)); nodes={};ed=[]
    m=linemerge(MultiLineString(lines)) if len(lines)>1 else lines[0]
    for l in getattr(m,'geoms',[m]):
        l=l.simplify(.35)
        if l.length<minlen: continue
        c=list(l.coords); a=nodes.setdefault(key(c[0]),len(nodes)); b=nodes.setdefault(key(c[-1]),len(nodes)); ed.append((a,b,c))
    return nodes,ed
def join(G,R=9,block=None,min_e=1):
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    from scipy.spatial import cKDTree
    nodes,ed=G; add=0
    for it in range(6):
        n=len(nodes); E=np.array([(a,b) for a,b,_ in ed]); k,lab=connected_components(coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(n,n)),directed=False)
        cnt=np.bincount(lab[E[:,0]],minlength=k); mc=cnt.argmax(); pos=np.zeros((n,2))
        for a,b,c in ed: pos[a]=c[0]; pos[b]=c[-1]
        me=[i for i,e in enumerate(ed) if lab[e[0]]==mc]; T=STRtree([LineString(ed[i][2]) for i in me]); g=T.geometries; done=set(); cut={}; new=[]
        for c in range(k):
            if c==mc or cnt[c]<min_e: continue
            best=None
            for v in np.nonzero(lab==c)[0]:
                p=Point(pos[v])
                for j in T.query(p.buffer(R)):
                    d=g[j].distance(p)
                    if d<R and (best is None or d<best[0]): best=(d,v,j)
            if not best: continue
            d,v,j=best; q=g[j].interpolate(g[j].project(Point(pos[v]))); ln=LineString([pos[v],q])
            if block is not None and block(ln): continue
            cut.setdefault(me[j],[]).append((g[j].project(q),(q.x,q.y))); new.append((v,(q.x,q.y)))
        if not new: break
        from shapely.ops import substring
        idn={}
        def nid(p):
            k_=(round(p[0],3),round(p[1],3))
            if k_ not in idn: idn[k_]=len(nodes); nodes[('j',it)+k_]=idn[k_]
            return idn[k_]
        ne=[]
        for i,e in enumerate(ed):
            if i not in cut: ne.append(e); continue
            l=LineString(e[2]); ps=sorted({round(s_,3):q for s_,q in cut[i]}.items()); pv=(0,e[0])
            for s_,q in ps:
                if s_<.05: idn[(round(q[0],3),round(q[1],3))]=e[0]; continue
                if s_>l.length-.05: idn[(round(q[0],3),round(q[1],3))]=e[1]; continue
                m=nid(q); ne.append((pv[1],m,list(substring(l,pv[0],s_).coords))); pv=(s_,m)
            ne.append((pv[1],e[1],list(substring(l,pv[0],l.length).coords)))
        for v,q in new:
            if np.hypot(*(pos[v]-q))<.05: q=(q[0]+.06,q[1])
            ne.append((v,nid((round(q[0],3),round(q[1],3))) if (round(q[0],3),round(q[1],3)) in idn else nid(q),[tuple(pos[v]),q])); add+=1
        ed[:]=[e for e in ne if e[0]!=e[1] or LineString(e[2]).length>2]
    n=len(nodes); E=np.array([(a,b) for a,b,_ in ed]); k,lab=connected_components(coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(n,n)),directed=False); cnt=np.bincount(lab[E[:,0]])
    log('join',add,'main share',round(cnt.max()/len(ed),3),'top',sorted(cnt)[::-1][:6]); return nodes,ed
if C=='venice':
    from skimage.morphology import skeletonize
    import cv2
    def skel(region,s,xb):
        x0,z0,x1,z1=xb; im=np.zeros((int((z1-z0)*s),int((x1-x0)*s)),np.uint8)
        for p in polys(region):
            pts=[np.round((np.array(q.coords)-[x0,z0])*s*8).astype(np.int32) for q in [p.exterior,*p.interiors]]; cv2.fillPoly(im,pts,1,cv2.LINE_8,3)
        sk=skeletonize(im>0); dist=cv2.distanceTransform(im,cv2.DIST_L2,5)
        # trace
        ys,xs=np.nonzero(sk); idx={(y,x):1 for y,x in zip(ys,xs)}
        nb=lambda y,x:[(y+a,x+b) for a in(-1,0,1) for b in(-1,0,1) if (a or b) and (y+a,x+b) in idx]
        deg={p:len(nb(*p)) for p in idx}; out=[];vis=set()
        jm=np.zeros(im.shape,np.uint8)
        for p,d in deg.items():
            if d>2: jm[p]=1
        nj,jl,_,jc=cv2.connectedComponentsWithStats(jm,connectivity=8); jp={}
        for y,x in zip(*np.nonzero(jl)):   # one node per junction blob: its pixel nearest the middle
            k=jl[y,x]; d=(x-jc[k][0])**2+(y-jc[k][1])**2
            if k not in jp or d<jp[k][0]: jp[k]=(d,(y,x))
        for p in idx:
            if deg[p]==2: continue
            for q in nb(*p):
                if (p,q) in vis: continue
                path=[p,q]; vis.add((p,q)); pr,cu=p,q
                while deg[cu]==2:
                    nx=[r for r in nb(*cu) if r!=pr]
                    if len(nx)!=1: break
                    pr,cu=cu,nx[0]; path.append(cu)
                vis.add((cu,path[-2])); ja,jb=jl[path[0]],jl[path[-1]]
                if ja and ja==jb and len(path)<8: continue
                if ja: path[0]=jp[ja][1]
                if jb: path[-1]=jp[jb][1]
                out.append((np.array([(x/s+x0,y/s+z0) for y,x in path]),float(np.mean([dist[r] for r in path]))/s))
        return out
    walkable=unary_union([land.difference(BUall.buffer(.25))]+[LineString([(b['x']-b['dx']*(b['L']/2+1),b['z']-b['dz']*(b['L']/2+1)),(b['x']+b['dx']*(b['L']/2+1),b['z']+b['dz']*(b['L']/2+1))]).buffer(max(.8,b['W']/2-.3),cap_style='flat') for b in bridges if b['L']<140])
    walkable=max(polys(walkable),key=lambda p:p.area)
    sk=[(p,w) for p,w in skel(walkable,2,BB) if w>.3]
    wl=[LineString(p) for p,w in sk]
    can=[q for q in polys(W.intersection(core.buffer(60)).buffer(-1.6)) if q.area>500]
    ck=[(p,w) for p,w in skel(unary_union(can),1,BB) if w>1.4]
    boat=[LineString(p) for p,w in ck]; WG=join(graph(wl,minlen=.05),3); BG=join(graph(boat,minlen=.05),6); CG=({},[])
    log('venice walk edges',len(WG[1]),'boat',len(BG[1]))
else:
    wl=[l.intersection(bb) for w,l in WALK+CAR if l.intersects(bb)]; wl=[q for l in wl for q in getattr(l,'geoms',[l]) if q.geom_type=='LineString' and q.length>.3]
    wl=[q for q in getattr(unary_union(wl),'geoms')]
    # paths must not run through buildings or water
    bt=STRtree([b['p'].buffer(-.7) for b in B if b['p'].area>30]); bw=bt.geometries
    brr=unary_union([LineString([(b['x']-b['dx']*b['L']/2,b['z']-b['dz']*b['L']/2),(b['x']+b['dx']*b['L']/2,b['z']+b['dz']*b['L']/2)]).buffer(b['W']/2) for b in bridges]) if bridges else Polygon()
    wet=W.buffer(-1).difference(brr); prepare(wet)
    ok=[]
    for l in wl:
        if wet.intersects(l): continue
        if any(bw[j].intersection(l).length>.8 for j in bt.query(l,predicate='intersects')): continue
        ok.append(l)
    hit=lambda l:wet.intersects(l) or any(bw[j].intersection(l).length>.6 for j in bt.query(l,predicate='intersects'))
    WG=join(graph(ok,minlen=.2),14,hit); cl_=[l.intersection(bb) for w,l in CAR if l.intersects(bb) and w>=6]; cl_=[q for l in cl_ for q in getattr(l,'geoms',[l]) if q.geom_type=='LineString']
    cl_=list(getattr(unary_union(cl_),'geoms'))
    cl_=[l for l in cl_ if not wet.intersects(l) and not any(bw[j].intersection(l).length>1 for j in bt.query(l,predicate='intersects'))]
    CG=join(graph(cl_,minlen=.5),10,hit); BG=({},[]); log('walk edges',len(WG[1]),'car edges',len(CG[1]))
btree=STRtree([b['p'] for b in B]); solid=BUall.buffer(.6); prepare(solid); grid={}
def free(x,z,r):
    k=(int(x//r),int(z//r))
    if any((k[0]+a,k[1]+b) in grid and math.dist(grid[(k[0]+a,k[1]+b)],(x,z))<r for a in(-1,0,1) for b in(-1,0,1)): return False
    grid[k]=(x,z); return True
lamps=[]
src=[(w,l) for w,l in CAR]+[(w,l) for w,l in WALK if w>=1.2] if C!='venice' else [(max(2.,w*2),LineString(p)) for p,w in sk]
src.sort(key=lambda t:-t[0])
for w,l in src:
    if not l.intersects(bb): continue
    s=min(6,l.length/2); side=1
    step=14 if w>=7 else 11
    while s<l.length:
        a=l.interpolate(s); b=l.interpolate(min(l.length,s+.6)); c=l.interpolate(max(0,s-.6)); vx,vz=b.x-c.x,b.y-c.y; n=math.hypot(vx,vz) or 1; nx,nz=-vz/n*side,vx/n*side
        s+=step; side=-side
        off=min(w/2,9)+.9; q=None
        # wall lantern if a facade is close, post otherwise
        for sg in (1,-1):
            ray=LineString([(a.x,a.y),(a.x+nx*sg*(off+4),a.y+nz*sg*(off+4))]); h=[btree.geometries[j].intersection(ray) for j in btree.query(ray,predicate='intersects')]
            h=[g for g in h if not g.is_empty]
            if h:
                g=min(h,key=lambda g:g.distance(Point(a.x,a.y))); dd=g.distance(Point(a.x,a.y))
                if dd>.8: q=(a.x+nx*sg*(dd-.02),a.y+nz*sg*(dd-.02),1,math.atan2(-nz*sg,-nx*sg)); break
        if q is None: q=(a.x+nx*off,a.y+nz*off,0,math.atan2(-nz,-nx))
        if q[2]==0 and (solid.contains(Point(q[0],q[1])) or not LAND.contains(Point(q[0],q[1]))): continue
        if not bb.contains(Point(q[0],q[1])): continue
        if free(q[0],q[1],9.5 if q[2] else 11): lamps.append(q)
if C in('rome','florence'):
    pz=LAND.difference(unary_union([BUall.buffer(5),greenU.buffer(1)]+[l.buffer(w/2+1.2) for w,l in CAR]))   # open paving
    for g in polys(pz):
        if g.area<140: continue
        x0,z0,x1,z1=g.bounds; prepare(g)
        for j,z in enumerate(np.arange(z0+3,z1,15)):
            for x in np.arange(x0+3+(j%2)*8,x1,16):
                if g.contains(Point(x,z)) and free(x,z,12.5): lamps.append((x,z,0,(x*.7+z)%6.283))
else:
    pz=land.difference(BUall).buffer(-6)
    for g in polys(pz):
        if g.area<60: continue
        x0,z0,x1,z1=g.bounds
        for x in np.arange(x0,x1,14):
            for z in np.arange(z0,z1,14):
                if g.contains(Point(x,z)) and free(x,z,11.5): lamps.append((x,z,0,0))
if C=='venice':   # lanterns along the water: on the house if it stands in the canal, a post on the quay otherwise
    acc=99
    for x0,z0,x1,z1 in quay:
        L=math.hypot(x1-x0,z1-z0); acc+=L
        if acc<13 or L<.6: continue
        mx,mz=(x0+x1)/2,(z0+z1)/2; nx,nz=-(z1-z0)/L,(x1-x0)/L
        if LAND.contains(Point(mx+nx*1.2,mz+nz*1.2)): nx,nz=-nx,-nz   # now points over the water
        elif not LAND.contains(Point(mx-nx*1.2,mz-nz*1.2)): continue
        ins=Point(mx-nx*.9,mz-nz*.9); wall=BUall.contains(ins)
        q=(mx+nx*.02,mz+nz*.02,1,math.atan2(nz,nx)) if wall else (mx-nx*.8,mz-nz*.8,0,math.atan2(nz,nx))
        if bb.contains(Point(q[0],q[1])) and free(q[0],q[1],10.5): lamps.append(q); acc=0
log('lamps',len(lamps))
solid1=BUall.buffer(1.6); land1=LAND.buffer(-1.3); prepare(solid1); prepare(land1)
if not carU.is_empty: prepare(carU)
grid={}; trees=[]   # type: 0 umbrella pine,1 cypress,2 plane(bare),3 holm oak,4 olive
gt=[g for g in polys(greenU)]
for g in gt:
    if g.area<80: continue
    x0,z0,x1,z1=g.bounds; big_=g.area>9000; n=int(g.area/(210 if big_ else 120)); prepare(g)
    n=min(n,2600)
    for _ in range(n):
        x,z=random.uniform(x0,x1),random.uniform(z0,z1)
        if not g.contains(Point(x,z)): 
            if random.random()<.5: continue
            x,z=random.uniform(x0,x1),random.uniform(z0,z1)
            if not g.contains(Point(x,z)): continue
        if solid.contains(Point(x,z)): continue
        r=random.random()
        if C=='rome': t=0 if r<.42 else 3 if r<.78 else 1 if r<.88 else 2
        elif C=='florence': t=(1 if r<.38 else 4 if r<.72 else 3 if r<.92 else 0) if z>250 else (3 if r<.6 else 2)
        else: t=3 if r<.7 else 0 if r<.85 else 2
        if free(x,z,7.5 if t in(0,3,2) else 4): trees.append((x,z,t,random.uniform(.8,1.2)))
if C!='venice':
    Wb=W.simplify(3)
    # river planes (platani) and avenue trees
    for w,l in CAR:
        near=l.distance(Wb)<16
        if not near and w<(12 if C=='rome' else 15): continue
        s=4
        while s<l.length:
            a=l.interpolate(s); b=l.interpolate(min(l.length,s+.6)); c=l.interpolate(max(0,s-.6)); vx,vz=b.x-c.x,b.y-c.y; n=math.hypot(vx,vz) or 1; s+=11
            for sd in(1,-1):
                x,z=a.x-vz/n*sd*(w/2+1.6),a.y+vx/n*sd*(w/2+1.6); p=Point(x,z)
                if not bb.contains(p) or solid1.contains(p) or not land1.contains(p) or carU.contains(p): continue
                if free(x,z,8.5): trees.append((x,z,2 if near else (0 if C=='rome' and random.random()<.3 else 2),random.uniform(.85,1.15)))
log('trees',len(trees))
grid={}; park=[]   # 0 car 1 scooter 2 bike
if C!='venice':
    for w,l in CAR:
        if l.length<14 or not l.intersects(bb): continue
        s=random.uniform(4,9)
        while s<l.length-5:
            a=l.interpolate(s); b=l.interpolate(s+.6); vx,vz=b.x-a.x,b.y-a.y; n=math.hypot(vx,vz) or 1; r=random.random()
            t=0 if r<.62 else 1 if r<.93 else 2; s+=5.4 if t==0 else 1.1
            if t and random.random()<.12: s+=5
            if random.random()<(.33 if t==0 else .06): s+=random.uniform(4,22)
            sd=1 if random.random()<.5 else -1; o=w/2+(.2 if t==0 else .7); x,z=a.x-vz/n*sd*o,a.y+vx/n*sd*o
            p=Point(x,z).buffer(1.15 if t==0 else .8)
            if solid.intersects(p) or not LAND.contains(p) or not bb.contains(p): continue
            if any(l2.distance(Point(x,z))<w2/2-1.2 for w2,l2 in []): continue
            if free(x,z,4.9 if t==0 else .95): park.append((x,z,math.atan2(vz,vx)+(0 if t==0 else math.pi/2),t))
    park=park if len(park)<9000 else random.sample(park,9000)
log('parked',len(park))
pickle=dict(WG=WG,BB=BB); import pickle as pk; pk.dump(dict(WG=WG,BB=BB,bridges=bridges),open(OUT+C+'_graph.pkl','wb'))
# ------------------------------------------------------------------ pack
TS=200; ntx=math.ceil((BB[2]-BB[0])/TS); ntz=math.ceil((BB[3]-BB[1])/TS)
def tile(x,z): return min(ntz-1,max(0,int((z-BB[1])//TS)))*ntx+min(ntx-1,max(0,int((x-BB[0])//TS)))
dm=lambda a:np.round(np.asarray(a)*10).astype(np.int16)
sec={};blob=[];off=0
def put(name,arr,comp=1):
    global off
    arr=np.ascontiguousarray(arr); by=arr.tobytes(); sec[name]=[off,arr.size,{'int16':'i2','uint16':'u2','uint8':'u1','uint32':'u4','int8':'i1','float32':'f4','int32':'i4'}[arr.dtype.name],comp]; by+=b'\0'*(-len(by)%4); blob.append(by); off+=len(by)
order=sorted(range(len(B)),key=lambda i:tile(B[i]['p'].centroid.x,B[i]['p'].centroid.y))
ts=np.zeros(ntx*ntz+1,np.uint32)
for i in order: ts[tile(B[i]['p'].centroid.x,B[i]['p'].centroid.y)+1]+=1
ts=np.cumsum(ts).astype(np.uint32)
bi=[];rl=[];rv=[];rf=[];iv=[];ii=[]; bs=[]
rs=vs=ivs=iis=0
for i in order:
    b=B[i]; rings=[np.array(r.coords)[:-1] for r in [b['p'].exterior,*b['p'].interiors]]; R=roofs[i]
    bi.append((rs,vs,ivs,iis)); bs.append((round(b['h']*10),round(b['b']*10),round(b['y0']*10),round(b['y1']*10),len(rings),b['k'],0,0))
    for r in rings: rl.append(len(r)); rv.append(dm(r)); vs+=len(r)
    rs+=len(rings); rf+=b['f']
    v=np.array(R[0],float).reshape(-1,3); iv.append(np.round(v*10).astype(np.int16)); ivs+=len(v); ii.append(np.array(R[1],np.uint16)); iis+=len(R[1])
bi.append((rs,vs,ivs,iis))
put('tileStart',ts); put('bIndex',np.array(bi,np.uint32),4); put('bInfo',np.array(bs,np.int16),8)
put('ringLen',np.array(rl,np.uint16)); put('ringXZ',np.concatenate(rv),2); put('edgeFlag',np.array(rf,np.uint8)); put('roofV',np.concatenate(iv),3); put('roofI',np.concatenate(ii))
put('terrain',np.round(T*10).astype(np.int16)); put('groundMask',np.packbits(mask.ravel(),bitorder='little'))
for n,m in (('ground',gm),('car',mR),('green',mG)):
    v,i=m.out(); put(n+'V',dm(v),2); put(n+'I',i.astype(np.uint32))
put('marks',dm(np.array(marks).reshape(-1,4)),4); z_=np.array(zeb).reshape(-1,4); put('zebra',np.round(z_*[10,10,1000,10]).astype(np.int16),4)
put('quay',dm(np.array(quay).reshape(-1,4)),4)
def pg(n,G):
    N,Ed=G; put(n+'E',np.array([(a,b) for a,b,_ in Ed],np.uint32).reshape(-1,2),2); put(n+'L',np.array([len(c) for *_,c in Ed],np.uint16)); put(n+'V',dm(np.array([p for *_,c in Ed for p in c]).reshape(-1,2)),2)
pg('walk',WG); pg('drive',CG); pg('boat',BG)
la=np.array(lamps).reshape(-1,4); put('lamps',np.round(la*[10,10,1,1000]).astype(np.int16),4)
tr=np.array(trees).reshape(-1,4); put('trees',np.round(tr*[10,10,1,100]).astype(np.int16),4)
pa=np.array(park).reshape(-1,4); put('parked',np.round(np.c_[pa[:,:2]*10,((pa[:,2]+math.pi)%(2*math.pi)-math.pi)*1000,pa[:,3]]).astype(np.int16) if len(pa) else np.zeros((0,4),np.int16),4)
hd=dict(city=C,bb=BB,cell=CELL,gx=gx,gz=gz,tile=TS,ntx=ntx,ntz=ntz,water=WL,nb=len(B),bridges=bridges,names=names,sec=sec)
js=json.dumps(hd,separators=(',',':'),ensure_ascii=False).encode(); js+=b' '*(-len(js)%4)
raw=struct.pack('<I',len(js))+js+b''.join(blob); open(OUT+C+'.bin','wb').write(raw)
import gzip; g=gzip.compress(raw,9); open(OUT+C+'.bin.gz','wb').write(g); log('raw',len(raw)//1024,'KB gz',len(g)//1024,'KB',{k:v[1] for k,v in sec.items()})
