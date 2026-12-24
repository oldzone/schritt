import json,math,re,numpy as np
from pyproj import Transformer
from shapely.geometry import LineString,MultiLineString,Polygon,box
from shapely.ops import unary_union,polygonize,linemerge
D='/home/claude/dl/'
LAT0,LON0=43.7731,11.2560   # Piazza del Duomo
MY=111100.0; MX=111320.0*math.cos(math.radians(LAT0))
def xy(lon,lat): return ((lon-LON0)*MX,-(lat-LAT0)*MY)
T=Transformer.from_crs('EPSG:3003','EPSG:4326',always_xy=True)
def lines(g):
    return [g['coordinates']] if g['type']=='LineString' else g['coordinates'] if g['type']=='MultiLineString' else []
def load(b=(-1700,-1600,2000,1500)):
    s=open(D+'Street-Explorer-Firenze/files/stradario_storico.js',encoding='utf8',errors='replace').read()
    d=json.loads(s[s.index('{'):s.rindex('}')+1]); bb=box(*b); S=[]
    for f in d['features']:
        P=f['properties']
        for l in lines(f['geometry']):
            a=np.array(l)[:,:2]; lon,lat=T.transform(a[:,0],a[:,1]); q=[xy(o,t) for o,t in zip(lon,lat)]
            if len(q)>1 and LineString(q).intersects(bb): S.append((P['TOPONIMO'],P.get('ORIGINE_NOME') or '',q))
    r=json.load(open(D+'firenze-pulizia-strade/docs/assets/data/river.geojson'))
    A=[[xy(*c[:2]) for c in l] for f in r['features'] for l in lines(f['geometry'])]
    n=json.load(open(D+'firenze-pulizia-strade/docs/assets/data/street-network.json'))
    return S,A,n
if __name__=='__main__':
    import cv2
    S,A,n=load(); print(len(S),len(A)); print(json.dumps(n)[-600:])
    x0,z0,x1,z1=-1700,-1600,2000,1500; s=.5
    im=np.full((int((z1-z0)*s),int((x1-x0)*s),3),240,np.uint8)
    for i,(nm,o,q) in enumerate(S): cv2.polylines(im,[np.round((np.array(q)-[x0,z0])*s*8).astype(int)],False,(60,60,60),1,cv2.LINE_AA,3)
    for q in A: cv2.polylines(im,[np.round((np.array(q)-[x0,z0])*s*8).astype(int)],False,(220,120,20),2,cv2.LINE_AA,3)
    for nm,lo,la in [('Duomo',11.2560,43.7731),('PVecchio',11.2562,43.7693),('PonteV',11.2531,43.7680),('SCroce',11.2628,43.7685),('SMN',11.2492,43.7746),('Pitti',11.2500,43.7652),('PMich',11.2650,43.7629),('SMiniato',11.2650,43.7594),('Stazione',11.2480,43.7765)]:
        p=xy(lo,la); c=(int((p[0]-x0)*s),int((p[1]-z0)*s)); cv2.circle(im,c,4,(0,0,230),-1); cv2.putText(im,nm,(c[0]+5,c[1]),0,.5,(0,0,230),1,cv2.LINE_AA)
    cv2.imwrite('/tmp/flo.png',im)
