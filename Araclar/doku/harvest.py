# finds a CC0 Poly Haven / ambientCG map by its published file name in public repos and keeps the first real image
import subprocess,sys,json,time,urllib.parse,os,re
OUT='/home/claude/dl2/tex/'
def sh(a,t=60):
    try: return subprocess.run(a,capture_output=True,timeout=t).stdout
    except subprocess.TimeoutExpired: return b''
def search(q):
    for k in range(3):
        o=sh(['gh','api','-X','GET','search/code','-f','q='+q,'-f','per_page=60','--jq','.items[]|.repository.full_name+"\t"+.path']).decode(); time.sleep(6.5)
        if o.strip() and not o.startswith('{'): return [l.split('\t') for l in o.splitlines() if '\t' in l]
        if not o.strip(): return []
        time.sleep(20)
    return []
def get(repo,path):
    u='https://raw.githubusercontent.com/%s/HEAD/%s'%(repo,urllib.parse.quote(path)); h=sh(['curl','-sL','-m','12','-r','0-99',u],15)
    if h[:3]==b'\xff\xd8\xff' or h[:4]==b'\x89PNG' or h[8:12]==b'WEBP': return sh(['curl','-sL','-m','90',u],95)
    return None
def grab(tag,q,want):
    # want: regex per map kind
    res=[(r,re.sub(r'\.(import|meta)$','',p)) for e in('import','meta') for r,p in search(q+' extension:'+e)]; got={}; byrepo={}
    for r,p in res:
        if re.search(r'\.(jpe?g|png|webp)$',p,re.I): byrepo.setdefault((r,os.path.dirname(p)),[]).append(p)
    tried=0
    for (r,d),ps in sorted(byrepo.items(),key=lambda k:(-len({w for w,rx in want.items() if w in 'cnr' for p in k[1] if re.search(rx,os.path.basename(p),re.I)}),-sum('2k' in p.lower() for p in k[1]),sum('4k' in p.lower() or '8k' in p.lower() for p in k[1]))):
        if len(got)==len(want): break
        if tried>=14: break
        for kind,rx in want.items():
            if kind in got: continue
            for p in ps:
                if re.search(rx,os.path.basename(p),re.I):
                    tried+=1; b=get(r,p)
                    if b and len(b)>20000: e=p.rsplit('.',1)[1].lower(); f=f'{OUT}{tag}_{kind}.{e}'; open(f,'wb').write(b); got[kind]=(r,p,len(b)//1024); break
    print(tag,len(res),'found,',tried,'tried ->',{k:f'{v[0]} {os.path.basename(v[1])} {v[2]}K' for k,v in got.items()},flush=True)
PH={'c':r'diff|_col|albedo|Color','n':r'nor(?!m.*dx)|NormalGL|normal','r':r'rough|arm|_orm','a':r'_ao|AmbientOcc','h':r'disp|height'}
if __name__=='__main__':
    for t in sys.argv[1:]: grab(t,'filename:'+t,PH)
