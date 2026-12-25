# Cuts the original laser squares (lidar-pirminiai/) to the four courses and
# keeps only what the map scripts read: x, y, z, brightness and class.
# Coordinates stay exact, so the maps come out the same as from the originals.
#   python tools/duomenys/iskirpti.py [square ...]
import json,os,sys,laspy,numpy as np
ROOT=os.path.abspath(os.path.dirname(os.path.abspath(__file__))+'/../..');D=ROOT+'/reference/duomenys/'
S=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/saltiniai.json'));edge=5
os.makedirs(D+'lidar',exist_ok=True)
for club,(e,n,w,h) in S['frames'].items():
    for t in S['lidar'][club]:
        if len(sys.argv)>1 and t not in sys.argv[1:]:continue
        with laspy.open(D+f'lidar-pirminiai/{t}.laz') as f:
            o=f.header;head=laspy.LasHeader(point_format=0,version='1.2');head.scales=o.scales;head.offsets=o.offsets;head.creation_date=o.creation_date
            kept=0;tmp=D+f'lidar/{t}.part.laz'
            with laspy.open(tmp,'w',header=head) as out:
                for p in f.chunk_iterator(5_000_000):
                    x,y=np.asarray(p.x),np.asarray(p.y);i=np.flatnonzero((x>=e-edge)&(x<e+w+edge)&(y>n-h-edge)&(y<=n+edge))
                    if not len(i):continue
                    r=laspy.ScaleAwarePointRecord.zeros(len(i),header=head)
                    for k in('X','Y','Z','intensity'):r[k]=np.asarray(p[k])[i]
                    k=np.asarray(p.classification)[i];assert k.max()<32;r.classification=k
                    out.write_points(r);kept+=len(i)
        os.replace(tmp,D+f'lidar/{t}.laz')
        print(club,t,f'{o.point_count/1e6:.1f} -> {kept/1e6:.1f} mln. taškų, {os.path.getsize(D+f"lidar/{t}.laz")/1e6:.0f} MB',flush=True)
