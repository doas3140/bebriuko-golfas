# Raw ground returns (not the gridded means) as an independent check of the game relief
import laspy,numpy as np,json
rng=np.random.default_rng(5);E0,N1=488100,5997750;out=[];q=np.load('stage2.npz');fair=q['fair'];gr=q['greens'];wet=q['wet']
import sys
for t in sys.argv[1:]:
    with laspy.open(f'lid/57_19_{t}.laz') as f:
        for p in f.chunk_iterator(4_000_000):
            k=np.asarray(p.classification)==2;x=np.asarray(p.x)[k]-E0;z=N1-np.asarray(p.y)[k];y=np.asarray(p.z)[k]-100
            ok=(x>5)&(z>5)&(x<1295)&(z<1365);x,z,y=x[ok],z[ok],y[ok];j,i=(z*2).astype(int),(x*2).astype(int)
            for n,m,s in(('g',gr,.05),('f',fair,.004),('r',~gr&~fair&~wet,.0006)):
                w=np.flatnonzero(m[j,i]);w=w[rng.random(len(w))<s];out+=[(n,round(float(x[a]),2),round(float(z[a]),2),round(float(y[a]),2)) for a in w]
json.dump(out,open(f'raw{sys.argv[1]}.json','w'));print(t,len(out))
