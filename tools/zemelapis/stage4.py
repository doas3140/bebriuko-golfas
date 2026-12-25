from base import *
import pickle,zlib,base64,os
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
q=np.load('stage2.npz');g,fairm,greenm,wet,near=[q[k] for k in('g','fair','greens','wet','near')];P=pickle.load(open('stage2.pkl','rb'))
q3=np.load('stage3.npz');wood,wdep,heath,dry,road,chs=[q3[k] for k in('wood','wdep','heath','dry','road','chs')];P3=pickle.load(open('stage3.pkl','rb'))
card={h['n']:h for h in json.load(open('../../../src/course/scorecard.json'))['holes']};fit=json.load(open('fit.json'))
def resample(p,st):
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];s=np.linspace(0,d[-1],max(2,int(d[-1]/st)+1));return np.stack([np.interp(s,d,p[:,i]) for i in(0,1)],-1)
r2=lambda a,d=2:np.round(np.asarray(a,float),d).tolist()
def zat(x,z):return float(nd.map_coordinates(g,[[z/c-.5],[x/c-.5]],order=1,mode='nearest')[0])
rough=greens=None
out=dict(origin=[E0,N1],size=[W,H])
out['fairways']=[r2(p) for p in ring(fairm,.22,1.5) if cv2.contourArea(p)>150]
out['bunkers']=[r2(p[6]) for p in P['pits']]
out['streams']=[]
for b in P['branches']:
    # thin where the course of the stream allows it
    a=np.c_[b['p'],b['lev'],b['half']][::2];a=np.r_[a,[np.r_[b['p'][-1],b['lev'][-1],b['half'][-1]]]];a=r2(a);out['streams'].append([p for i,p in enumerate(a) if not i or p[:2]!=a[i-1][:2]])
out['ponds']=[dict(level=round(lv,2),ring=r2(ring(m,.3,1.5)[0])) for m,lv in P['ponds']]
out['buildings']=[dict(h=round(h,1),ring=r2(p,1)) for p,h in P3['blds']]
# bridges: mapped footbridges plus the plank seen in the photo by the 13th
br=[]
for t,p in ways():
    if t.get('bridge') and t.get('highway')=='path':
        p=loc(p);d=p[-1]-p[0];L=np.hypot(*d);m=p.mean(0)
        if (m>0).all() and m[0]<W and m[1]<H:br.append((m,np.arctan2(d[0],d[1]),L,3.0,'concrete'))
allp=np.concatenate([b['p'] for b in P['branches']]);tan=np.concatenate([np.gradient(b['p'],axis=0) for b in P['branches']])
i=np.hypot(*(allp-[680.5,375.6]).T).argmin();br.append((allp[i],np.arctan2(tan[i][0],tan[i][1])+np.pi/2,8,1.5,'wood'))
out['bridges']=[]
for m,a,L,wd,k_ in br:
    i=np.hypot(*(allp-m).T).argmin();u=np.array([np.sin(a),np.cos(a)])
    # reach firm ground on both banks
    pr=[(s,zat(*(m+u*s))) for s in np.arange(-11,11.1,.5)];y0=max(z for s,z in pr if -8<=s<=-3);y1=max(z for s,z in pr if 3<=s<=8);y=(y0+y1)/2+.05
    le=next((-s for s,z in reversed(pr) if s<-1.5 and z>y-.22),L/2+1);ri=next((s for s,z in pr if s>1.5 and z>y-.22),L/2+1);le,ri=min(le,9),min(ri,9)
    cm=m+u*(ri-le)/2;out['bridges'].append(dict(x=round(cm[0],2),z=round(cm[1],2),angle=round(float(a),4),length=round(le+ri+1,1),width=wd,y=round(y,2),kind=k_));print('bridge',out['bridges'][-1],'banks %.2f %.2f'%(y0,y1),'osm %.1f'%L)
Gm=P['G'];_j,_i=np.nonzero(pickle.load(open('stage2.pkl','rb'))['G'][11]);_o=np.array([int(_i.mean())-60,int(_j.mean())-60])*c
_p=np.array([(352,590),(375,583),(400,590),(412,615),(425,640),(440,665),(458,690),(462,715),(450,745),(425,755),(402,745),(388,720),(376,690),(374,670),(378,650),(368,625),(352,605)],float)
Gm[11]=nd.gaussian_filter(raster((_p-[266.7,533])/4.444+_o).astype(float),2)>.5
for _q in P['pits']:
    _m=nd.binary_dilation(raster(_q[6]),iterations=2)
    for _n in Gm:Gm[_n]&=~_m
slope=np.gradient(nd.gaussian_filter(g,1.5),c);steep=nd.maximum_filter(np.hypot(*slope),5)
block=nd.binary_dilation(wood,iterations=4)
for m,_ in P['ponds']:block|=m
# ---- lines of play by the cheapest path: fairway centre first
s_=4;sub=lambda a:a[s_//2::s_,s_//2::s_]
def graph(own,line):
    global hh,ww
    F=own;cl=nd.distance_transform_edt(F)*c;cost=np.where(F,1+2/(cl+1.5),np.where(wood|(chs>4),30,2.6))
    if line is not None:
        l_=np.zeros((h2,w2),np.uint8);cv2.polylines(l_,[np.round(np.array(line)/c).astype(np.int32)],False,1,9);cost=np.where(l_>0,200,cost)
    C=sub(cost);hh,ww=C.shape;ix=np.arange(hh*ww).reshape(hh,ww);I=[];J=[];V=[]
    for dy,dx in((0,1),(1,0),(1,1),(1,-1),(1,2),(2,1),(1,-2),(2,-1)):
        a=ix[:hh-dy,max(0,-dx):ww-max(0,dx)];b=ix[dy:,max(0,dx):ww+min(0,dx)];I.append(a.ravel());J.append(b.ravel());V.append((C.ravel()[a]+C.ravel()[b]).ravel()/2*np.hypot(dx,dy))
    return coo_matrix((np.concatenate(V),(np.concatenate(I),np.concatenate(J))),(hh*ww,)*2).tocsr()
ww=sub(wood).shape[1]
cell=lambda p:int(p[1]/c/s_)*ww+int(p[0]/c/s_)
OB={4:[(654,1119),(683,1315),(682,1518),(679,1670),(698,1809),(713,1915)],5:[(846,600),(930,921)],6:[(810,1266),(788,1566),(686,2032),(668,2288)],11:[(420,922),(818,718)]}
out['holes']=[]
# tee platforms are the only flat rectangles of their size in the survey
_gy,_gx=np.gradient(nd.gaussian_filter(g,1),c);plats=[]
for _lim,_it in((.045,3),(.045,6),(.03,3),(.03,5),(.022,3),(.016,3)):
 flat=(np.hypot(_gx,_gy)<_lim)&~greenm&~wet
 flat=nd.binary_opening(flat,iterations=_it);fl,fn=nd.label(flat)
 for _i,_sl in enumerate(nd.find_objects(fl),1):
     _m=fl[_sl]==_i;_a=_m.sum()*c*c
     if not 28<_a<420:continue
     _c,_=cv2.findContours(_m.astype('uint8'),0,2);_r=cv2.minAreaRect(max(_c,key=len));_w=(np.array(_r[1])+1)*c
     if _w.min()<3.5 or _a/_w.prod()<.72:continue
     plats.append(((np.array(_r[0])+[_sl[1].start+.5,_sl[0].start+.5])*c,cv2.boxPoints((_r[0],(_r[1][0]+1.8,_r[1][1]+1.8),_r[2]))*c+np.array([_sl[1].start+.5,_sl[0].start+.5])*c))
print('platforms',len(plats))
for n in range(1,19):
    s=sh[n];pin=loc(s['pin']);gm=P['G'][n]
    # flags stand on the flattest spot near the middle of the green
    gy_,gx_=slope;ed=nd.distance_transform_edt(gm)*c;J_,I_=np.nonzero(ed>3.2);px_,pz_=(I_+.5)*c,(J_+.5)*c;dp=np.hypot(px_-pin[0],pz_-pin[1]);sc=np.maximum(steep[J_,I_],.018)*100+.12*dp;w_=sc.argmin();was=steep[int(pin[1]/c),int(pin[0]/c)]*100;pin=np.array([px_[w_],pz_[w_]]);print('green',n,'slopes p50 %.1f p90 %.1f'%tuple(np.percentile(steep[gm]*100,[50,90])),'pin was %.1f now %.1f moved %.1f'%(was,steep[J_[w_],I_[w_]]*100,dp[w_]));tees={};pads=[];ues={}
    for k_,t in s['tees'].items():
        a=loc(t['at']);b=loc(t['box']);e=[b[1]-b[0],b[2]-b[1]];e.sort(key=lambda v:np.hypot(*v));w1,l1=[np.hypot(*v) for v in e];ue=e[1]/l1;uw=e[0]/w1
        near_=sorted(plats,key=lambda p:np.hypot(*(p[0]-(b.mean(0) if n!=11 else a))))[0];off=np.hypot(*(near_[0]-(b.mean(0) if n!=11 else a)))
        lim=27 if n==11 else 10
        if off<lim:
            b=near_[1];e=[b[1]-b[0],b[2]-b[1]];e.sort(key=lambda v:np.hypot(*v));w1,l1=[np.hypot(*v) for v in e];ue=e[1]/l1;uw=e[0]/w1
        else:  # slide the traced pad onto the flattest ground nearby
            _m=raster(b);_J,_I=np.nonzero(_m);_s=np.hypot(_gx,_gy)
            _b=min((float(_s[_J+v,_I+u].mean())+.0006*np.hypot(u,v),u,v) for u in range(-14,15,2) for v in range(-14,15,2));b=b+np.array(_b[1:])*c;print('   slid',_b)
        print('  tee',n,k_,'platform moved %.1f m, %.1f x %.1f m'%(off,w1,l1) if off<lim else 'NO platform, nearest %.1f'%off)
        w1=min(w1,13);l1=min(l1,30);mid=b.mean(0)
        if n==8 or l1<8:l1=max(l1,8)
        w1=max(w1,6)
        pads.append(r2([mid-ue*l1/2-uw*w1/2,mid+ue*l1/2-uw*w1/2,mid+ue*l1/2+uw*w1/2,mid-ue*l1/2+uw*w1/2]))
        # the marker stands where the pad comes closest to the card
        best=min((abs(np.hypot(*(mid+ue*o_-pin))-card[n][k_])+abs(o_)*.01,o_) for o_ in np.linspace(-l1/2+1.6,l1/2-1.6,41))[1] if l1>4 else 0
        tees[k_]=mid+ue*best;ues[k_]=ue
    # tees sharing one platform stand apart by the difference on the card
    for ka,kb in(('white','yellow'),('yellow','red')):
        df=min(card[n][ka]-card[n][kb],9)
        if n!=3 and np.hypot(*(tees[ka]-tees[kb]))<min(df,4):
            u_=pin-tees[ka];tees[kb]=tees[ka]+ues[ka]*np.sign(ues[ka]@u_)*df
    if n==3:
        cn=np.array(pads[-1]).mean(0);u_=(pin-cn)/np.hypot(*(pin-cn));tees['yellow']=cn-u_*4.5;tees['red']=cn+u_*4.5
    own=greenm&False|P['G'][n]
    for q_ in s['fair']:own|=raster(loc(q_))
    line=None
    if n in OB:m_=complex(*fit[str(n)]['m']);t_=complex(*fit[str(n)]['t']);line=[[z.real-E0,N1-z.imag] for z in [m_*(u-1j*v)+t_ for u,v in OB[n]]]
    A_=graph(own,line);F=own
    d,pr=dijkstra(A_,indices=cell(pin),return_predecessors=True,directed=False);j=cell(tees['white']);pts=[]
    while j>=0:pts.append(((j%ww+.5)*s_*c,(j//ww+.5)*s_*c));j=pr[j]
    pts=np.array(pts[::-1]);pts[0]=pin;pts[-1]=tees['white']
    if card[n]['par']==3:pts=np.array([pin,tees['white']])
    # taut line for distances: straight wherever trees and ponds allow
    see=lambda a,b:not block[tuple((np.linspace(a,b,int(np.hypot(*(b-a))*2)+2)[1:-1]/c).astype(int).T[::-1])].any()
    ta=[pts[0]];i=0
    while i<len(pts)-1:
        k_=len(pts)-1
        while k_>i+1 and not see(pts[i],pts[k_]):k_-=1
        i=k_;ta.append(pts[i])
    ta=resample(np.array(ta),1);tl=np.r_[0,np.cumsum(np.hypot(*np.diff(ta,axis=0).T))]
    d_=np.r_[0,np.cumsum(np.hypot(*np.diff(pts,axis=0).T))];sg=np.arange(0,d_[-1]+1,1);f=np.stack([np.interp(sg,d_,pts[:,i]) for i in(0,1)],-1);f=np.stack([nd.gaussian_filter1d(f[:,i],7,mode='nearest') for i in(0,1)],-1);f[0]=pin;f[-1]=tees['white'];ln=np.r_[0,np.cumsum(np.hypot(*np.diff(f,axis=0).T))]
    marks=[];tg=np.gradient(f,axis=0)
    for m in(100,150,200,300,400):
        if m>tl[-1]-60:break
        i=np.hypot(*(f-ta[np.searchsorted(tl,m)]).T).argmin();p=f[i];u=tg[i]/np.hypot(*tg[i]);nr=np.array([-u[1],u[0]]);e=[]
        for sd in(-1,1):
            k_=0
            while k_<45 and F[int((p[1]+sd*nr[1]*k_)/c),int((p[0]+sd*nr[0]*k_)/c)]:k_+=.5
            e.append(r2(p+sd*nr*(max(k_,7)+1)))
        marks.append([m,*e[0],*e[1]])
    wl=[];iw=False
    for i,p in enumerate(ta):
        w_=wet[int(p[1]/c),int(p[0]/c)]
        if w_ and not iw and i>12:wl.append([int(round(tl[i])),*r2(p)])
        iw=w_
    h=dict(n=n,pin=r2(pin),green=r2(ring(P['G'][n],.12,2)[0]),tees={k_:r2(v) for k_,v in tees.items()},pads=pads,route=r2(cv2.approxPolyDP(f.astype('float32')[:,None],.8,False)[:,0]),length=round(float(tl[-1]),1),marks=marks,water=wl)
    if n in OB:m_=complex(*fit[str(n)]['m']);t_=complex(*fit[str(n)]['t']);o_=[m_*(u-1j*v)+t_ for u,v in OB[n]];h['ob']=r2([[z.real-E0,N1-z.imag] for z in o_])
    out['holes'].append(h)
    sl=max(abs(zat(pin[0]+1,pin[1])-zat(pin[0]-1,pin[1]))/2,abs(zat(pin[0],pin[1]+1)-zat(pin[0],pin[1]-1))/2)
    print(n,'line %.0f path %.0f card %d'%(tl[-1],ln[-1],card[n]['white']),{k_:(round(float(np.hypot(*(v-pin)))),card[n][k_]) for k_,v in tees.items()},'marks',[m[0] for m in marks],'water',[w_[0] for w_ in wl],'pin slope %.1f%%'%(sl*100),'dz tee->pin %.1f'%(zat(*pin)-zat(*tees['white'])),h.get('ob','') and h['ob'][0])
# ---- binary layers
step=float(os.environ.get('ZINGSNIS',.7));gx_,gz_=int(W/step)+2,int(H/step)+2;at_=np.meshgrid(np.arange(gz_)*step/c-.5,np.arange(gx_)*step/c-.5,indexing='ij')  # heights every ZINGSNIS metres
node=lambda a:nd.map_coordinates(a.astype(float),at_,order=3,mode='nearest')
Hn=node(g);base=float(np.floor(Hn.min()));qv=np.round((Hn-base)*100)
nn=node(near);far=nn>80;qv[far]=np.round(qv[far]/4)*4;qv=qv.astype(np.int32)
print('grid',qv.shape,'range',qv.min(),qv.max())
# predict each height from its three neighbours; store zigzag residuals
pd=np.zeros_like(qv);pd[0,1:]=qv[0,:-1];pd[1:,0]=qv[:-1,0];pd[1:,1:]=qv[1:,:-1]+qv[:-1,1:]-qv[:-1,:-1];d=qv-pd;zz=np.where(d>=0,2*d,-2*d-1).astype(np.uint16)
by=np.concatenate([(zz&255).astype(np.uint8).ravel(),(zz>>8).astype(np.uint8).ravel()]).tobytes();zh=zlib.compress(by,9)
dn=lambda a:a.reshape(H,2,W,2).mean((1,3))
cov=np.zeros((H,W),np.uint8);cov[dn(dry)>=.5]=1;cov[dn(heath)>=.5]=2;cov[dn(road)>=.5]=3;wm=dn(wood)>=.5;cov[wm]=10+np.minimum(40,dn(wdep)[wm]).astype(np.uint8)
zc=zlib.compress(cov.tobytes(),9)
T_=P3['trees'];T_=[t for t in T_ if not(t[4]<3 and wdep[int(t[1]/c),int(t[0]/c)]>26)]
T_.sort(key=lambda t:(int(t[1]//32),int(t[0]//32)));a=np.array(T_)
tb=np.concatenate([np.round(a[:,0]*10).astype('<u2').tobytes(),np.round(a[:,1]*10).astype('<u2').tobytes(),np.round(a[:,2]*8).clip(0,255).astype(np.uint8).tobytes(),np.round(a[:,3]*20).clip(0,255).astype(np.uint8).tobytes(),a[:,4].astype(np.uint8).tobytes()]) if 0 else b''.join([np.round(a[:,0]*10).astype('<u2').tobytes(),np.round(a[:,1]*10).astype('<u2').tobytes(),np.round(a[:,2]*8).clip(0,255).astype(np.uint8).tobytes(),np.round(a[:,3]*20).clip(0,255).astype(np.uint8).tobytes(),a[:,4].astype(np.uint8).tobytes()])
zt=zlib.compress(tb,9)
print('bytes height',len(zh),'cover',len(zc),'trees',len(a),len(zt),'json',len(json.dumps(out,default=float,separators=(',',':'))))
b64=lambda b:base64.b64encode(b).decode()
D='../../../src/course/data/';os.makedirs(D,exist_ok=True)
# Vienas failas klubui, kaip ir tools/klubai/gamyba.py
out['name']='Wolf Golf Links';out['holes']=[{**{k:card[h['n']][k] for k in ['n','par','si','white','yellow','red']},**h} for h in out['holes']]
out['layers']=dict(base=base,cell=step,cols=gx_,rows=gz_,heights=b64(zh),cover=b64(zc),count=len(a),trees=b64(zt))
json.dump(out,open(D+'vilkes.json','w'),default=float,separators=(',',':'))
