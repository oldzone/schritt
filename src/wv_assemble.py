#!/usr/bin/env python3
"""Widget modülünü motora ekler, wv/widget.js üretir ve index.html'i yeniden birleştirir (paketler mevcut index.html'den alınır).
Kullanım (repo kökünden): python3 src/wv_assemble.py"""
import re,subprocess,sys,os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd=lambda p:open(os.path.join(R,p),encoding='utf-8').read()
def wr(p,s):open(os.path.join(R,p),'w',encoding='utf-8').write(s)
core=rd('src/wv_core.js').strip()
mod=rd('src/wv_module.js').replace('/*CORE*/',core)
eng=rd('src/engine.html')
eng=re.sub(r'/\*WV-START\*/.*?/\*WV-END\*/\n?','',eng,flags=re.S)
anchor='\nrender();\nif(/#imp=/.test(location.hash))'
assert anchor in eng,'anchor yok'
eng=eng.replace(anchor,'\n'+mod.strip()+'\n'+anchor[1:],1)
tail='else maybeOnboard();'
if 'wvBoot();' not in eng.split(anchor[1:])[1]:
    eng=eng.replace(tail,tail+'\ntry{wvBoot();}catch(e){}',1)
old='"#ff9500"):""}</div>`;}'
if '${wvTile()}' not in eng:
    assert old in eng,'practiceTiles yok'
    eng=eng.replace(old,'"#ff9500"):""}${wvTile()}</div>`;}',1)
wr('src/engine.html',eng)
wr('wv/widget.js',rd('src/wv_widget.src.js').replace('/*CORE*/',core))
idx=rd('index.html')
a=idx.find('<script>\nwindow.PACK.de=function');b=idx.find('</script>',idx.find('window.PACK.it=function'))+9
assert a>0 and b>a,'paket bloğu bulunamadı'
out=eng.replace('<!--PACKS-->',idx[a:b])
for i,m in enumerate(re.findall(r'<script>(.*?)</script>',out,re.S)):
    f=f'/tmp/wvb{i}.js';open(f,'w').write(m)
    r=subprocess.run(['node','-e',f"new Function(require('fs').readFileSync('{f}','utf8'))"],capture_output=True,text=True)
    if r.returncode:print('SÖZDİZİMİ HATASI script',i,r.stderr[:800]);sys.exit(1)
wr('index.html',out)
print('ok index',len(out),'engine',len(eng))
