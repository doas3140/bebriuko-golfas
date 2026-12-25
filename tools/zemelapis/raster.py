import laspy,numpy as np,sys
E0,E1,N0,N1=488100,489400,5996380,5997750;c=.5
W=int((E1-E0)/c);H=int((N1-N0)/c)
t=sys.argv[1];sm=np.zeros(W*H);ct=np.zeros(W*H,np.int32);top=np.full(W*H,-1.,np.float32);cls={}
with laspy.open(f'lid/57_19_{t}.laz') as f:
    h=f.header;print(t,h.creation_date,h.version,h.point_format.id,h.mins,h.maxs,h.point_count)
    for p in f.chunk_iterator(4_000_000):
        x=np.asarray(p.x);y=np.asarray(p.y);z=np.asarray(p.z,np.float64);k=np.asarray(p.classification)
        if 'g' not in cls and 'gps_time' in p.point_format.dimension_names:cls['g']=float(p.gps_time[0])
        for a,b in zip(*np.unique(k,return_counts=True)):cls[int(a)]=cls.get(int(a),0)+int(b)
        i=((x-E0)/c).astype(int);j=((N1-y)/c).astype(int);ok=(i>=0)&(j>=0)&(i<W)&(j<H);q=j*W+i
        g=ok&(k==2);sm+=np.bincount(q[g],z[g]-100,W*H);ct+=np.bincount(q[g],minlength=W*H).astype(np.int32)
        v=ok&(k!=7)&(k!=18);np.maximum.at(top,q[v],(z[v]-100).astype(np.float32))
print(t,cls);np.savez(f'r{t}.npz',sm=sm,ct=ct,top=top)
