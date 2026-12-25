# Random single ground returns on greens, fairways and rough of one club, read
# straight from the laser files -> tests/relief/<club>.json. `npm run test:holes`
# compares the relief of the game with them.
import laspy,numpy as np,json,sys,os,glob,cv2
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.abspath(HERE+'/../..');club=sys.argv[1]
C=json.load(open(f'{HERE}/{club}.json'));O=json.load(open(f'{ROOT}/src/course/data/{club}.json'));E0,N1,W,H,B=[C[k] for k in('E0','N1','W','H','base')]
S=4;rng=np.random.default_rng(7)
def draw(rings):
    m=np.zeros((H*S,W*S),np.uint8)
    for r in rings:cv2.fillPoly(m,[np.round(np.asarray(r,float)*S-.5).astype(np.int32)],1)
    return m
near=lambda m,d:cv2.dilate(m,cv2.getStructuringElement(2,(2*int(d*S)+1,)*2))
# Sand, water, tee pads, bridges and houses are modelled, so they are left out.
skip=near(draw(O['bunkers']),1.5)|near(draw(p['ring'] for p in O['ponds']),4.5)|near(draw(h2 for h in O['holes'] for h2 in h['pads']),1.6)|near(draw(b['ring'] for b in O['buildings']),2)
for s in O['streams']:
    for a,b in zip(s[:-1],s[1:]):cv2.line(skip,tuple(int(v*S) for v in a[:2]),tuple(int(v*S) for v in b[:2]),1,int(2*(a[3]+4.5)*S))
for b in O['bridges']:cv2.circle(skip,(int(b['x']*S),int(b['z']*S)),int((b['length']/2+3)*S),1,-1)
g=draw(h['green'] for h in O['holes']);f=draw(O['fairways']);kind=np.zeros_like(g);kind[near(cv2.resize(f|g,None,fx=.25,fy=.25,interpolation=cv2.INTER_NEAREST).repeat(4,0).repeat(4,1),12)>0]=3
kind[f>0]=2;kind[g>0]=1;kind[skip>0]=0
got={1:[],2:[],3:[]};rate={1:.02,2:.002,3:.002} if club!='klaipeda' else {1:.1,2:.01,3:.01}
for t in sorted(glob.glob(f'{ROOT}/reference/duomenys/darbas/{club}/r_*.npz')):
    with laspy.open(f'{ROOT}/reference/duomenys/lidar/'+os.path.basename(t)[2:-4]+'.laz') as l:
        for p in l.chunk_iterator(4_000_000):
            i=np.flatnonzero((np.asarray(p.classification)==2)&(rng.random(len(p))<max(rate.values())));x=np.asarray(p.x)[i]-E0;y=N1-np.asarray(p.y)[i];z=np.asarray(p.z)[i]-B
            o=(x>1)&(y>1)&(x<W-1)&(y<H-1);x,y,z=x[o],y[o],z[o];k=kind[(y*S).astype(int),(x*S).astype(int)];u=rng.random(len(x))
            for n in got:m=(k==n)&(u<rate[n]/max(rate.values()));got[n].append(np.c_[x,y,z][m])
out={}
for n,name in((1,'g'),(2,'f'),(3,'r')):a=np.concatenate(got[n]);print(club,name,len(a));a=a[rng.permutation(len(a))[:1500]];out[name]=np.round(a,2).tolist()
os.makedirs(f'{ROOT}/tests/relief',exist_ok=True);json.dump(out,open(f'{ROOT}/tests/relief/{club}.json','w'),separators=(',',':'))
