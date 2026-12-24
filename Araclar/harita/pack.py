import gzip,struct,json,base64,re,os,numpy as np
A='/home/claude/app/'
FIX={'rome':[((80,250),(38,60),235),((65,141),None,150),((-1077,728),None,180)]}
def head(b): n=struct.unpack('<I',b[:4])[0]; return n,json.loads(b[4:4+n])
o=open; old=json.load(o('/home/claude/app_v1/data/rome.json')); ob=gzip.decompress(base64.b64decode(old)); on,oh=head(ob)
def info(b,n,h): s=h['sec']['bInfo']; return np.frombuffer(b,'<i2',s[1],4+n+s[0]).reshape(-1,8)
for c in('rome','florence','venice'):
    b=bytearray(gzip.open(f'../out/{c}.bin.gz').read()); n,h=head(b)
    if c=='rome':
        a=info(bytes(b),n,h); q=info(ob,on,oh); print('buildings',len(a),len(q),'rows that differ',np.nonzero((a!=q).any(1))[0][:10])
        if len(a)==len(q):
            for i in np.nonzero(a[:,0]!=q[:,0])[0]: struct.pack_into('<h',b,4+n+h['sec']['bInfo'][0]+int(i)*16,int(q[i,0]))
    z=gzip.compress(bytes(b),9); o(A+f'data/{c}.json','w').write('"'+base64.b64encode(z).decode()+'"'); print(c,len(z),h['sec']['lamps'][1]//4 if h['sec']['lamps'][1]>1e5 else h['sec']['lamps'])
s=o(A+'js/data.js').read(); s=re.sub(r"export const CITY_BYTES = \{.*?\};","export const CITY_BYTES = { rome: %d, florence: %d, venice: %d };"%tuple(os.path.getsize(A+f'data/{c}.json') for c in('rome','florence','venice')),s); o(A+'js/data.js','w').write(s)
