import sys; sys.path.insert(0,'/home/claude/work3'); from tx import *
L='/home/claude/dl2/eztree/package/src/lib/assets/leaves/'; S=1024
src={n:cv2.imread(L+n+'_color.png',-1).astype(np.float32)/255 for n in('ash','oak','pine','aspen')}
def comp(kind,src_,n,sc,col,sat,rad,seed,fan=False,top=.0):
    rng=np.random.default_rng(seed); C=np.zeros((S,S,3),np.float32); A=np.zeros((S,S),np.float32); im=src[src_]
    for i in range(n):
        a=rng.random()*360 if not fan else rng.normal(0,55); s=sc*rng.uniform(.8,1.2); r=rad*np.sqrt(rng.random()); t=rng.random()*6.28; cx,cy=S/2+np.cos(t)*r*S,S/2+np.sin(t)*r*S; M=cv2.getRotationMatrix2D((512,620),a,s); M[:,2]+=[cx-512,cy-620]; w=cv2.warpAffine(im,M,(S,S),flags=cv2.INTER_AREA); al=np.clip(w[...,3]*1.15,0,1); k=(.45+.75*i/n)*rng.uniform(.85,1.15)
        sh=cv2.GaussianBlur(al,(0,0),9); C*=(1-.35*sh)[...,None]; C=C*(1-al[...,None])+w[...,[2,1,0]]*al[...,None]*k; A=np.maximum(A,al)
    l=np.where(A[...,None]>.02,C,0); m=A>.3; g=lin((np.clip(l,0,1)*255).astype(np.uint8)); y=g.mean(2,keepdims=True); g=y+(g-y)*sat; g=np.maximum(g,0); g*=np.array(col)/np.maximum(g[m].mean(0),1e-4)**.75/ (np.array(col)**.0) if False else 1; f=np.array(col)/g[m].mean(0); g=g*f; mean=np.array(col); g=np.where(A[...,None]>.02,g,mean); g=np.clip(g,0,.8)
    out=np.dstack([(srgb(g)*255).astype(np.uint8),(A*255).astype(np.uint8)]); print(kind,'cover',round(float(m.mean()),2)); pack('leaf_'+kind,out,True,6,60,512,True); return out
o=[comp('needle','pine',16,.46,(.040,.062,.018),.9,.30,1),comp('oak','ash',26,.55,(.036,.055,.016),.85,.33,2),comp('olive','ash',30,.42,(.085,.10,.058),.55,.36,3),comp('cyp','pine',22,.40,(.022,.038,.013),.8,.34,4,True),comp('laurel','ash',30,.62,(.040,.066,.016),1.,.33,5)]
cv2.imwrite('/tmp/m.jpg',np.hstack([cv2.resize((i[...,:3]*(i[...,3:]/255.)+200*(1-i[...,3:]/255.)).astype(np.uint8)[...,::-1],(360,360),interpolation=cv2.INTER_AREA) for i in o]))
