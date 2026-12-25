from reg import *
from PIL import Image,ImageDraw
res={int(k):v for k,v in json.load(open('fit.json')).items()}
def meta(n):
    im,red,yel,pits=feats(n);fl=min(red,key=lambda q:q[1]);rt=max(red,key=lambda q:q[1]);y=yel[0]
    return fl[0]-8-1j*(fl[1]+43),y[0]-1j*y[1],rt[0]-1j*rt[1],pits
S=P
def force(n,pairs):
    pin,ty,tr,pits=meta(n);a=np.array([p for p,_ in pairs]);b=np.array([q for _,q in pairs])
    (m,t),*_=np.linalg.lstsq(np.c_[a,np.ones(len(a))],b,rcond=None)
    print(n,'px/m %.3f'%(1/abs(m)),'rot %.0f'%np.degrees(np.angle(m)),'res',np.abs(m*a+t-b).round(1),'Y %.1f/%d R %.1f/%d'%(abs(m*(ty-pin)),card[n]['yellow'],abs(m*(tr-pin)),card[n]['red']))
    res[n]=dict(m=[m.real,m.imag],t=[t.real,t.imag],pin=[pin.real,-pin.imag],yellow=[ty.real,-ty.imag],red=[tr.real,-tr.imag])
px=lambda x,y:488230+x*.536+1j*(5997600-y*.536)
near=lambda x,y:P[np.abs(P-px(x,y)).argmin()]
force(1,[(658-1176j,near(1008,1110)),(645-1430j,near(918,1152))])
pin3=meta(3)
force(3,[(545-1040j,near(1387,416)),(590-1088j,near(1403,402))])
json.dump(res,open('fit.json','w'))
o=np.load('full_o.npy');im=np.asarray(Image.open('full.png'))
def warp(n,k=1.0):
    r=res[n];m=complex(*r['m']);t=complex(*r['t']);U,V=np.meshgrid(np.arange(0,1200,2),np.arange(300,2480,2));q=m*(U-1j*V)+t
    X=((q.real-o[0])/o[2]).astype(int).clip(0,im.shape[1]-1);Y=((o[1]-q.imag)/o[2]).astype(int).clip(0,im.shape[0]-1);return np.clip(im[Y,X]*1.35,0,255).astype('uint8')
def sheet(ns,f):
    c=Image.new('RGB',(len(ns)*760,1090))
    for i,n in enumerate(ns):
        p=Image.open(glob.glob(D+f'{n:02d}-v*.jpg')[0]).convert('RGB').crop((0,300,1200,2480)).resize((600,1090))
        w=Image.fromarray(warp(n));a=np.asarray(p).astype(int);b=np.asarray(w)
        # left: photo in the plan frame; right: plan
        c.paste(w.crop((110,0,490,1090)),(i*760,0));c.paste(p.crop((110,0,490,1090)),(i*760+380,0));ImageDraw.Draw(c).text((i*760+5,5),str(n),fill='yellow')
    c.save(f)
if __name__=='__main__':sheet([1,3,5],'o1.png')
