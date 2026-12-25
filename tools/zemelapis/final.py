from base import *
import pickle
disc=lambda r:cv2.getStructuringElement(2,(2*int(r/c)+1,)*2)
mo=lambda m,op,r:cv2.morphologyEx(m.astype('uint8'),op,disc(r))>0
# ---- tidy outlines
fair=mo(mo(fair,cv2.MORPH_CLOSE,4),cv2.MORPH_OPEN,4)
G={}
for n,s in sh.items():G[n]=raster(loc(s['green']));G[n]=mo(mo(G[n],cv2.MORPH_CLOSE,6),cv2.MORPH_OPEN,3)
greens=np.any(list(G.values()),0)
pits=[p for p in pickle.load(open('pits2.pkl','rb')) if p[2]>15]
for x,z,ln,wd,a in((674,616.5,3.4,2.4,.5),(585,694,3.3,2.5,-.6)):
    t=np.linspace(0,2*np.pi,15)[:-1];r=1+.12*np.sin(3*t);pits.append((x,z,28,28,4,0,np.stack([x+r*(ln*np.cos(t)*np.cos(a)-wd*np.sin(t)*np.sin(a)),z+r*(ln*np.cos(t)*np.sin(a)+wd*np.sin(t)*np.cos(a))],-1).astype('float32')))
# ---- water
W_=[(t,loc(p)) for t,p in ways()]
def resample(p,st):
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];s=np.linspace(0,d[-1],max(2,int(d[-1]/st)+1));return np.stack([np.interp(s,d,p[:,i]) for i in(0,1)],-1)
def at(a,p):return nd.map_coordinates(a,[p[:,1]/c-.5,p[:,0]/c-.5],order=1,mode='nearest')
Zs=nd.gaussian_filter(Z,.7);branches=[]
for t,p in W_:
    if 'waterway' not in t or t.get('tunnel'):continue
    ins=(p[:,0]>5)&(p[:,0]<W-5)&(p[:,1]>5)&(p[:,1]<H-5)
    if not ins.any():continue
    q=resample(p,3);q=q[(q[:,0]>2)&(q[:,0]<W-2)&(q[:,1]>2)&(q[:,1]<H-2)]
    if len(q)<3:continue
    big=t['waterway']=='stream';R=5 if big else 3.5
    # snap to the bottom of the measured channel
    tg=np.gradient(q,axis=0);tg/=np.hypot(*tg.T)[:,None]+1e-9;nr=np.stack([-tg[:,1],tg[:,0]],-1);off=np.arange(-R,R+.1,.25)
    prof=np.stack([at(Zs,q+nr*o_) for o_ in off],1);pr=nd.gaussian_filter(prof,[2,1.5]);pr=pr+.012*off**2
    i=pr.argmin(1);sh_=nd.gaussian_filter1d(nd.median_filter(off[i],9),2.5);q=q+nr*sh_[:,None]
    prof=np.stack([at(Zs,q+nr*o_) for o_ in np.arange(-7,7.1,.25)],1);bed=nd.minimum_filter1d(prof[:,20:37].min(1),3)
    # water falls steadily downstream
    if bed[:5].mean()<bed[-5:].mean():rev=True
    else:rev=False
    b=bed[::-1] if rev else bed;b=np.minimum.accumulate(nd.gaussian_filter1d(b,6));b=nd.gaussian_filter1d(b,4);b=b[::-1] if rev else b
    lev=b+(.22 if big else .16)
    wdt=((prof<lev[:,None]+.04)[:,20:37]).sum(1)*.25/2;half=np.clip(nd.gaussian_filter1d(nd.median_filter(wdt,9),4),1.3 if big else .6,2.6 if big else 1.2)
    branches.append(dict(big=big,p=q,lev=lev,half=half));print(t.get('name','ditch'),len(q),'level %.2f..%.2f'%(lev.min(),lev.max()),'half %.1f..%.1f'%(half.min(),half.max()),'bank %.2f'%np.median(prof[:,[8,-9]].mean(1)-lev))
# ponds: dark water near the OSM outline
ph=cv2.GaussianBlur(photo,(0,0),1.5).astype(int);dark=ph.mean(2)<78;blue=(ph[...,2]>ph[...,0]+6)
ponds=[]
for t,p in W_:
    if t.get('landuse')!='basin':continue
    x,z=p.mean(0)
    if not(600<x<840 and 580<z<720):continue
    m0=raster(p);m=(dark&blue&nd.binary_dilation(m0,iterations=8))|nd.binary_erosion(m0,iterations=6);m=mo(mo(m,cv2.MORPH_CLOSE,2),cv2.MORPH_OPEN,2);l,_=nd.label(m);m=l==l[int(z/c),int(x/c)] if l[int(z/c),int(x/c)] else l==np.bincount(l[l>0]).argmax()
    rim=nd.binary_dilation(m,iterations=5)&~nd.binary_dilation(m,iterations=1);lev=np.percentile(Z[rim],12)-.12
    ponds.append((m,lev));print('pond %.0f m2 osm %.0f level %.2f rim %.2f'%(m.sum()*c*c,m0.sum()*c*c,lev,np.median(Z[rim])))
# ---- relief
near=nd.distance_transform_edt(~(fair|greens|tees))*c
g=nd.gaussian_filter(Z,1.0);t=np.clip((near-55)/25,0,1);g=g*(1-t)+nd.gaussian_filter(Z,5)*t
wg=nd.gaussian_filter(greens.astype(float),2);g=g*(1-wg)+nd.gaussian_filter(Z,3)*wg
wt=nd.gaussian_filter(tees.astype(float),1);g=g*(1-wt)+nd.gaussian_filter(Z,2)*wt
yy,xx=np.mgrid[0:h2,0:w2]*c+c/2
wet=np.zeros_like(greens)
for b in branches:
    q=resample(b['p'],.5);s=np.linspace(0,1,len(q));f=lambda v:np.interp(s,np.linspace(0,1,len(v)),v);L,HF=f(b['lev']),f(b['half'])
    i,j=(q[:,1]/c).astype(int).clip(0,h2-1),(q[:,0]/c).astype(int).clip(0,w2-1);seed=np.ones((h2,w2),bool);seed[i,j]=0;lm=np.zeros((h2,w2));hm=lm.copy();lm[i,j]=L;hm[i,j]=HF
    d,(a,e)=nd.distance_transform_edt(seed,return_indices=True);d*=c;lv,hf=lm[a,e],hm[a,e]
    r=d/hf;bed=lv-.38*np.clip(1.25-r*r,0,1);g=np.where(d<hf,np.minimum(g,bed),np.where(d<hf+1,np.minimum(g,lv+.02+(g-lv).clip(0)*((d-hf)).clip(0,1)),g))
    # keep the banks above the water
    g=np.where((d>=hf+.5)&(d<hf+4),np.maximum(g,lv+.12),g);wet|=d<hf
# the measured surface beside the open water is flat about 0.2 m above the
# lowest returns: that is the true level, and it reaches a metre further out
ponds=[(nd.distance_transform_edt(~m)*c<1,lv+.17) for m,lv in ponds]
for m,lv in ponds:
    di=nd.distance_transform_edt(m)*c;do=nd.distance_transform_edt(~m)*c
    g=np.where(m,lv-np.minimum(1.4,.05+.4*di),np.where(do<4,np.maximum(g,lv+.03+.03*do),g));wet|=m
np.savez_compressed('stage2.npz',g=g.astype('float32'),fair=fair,greens=greens,wet=wet,near=near.astype('float32'))
pickle.dump(dict(pits=pits,branches=branches,ponds=ponds,G=G),open('stage2.pkl','wb'))
gy,gx=np.gradient(g,c);s=np.clip(.5+(-gx*4-gy*4)/np.sqrt(1+16*(gx**2+gy**2))*.6,0,1)
v=np.stack([s*255]*3,-1).astype('uint8');v[wet]=(60,130,220);v[greens&~nd.binary_erosion(greens,iterations=2)]=(80,255,80)
Image.fromarray(v[500:1900,250:2300]).save('hs2.png')
