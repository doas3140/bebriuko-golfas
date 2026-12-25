import json,math
s=open('geo.py').read();i=s.index('def lks');exec('import math\n'+s[i:s.index('return 500000')]+'return 500000+k*A*E,k*A*N')
d=json.load(open('osm.json'))['elements'];N={e['id']:e for e in d if e['type']=='node'}
def ways():
    for e in d:
        if e['type']=='way' and e.get('tags'):yield e['tags'],[lks(N[i]['lat'],N[i]['lon']) for i in e['nodes'] if i in N]
if __name__=='__main__':
    for t,p in ways():
        xs=[q[0] for q in p];ys=[q[1] for q in p]
        print({k:v for k,v in t.items() if not k.startswith(('addr','source'))},f"{min(xs):.0f}-{max(xs):.0f} {min(ys):.0f}-{max(ys):.0f} n{len(p)}")
