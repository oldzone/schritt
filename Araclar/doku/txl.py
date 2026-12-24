# light textures for the web site: the largest size is left out, except where it is seen from a step away
import struct,json,glob,os,shutil
out='/home/claude/work3/out/txl/'; shutil.rmtree(out,ignore_errors=True); os.makedirs(out); T=0
for f in glob.glob('/home/claude/app3/tx/*.tx'):
    b=open(f,'rb').read(); n=struct.unpack('<I',b[:4])[0]; H=json.loads(b[4:4+n]); name=os.path.basename(f)[:-3]; o=4+n
    if not (name=='facade_c' or name.endswith('_hc') or name.startswith(('leaf','bark','damaged'))) and len(H['l'])>4 and H['l'][0][0]>=1024: o+=H['l'][0][2]; H['l']=H['l'][1:]
    assert sum(l[2] for l in H['l'])==len(b)-o; h=json.dumps(H,separators=(',',':')).encode(); h+=b' '*((-len(h)-4)%16); d=struct.pack('<I',len(h))+h+b[o:]; open(out+name+'.tx','wb').write(d); T+=len(d)
print(round(T/1e6,1),'MB',len(os.listdir(out)))
