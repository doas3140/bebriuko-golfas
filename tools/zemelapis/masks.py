from fit3 import *
def masks(n):
    im,red,yel,pits=feats(n);b,g,r=[cv2.GaussianBlur(im,(0,0),1.6)[...,i].astype(int) for i in range(3)]
    pin=res[n]['pin'];x,y=int(pin[0]),int(pin[1])
    fair=((g>150)&(g-b>62)&(g-r>18)&(r>105)).astype('uint8')
    gr=((g>195)&(r>165)&(b>105)&(g-b>45)&(g-r>8)&(g-r<48)).astype('uint8')
    return im,fair,gr,x,y,pits
def own(m,x,y,k):
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(2,(k,k)))
    return m
if __name__=='__main__':
    c=Image.new('RGB',(9*266,2*560))
    for n in range(1,19):
        im,f,g,x,y,p=masks(n);v=(im*.45).astype('uint8');v[f>0]=(60,200,60);v[g>0]=(200,255,255)
        t=Image.fromarray(v[...,::-1]).crop((200,200,1000,2480));t=t.resize((264,int(264*2280/800)*0+752))
        c2=t.resize((196,558));c.paste(c2,((n-1)%9*266,(n-1)//9*560))
    c.save('masks.png')
