import cv2,numpy as np,json,glob,itertools,re
D='../../../reference/wolfgolf/WolfGolfLinks-hole-'
sand=np.array(json.load(open('sand.json')));P=sand[:,0]+1j*sand[:,1];A=sand[:,2]
card={h['n']:h for h in json.load(open('../../../src/course/scorecard.json'))['holes']}
def feats(n):
    f=glob.glob(D+f'{n:02d}-v*.jpg')[0];im=cv2.imread(f);b,g,r=[im[...,i].astype(int) for i in range(3)]
    hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV);sat=hsv[...,1]
    inside=cv2.morphologyEx(((sat>45)).astype('uint8'),cv2.MORPH_CLOSE,np.ones((45,45)))
    def comps(m,lo,hi):
        k,l,st,c=cv2.connectedComponentsWithStats(m.astype('uint8'));return [(c[i][0],c[i][1],st[i,4],st[i,2],st[i,3]) for i in range(1,k) if lo<st[i,4]<hi]
    red=comps((r>185)&(g<110)&(b<110),60,900);yel=comps((r>220)&(g>175)&(g<215)&(b<120),60,900)
    s=(r>205)&(g>185)&(b>150)&(r-b>18)&(r-b<75)&(r>=g)&(inside>0);s[:330]=0
    s=cv2.morphologyEx(s.astype('uint8'),cv2.MORPH_CLOSE,np.ones((7,7)));s=cv2.morphologyEx(s,cv2.MORPH_OPEN,np.ones((5,5)))
    pits=comps(s,150,6000)
    red=[q for q in red if q[0]>330];yel=[q for q in yel if q[0]>330]
    return im,red,yel,pits
if __name__=='__main__':
    for n in range(1,19):
        im,red,yel,pits=feats(n)
        print(n,card[n]['white'],card[n]['yellow'],card[n]['red'],'red',[tuple(int(v) for v in q) for q in red],'yel',[tuple(int(v) for v in q) for q in yel],'pits',[(int(q[0]),int(q[1]),int(q[2])) for q in pits])
