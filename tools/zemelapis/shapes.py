# Greens, fairways and tees from the club plans, in LKS-94 metres.
from fit3 import *
from masks import masks
two={2,4,6,7,12,13,14,15,16}
def fill(m):
    c,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);o=np.zeros_like(m);cv2.drawContours(o,c,-1,1,-1);return o
def el(k):return cv2.getStructuringElement(2,(k,k))
def world(n,p):r=res[n];q=complex(*r['m'])*(p[...,0]-1j*p[...,1])+complex(*r['t']);return np.stack([q.real,q.imag],-1)
def contour(n,m,eps,sm=4):
    # smooth sub-pixel outline
    f=cv2.GaussianBlur(m.astype('float32'),(0,0),sm);big=cv2.resize(f,None,fx=2,fy=2,interpolation=cv2.INTER_LINEAR)
    c=max(cv2.findContours((big>.5).astype('uint8'),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=cv2.contourArea)[:,0].astype(float)/2-.25
    w=world(n,c);w0=w.mean(0);a=cv2.approxPolyDP((w-w0).astype('float32')[:,None],eps,True)[:,0]+w0;return a.round(2).tolist()
out={}
for n in range(1,19):
    im,f,g,x,y,pits=masks(n);s=1/abs(complex(*res[n]['m']))
    b_,g_,r_=[im[...,i].astype(int) for i in range(3)]
    gr=((g_>206)&(r_>182)&(b_>132)&(b_<185)&(g_-r_>8)).astype('uint8');cv2.circle(gr,(x,y),12,1,-1)
    gr=cv2.morphologyEx(cv2.morphologyEx(gr,cv2.MORPH_CLOSE,el(13)),cv2.MORPH_OPEN,el(11))
    # flag and its cloth cut the green: fill concavities a little
    gr[max(0,y-70):y+4,x-6:x+32]|=(fill(cv2.morphologyEx(gr,cv2.MORPH_CLOSE,el(41)))[max(0,y-70):y+4,x-6:x+32])
    k,l=cv2.connectedComponents(gr);G=fill((l==l[y+8,x]).astype('uint8'))
    f=f|G;sand=np.zeros_like(f)
    for q in pits:cv2.circle(sand,(int(q[0]),int(q[1])),int(np.sqrt(q[2]/3.1)*1.5+4),1,-1)
    F=cv2.morphologyEx(f|sand&cv2.dilate(f,el(31)),cv2.MORPH_CLOSE,el(13));F=cv2.morphologyEx(F,cv2.MORPH_OPEN,el(17));F=fill(F)
    k,l,st,_=cv2.connectedComponentsWithStats(F);a=l[y+8,x];ids=[a]
    if n in two:ids.append(max((i for i in range(1,k) if i!=a),key=lambda i:st[i,4]))
    # white marker
    w=((im.min(2)>232)).astype('uint8');kk,ll,ss,cc=cv2.connectedComponentsWithStats(w);Y=res[n]['yellow'];cand=[]
    for i in range(1,kk):
        u,v=cc[i]
        if 70<ss[i,4]<330 and abs(ss[i,2]-ss[i,3])<4 and 10<ss[i,2]<22 and Y[1]+10<v<2420 and abs(u-Y[0])<220:cand.append((v,u))
    v,u=max(cand) if cand else (np.nan,np.nan)
    if n==3:v,u=(1830+33,628)
    t={}
    for c,(px_,py_) in dict(white=(u,v),yellow=Y,red=res[n]['red']).items():
        pad=((g_>150)&(g_-b_>45)).astype('uint8');X0,Y0=int(px_),int(py_);cv2.circle(pad,(X0,Y0),11,1,-1);R=int(9*s)
        win=np.zeros_like(pad);cv2.rectangle(win,(X0-R,Y0-int(R*1.8)),(X0+R,Y0+int(R*1.8)),1,-1);pad=cv2.morphologyEx(pad&win,cv2.MORPH_OPEN,el(9));l2=cv2.connectedComponents(pad)[1]
        q=(l2==l2[Y0,X0]).astype('uint8');(cx,cy),(w1,h1),an=cv2.minAreaRect(cv2.findContours(q,0,2)[0][0]);box=cv2.boxPoints(((cx,cy),(w1,h1),an));ww=world(n,box)
        side=sorted([np.hypot(*(ww[0]-ww[1])),np.hypot(*(ww[1]-ww[2]))]);t[c]=dict(at=world(n,np.array([px_,py_],float)).round(2).tolist(),box=ww.round(2).tolist(),size=[round(float(v),1) for v in side])
    pinw=world(n,np.array(res[n]['pin'],float))
    out[n]=dict(pin=pinw.round(2).tolist(),green=contour(n,G,.12,3),fair=[contour(n,(l==i).astype('uint8'),.25) for i in ids],tees=t)
    A=lambda p:cv2.contourArea(np.array(p,'float32')-np.float32(p[0]))
    print(n,'green %.0f m2'%A(out[n]['green']),len(out[n]['green']),'fair',[(round(A(p)),len(p)) for p in out[n]['fair']],{c:(round(float(np.hypot(*(np.array(q['at'])-pinw))),1),card[n][c],q['size']) for c,q in t.items()})
json.dump(out,open('shapes.json','w'))
