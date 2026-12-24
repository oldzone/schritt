cd /home/claude/dl2/node; node chars.mjs $(ls /home/claude/work3/ch/*.json | xargs -n1 basename | sed 's/.json//') | grep -v dq | tail -2 | cut -c1-120
python3 - <<'P'
import json,struct,glob
O='/home/claude/app3/chars/'
for f in sorted(glob.glob('/home/claude/work3/ch/*.json')):
    j=json.load(open(f)); b=open(f[:-4]+'bin','rb').read(); h=json.dumps(j,separators=(',',':')).encode(); h+=b' '*((-len(h)-4)%16); open(O+j['id']+'.bin','wb').write(struct.pack('<I',len(h))+h+b)
P
