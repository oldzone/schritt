# app3 -> schritt/gezi (web site)
set -e; A=/home/claude/app3; O=${1:-/home/claude/schritt/gezi}; rm -rf $O; mkdir -p $O; cp -rL $A/{index.html,js,data,fonts,img,chars,web} $O/; cp -r /home/claude/work3/out/txl $O/tx; rm -f $O/data/people.json $O/js/bench.js $O/js/*.bak
cp /home/claude/work3/site/{sw.js,manifest.webmanifest,icon-180.png,icon-512.png} $O/
python3 -I - "$O" <<'P'
import sys,os,json,hashlib,re
O=sys.argv[1]+'/'; s=open(O+'index.html').read(); s=re.sub(r'<meta name="claude:search"[^>]*>\n','',s)
s=s.replace('<title>İtalya sokakları</title>','<title>İtalya sokakları</title>\n<meta name="robots" content="noindex">\n<meta name="theme-color" content="#171310">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n<meta name="apple-mobile-web-app-title" content="3D Gezi">\n<link rel="manifest" href="manifest.webmanifest">\n<link rel="apple-touch-icon" href="icon-180.png">\n<script>window.__site=1</script>',1); assert '__site' in s and 'claude:' not in s; open(O+'index.html','w').write(s)
F=[]; V={}
for r,_,fs in os.walk(O):
    for f in sorted(fs):
        p=os.path.join(r,f)[len(O):]
        if p in('sw.js','files.json'): continue
        big=p.split('/')[0] in('tx','web','data','chars','fonts','img'); h=hashlib.md5(open(O+p,'rb').read()).hexdigest()[:8] if big else ''
        if big: V[p]=h
        F.append([p,os.path.getsize(O+p)]+([h] if big else []))
F.append(['./',os.path.getsize(O+'index.html')]); F.sort(key=lambda f:f[0]); json.dump({'files':F},open(O+'files.json','w'),separators=(',',':')); w=open(O+'sw.js').read(); assert '/*@@*/{}' in w; open(O+'sw.js','w').write(w.replace('/*@@*/{}',json.dumps(V,separators=(',',':')))); print(len(F),round(sum(f[1] for f in F)/1e6,1),'MB, telefonda',round(sum(f[1] for f in F if not f[0].startswith('web/'))/1e6))
P
du -sh $O
