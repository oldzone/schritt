import json,glob,os
B=os.path.dirname(os.path.abspath(__file__))
app=open(B+'/app.html').read()
top="".join(open(f).read()+"\n" for f in sorted(glob.glob(B+'/topics/*.js')))
extra=[x[:2] for x in json.load(open(B+'/extra.json'))]
gram={}
for l in open(B+"/gram.txt"):
    l=l.rstrip("\n")
    if not l or l.startswith("#"): continue
    a=l.split("|")
    gram.setdefault(a[0],[a[1],a[2] if len(a)>2 else ""])
data="window.GRAM="+json.dumps(gram,ensure_ascii=False)+";\nconst TOPICS=[];function T(o){TOPICS.push(o)}\n"+top+"\nwindow.DICT="+json.dumps(json.load(open(B+'/dict.json')),ensure_ascii=False)+";\nwindow.STRONG="+json.dumps(open(B+'/strong.txt').read(),ensure_ascii=False)+";\nwindow.EXTRA="+json.dumps(extra,ensure_ascii=False)+";\n"+"window.LEX="+json.dumps("\n".join(open(f).read().strip() for f in sorted(__import__('glob').glob(B+'/lex/*.txt'))),ensure_ascii=False)+";\n"
out=app.replace("/*DATA*/",data)
open(B+'/index.html','w').write(out)
import re
print("ok",len(out),"topics",top.count("T({"))
