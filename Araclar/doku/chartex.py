import sys,os,time; sys.path.insert(0,'/home/claude/work3'); from tx import *
CH='/home/claude/work3/ch/'
def atlas(i,H):
    B=H; h=H//2; c=np.zeros((H,B+h,4),np.uint8); n=np.zeros((H,B+h,3),np.uint8); n[...]=(128,128,200); c[...,3]=255
    c[:, :B,:3]=rd(f'{CH}{i}_body_c.png',(B,B)); nn=rd(f'{CH}{i}_body_n.png',(B,B)); r=rd(f'{CH}{i}_body_r.png',(B,B)); n[:,:B,:2]=nn[...,:2]; n[:,:B,2]=r[...,1]
    c[:h,B:,:3]=rd(f'{CH}{i}_head_c.png',(h,h)); nn=rd(f'{CH}{i}_head_n.png',(h,h)); r=rd(f'{CH}{i}_head_r.png',(h,h)); n[:h,B:,:2]=nn[...,:2]; n[:h,B:,2]=r[...,1]
    f=f'{CH}{i}_opacity_c.png'
    if os.path.exists(f):
        o=cv2.imread(f,cv2.IMREAD_UNCHANGED); o=cv2.resize(o,(h,h),interpolation=cv2.INTER_AREA); a=o[...,3:4].astype(np.float32)/255; m=o[...,:3][o[...,3]>60].mean(0) if (o[...,3]>60).any() else np.array([40,40,40]); rgb=o[...,:3]*a+m*(1-a); c[h:,B:,:3]=rgb[...,::-1]; c[h:,B:,3]=o[...,3]
    return c,n
hero=sys.argv[1].split(','); crowd=sys.argv[2].split(',')
for i in crowd: c,n=atlas(i,1024); a=pack(i+'_c',c,True,6,60,1536,True); b=pack(i+'_n',n,False,8,60,1536); print(i,(a+b)//1024,'K',flush=True)
for i in hero: c,n=atlas(i,2048); a=pack(i+'_hc',c,True,6,60,3072,True); b=pack(i+'_hn',n,False,6,60,1536); print(i,'hero',(a+b)//1024,'K',flush=True)
