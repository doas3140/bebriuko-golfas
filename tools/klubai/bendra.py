# Shared frame of one club: relief, laser brightness, canopy and photo, all in
# metres east (x) and south (z) of the corner in <club>.json. Cells of 0.5 m.
import json,sys,os,glob,zlib,base64,numpy as np,cv2
from scipy import ndimage as nd
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.abspath(HERE+'/../..')
club=sys.argv[1];C=json.load(open(f'{HERE}/{club}.json'));E0,N1,W,H,B=[C[k] for k in('E0','N1','W','H','base')]
c=.5;w2,h2=int(W/c),int(H/c);D=f'{ROOT}/reference/duomenys/darbas/{club}/';os.makedirs(D,exist_ok=True)
disc=lambda r:cv2.getStructuringElement(2,(2*int(r/c)+1,)*2)
mo=lambda m,op,r:cv2.morphologyEx(np.ascontiguousarray(m).astype('uint8'),op,disc(r))>0
def raster(poly,cell=c,shift=8):
    m=np.zeros((int(H/cell),int(W/cell)),np.uint8);p=np.round((np.asarray(poly,float)/cell-.5)*2**shift).astype(np.int32);cv2.fillPoly(m,[p],1,shift=shift);return m>0
def edt(m):return cv2.distanceTransform(np.ascontiguousarray(m).astype('uint8'),cv2.DIST_L2,cv2.DIST_MASK_PRECISE).astype(float)
def local(poly,pad=8):
    # mask of a small outline and its window on the map
    q=np.asarray(poly,float)/c;x0,z0=np.maximum(np.floor(q.min(0)).astype(int)-pad,0);x1,z1=np.minimum(np.ceil(q.max(0)).astype(int)+pad,[w2,h2]);m=np.zeros((z1-z0,x1-x0),np.uint8);cv2.fillPoly(m,[np.round((q-[x0,z0]-.5)*256).astype(np.int32)],1,shift=8);return m>0,(slice(z0,z1),slice(x0,x1))
def ring(m,eps,sm=1.2,cell=c):
    f=cv2.GaussianBlur(m.astype('float32'),(0,0),sm);big=cv2.resize(f,None,fx=3,fy=3,interpolation=cv2.INTER_LINEAR);out=[]
    for k in cv2.findContours((big>.5).astype('uint8'),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0]:
        q=cv2.approxPolyDP(((k[:,0]+.5)/3*cell).astype('float32')[:,None],eps,True)[:,0]
        if len(q)>3:out.append(q)
    return sorted(out,key=lambda q:-cv2.contourArea(q))
def resample(p,st):
    p=np.asarray(p,float);d=np.r_[0,np.cumsum(np.hypot(*np.diff(p[:,:2],axis=0).T))];s=np.linspace(0,d[-1],max(2,int(d[-1]/st)+1));return np.stack([np.interp(s,d,p[:,i]) for i in range(p.shape[1])],-1)
def at(a,p):
    v=nd.map_coordinates(a,[np.atleast_1d(p[...,1]/c-.5),np.atleast_1d(p[...,0]/c-.5)],order=1,mode='nearest');return v if p.ndim>1 else v[0]
def pushpull(s,n):
    # mean of the ground returns; gaps are filled from ever coarser means
    if min(s.shape)<4:return np.where(n>0,s/np.maximum(n,1e-9),s.sum()/max(n.sum(),1e-9))
    a=np.pad(s,((0,s.shape[0]%2),(0,s.shape[1]%2)));b=np.pad(n,((0,n.shape[0]%2),(0,n.shape[1]%2)))
    add=lambda q:q[::2,::2]+q[1::2,::2]+q[::2,1::2]+q[1::2,1::2]
    A,Q=add(a),add(b);k=np.minimum(1,1/np.maximum(Q,1e-9));lo=pushpull(A*k,Q*k)
    up=cv2.resize(lo,(a.shape[1],a.shape[0]),interpolation=cv2.INTER_CUBIC)[:s.shape[0],:s.shape[1]]
    t=np.minimum(n,1);return t*s/np.maximum(n,1e-9)+(1-t)*up
if not os.path.exists(D+'dtm.npz'):
    sm=ct=it=0;top=np.full(w2*h2,-99.)
    for f in sorted(glob.glob(D+'r_*.npz')):r=np.load(f);sm=sm+r['sm'];ct=ct+r['ct'];it=it+r['it'];top=np.maximum(top,r['top'])
    sm,ct,it,top=[a.reshape(h2,w2).astype(float) for a in(sm,ct,it,top)];raw=pushpull(sm,ct)
    np.savez(D+'dtm.npz',raw=raw.astype('float32'),I=pushpull(it,ct).astype('float32'),top=np.where(top<-50,raw,top).astype('float32'),ct=ct.astype('float32'))
_d=np.load(D+'dtm.npz');raw,inten,top,ct=[_d[k].astype(float) for k in('raw','I','top','ct')]
_K=f'{ROOT}/reference/klubai/{C["photo"]}/';im=np.asarray(Image.open(_K+'oro-nuotrauka.jpg'));_j=json.load(open(_K+'oro-nuotrauka.json'));P0,P1,kk=_j['E0'],_j['N1'],_j['res']
photo=cv2.warpAffine(im,np.float32([[c/kk,0,(E0-P0+c/2)/kk-.5],[0,c/kk,(P1-N1+c/2)/kk-.5]]),(w2,h2),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP)
def ways():
    # OpenStreetMap ways in the local frame
    sys.path.insert(0,HERE+'/../zemelapis')
    from geo import lks
    o=json.load(open(f'{ROOT}/reference/duomenys/osm/{club}.json'))['elements'];n={e['id']:(e['lat'],e['lon']) for e in o if e['type']=='node'}
    for e in o:
        if e['type']=='way' and e.get('tags'):
            p=[lks(*n[i]) for i in e['nodes'] if i in n]
            if len(p)>1:yield e['tags'],(np.array(p)-[E0,N1])*[1,-1]
