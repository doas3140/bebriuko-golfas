# Finds greens, tee pads and bunkers in the laser brightness and the photo.
# rasti.py <club> writes darbas/<club>/rasta.json, numbered for the outlines.
from bendra import *
I=nd.gaussian_filter(inten,1.0);ch=nd.maximum_filter(nd.gaussian_filter(np.maximum(top-raw,0),1),7);open_=ch<1.2;ok=open_&(nd.uniform_filter((ct>0).astype(float),9)>.5)
w=ok.astype(float);bg=lambda s:nd.gaussian_filter(np.where(ok,I,0),s/c)/np.maximum(nd.gaussian_filter(w,s/c),1e-3)
sd=np.percentile(I[ok],75)-np.percentile(I[ok],50);loc=bg(14);res={}
lit=(I-loc)>C.get('lit',.09)*np.percentile(I[ok],75);lit&=ok;lit=nd.binary_opening(lit,iterations=2)
l,n=nd.label(lit);pads=[];gr=[]
for i,sl in enumerate(nd.find_objects(l),1):
    m=l[sl]==i;a=m.sum()*c*c
    if a<16:continue
    m=np.pad(m,6);o=np.array([sl[1].start-6,sl[0].start-6]);f=cv2.GaussianBlur(m.astype('float32'),(0,0),1.6);con=max(cv2.findContours((cv2.resize(f,None,fx=3,fy=3)>.5).astype('uint8'),0,1)[0] or [np.zeros((1,1,2))],key=len)[:,0]
    q=((con+.5)/3+o)*c;q=cv2.approxPolyDP(q.astype('float32')[:,None],.2,True)[:,0]
    if len(q)<4:continue
    r=cv2.minAreaRect(q);fill=a/max(r[1][0]*r[1][1],1);(gr if a>280 else pads).append(dict(a=round(a),at=np.round(q.mean(0)).tolist(),fill=round(fill,2),ring=np.round(q,2).tolist()))
f=cv2.GaussianBlur(photo,(0,0),1).astype(float);lum=f.mean(2);warm=f[...,0]-f[...,2]
bgp=cv2.GaussianBlur(lum,(0,0),24);sand=(lum>np.maximum(bgp+38,C.get('sandlum',150)))&(warm>5);sand=nd.binary_opening(sand,iterations=1)&(ch<4)
dark=(loc-I)>.03*np.percentile(I[ok],75);l,n=nd.label(nd.binary_closing(sand));bk=[]
for i,sl in enumerate(nd.find_objects(l),1):
    m=l[sl]==i;a=m.sum()*c*c
    if not 14<a<900 or (m&nd.binary_dilation(dark,iterations=2)[sl]).sum()<.4*m.sum():continue
    m=np.pad(m,6);o=np.array([sl[1].start-6,sl[0].start-6]);con=max(cv2.findContours((cv2.resize(cv2.GaussianBlur(m.astype('float32'),(0,0),1),None,fx=3,fy=3)>.5).astype('uint8'),0,1)[0],key=len)[:,0];q=((con+.5)/3+o)*c;h=cv2.contourArea(cv2.convexHull(q.astype('float32')))
    if a/h<.55:continue
    bk.append(dict(a=round(a),at=np.round(q.mean(0)).tolist(),ring=np.round(cv2.approxPolyDP(q.astype('float32')[:,None],.2,True)[:,0],2).tolist()))
json.dump(dict(greens=gr,pads=pads,bunkers=bk),open(D+'rasta.json','w'));print(len(gr),'greens',[(i,g['a'],g['at']) for i,g in enumerate(gr)],'\npads',len(pads),'bunkers',len(bk))
sc=1.9;x0,z0,w_,h_=[float(v) for v in (sys.argv[2:6] or (0,0,W,H))];sc=float(sys.argv[6]) if len(sys.argv)>6 else 1.2;S=(int(w_*sc),int(h_*sc));v=np.clip((photo.astype(float)-30)*1.6,0,255).astype('uint8');v=cv2.warpAffine(v,np.float32([[1/sc/c,0,x0/c],[0,1/sc/c,z0/c]]),S,flags=1|cv2.WARP_INVERSE_MAP);j=I/np.percentile(I[ok],99.6)
u=cv2.cvtColor(cv2.warpAffine((np.clip(j,0,1)**1.5*255).astype('uint8'),np.float32([[1/sc/c,0,x0/c],[0,1/sc/c,z0/c]]),S,flags=1|cv2.WARP_INVERSE_MAP),8)
for v_ in(v,u):
    for k,col in(('greens',(0,255,255)),('pads',(255,255,0)),('bunkers',(255,110,0))):
        for i,g in enumerate(dict(greens=gr,pads=pads,bunkers=bk)[k]):
            cv2.polylines(v_,[np.round((np.array(g['ring'])-[x0,z0])*sc*8).astype(np.int32)],True,col,1,shift=3)
            if k!='bunkers':cv2.putText(v_,str(i),tuple(int(a) for a in (np.array(g['at'])-[x0,z0])*sc+[5,-4]),0,.45,(255,60,60) if k=='greens' else (255,160,255),1)
Image.fromarray(v).save(D+'rasta-p.png');Image.fromarray(u).save(D+'rasta-i.png')
