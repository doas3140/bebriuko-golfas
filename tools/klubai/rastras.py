# half-metre rasters of one laser square: ground height, laser brightness, canopy top
import laspy,numpy as np,sys,json
import os;HERE=os.path.dirname(os.path.abspath(__file__));club,t=sys.argv[1:3];C=json.load(open(f'{HERE}/{club}.json'));R=HERE+'/../../reference/duomenys/';D=R+f'darbas/{club}/';os.makedirs(D,exist_ok=True);E0,N1,W_,H_=C['E0'],C['N1'],C['W'],C['H'];c=.5;W=int(W_/c);H=int(H_/c);B=C['base'];n=W*H
sm=np.zeros(n);ct=np.zeros(n,np.int32);sq=np.zeros(n);it=np.zeros(n);ic=np.zeros(n,np.int32);top=np.full(n,-99.,np.float32);cls={}
with laspy.open(R+f'lidar/{t}.laz') as f:
    h=f.header
    for p in f.chunk_iterator(5_000_000):
        x=np.asarray(p.x)-E0;y=N1-np.asarray(p.y);ok=(x>=0)&(y>=0)&(x<W_)&(y<H_);k=np.asarray(p.classification)
        for a,b in zip(*np.unique(k,return_counts=True)):cls[int(a)]=cls.get(int(a),0)+int(b)
        if not ok.any():continue
        x=x[ok];y=y[ok];k=k[ok];z=np.asarray(p.z,np.float64)[ok]-B;v=np.asarray(p.intensity,np.float64)[ok];q=(y/c).astype(int)*W+(x/c).astype(int)
        g=k==2;sm+=np.bincount(q[g],z[g],n);sq+=np.bincount(q[g],z[g]**2,n);ct+=np.bincount(q[g],minlength=n).astype(np.int32);it+=np.bincount(q[g],v[g],n)
        w=(k!=7)&(k!=18);np.maximum.at(top,q[w],z[w].astype(np.float32))
np.savez(D+f'r_{t}.npz',sm=sm,ct=ct,sq=sq,it=it,top=top);print(t,h.creation_date,h.point_count,cls,'ground/cell %.1f'%(ct[ct>0].mean() if ct.any() else 0),flush=True)
