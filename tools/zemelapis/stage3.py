from base import *
import pickle
q=np.load('stage2.npz');g,fairm,greenm,wet,near=[q[k] for k in('g','fair','greens','wet','near')];P=pickle.load(open('stage2.pkl','rb'))
disc=lambda r:cv2.getStructuringElement(2,(2*int(r/c)+1,)*2)
ph=cv2.GaussianBlur(photo,(0,0),1.5).astype(float);lum=ph.mean(2)
W_=[(t,loc(p)) for t,p in ways()]
# buildings and roads
blds=[];bm=np.zeros((h2,w2),bool);road=bm.copy();path=bm.copy()
for t,p in W_:
    if 'building' in t and (p>0).all() and (p<[W,H]).all():
        m=raster(p);hgt=np.percentile((top-raw)[m],80) if m.any() else 3
        blds.append((p[:-1],float(np.clip(hgt,2.2,12))));bm|=nd.binary_dilation(m,iterations=3)
    if 'highway' in t:
        wd={'secondary':7,'primary':8,'unclassified':5.5,'service':4,'track':3,'path':0}.get(t['highway'],3)
        if wd:
            l=np.zeros((h2,w2),np.uint8);cv2.polylines(l,[np.round(p/c*16).astype(np.int32)],False,1,int(wd/c),shift=4);road|=l>0
# snap roads to their bright surface in the photo
bright=(lum>150)&(ph[...,0]-ph[...,2]>4);road=(nd.binary_dilation(road,iterations=10)&bright&(near>1))|(road&(near>3)&(lum>105))
road=cv2.morphologyEx(cv2.morphologyEx(road.astype('uint8'),cv2.MORPH_CLOSE,disc(2)),cv2.MORPH_OPEN,disc(1))>0
l,n_=nd.label(road);road=np.isin(l,1+np.flatnonzero(nd.sum(road,l,range(1,n_+1))>500))
ch=np.maximum(top-raw,0);ch[bm]=0;ch[road]=0
ch=np.where(ch>38,0,ch);chs=nd.gaussian_filter(ch,1.1)
# ---- single trees: tops of the canopy, window grows with height
trees=[]
cap=nd.maximum_filter(chs,size=5);pk=np.zeros_like(bm)
for lo,hi,r in((1.6,5,1.1),(5,10,1.6),(10,16,2.1),(16,40,2.5)):
    pk|=(chs==nd.maximum_filter(chs,footprint=disc(r)))&(chs>=lo)&(chs<hi)
mk,n_=nd.label(pk)
ws=cv2.watershed(cv2.cvtColor((255-np.clip(chs*8,0,255)).astype('uint8'),cv2.COLOR_GRAY2BGR),np.where(chs>1.3,mk,n_+1).astype(np.int32))
ar=np.bincount(ws[ws>0],minlength=n_+2)[1:n_+1]*c*c;pos=np.array(nd.center_of_mass(pk,mk,range(1,n_+1)));ht=nd.maximum(ch,mk if False else np.where(ws>0,ws,0),range(1,n_+1))
# free standing broad crowns are one tree, not many
blob=nd.binary_opening(ch>2.2,iterations=1);bl,bn=nd.label(blob);bs=nd.sum(blob,bl,range(1,bn+1))*c*c;big={}
for i in range(1,bn+1):
    if 70<bs[i-1]<420:
        sl=nd.find_objects(bl==i)[0] if bn<1 else None
objs=nd.find_objects(bl)
for i in range(1,bn+1):
    if not 60<bs[i-1]<420:continue
    m=(bl[objs[i-1]]==i);hh=max(m.shape)*c;fill=bs[i-1]/(np.pi*hh*hh/4)
    if fill>.6:
        zc,xc=nd.center_of_mass(m);z=(objs[i-1][0].start+zc+.5)*c;x=(objs[i-1][1].start+xc+.5)*c;big[i]=(x,z,float(np.percentile(ch[objs[i-1]][m],97)),float(np.sqrt(bs[i-1]/np.pi)))
print('broad',[tuple(round(v,1) for v in b) for b in big.values() if near[int(b[1]/c),int(b[0]/c)]<60])
green=ph[...,1]-ph[...,2];kinds=[0,0,0]
for i in range(n_):
    j,k_=int(pos[i][0]),int(pos[i][1])
    if bl[j,k_] in big:continue
    x,z,h,r=(k_+.5)*c,(j+.5)*c,float(ht[i]),float(np.clip(np.sqrt(max(ar[i],2)/np.pi),.5,4.5))
    if h<1.8 or wet[j,k_] or (r<1 and h>6):continue
    s=lum[max(0,j-3):j+4,max(0,k_-3):k_+4].min()
    if near[j,k_]<30 and s>92:continue           # gone since the scan
    if (fairm[j,k_] or greenm[j,k_]) and (s>78 or h<4):continue
    leaf=green[max(0,j-2):j+3,max(0,k_-2):k_+3].mean()>10
    kd=1 if h<4.5 else 2 if leaf else 0;kinds[kd]+=1;trees.append((x,z,h,r,kd))
for x,z,h,r in big.values():
    j,k_=int(z/c),int(x/c)
    if near[j,k_]<40 and lum[max(0,j-6):j+7,max(0,k_-6):k_+7].mean()>95:continue
    trees.append((x,z,h,r,3))
print('trees',len(trees),kinds,'big',sum(t[4]==3 for t in trees))
# ---- ground cover, metre grid
canopy=chs>2.5;wood=cv2.morphologyEx(canopy.astype('uint8'),cv2.MORPH_CLOSE,disc(3.5));wood=cv2.morphologyEx(wood,cv2.MORPH_OPEN,disc(3))>0
l,n_=nd.label(wood);wood=np.isin(l,1+np.flatnonzero(nd.sum(wood,l,range(1,n_+1))*c*c>350))&~fairm&~greenm&~road
wdep=nd.distance_transform_edt(wood)*c
hsv=cv2.cvtColor(np.clip(ph,0,255).astype('uint8'),cv2.COLOR_RGB2HSV)
rg=nd.gaussian_filter(ph[...,0]-ph[...,1],3);rb=nd.gaussian_filter(ph[...,0]-ph[...,2],3);lm=nd.gaussian_filter(lum,3)
heath=(rg>1.5)&(rb<34)&(lm>78)&(lm<165)&~wood&~fairm&~greenm&~road&~wet&(near<65)
heath=cv2.morphologyEx(cv2.morphologyEx(heath.astype('uint8'),cv2.MORPH_OPEN,disc(1.5)),cv2.MORPH_CLOSE,disc(2.5))>0
l,n_=nd.label(heath);heath=np.isin(l,1+np.flatnonzero(nd.sum(heath,l,range(1,n_+1))*c*c>70))
dry=(rg>-9)&(lm>88)&~heath&~wood&~fairm&~greenm&~road&~wet
dry=cv2.morphologyEx(dry.astype('uint8'),cv2.MORPH_OPEN,disc(1.5))>0
print('woods %.0f heath %.0f dry %.0f road %.0f m2'%tuple(a.sum()*c*c for a in(wood,heath,dry,road)))
np.savez_compressed('stage3.npz',wood=wood,wdep=wdep.astype('float32'),heath=heath,dry=dry,road=road,chs=chs.astype('float32'),bm=bm)
pickle.dump(dict(trees=trees,blds=blds),open('stage3.pkl','wb'))
v=np.zeros((h2,w2,3),np.uint8);v[:]=(83,149,57);v[dry]=(150,160,80);v[heath]=(179,131,100);v[wood]=(45,90,55);v[fairm]=(138,199,70);v[greenm]=(190,230,110);v[road]=(210,190,150);v[wet]=(50,140,200);v[bm]=(160,70,60)
gy,gx=np.gradient(g,c);s=np.clip(1+(-gx-gy)*1.6,.55,1.45);v=np.clip(v*s[...,None],0,255).astype('uint8');v=cv2.resize(v,None,fx=1.5,fy=1.5,interpolation=cv2.INTER_NEAREST)
for p in P['pits']:cv2.fillPoly(v,[np.round(p[6]*3*8).astype(np.int32)],(240,215,150),shift=3)
for x,z,h,r,kd in trees:cv2.circle(v,(int(x*3),int(z*3)),max(1,int(r*2.4)),[(40,85,60),(60,120,60),(80,135,60),(95,150,50)][kd],-1)
Image.fromarray(v).save('carte.png');Image.fromarray(v[400:3500,250:3500]).resize((1625,1550),3).save('carte_s.png')
