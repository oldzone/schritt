import json,gzip,struct,math,numpy as np
from shapely.geometry import Polygon,MultiPolygon,LineString,box
from shapely.ops import unary_union
from shapely import make_valid
R='/home/claude/'
def polys(g):
    if g.is_empty: return []
    if g.geom_type=='Polygon': return [g]
    if hasattr(g,'geoms'): return [p for q in g.geoms for p in polys(q)]
    return []
def ring(f): return [(f[i],f[i+1]) for i in range(0,len(f),2)]
def fix(p):
    if not p.is_valid: p=p.buffer(0)
    return p
def rome():
    d=json.load(open(R+'pragyaangaur/rome/data/rome.json'))
    B=[]
    for h,c,f in d['buildings']:
        if len(f)<6: continue
        for p in polys(fix(Polygon(ring(f)))):
            if p.area>8: B.append([p,h,c,0])
    W=[p for f in d['water'] if len(f)>=6 for p in polys(fix(Polygon(ring(f))))]
    G=[p for f in d['parks'] if len(f)>=6 for p in polys(fix(Polygon(ring(f))))]
    roads=[(w,k,ring(f)) for w,k,f in d['roads']]
    # ---- the western half of the Vatican lies outside the source square: border line known exactly, gardens and the ring road laid along it
    import random as _r; from shapely.geometry import Point; from shapely.affinity import rotate,translate; rr=_r.Random(8)
    c=json.load(open('/home/claude/work/raw/vatican_border.json'))['features'][0]['geometry']['coordinates'][0]; ko=111320*math.cos(math.radians(41.8960)); V=Polygon([((a-12.4823)*ko,-(b-41.8960)*111320) for a,b in c]).simplify(1.2); xy=lambda la,lo:((lo-12.4823)*ko,-(la-41.8960)*111320)
    west=box(-3300,-1500,-2585,-200); have=unary_union([b[0] for b in B if b[0].centroid.x<-2300]).buffer(3); ex=[]
    for la,lo,w,l,an,h,ch in [(41.90285,12.44740,12,12,45,24,0),(41.90325,12.44795,15,34,30,9,0),(41.90395,12.44890,16,46,20,12,0),(41.90430,12.44960,14,30,75,10,0),(41.90255,12.44990,18,30,10,13,0),(41.90345,12.44700,7,16,60,8,1),(41.90475,12.45050,10,22,15,8,0),(41.90175,12.44880,14,26,70,9,0),(41.90130,12.44990,12,40,95,11,0)]:
        p=rotate(translate(box(-w/2,-l/2,w/2,l/2),*xy(la,lo)),an); 
        if not p.intersects(have) and V.contains(p): B.append([p,h,ch,0]); ex.append(p)
    ringL=V.exterior; pts=list(ringL.coords); i0=min(range(len(pts)),key=lambda i:math.dist(pts[i],(-2226,-1268))); i1=min(range(len(pts)),key=lambda i:math.dist(pts[i],(-2442,-500))); pth=pts[i0:]+pts[1:i1+1] if (i1-i0)%len(pts)<len(pts)/2 and i1<i0 else pts[i0:i1+1] if i1>i0 else pts[i1:i0+1]
    if min(p[0] for p in pth)>-2900: pth=(pts[max(i0,i1):]+pts[1:min(i0,i1)+1])
    wall=LineString(pth); 
    for i in range(int(wall.length//24)+1): # in lengths, so that each follows the slope; gates left open towards the station and the museums
        a,b=i*24,min(wall.length,(i+1)*24+.3)
        if b-a<4: continue
        q=[wall.interpolate(a)]+[Point(k) for k in wall.coords if a<wall.project(Point(k))<b]+[wall.interpolate(b)]; p=LineString(q).buffer(1.5,cap_style=2,join_style=2)
        for g in polys(p.difference(have)):
            if g.area>20: B.append([g,10.5+rr.random()*.2,2,0])
    lane=V.buffer(15,join_style=1).exterior; sel=lane.intersection(Polygon([(-3300,-1500),(-2200,-1500),(-2200,-1000),(-2595,-1000),(-2595,-300),(-3300,-300)]).union(box(-3300,-700,-2480,-300))); 
    for l in getattr(sel,'geoms',[sel]):
        if l.geom_type=='LineString' and l.length>40:
            l=LineString([(x,z) for x,z in l.simplify(1).coords]); 
            if min(x for x,z in l.coords)<-2600: roads.append((8,1,list(l.coords))); 
            for o in (8.5,): 
                k=l.parallel_offset(o,'left'); k2=l.parallel_offset(o,'right')
                for m in (k,k2):
                    for g in getattr(m,'geoms',[m]):
                        if g.length>30 and not V.contains(g.centroid): roads.append((2.6,0,list(g.coords)))
            n=0
            for u in range(12,int(l.length)-12,31):
                a,b=l.interpolate(u-6),l.interpolate(u+6); ang=math.degrees(math.atan2(b.y-a.y,b.x-a.x)); m=l.interpolate(u)
                for d_ in(30,68):
                    for sg in(1,-1):
                        nx,nz=-(b.y-a.y)/12*sg,(b.x-a.x)/12*sg; q=(m.x+nx*d_,m.y+nz*d_); p=rotate(translate(box(-14,-7.5,14,7.5),*q),ang)
                        if q[0]<-2605 and p.distance(V)>16 and p.distance(LineString(l.coords))>9 and not any(p.distance(e)<5 for e in ex) and not p.intersects(have): B.append([p,14+rr.random()*8,0,0]); ex.append(p)
    gar=V.intersection(west).difference(unary_union(ex).buffer(1)).buffer(-2); G+=[g for g in polys(gar) if g.area>60]
    W_=[(41.9043,12.4508),(41.9047,12.4493),(41.9041,12.4484),(41.9033,12.4480),(41.9026,12.4470),(41.9018,12.4460)]; roads.append((3.5,0,[xy(*q) for q in W_])); roads.append((3,0,[xy(*q) for q in [(41.9022,12.4510),(41.9019,12.4495),(41.9016,12.4478),(41.9018,12.4460)]])); roads.append((2.6,0,[xy(*q) for q in [(41.9019,12.4495),(41.9030,12.4492),(41.9041,12.4484)]])); roads.append((2.6,0,[xy(*q) for q in [(41.9026,12.4470),(41.9022,12.4482),(41.9019,12.4495)]]))
    return dict(B=B,W=W,G=G,roads=roads,trams=[ring(f) for f in d['trams']],rails=[ring(f) for f in d['rails']])
def polybin(path):
    b=gzip.decompress(open(path,'rb').read()); nP,nR,nV=struct.unpack_from('<3I',b,0); o=12
    rs=np.frombuffer(b,'<u4',nP+1,o); o+=4*(nP+1); vs=np.frombuffer(b,'<u4',nR+1,o); o+=4*(nR+1)
    xz=np.frombuffer(b,'<f4',2*nV,o).reshape(-1,2)
    rr=[Polygon(xz[vs[r]:vs[r+1]]).buffer(0) for r in range(nR)]
    rr=[p for p in rr if not p.is_empty]
    rr.sort(key=lambda p:-p.area)
    from shapely.strtree import STRtree
    t=STRtree(rr); pts=[p.representative_point() for p in rr]
    depth=[sum(1 for j in t.query(pts[i],predicate='within') if j!=i and rr[j].area>rr[i].area) for i in range(len(rr))]
    out=[]
    for i,p in enumerate(rr):
        if depth[i]%2: continue
        hs=[rr[j] for j in t.query(p,predicate='contains') if depth[j]==depth[i]+1]
        out+=polys(p.difference(unary_union(hs)) if hs else p)
    return out
def venice():
    V=R+'maximosovsky/venice-by-building/web/data/'
    cfg=json.load(open(V+'venezia.json'))
    B=[];BR=[]
    raw={p:gzip.decompress(open(V+p,'rb').read()) for p in cfg['packs']}
    if 1:
        for T in cfg['tiles']:
            t=raw[T['pack']][T['offset']:T['offset']+T['length']]
            nB,nP,nR,nV=struct.unpack_from('<4I',t,4); ox,oz=struct.unpack_from('<2f',t,28); o=36
            def take(dt,n):
                nonlocal o
                a=np.frombuffer(t,dt,n,o); o+=(a.nbytes+3)//4*4; return a
            gid=take('<u4',nB);year=take('<i2',nB);flag=take('u1',nB);per=take('u1',nB);fl=take('u1',nB);her=take('u1',nB)
            l0=take('<u4',nB);l1=take('<u4',nB);ps=take('<u4',nB+1);hh=take('<f4',nP);bb=take('<f4',nP);rs=take('<u4',nP+1);vs=take('<u4',nR+1);ho=take('u1',nR);xz=take('<i2',2*nV).reshape(-1,2)/10+np.array([ox,oz])
            for i in range(nB):
                for p in range(ps[i],ps[i+1]):
                    outer=[];holes=[]
                    for r in range(rs[p],rs[p+1]):
                        q=xz[vs[r]:vs[r+1]]
                        (holes if ho[r] and outer else outer).append(q)
                    if not outer: continue
                    for g in polys(fix(Polygon(outer[0],holes))):
                        if (l0[i]>>12)&1: BR.append((g,int(gid[i])))
                        elif g.area>4: B.append([g,float(hh[p]),0,float(bb[p]),int(gid[i]),int(year[i])])
    return dict(B=B,bridges=BR,water=polybin(V+'water.bin'),land=polybin(V+'land.bin'),labels=json.load(open(V+'labels.json')))
if __name__=='__main__':
    import cv2
    r=rome(); print({k:len(v) for k,v in r.items()})
    hs=[b[1] for b in r['B']]; print('rome with height',sum(h>0 for h in hs)/len(hs), np.percentile([h for h in hs if h>0],[5,25,50,75,95]))
    v=venice(); print({k:len(x) for k,x in v.items()})
    al=np.array([b[0].bounds for b in v['B']]); print(al[:,:2].min(0),al[:,2:].max(0)); print('ven h',np.percentile([b[1] for b in v['B']],[1,25,50,75,99]))
    print('land area',sum(p.area for p in v['land']),'water',sum(p.area for p in v['water']), [round(p.area) for p in sorted(v['water'],key=lambda p:-p.area)[:5]], unary_union(v['water']).bounds, unary_union(v['land']).bounds)
    print(type(v['labels']), json.dumps(v['labels'],ensure_ascii=False)[:900])
    def draw(name,bounds,s,layers):
        x0,z0,x1,z1=bounds; im=np.full((int((z1-z0)*s),int((x1-x0)*s),3),235,np.uint8)
        for ps,c in layers:
            for p in ps:
                pts=[np.round((np.array(q.coords)-[x0,z0])*s*8).astype(np.int32) for q in [p.exterior,*p.interiors]]
                cv2.fillPoly(im,pts,c,cv2.LINE_AA,3)
        cv2.imwrite(name,im)
    rd=[LineString(p).buffer(w/2) for w,k,p in r['roads'] if len(p)>1 and k]
    draw('/tmp/rome.png',(-2600,-2600,2600,2600),.35,[(r['G'],(150,210,160)),(rd,(200,200,200)),(r['W'],(220,160,90)),([b[0] for b in r['B']],(80,110,190))])
    b=[-2800,-2100,2600,1700]
    draw('/tmp/ven.png',b,1800/(b[2]-b[0]),[(v['land'],(200,235,235)),(v['water'],(220,160,90)),([q[0] for q in v['B']],(80,110,190)),([q[0] for q in v['bridges']],(20,20,220))])
