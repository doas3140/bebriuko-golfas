# One map of the whole course: relief, surfaces, water and trees.
import numpy as np,json,cv2,heapq
from scipy import ndimage as nd
from PIL import Image
from osm import ways
E0,N1,W,H=488100,5997750,1300,1370   # origin, size in metres; x east, z south
c=.5;w2,h2=int(W/c),int(H/c)
sh={int(k):v for k,v in json.load(open('shapes.json')).items()}
loc=lambda p:(np.asarray(p,float)-[E0,N1])*[1,-1]
def raster(poly,cell=c,shift=8):
    m=np.zeros((int(H/cell),int(W/cell)),np.uint8);p=np.round((np.asarray(poly)/cell-.5)*2**shift).astype(np.int32);cv2.fillPoly(m,[p],1,shift=shift);return m>0
def ring(m,eps,sm=1.2,cell=c):
    f=cv2.GaussianBlur(m.astype('float32'),(0,0),sm);big=cv2.resize(f,None,fx=3,fy=3,interpolation=cv2.INTER_LINEAR);out=[]
    for k in cv2.findContours((big>.5).astype('uint8'),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0]:
        q=cv2.approxPolyDP(((k[:,0]+.5)/3*cell).astype('float32')[:,None],eps,True)[:,0]
        if len(q)>3:out.append(q)
    return sorted(out,key=lambda q:-cv2.contourArea(q))
# ---- relief: average of ground points, holes filled from ever coarser averages
sm=np.zeros(w2*h2);ct=np.zeros(w2*h2);top=np.full(w2*h2,-1.)
for t in(14,15,19,20):
    r=np.load(f'r{t}.npz');sm+=r['sm'];ct+=r['ct'];top=np.maximum(top,r['top'])
sm,ct,top=[a.reshape(h2,w2) for a in(sm,ct,top)]
def pushpull(s,n):
    if min(s.shape)<4:return np.where(n>0,s/np.maximum(n,1e-9),s.sum()/max(n.sum(),1e-9))
    a=np.pad(s,((0,s.shape[0]%2),(0,s.shape[1]%2)));b=np.pad(n,((0,n.shape[0]%2),(0,n.shape[1]%2)))
    add=lambda q:q[::2,::2]+q[1::2,::2]+q[::2,1::2]+q[1::2,1::2]
    A,B=add(a),add(b);k=np.minimum(1,1/np.maximum(B,1e-9)) ;lo=pushpull(A*k,B*k)
    up=cv2.resize(lo,(a.shape[1],a.shape[0]),interpolation=cv2.INTER_CUBIC)[:s.shape[0],:s.shape[1]]
    t=np.minimum(n,1);return t*s/np.maximum(n,1e-9)+(1-t)*up
Z=pushpull(sm.astype(float),ct.astype(float));raw=Z.copy()
Z=nd.gaussian_filter(Z,1.0)
greens=np.zeros((h2,w2),bool);fair=greens.copy();tees=greens.copy()
for n,s in sh.items():
    greens|=raster(loc(s['green']))
    for f in s['fair']:fair|=raster(loc(f))
    for t in s['tees'].values():tees|=raster(loc(t['box']))
# ---- photo in map coordinates
o=np.load('full_o.npy');im=np.asarray(Image.open('full.png'));k=o[2]
mx,my=np.meshgrid((np.arange(w2)+.5)*c+E0,(N1-(np.arange(h2)+.5)*c));photo=cv2.remap(im,((mx-o[0])/k-.5).astype('float32'),((o[1]-my)/k-.5).astype('float32'),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
ph=cv2.GaussianBlur(photo,(0,0),1.5).astype(int);R,G,B=ph[...,0],ph[...,1],ph[...,2]
fine=im.astype(int)
