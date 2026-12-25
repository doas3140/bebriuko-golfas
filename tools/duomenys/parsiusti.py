# Downloads the sources of the maps from geoportal.lt. Files already here are kept.
#   python tools/duomenys/parsiusti.py nuotraukos   aerial photos (about 55 MB)
#   python tools/duomenys/parsiusti.py lidar        original laser squares (5.3 GB)
import hashlib,io,json,os,struct,subprocess,sys,urllib.request
from concurrent.futures import ThreadPoolExecutor
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.abspath(HERE+'/../..');D=ROOT+'/reference/duomenys/'
S=json.load(open(HERE+'/saltiniai.json'));agent={'User-Agent':'golf-map-script/1.0'}
def sha(path):
    h=hashlib.sha256()
    with open(path,'rb') as f:
        while b:=f.read(1<<20):h.update(b)
    return h.hexdigest()
def get(url,**head):return urllib.request.urlopen(urllib.request.Request(url,headers={**agent,**head}),timeout=60)

def photos():
    import numpy as np
    from PIL import Image
    T=S['photos'];r=T['res'];s=256*r;ox,oy=T['origin'];changed=[]
    def tile(a):
        for _ in range(4):
            try:return a,Image.open(io.BytesIO(get(T['url'].format(col=a[0],row=a[1])).read())).convert('RGB')
            except Exception as e:x=e
        raise SystemExit(f'Nepavyko atsisiųsti nuotraukos dalies {a}: {x}')
    for club,q in T['files'].items():
        path=ROOT+'/'+q['path']
        if not os.path.exists(path):
            c0,r0=int((q['E0']-ox)//s),int((oy-q['N1'])//s);x,y=int((q['E0']-ox-c0*s)/r+q['snap']),int((oy-r0*s-q['N1'])/r+q['snap']);w,h=q['size']
            im=Image.new('RGB',(w,h));cells=[(c,k) for c in range(c0,c0+(x+w-1)//256+1) for k in range(r0,r0+(y+h-1)//256+1)]
            with ThreadPoolExecutor(6) as p:
                for (c,k),t in p.map(tile,cells):im.paste(t,((c-c0)*256-x,(k-r0)*256-y))
            os.makedirs(os.path.dirname(path),exist_ok=True)
            if path.endswith('.png'):im.save(path);np.save(path[:-4]+'-pradzia.npy',[q['E0'],q['N1'],r])
            else:im.save(path,quality=93);json.dump(dict(E0=q['E0'],N1=q['N1'],res=r),open(path[:-4]+'.json','w'))
        same=hashlib.sha256(np.asarray(Image.open(path).convert('RGB')).tobytes()).hexdigest()==q['pixels'];print(club,q['path'],'ta pati nuotrauka' if same else 'KITA NUOTRAUKA',flush=True)
        if not same:changed.append(club)
    if changed:print('Dėmesio: geoportal.lt nuotraukos pasikeitė ('+', '.join(changed)+'). Reljefas liks tas pats, bet bunkerių, takų ir sausos žolės kontūrai gali kiek skirtis.')

def index(url):
    # directory of a zip on the server, read without downloading the zip
    total=int(urllib.request.urlopen(urllib.request.Request(url,method='HEAD',headers=agent),timeout=60).headers['content-length'])
    part=lambda a,b:get(url,Range=f'bytes={a}-{b}').read()
    t=part(total-65536,total-1);e=t.rfind(b'PK\5\6');size,off=struct.unpack_from('<II',t,e+12);l=t.rfind(b'PK\6\7')
    if l>=0:o=struct.unpack_from('<Q',t,l+8)[0];size,off=struct.unpack_from('<QQ',part(o,o+55),40)
    c=part(off,off+size-1);i=0;found={}
    while c[i:i+4]==b'PK\1\2':
        m,=struct.unpack_from('<H',c,i+10);cs,us,n,x,k=struct.unpack_from('<IIHHH',c,i+20);lo,=struct.unpack_from('<I',c,i+42);name=c[i+46:i+46+n].decode();ex=c[i+46+n:i+46+n+x];j=0
        while j<len(ex):
            a,b=struct.unpack_from('<HH',ex,j);p=j+4
            if a==1:
                if us==0xffffffff:p+=8
                if cs==0xffffffff:cs,=struct.unpack_from('<Q',ex,p);p+=8
                if lo==0xffffffff:lo,=struct.unpack_from('<Q',ex,p)
            j+=4+b
        found[os.path.basename(name)]=(m,cs,lo);i+=46+n+x+k
    def start(lo):n,x=struct.unpack_from('<HH',part(lo,lo+29),26);return lo+30+n+x
    return found,start

def lidar():
    os.makedirs(D+'lidar-pirminiai',exist_ok=True);sheets={}
    for t in sorted({t for q in S['lidar'].values() for t in q}):
        path=D+f'lidar-pirminiai/{t}.laz';want=S['sha256'].get(t)
        if not os.path.exists(path):
            sheet=t[:5];url=S['lidar_url'].format(sheet=sheet)
            if sheet not in sheets:sheets[sheet]=index(url)
            found,start=sheets[sheet];m,size,lo=found[t+'.laz'];assert m==0;a=start(lo)
            subprocess.run(['curl','-sS','--fail','--retry','5','-r',f'{a}-{a+size-1}','-o',path+'.part',url],check=True);os.replace(path+'.part',path)
        print(t,f'{os.path.getsize(path)/1e6:.0f} MB','tas pats' if sha(path)==want else 'KITAS FAILAS (geoportal.lt duomenys atnaujinti)',flush=True)

{'nuotraukos':photos,'lidar':lidar}[sys.argv[1]]()
