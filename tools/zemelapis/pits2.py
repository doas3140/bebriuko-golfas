from base import *
import pickle,os
# Bunkers read off the club's hole plans, as map positions. The plans are not
# public; bunkeriai.json holds what was measured on them. Delete it to redo that.
F=os.path.dirname(os.path.realpath(__file__))+'/bunkeriai.json'
if not os.path.exists(F):
    from reg import feats
    fit=json.load(open('fit.json'));cand=[]
    for n in range(1,19):
        r=fit[str(n)];m=complex(*r['m']);t=complex(*r['t'])
        for u,v,a,_,_ in feats(n)[3]:
            q=m*(u-1j*v)+t;cand.append((float(q.real-E0),float(N1-q.imag),float(a*abs(m)**2),n))
    json.dump(cand,open(F,'w'))
cand=[tuple(q) for q in json.load(open(F))]
old=pickle.load(open('pits.pkl','rb'))
for p in old:
    if p[4]>.4 and p[3]>.66:cand.append((p[0],p[1],p[2],0))
f=cv2.GaussianBlur(im,(0,0),.7).astype(float);out=[]
def dipof(q):
    mk=raster(q);rim=nd.binary_dilation(mk,iterations=5)&~nd.binary_dilation(mk,iterations=2);return Z[rim].mean()-Z[mk].mean()
for x,z,a,n in cand:
    if any(np.hypot(x-p[0],z-p[1])<6 for p in out):continue
    ci=(x+E0-o[0])/k;cj=(o[1]-(N1-z))/k;r=int(17/k);X0,Y0=int(ci)-r,int(cj)-r;w=f[Y0:Y0+2*r,X0:X0+2*r];lum=w.mean(2)
    best=None
    for th in range(160,236,5):
        g=((lum>th)&(w[...,0]-w[...,2]>8)&(w[...,0]-w[...,2]<85)).astype('uint8');g=cv2.morphologyEx(g,cv2.MORPH_CLOSE,np.ones((5,5)));g=cv2.morphologyEx(g,cv2.MORPH_OPEN,np.ones((9,9)));g=nd.binary_fill_holes(g).astype('uint8')
        kn,l,st,cc=cv2.connectedComponentsWithStats(g)
        if kn<2:continue
        d=[np.hypot(cc[i][0]-r,cc[i][1]-r)*k for i in range(1,kn)];i=1+int(np.argmin([d[j]-min(3,st[j+1,4]*k*k/20) for j in range(kn-1)]))
        if d[i-1]>6.5:continue
        ar=st[i,4]*k*k
        if ar<8 or st[i,0]==0 or st[i,1]==0 or st[i,0]+st[i,2]==2*r or st[i,1]+st[i,3]==2*r:continue
        # edge strength along the outline decides the threshold
        con=max(cv2.findContours((l==i).astype('uint8'),0,1)[0],key=cv2.contourArea)[:,0]
        gx,gy=np.gradient(lum);e=np.hypot(gx,gy)[con[:,1],con[:,0]].mean()
        sc=e*(1-min(.8,abs(np.log(ar/a))*.45))
        if best is None or sc>best[0]:best=(sc,th,ar,(l==i))
    if best is None:print('LOST',n,round(x),round(z),round(a));continue
    F=cv2.resize(cv2.GaussianBlur(best[3].astype('float32'),(0,0),1.3),None,fx=3,fy=3);con=max(cv2.findContours((F>.5).astype('uint8'),0,1)[0],key=cv2.contourArea)
    q=((con[:,0]+.5)/3+[X0,Y0])*k;q=np.stack([o[0]+q[:,0]-E0,N1-(o[1]-q[:,1])],-1).astype('float32');c0=q.mean(0)
    if any(np.hypot(c0[0]-p[0],c0[1]-p[1])<5 for p in out):continue
    out.append((float(c0[0]),float(c0[1]),best[2],a,n,dipof(q),cv2.approxPolyDP(q[:,None],.12,True)[:,0]))
out=[p for p in out if p[5]>.15]
print(len(out))
for p in out:print('h%d %.0f,%.0f photo %.0f plan %.0f dip %.2f n%d'%(p[4],p[0],p[1],p[2],p[3],p[5],len(p[6])))
pickle.dump(out,open('pits2.pkl','wb'))
v=photo.copy()
v=cv2.resize(v,None,fx=2,fy=2)
for p in out:cv2.polylines(v,[np.round(p[6]*4*8).astype(np.int32)],True,(255,0,0),1,shift=3)
for s in sh.values():
    for g in [s['green']]+s['fair']:cv2.polylines(v,[np.round(loc(g)*4*8).astype(np.int32)],True,(255,255,0) if g is not s['green'] else (0,255,255),2,shift=3)
    for t in s['tees'].values():cv2.polylines(v,[np.round(loc(t['box'])*4*8).astype(np.int32)],True,(255,255,255),2,shift=3)
Image.fromarray(v).save('over.png')
Image.fromarray(v[1000:3400,500:4400]).resize((1950,1200),3).save('over1.png')
