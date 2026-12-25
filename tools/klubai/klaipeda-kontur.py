# Outlines of National Golf Resort from OpenStreetMap, completed by hand from
# the laser image: 12th green, 10th fairway, a few tees.
import sys;sys.argv=['','klaipeda']
from bendra import *
card=dict(white=[545,383,481,399,209,483,460,160,537,497,192,490,182,349,133,374,400,284],yellow=[522,347,443,388,198,481,427,154,512,494,105,468,165,347,119,331,374,257],red=[448,253,359,354,182,419,351,136,445,431,87,410,150,290,101,268,304,213])
par=[5,4,4,4,3,5,4,3,5,5,3,5,3,4,3,4,4,4];si=[9,15,1,13,11,7,3,17,5,10,18,8,12,14,16,2,4,6]
W_=list(ways());g=lambda k:[p for t,p in W_ if t.get('golf')==k];r=lambda a:np.round(a,2).tolist();op=lambda p:p[:-1] if np.allclose(p[0],p[-1]) else p
G,T,F=g('green'),g('tee'),g('fairway');L={int(t['ref']):p for t,p in W_ if t.get('golf')=='hole'}
own=dict(zip(range(1,19),[6,5,3,2,14,4,15,13,1,16,8,None,9,10,11,12,7,0]));a=np.linspace(0,2*np.pi,25)[:-1]
greens={n:op(G[i]) if i is not None else np.stack([637+11.5*np.cos(a),1735.5+11.5*np.sin(a)],-1) for n,i in own.items()}
L[12][-1]=[637,1735.5]
box=lambda x,z,w=7,l=9:np.array([[x-w/2,z-l/2],[x+w/2,z-l/2],[x+w/2,z+l/2],[x-w/2,z+l/2]])
near=lambda x,z:min(T,key=lambda t:np.hypot(*(t.mean(0)-[x,z])))
tees={1:(12,13,14),2:(0,3,42),3:(box(760.5,655,5,8),19,box(733,547)),4:(2,1,11),5:(9,9,8),6:(17,17,near(840,452)),7:(21,22,near(727,828)),8:(39,39,40),9:(26,25,24),10:(43,43,45),11:(box(637.5,1294,7,16),)*3,12:(31,31,30),13:(33,33,32),14:(34,34,35),15:(46,46,47),16:(36,37,38),17:(27,28,5),18:(4,7,6)}
fw=[op(f) for f in F]+[np.array([(352,1080),(370,1082),(395,1104),(432,1132),(470,1154),(520,1160),(557,1151),(560,1167),(526,1181),(470,1186),(425,1178),(408,1150),(385,1126),(362,1112),(350,1095)])]
rng=raster([(430,870),(520,720),(690,690),(720,790),(620,950),(520,960)])
bk=[op(b) for b in g('bunker') if cv2.contourArea(b.astype('float32'))<900 and not rng[int(np.clip(b.mean(0)[1]*2,0,h2-1)),int(np.clip(b.mean(0)[0]*2,0,w2-1))]]
bk+=[op(p) for t,p in W_ if t.get('natural')=='sand' and cv2.contourArea(p.astype('float32'))<900]
C['holes']=[dict(n=n,par=par[n-1],si=si[n-1],**{k:round(card[k][n-1]*.9144) for k in card},green=r(greens[n]),tees={k:r(op(t) if not isinstance(t,int) else op(T[t])) for k,t in zip(card,tees[n])},line=r(L[n])) for n in range(1,19)]
C['holes'][10]['white']=105   # no pad 176 m away exists on the ground
C['fairways']=[r(f) for f in fw];C['bunkers']=[r(b) for b in bk];C['water']=[r(op(b)) for b in g('water_hazard')+g('lateral_water_hazard')]
C['rivers']=[dict(line=r(p),half=6) for t,p in W_ if t.get('waterway')=='river' and ((p>[-300,-300])&(p<[W+300,H+300])).all(1).any()]
C['rivers']=[dict(line=r([q for q in resample(x['line'],8) if -8<q[0]<W+8 and -8<q[1]<H+8]),half=6) for x in C['rivers']]
json.dump(C,open(HERE+'/klaipeda.json','w'),separators=(',',':'))
print({k:len(v) for k,v in C.items() if isinstance(v,list)},[len(x['line']) for x in C['rivers']])
