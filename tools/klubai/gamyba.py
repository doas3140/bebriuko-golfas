# Outlines (<club>.json) + laser relief + photo -> src/course/data/<club>.json
from bendra import *
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
r2=lambda a,d=2:np.round(np.asarray(a,float),d).tolist();DEG=np.pi/180
holes=C['holes'];wants=C.get('opts',{})
Z=nd.gaussian_filter(raw,.8);ph=cv2.GaussianBlur(photo,(0,0),1.5).astype(float);lum=ph.mean(2)
G={h['n']:raster(h['green']) for h in holes};greens=np.any(list(G.values()),0)
fair=np.zeros((h2,w2),bool)
for f in C['fairways']:fair|=raster(f)
fair=mo(mo(fair,cv2.MORPH_CLOSE,2),cv2.MORPH_OPEN,2)&~greens
tees=np.zeros_like(fair)
for h in holes:
    for t in h['tees'].values():tees|=raster(t)
near=edt(~(fair|greens|tees))*c
# ---- sand: the outline with the strongest edge in the photo next to each seed
f_=cv2.GaussianBlur(im,(0,0),.7).astype(float);pits=[]
def dipof(q):
    mk,w=local(q);rim=nd.binary_dilation(mk,iterations=5)&~nd.binary_dilation(mk,iterations=2);return Z[w][rim].mean()-Z[w][mk].mean() if mk.any() else 0
lost=0
for s in C['bunkers']:
    s=np.asarray(s,float);sm_=cv2.moments(s.astype('float32')-s[0].astype('float32'));a=cv2.contourArea(s.astype('float32'));cen=s.mean(0) if sm_['m00']==0 else s[0]+[sm_['m10']/sm_['m00'],sm_['m01']/sm_['m00']]
    ci=(cen[0]+E0-P0)/kk;cj=(P1-(N1-cen[1]))/kk;R_=int((np.hypot(*(s-cen).T).max()+5)/kk);X0,Y0=int(ci)-R_,int(cj)-R_;w=f_[Y0:Y0+2*R_,X0:X0+2*R_];lu=w.mean(2);best=None
    seed=np.zeros((2*R_,2*R_),np.uint8);px=np.stack([(s[:,0]+E0-P0)/kk-X0,(P1-N1+s[:,1])/kk-Y0],-1);cv2.fillPoly(seed,[np.round(px).astype(np.int32)],1);seed=seed>0;gy,gx=np.gradient(lu);ed=np.hypot(gx,gy)
    if C.get('sandphoto',1):
        for th in range(120,240,5):
            g=((lu>th)&(w[...,0]-w[...,2]>4)).astype('uint8');g=cv2.morphologyEx(cv2.morphologyEx(g,cv2.MORPH_CLOSE,np.ones((5,5))),cv2.MORPH_OPEN,np.ones((7,7)));g=nd.binary_fill_holes(g)
            l,n_=nd.label(g)
            if not n_:continue
            i=np.bincount(l[seed],minlength=n_+1)[1:].argmax()+1;m=l==i
            if not m.any() or m[0].any() or m[-1].any() or m[:,0].any() or m[:,-1].any():continue
            iou=(m&seed).sum()/(m|seed).sum()
            if iou<.5:continue
            con=max(cv2.findContours(m.astype('uint8'),0,1)[0],key=len)[:,0];sc=ed[con[:,1],con[:,0]].mean()*iou
            if best is None or sc>best[0]:best=(sc,m)
    if best is None:q=s.astype('float32');lost+=1
    else:
        F=cv2.resize(cv2.GaussianBlur(best[1].astype('float32'),(0,0),1.3),None,fx=3,fy=3);con=max(cv2.findContours((F>.5).astype('uint8'),0,1)[0],key=cv2.contourArea);q=((con[:,0]+.5)/3+[X0,Y0])*kk;q=np.stack([P0+q[:,0]-E0,N1-(P1-q[:,1])],-1).astype('float32')
    q=cv2.approxPolyDP(q[:,None],.12,True)[:,0]
    if cv2.contourArea(q)>10 and dipof(q)>.08 and not any(np.hypot(*(q.mean(0)-p.mean(0)))<3 for p in pits):pits.append(q)
print('bunkers',len(pits),'from the photo',len(C['bunkers'])-lost,'dips %s'%np.percentile([dipof(q) for q in pits],[5,50,95]).round(2) if pits else '',flush=True)
sand=np.zeros_like(fair)
for q in pits:m,w=local(q);sand[w]|=m
for n in G:G[n]&=~nd.binary_dilation(sand,iterations=2)
# ---- still water: mapped outlines and holes in the ground returns
canopy0=top-raw;hollow=(nd.gaussian_filter((ct>0).astype(float),1.6)<.3)&(nd.gaussian_filter(np.maximum(canopy0,0),1)<1.2)
bld=np.zeros_like(fair);blds=[]
W_=list(ways())
for t,p in W_:
    if 'building' in t and (p>2).all() and (p<[W-2,H-2]).all():
        p=p[:-1];m,w=local(p)
        if m.sum()*c*c<12:continue
        blds.append((p,float(np.clip(np.percentile(canopy0[w][m],80),2.4,16))));bld[w]|=nd.binary_dilation(m,iterations=3)
river=np.zeros_like(fair);branches=[]
def split(line):
    p=resample(line,3) if len(line)>1 else np.zeros((0,2));keep=(p[:,0]>1)&(p[:,0]<W-1)&(p[:,1]>1)&(p[:,1]<H-1);k=0;o=[]
    for i in range(len(p)+1):
        if i==len(p) or not keep[i] or i and np.hypot(*(p[i]-p[i-1]))>9:
            if i-k>5:o.append(p[k:i])
            k=i if i<len(p) and keep[i] else i+1
    return o
gz=lambda a,s:nd.gaussian_filter1d(a,s,axis=0,mode='nearest')
for rv in C.get('rivers',[]):
    # a break of more than 25 m between given points starts a new reach
    L=np.asarray(rv['line'],float);cut=[0]+[i for i in range(1,len(L)) if np.hypot(*(L[i]-L[i-1]))>25 and rv.get('dense')]+[len(L)]
    for a_,b_ in zip(cut[:-1],cut[1:]):
        for q in split(L[a_:b_]):
            wide=rv['half']>2.5;R=rv['half']*1.6 if wide else 3.5
            for _ in range(3 if wide else 1):
                tg=np.gradient(gz(q,2),axis=0);tg/=np.hypot(*tg.T)[:,None]+1e-9;nr=np.stack([-tg[:,1],tg[:,0]],-1);off=np.arange(-R,R+.1,.25)
                P_=q[:,None]+nr[:,None]*off[None,:,None]
                if wide:
                    wt=at((ct<.5).astype(float),P_)*1.+.02;wt=nd.gaussian_filter(wt,[2,1]);sh_=(wt**2*off).sum(1)/(wt**2).sum(1)
                else:
                    pr=nd.gaussian_filter(at(Z,P_),[2,1.5])+.012*off**2;sh_=off[pr.argmin(1)]
                sh_=nd.gaussian_filter1d(nd.median_filter(sh_,9),2.5);q=q+nr*sh_[:,None]
            off=np.arange(-R-3,R+3.1,.25);prof=nd.gaussian_filter(at(Z,q[:,None]+nr[:,None]*off[None,:,None]),[1.5,.7]);bed=prof[:,np.abs(off)<R].min(1)
            rev=bed[:8].mean()<bed[-8:].mean();b=bed[::-1] if rev else bed;b=np.minimum.accumulate(nd.gaussian_filter1d(b,6));b=nd.gaussian_filter1d(b,5);b=b[::-1] if rev else b
            lev=b+(.12 if wide else .18)
            if wide:hw=(at((ct<.5).astype(float),q[:,None]+nr[:,None]*off[None,:,None])>.5).sum(1)*.125;hw=np.maximum(hw,((prof<lev[:,None]+.05).sum(1))*.125)
            else:hw=(prof[:,np.abs(off)<R]<lev[:,None]+.04).sum(1)*.125
            half=np.clip(nd.gaussian_filter1d(nd.median_filter(hw,9),4),rv['half']*.6,rv['half']*1.35)
            branches.append(dict(p=q,lev=lev,half=half));print('river',len(q),'level %.2f..%.2f'%(lev.min(),lev.max()),'half %.1f..%.1f'%(half.min(),half.max()),flush=True)
            for a,h_ in zip(resample(np.c_[q,half],1)[:,:2],resample(np.c_[q,half],1)[:,2]):cv2.circle(river_:=river.view(np.uint8),(int(a[0]/c),int(a[1]/c)),int((h_+1.5)/c),1,-1)
seeds=[raster(p) for p in C['water']]
auto=mo(mo(hollow&~river&~nd.binary_dilation(bld,iterations=4)&(near>.6),cv2.MORPH_OPEN,2),cv2.MORPH_CLOSE,1.5);l,n_=nd.label(auto)
for i,(sl,ar) in enumerate(zip(nd.find_objects(l),nd.sum(auto,l,range(1,n_+1))*c*c),1):
    m=l==i
    if ar<(120 if near[m].min()<60 else 500) or lum[m].mean()>105:continue
    if any((m&s).sum()>.3*m.sum() for s in seeds):continue
    print('  water found %.0f m2 at'%ar,[round((sl[k].start+sl[k].stop)*c/2) for k in(1,0)]);seeds.append(m)
used=np.zeros_like(fair);ponds=[]
ignore=[raster(p) for p in C.get('notwater',[])]
for m0 in seeds:
    if any((m0&q).sum()>.5*m0.sum() for q in ignore):continue
    m0=m0&~used
    if m0.sum()*c*c<25:continue
    rim=nd.binary_dilation(m0,iterations=5)&~nd.binary_dilation(m0,iterations=1);ins=m0&(ct>.5);lo=np.percentile(Z[rim],10)
    if ins.sum()>40:lo=min(lo,np.percentile(Z[ins],35)+.05)
    lv=lo+.02;m=(m0&(Z<lv+.3))|(hollow&nd.binary_dilation(m0,iterations=5)&(Z<lv+.3));m&=~greens&~(near<.8)|(near<.8)&False|m&(near>=.5)
    m=nd.binary_fill_holes(mo(mo(m,cv2.MORPH_CLOSE,2.5),cv2.MORPH_OPEN,2)) if not (greens&m0).any() else mo(mo(m,cv2.MORPH_CLOSE,1.5),cv2.MORPH_OPEN,2)
    m&=~nd.binary_dilation(greens|tees,iterations=2)&~river&~used;l,n_=nd.label(m)
    for i in range(1,n_+1):
        mi=l==i
        if mi.sum()*c*c<60:continue
        used|=mi;ponds.append((mi,float(lv)));print('  pond %.0f m2 of %.0f level %.2f'%(mi.sum()*c*c,m0.sum()*c*c,lv),nd.center_of_mass(mi)[1]*c//1,nd.center_of_mass(mi)[0]*c//1)
# ---- relief
t=np.clip((near-55)/25,0,1);g=nd.gaussian_filter(raw,.8);g=g*(1-t)+nd.gaussian_filter(raw,5)*t
w=nd.gaussian_filter(tees.astype(float),1);g=g*(1-w)+nd.gaussian_filter(raw,2)*w
wet=np.zeros_like(fair)
for b in branches:
    q=resample(np.c_[b['p'],b['lev'],b['half']],.5);i,j=(q[:,1]/c).astype(int).clip(0,h2-1),(q[:,0]/c).astype(int).clip(0,w2-1);sd=np.ones((h2,w2),bool);sd[i,j]=0;lm=np.zeros((h2,w2));hm=lm.copy();lm[i,j]=q[:,2];hm[i,j]=q[:,3]
    d,(a,e)=nd.distance_transform_edt(sd,return_indices=True);d*=c;lv,hf=lm[a,e],hm[a,e];dep=np.minimum(1.3,.3*hf+.1);bedz=lv-dep*np.clip(1.25-(d/hf)**2,0,1)
    g=np.where(d<hf,np.minimum(np.minimum(g,bedz),lv-.03),g);g=np.where((d>=hf+.5)&(d<hf+4),np.maximum(g,lv+.12),g);wet|=d<hf
for m,lv in ponds:
    di=edt(m)*c;do=edt(~m)*c;g=np.where(m,lv-np.minimum(1.4,.05+.4*di),np.where((do<4)&~wet,np.maximum(g,lv+.03+.03*do),g));wet|=m
# ---- ways: each line follows its bright surface in the photo
road=np.zeros_like(fair);lines=[]
for t_,p in W_:
    k=t_.get('highway')
    if not k or t_.get('tunnel'):continue
    wd=dict(motorway=11,trunk=10,primary=8,secondary=7,tertiary=6.5,unclassified=5.5,residential=5,living_street=5,service=4,track=3,path=2.4,footway=2,cycleway=2.4).get(k,2.4)
    lines.append((p,wd,'fade' if k=='track' else bool(t_.get('bridge'))))
lines+=[(np.asarray(p,float),2.4,False) for p in C.get('paths',[])];crossings=[]
for p,wd,br in lines:
    for q in split(p):
        tg=np.gradient(gz(q,1.5),axis=0);tg/=np.hypot(*tg.T)[:,None]+1e-9;nr=np.stack([-tg[:,1],tg[:,0]],-1);off=np.arange(-4,4.1,.5)
        if wd<9:v=nd.gaussian_filter(at(lum,q[:,None]+nr[:,None]*off[None,:,None]),[3,.8*wd/2]);v=v-.9*np.abs(off);s_=gz(nd.median_filter(off[v.argmax(1)],7),2.5);q=q+nr*s_[:,None]
        l_=np.zeros((h2,w2),np.uint8);
        if br=='fade':
            # field tracks from the map only where the photo still shows them
            sd=(at(lum,q+nr*3.5)+at(lum,q-nr*3.5))/2;on=nd.gaussian_filter1d(at(lum,q)-sd,5)>7
            for i in range(1,len(q)):
                if on[i]:cv2.line(l_,tuple(int(v) for v in q[i-1]/c),tuple(int(v) for v in q[i]/c),1,int(round(wd/c)))
        else:cv2.polylines(l_,[np.round(q/c*16).astype(np.int32)],False,1,max(1,int(round(wd/c))),shift=4)
        road|=l_>0
        d=resample(gz(q,1),.5);iw=wet[(d[:,1]/c).astype(int).clip(0,h2-1),(d[:,0]/c).astype(int).clip(0,w2-1)];l,n_=nd.label(nd.binary_closing(np.pad(iw,8),iterations=6)[8:-8])
        for i in range(1,n_+1):
            k=np.flatnonzero(l==i)
            if len(k)*.5<1 or len(k)*.5>75 or k[0]<3 or k[-1]>len(d)-4:continue
            a,b=d[k[0]],d[k[-1]];crossings.append((a,b,wd))
# mapped bridges are short ways of their own
for p,wd,br in lines:
    if br is True and 2<np.hypot(*(p[-1]-p[0]))<60 and (p>3).all() and (p<[W-3,H-3]).all() and wd<8:
        q=resample(p,.5);w_=wet[(q[:,1]/c).astype(int),(q[:,0]/c).astype(int)]
        if w_.any():k=np.flatnonzero(w_);crossings.insert(0,(q[max(0,k[0]-1)],q[min(len(q)-1,k[-1]+1)],wd))
for a,b in C.get('bridges',[]):crossings.insert(0,(np.array(a,float),np.array(b,float),2.6))
out_b=[]
for a,b,wd in crossings:
    m=(a+b)/2;u=(b-a)/(np.hypot(*(b-a))+1e-9);L=np.hypot(*(b-a))
    if any(np.hypot(m[0]-q['x'],m[1]-q['z'])<6 for q in out_b):continue
    y0=max(float(at(g,a-u*s)) for s in(1,2,3));y1=max(float(at(g,b+u*s)) for s in(1,2,3));y=max(y0,y1)+.06;ext=[1.5,1.5]
    for k,(e,s) in enumerate(((a,-1),(b,1))):
        while ext[k]<7 and float(at(g,e+s*u*ext[k]))<y-.22:ext[k]+=.5
    m=m+u*(ext[1]-ext[0])/2;out_b.append(dict(x=round(m[0],2),z=round(m[1],2),angle=round(float(np.arctan2(u[0],u[1])),4),length=round(L+sum(ext),1),width=min(max(wd,2.6),5),y=round(y,2),kind='wood' if wd<3 else 'concrete'));print('bridge',out_b[-1],'banks %.2f %.2f'%(y0,y1))
road&=~wet&~greens&~tees&~sand&~bld
# ---- trees
ch=np.maximum(canopy0,0);ch[bld]=0;ch[wet]=0;ch=np.where(ch>42,0,ch);ch=nd.grey_opening(ch,size=2);chs=nd.gaussian_filter(ch,1.1);trees=[];pk=np.zeros_like(fair)
for lo,hi,r in((1.6,5,1.1),(5,10,1.6),(10,16,2.1),(16,43,2.5)):pk|=(chs==nd.maximum_filter(chs,footprint=disc(r)))&(chs>=lo)&(chs<hi)
mk,n_=nd.label(pk);ws=cv2.watershed(cv2.cvtColor((255-np.clip(chs*8,0,255)).astype('uint8'),cv2.COLOR_GRAY2BGR),np.where(chs>1.3,mk,n_+1).astype(np.int32));ar=np.bincount(ws[ws>0],minlength=n_+2)[1:n_+1]*c*c;pos=np.array(nd.center_of_mass(pk,mk,range(1,n_+1)));ht=nd.maximum(ch,np.where(ws>0,ws,0),range(1,n_+1))
blob=nd.binary_opening(ch>2.2);bl,bn=nd.label(blob);bs=nd.sum(blob,bl,range(1,bn+1))*c*c;big={}
for i,sl in enumerate(nd.find_objects(bl),1):
    if not 60<bs[i-1]<420:continue
    m=bl[sl]==i;hh=max(m.shape)*c
    if bs[i-1]/(np.pi*hh*hh/4)>.62:zc,xc=nd.center_of_mass(m);big[i]=((sl[1].start+xc+.5)*c,(sl[0].start+zc+.5)*c,float(np.percentile(ch[sl][m],97)),float(np.sqrt(bs[i-1]/np.pi)))
mown=fair|greens|tees;leafy=nd.uniform_filter(ph[...,1]-ph[...,2],5);bright=nd.minimum_filter(lum,7);kinds=[0]*4;lim=wants.get('leaf',10)
teeat=edt(~tees)*c;grat=edt(~greens)*c
for i in range(n_):
    j,k=int(pos[i][0]),int(pos[i][1]);x,z,h,r=(k+.5)*c,(j+.5)*c,float(ht[i]),float(np.clip(np.sqrt(max(ar[i],2)/np.pi),.5,4.5))
    if bl[j,k] in big or h<1.8 or wet[j,k] or r<1 and h>6 or mown[j,k] or road[j,k] and h<5 or teeat[j,k]<2.6 or grat[j,k]<2 or near[j,k]<25 and bright[j,k]>wants.get('gone',105):continue
    kd=1 if h<4.5 else 2 if leafy[j,k]>lim else 0;kinds[kd]+=1;trees.append((x,z,h,r,kd))
for x,z,h,r in big.values():
    j,k=int(z/c),int(x/c)
    if mown[j,k] or teeat[j,k]<r*.5+2.6 or grat[j,k]<r*.5 or near[j,k]<25 and lum[max(0,j-6):j+7,max(0,k-6):k+7].mean()>125:continue
    kinds[3]+=1;trees.append((x,z,h,min(r,9),3))
# ---- ground cover
wood=mo(mo(chs>2.5,cv2.MORPH_CLOSE,3.5),cv2.MORPH_OPEN,3);l,n_=nd.label(wood);wood=np.isin(l,1+np.flatnonzero(nd.sum(wood,l,range(1,n_+1))*c*c>350))&~mown&~road&~wet&~bld;wdep=edt(wood)*c
rg=nd.gaussian_filter(ph[...,0]-ph[...,1],3);lm=nd.gaussian_filter(lum,3);dry=mo((rg>wants.get('dry',-9))&(lm>wants.get('drylum',88))&~wood&~mown&~road&~wet,cv2.MORPH_OPEN,1.5)
print('trees',len(trees),kinds,'woods %.0f dry %.0f road %.0f m2'%tuple(a.sum()*c*c for a in(wood,dry,road)),flush=True)
# ---- lines of play
zat=lambda x,z:float(at(g,np.array([x,z],float)));out=dict(origin=[E0,N1],size=[W,H],name=C['name'],fairways=[r2(p) for p in ring(fair,.22,1.5) if cv2.contourArea(p)>120],bunkers=[r2(q) for q in pits],streams=[],ponds=[dict(level=round(lv,2),ring=r2(ring(m,.3,1.5)[0])) for m,lv in ponds],buildings=[dict(h=round(h,1),ring=r2(p,1)) for p,h in blds],bridges=out_b,holes=[])
for b in branches:
    a=np.c_[b['p'],b['lev'],b['half']];a=r2(np.r_[a[::2],a[-1:]]);out['streams'].append([p for i,p in enumerate(a) if not i or p[:2]!=a[i-1][:2]])
slope=np.gradient(nd.gaussian_filter(g,1.5),c);steep=nd.maximum_filter(np.hypot(*slope),5);block=nd.binary_dilation(wood,iterations=4)
_gy,_gx=np.gradient(nd.gaussian_filter(g,1),c);fl_=np.hypot(_gx,_gy);plats=[]
for li,it_ in((.045,3),(.045,6),(.03,3),(.03,5),(.022,3),(.016,3)):
    f0=nd.binary_opening((fl_<li)&~greens&~wet&~road&(near<30),iterations=it_);fl,fn=nd.label(f0)
    for i,sl in enumerate(nd.find_objects(fl),1):
        m=fl[sl]==i;a=m.sum()*c*c
        if not 28<a<420:continue
        r=cv2.minAreaRect(max(cv2.findContours(m.astype('uint8'),0,2)[0],key=len));w=(np.array(r[1])+1)*c
        if w.min()<3.5 or a/w.prod()<.72:continue
        o=np.array([sl[1].start+.5,sl[0].start+.5]);plats.append(((np.array(r[0])+o)*c,cv2.boxPoints((r[0],(r[1][0]+1.8,r[1][1]+1.8),r[2]))*c+o*c))
s4=4;sub=lambda a:a[s4//2::s4,s4//2::s4]
def graph(own,line):
    cl=edt(own)*c;l_=np.ones((h2,w2),np.uint8);cv2.polylines(l_,[np.round(np.array(line)/c).astype(np.int32)],False,0,1);away=edt(l_)*c
    C_=sub(np.where(own,1+2/(cl+1.5),np.where(wood|(chs>4),20,2.6))*(1+(np.maximum(away-8,0)/14)**2));hh,ww=C_.shape;ix=np.arange(hh*ww).reshape(hh,ww);I=[];J=[];V=[]
    for dy,dx in((0,1),(1,0),(1,1),(1,-1),(1,2),(2,1),(1,-2),(2,-1)):a=ix[:hh-dy,max(0,-dx):ww-max(0,dx)];b=ix[dy:,max(0,dx):ww+min(0,dx)];I.append(a.ravel());J.append(b.ravel());V.append(((C_.ravel()[a]+C_.ravel()[b])/2*np.hypot(dx,dy)).ravel())
    return coo_matrix((np.concatenate(V),(np.concatenate(I),np.concatenate(J))),(hh*ww,)*2).tocsr(),ww
lf,_n=nd.label(fair);bad=[]
for h in holes:
    n=h['n'];line=np.asarray(h['line'],float);gm=G[n];mid=np.array(nd.center_of_mass(gm))[::-1]*c+c/2
    ed=edt(gm)*c;J_,I_=np.nonzero(ed>min(3.4,ed.max()*.8));px,pz=(I_+.5)*c,(J_+.5)*c;w_=(np.maximum(steep[J_,I_],.018)*100+.12*np.hypot(px-mid[0],pz-mid[1])).argmin();pin=np.array([px[w_],pz[w_]]);psl=steep[J_[w_],I_[w_]]*100
    ts={};pads=[];ue_={};note=[]
    for k,b in h['tees'].items():
        b=np.array(cv2.boxPoints(cv2.minAreaRect(np.asarray(b,'float32'))));mb=b.mean(0);pl=min(plats,key=lambda p:np.hypot(*(p[0]-mb)));off=np.hypot(*(pl[0]-mb))
        if k in h.get('exact',[]):pass
        elif off<5:b=pl[1]
        else:
            # the flattest 4.5 x 8 m rectangle close to the drawn pad
            U,V=np.meshgrid(np.linspace(-4,4,9),np.linspace(-2.2,2.2,5));best=None
            for an in np.arange(0,180,10)*DEG:
                u_=np.array([np.cos(an),np.sin(an)]);v_=np.array([-u_[1],u_[0]]);P=mb+U[...,None]*u_+V[...,None]*v_
                for dx in np.arange(-5,5.1,1):
                    for dz in np.arange(-5,5.1,1):
                        q=P+[dx,dz];jj=(q[...,1]/c).astype(int).clip(0,h2-1);ii=(q[...,0]/c).astype(int).clip(0,w2-1);sc=np.sort(fl_[jj,ii].ravel())[-9:].mean()+.004*np.hypot(dx,dz)+3*wet[jj,ii].mean()+(chs[jj,ii]>1.5).mean()
                        if best is None or sc<best[0]:best=(sc,mb+[dx,dz],u_,v_)
            sc,mb,u_,v_=best;b=np.array([mb+u_*i*4.5+v_*j*2.6 for i,j in((-1,-1),(1,-1),(1,1),(-1,1))]);note.append(f'{k}: fitted {sc:.3f}')
        e=sorted([b[1]-b[0],b[2]-b[1]],key=lambda v:np.hypot(*v));w1,l1=[np.hypot(*v) for v in e];ue=e[1]/l1;uw=e[0]/w1;w1=np.clip(w1,4.6,13);l1=np.clip(l1,7,36);mb=b.mean(0);pads.append(r2([mb-ue*l1/2-uw*w1/2,mb+ue*l1/2-uw*w1/2,mb+ue*l1/2+uw*w1/2,mb-ue*l1/2+uw*w1/2]))
        rest=lambda p:np.hypot(*np.diff(np.r_[[p],line[1:-1],[pin]],axis=0).T).sum()
        o_=min((abs(rest(mb+ue*o)-h[k])+abs(o)*.01,o) for o in np.linspace(-l1/2+1.6,l1/2-1.6,41))[1];ts[k]=mb+ue*o_;ue_[k]=ue
    for p_ in pads:
        # a pad is a plane: fit it to the raw returns, and ease out over a metre
        q=np.array(p_);m_,w_l=local(q,12);zz_,xx_=np.nonzero(m_&(ct[w_l]>0));co=np.linalg.lstsq(np.c_[xx_,zz_,np.ones(len(xx_))],raw[w_l][zz_,xx_],rcond=None)[0];t_=np.hypot(co[0],co[1])/c
        if t_>.03:mz,mx_=zz_.mean(),xx_.mean();h0=co@[mx_,mz,1];co[:2]*=.03/t_;co[2]=h0-co[0]*mx_-co[1]*mz
        YY,XX=np.mgrid[0:m_.shape[0],0:m_.shape[1]];wt=np.clip(1.2-edt(~m_)*c/1.0,0,1)*~wet[w_l];wt=wt*wt*(3-2*wt);g[w_l]=g[w_l]*(1-wt)+(co[0]*XX+co[1]*YY+co[2])*wt
    ks=list(ts)
    for ka,kb in zip(ks[:-1],ks[1:]):
        df=min(max(h[ka]-h[kb],0),9)
        if np.hypot(*(ts[ka]-ts[kb]))<min(max(df,1.6),4):
            u=line[1]-ts[ka];ts[kb]=ts[ka]+ue_[ka]*np.sign(ue_[ka]@u or 1)*max(df,1.6);pc=np.array(pads[ks.index(ka)]);
            if cv2.pointPolygonTest(pc.astype('float32'),tuple(map(float,ts[kb])),True)<.8:ts[ka]=pc.mean(0)-ue_[ka]*np.sign(ue_[ka]@u or 1)*1.4;ts[kb]=pc.mean(0)+ue_[ka]*np.sign(ue_[ka]@u or 1)*1.4
    d=resample(np.r_[[ts['white']],line[1:-1],[pin]],2);ids=np.bincount(lf[(d[:,1]/c).astype(int),(d[:,0]/c).astype(int)],minlength=_n+1);own=gm|np.isin(lf,[i for i in range(1,_n+1) if ids[i]>=4])
    A,ww=graph(own,np.r_[[ts['white']],line[1:-1],[pin]]);cell=lambda p:int(p[1]/c/s4)*ww+int(p[0]/c/s4);_,pr=dijkstra(A,indices=cell(pin),return_predecessors=True,directed=False);j=cell(ts['white']);pts=[]
    while j>=0:pts.append(((j%ww+.5)*s4*c,(j//ww+.5)*s4*c));j=pr[j]
    pts=np.array(pts[::-1]);pts[0]=pin;pts[-1]=ts['white']
    if h['par']==3:pts=np.array([pin,ts['white']])
    see=lambda a,b:not block[tuple((np.linspace(a,b,int(np.hypot(*(b-a))*2)+2)[1:-1]/c).astype(int).T[::-1])].any();ta=[pts[0]];i=0
    while i<len(pts)-1:
        k=len(pts)-1
        while k>i+1 and not see(pts[i],pts[k]):k-=1
        i=k;ta.append(pts[i])
    ta=resample(np.array(ta),1);tl=np.r_[0,np.cumsum(np.hypot(*np.diff(ta,axis=0).T))];f=resample(pts,1);f=nd.gaussian_filter1d(f,7,axis=0,mode='nearest') if h['par']>3 else f;f[0]=pin;f[-1]=ts['white'];ln=np.hypot(*np.diff(f,axis=0).T).sum();marks=[];tg=np.gradient(f,axis=0)
    for m in(100,150,200,300,400):
        if m>tl[-1]-60:break
        i=np.hypot(*(f-ta[np.searchsorted(tl,m)]).T).argmin();p=f[i];u=tg[i]/np.hypot(*tg[i]);nr=np.array([-u[1],u[0]]);e=[]
        for sd in(-1,1):
            k=0
            while k<45 and own[int(np.clip((p[1]+sd*nr[1]*k)/c,0,h2-1)),int(np.clip((p[0]+sd*nr[0]*k)/c,0,w2-1))]:k+=.5
            e.append(r2(p+sd*nr*(max(k,7)+1)))
        marks.append([m,*e[0],*e[1]])
    wl=[];iw=False
    for i,p in enumerate(ta):
        w=wet[int(p[1]/c),int(p[0]/c)]
        if w and not iw and i>12:wl.append([int(round(tl[i])),*r2(p)])
        iw=w
    gr=ring(gm,.12,2)[0];out['holes'].append(dict(n=n,par=h['par'],si=h['si'],**{k:h[k] for k in('white','yellow','red')},pin=r2(pin),green=r2(gr),tees={k:r2(v) for k,v in ts.items()},pads=pads,route=r2(cv2.approxPolyDP(f.astype('float32')[:,None],.8,False)[:,0]),length=round(float(tl[-1]),1),marks=marks,water=wl))
    rest=lambda p:np.hypot(*np.diff(np.r_[[p],line[1:-1],[pin]],axis=0).T).sum()
    print(n,'par',h['par'],'line %.0f path %.0f'%(tl[-1],ln),{k:(round(float(rest(v))),h[k]) for k,v in ts.items()},'green %.0f m2 pin slope %.1f%%'%(gm.sum()*c*c,psl),'climb %.1f'%(zat(*pin)-zat(*ts['white'])),'water',[w[0] for w in wl],*note,flush=True)
# ---- compact layers
step=float(os.environ.get('ZINGSNIS',.7));gx_,gz_=int(W/step)+2,int(H/step)+2;at_=np.meshgrid(np.arange(gz_)*step/c-.5,np.arange(gx_)*step/c-.5,indexing='ij')  # heights every ZINGSNIS metres
node=lambda a:nd.map_coordinates(a.astype(float),at_,order=3,mode='nearest')
Hn=node(g);base=float(np.floor(Hn.min()));qv=np.round((Hn-base)*100);nn=node(near);qv[nn>80]=np.round(qv[nn>80]/4)*4;far=nn>200;qv[far]=np.round(qv[far]/10)*10;qv=qv.astype(np.int32);pd=np.zeros_like(qv);pd[0,1:]=qv[0,:-1];pd[1:,0]=qv[:-1,0];pd[1:,1:]=qv[1:,:-1]+qv[:-1,1:]-qv[:-1,:-1];d=qv-pd;zz=np.where(d>=0,2*d,-2*d-1).astype(np.uint16);zh=zlib.compress(np.concatenate([(zz&255).astype(np.uint8).ravel(),(zz>>8).astype(np.uint8).ravel()]).tobytes(),9)
dn=lambda a:a.reshape(H,2,W,2).mean((1,3))>=.5;cov=np.zeros((H,W),np.uint8);cov[dn(dry)]=1;cov[dn(road)]=3;wm=dn(wood);cov[wm]=10+np.minimum(40,wdep.reshape(H,2,W,2).mean((1,3))[wm]).astype(np.uint8);zc=zlib.compress(cov.tobytes(),9)
T_=[t for t in trees if not(t[4]<3 and wdep[int(t[1]/c),int(t[0]/c)]>26) and near[int(t[1]/c),int(t[0]/c)]<330];T_.sort(key=lambda t:(int(t[1]//32),int(t[0]//32)));a=np.array(T_)
u16=lambda v:np.round(v*10).astype('<u2').tobytes();u8=lambda v:np.round(v).clip(0,255).astype(np.uint8).tobytes();zt=zlib.compress(b''.join([u16(a[:,0]),u16(a[:,1]),u8(a[:,2]*8),u8(a[:,3]*20),u8(a[:,4])]),9);b64=lambda b:base64.b64encode(b).decode()
out['layers']=dict(base=base,cell=step,cols=gx_,rows=gz_,heights=b64(zh),cover=b64(zc),count=len(a),trees=b64(zt))
tx=json.dumps(out,default=float,separators=(',',':'),ensure_ascii=False);open(f'{ROOT}/src/course/data/{club}.json','w').write(tx);print('bytes: heights',len(zh),'cover',len(zc),'trees',len(a),len(zt),'file',len(tx))
# ---- a picture to check by eye
v=np.zeros((h2,w2,3),np.uint8);v[:]=(83,149,57);v[dry]=(150,160,80);v[wood]=(45,90,55);v[fair]=(138,199,70);v[tees]=(170,225,110);v[greens]=(190,230,110);v[road]=(210,190,150);v[wet]=(50,140,200);v[bld]=(160,70,60);gy,gx=np.gradient(g,c);v=np.clip(v*np.clip(1+(-gx-gy)*1.6,.55,1.45)[...,None],0,255).astype('uint8')
for q in pits:cv2.fillPoly(v,[np.round(q*2*8).astype(np.int32)],(240,215,150),shift=3)
for x,z,h_,r,kd in T_:cv2.circle(v,(int(x*2),int(z*2)),max(1,int(r*1.7)),[(40,85,60),(60,120,60),(80,135,60),(95,150,50)][kd],-1)
for h in out['holes']:
    cv2.polylines(v,[np.round(np.array(h['route'])*2).astype(np.int32)],False,(255,250,230),2);cv2.putText(v,str(h['n']),tuple(int(a*2)+8 for a in h['pin']),0,1.1,(255,40,40),3)
    for k,col in(('white',(255,255,255)),('yellow',(255,220,20)),('red',(240,60,60))):cv2.circle(v,tuple(int(a*2) for a in h['tees'][k]),5,col,-1)
for b in out_b:u=np.array([np.sin(b['angle']),np.cos(b['angle'])])*b['length']/2;cv2.line(v,tuple(int(a) for a in (np.array([b['x'],b['z']])-u)*2),tuple(int(a) for a in (np.array([b['x'],b['z']])+u)*2),(120,60,20),5)
Image.fromarray(v).save(D+'zemelapis.png')
