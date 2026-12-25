import {unzlibSync} from 'three/addons/libs/fflate.module.js'

// The whole course of one club in one frame: metres east (x) and south (z)
// of the north-west corner. Relief and trees were measured by the national
// LiDAR survey; outlines come from the orthophoto, relief and club plans.
// load() puts another club in place; everything exported here follows.
// See reference/duomenys/README.md for the sources and tools.
export type XY=[number,number]
export type Point={x:number,z:number}
export type Area=XY[]
export type HoleData={
 n:number,par:number,si:number,white:number,yellow:number,red:number,pin:XY,green:Area,tees:{white:XY,yellow:XY,red:XY},pads:Area[],route:XY[],length:number,
 marks:[number,number,number,number,number][],water:[number,number,number][],ob?:XY[]
}
export type Bridge={x:number,z:number,angle:number,length:number,width:number,y:number,kind:string}
export type CourseData={
 name:string,size:XY,fairways:Area[],bunkers:Area[],streams:[number,number,number,number][][],
 ponds:{level:number,ring:Area}[],buildings:{h:number,ring:Area}[],bridges:Bridge[],holes:HoleData[],
 layers:{base:number,cell:number,cols:number,rows:number,heights:string,cover:string,count:number,trees:string}
}
export let map:CourseData,width=0,depth=0

function bytes(text:string){
 const raw=atob(text),out=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i)
 return unzlibSync(out)
}
let cols=0,rows=0,cell=1
// Heights every `cell` metres in centimetres, stored as the difference from the
// plane through the three neighbours already read.
export let heights:Float32Array
function readHeights(layers:CourseData['layers']){
 const raw=bytes(layers.heights),n=cols*rows,z=new Int32Array(n),out=new Float32Array(n)
 for(let j=0,k=0;j<rows;j++)for(let i=0;i<cols;i++,k++){
   const v=raw[k]+raw[n+k]*256,d=v&1?-(v+1)/2:v/2
   z[k]=d+(i&&j?z[k-1]+z[k-cols]-z[k-cols-1]:i?z[k-1]:j?z[k-cols]:0)
   out[k]=layers.base+z[k]/100
 }
 return out
}
const spline=(a:number,b:number,c:number,d:number,t:number)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
export function elevation(x:number,z:number){
 x=Math.max(1,Math.min(cols-2.001,x/cell));z=Math.max(1,Math.min(rows-2.001,z/cell))
 const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,h=heights
 let k=(j-1)*cols+i
 const a=spline(h[k-1],h[k],h[k+1],h[k+2],u);k+=cols
 const b=spline(h[k-1],h[k],h[k+1],h[k+2],u);k+=cols
 const c=spline(h[k-1],h[k],h[k+1],h[k+2],u);k+=cols
 return spline(a,b,c,spline(h[k-1],h[k],h[k+1],h[k+2],u),v)
}
// Ground cover: 0 meadow, 1 dry grass, 2 heather, 3 gravel, 10+ woods with
// the distance in metres from their edge.
let ground:Uint8Array
export function cover(x:number,z:number){
 return x>=0&&z>=0&&x<width&&z<depth?ground[Math.floor(z)*width+Math.floor(x)]:0
}
// kind: 0 pine, 1 young conifer, 2 broadleaf, 3 large solitary tree.
export type Tree=Point&{h:number,r:number,kind:number}
export let forest:Tree[]=[]
function readTrees(layers:CourseData['layers']){
 const raw=bytes(layers.trees),n=layers.count,out:Tree[]=[]
 const short=(k:number)=>(raw[k]+raw[k+1]*256)/10
 for(let i=0;i<n;i++)out.push({x:short(2*i),z:short(2*n+2*i),h:raw[4*n+i]/8,r:raw[5*n+i]/20,kind:raw[6*n+i]})
 return out
}

// Point-in-polygon with the edges of every ring sorted into 2 m strips.
export type Shape={contains(x:number,z:number):boolean,left:number,right:number,top:number,bottom:number,ring:Area}
export function shape(ring:Area):Shape{
 const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1])
 const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...zs),bottom=Math.max(...zs)
 const strips:number[][]=Array.from({length:Math.floor((bottom-top)/2)+1},()=>[])
 ring.forEach(([a,b],i)=>{
   const [p,q]=ring[(i+1)%ring.length]
   for(let k=Math.floor((Math.min(b,q)-top)/2);k<=Math.floor((Math.max(b,q)-top)/2);k++)strips[k]?.push(a,b,p,q)
 })
 return {left,right,top,bottom,ring,contains(x,z){
   if(x<left||x>right||z<top||z>bottom)return false
   const edges=strips[Math.floor((z-top)/2)]
   let inside=false
   for(let i=0;i<edges.length;i+=4){
     const b=edges[i+1],q=edges[i+3]
     if(b>z!==q>z&&x<(edges[i+2]-edges[i])*(z-b)/(q-b)+edges[i])inside=!inside
   }
   return inside
 }}
}
// A grid of the items near each 8 m cell.
export function index<T>(items:T[],box:(item:T)=>[number,number,number,number]){
 const cells=new Map<number,T[]>(),none:T[]=[]
 for(const item of items){
   const [left,top,right,bottom]=box(item)
   for(let j=Math.floor(top/8);j<=Math.floor(bottom/8);j++)for(let i=Math.floor(left/8);i<=Math.floor(right/8);i++){
     const key=(j+512)*2048+i+512
     if(!cells.has(key))cells.set(key,[])
     cells.get(key)!.push(item)
   }
 }
 return (x:number,z:number)=>cells.get((Math.floor(z/8)+512)*2048+Math.floor(x/8)+512)??none
}
const bounds=(s:Shape):[number,number,number,number]=>[s.left,s.top,s.right,s.bottom]
type Finder<T>=(x:number,z:number)=>T[]
export let greens:Shape[]=[]
let lawns:Finder<Shape>,greenAt:Finder<Shape>,houses:Finder<Shape&{h:number}>
export const mown=(x:number,z:number)=>lawns(x,z).some(s=>s.contains(x,z))
export const putting=(x:number,z:number)=>greenAt(x,z).find(s=>s.contains(x,z))
export const house=(x:number,z:number)=>houses(x,z).find(s=>s.contains(x,z))

// ---- water. Distances are to the edge, negative in the water.
type Reach={x:number,z:number,dx:number,dz:number,length2:number,level:number,fall:number,half:number,widen:number}
const pad=14
let reaches:Finder<Reach>,lakes:Finder<Shape&{level:number}>
const readStreams=()=>index(map.streams.flatMap(points=>points.slice(1).map((b,i):Reach=>{
 const a=points[i],dx=b[0]-a[0],dz=b[1]-a[1]
 return {x:a[0],z:a[1],dx,dz,length2:dx*dx+dz*dz,level:a[2],fall:b[2]-a[2],half:a[3],widen:b[3]-a[3]}
})),r=>[Math.min(r.x,r.x+r.dx)-pad,Math.min(r.z,r.z+r.dz)-pad,Math.max(r.x,r.x+r.dx)+pad,Math.max(r.z,r.z+r.dz)+pad])
const readPonds=()=>index(map.ponds.map(p=>({...shape(p.ring),level:p.level})),p=>[p.left-pad,p.top-pad,p.right+pad,p.bottom+pad])
export function water(x:number,z:number){
 let best=Infinity,level=0
 for(const r of reaches(x,z)){
   const u=x-r.x,v=z-r.z,t=Math.max(0,Math.min(1,(u*r.dx+v*r.dz)/r.length2))
   const d=Math.sqrt((u-t*r.dx)**2+(v-t*r.dz)**2)-r.half-t*r.widen
   if(d<best){best=d;level=r.level+t*r.fall}
 }
 for(const p of lakes(x,z)){
   let near=Infinity
   for(let i=0,j=p.ring.length-1;i<p.ring.length;j=i++){
     const [a,b]=p.ring[j],dx=p.ring[i][0]-a,dz=p.ring[i][1]-b
     const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
     near=Math.min(near,(x-a-t*dx)**2+(z-b-t*dz)**2)
   }
   const d=Math.sqrt(near)*(p.contains(x,z)?-1:1)
   if(d<best){best=d;level=p.level}
 }
 return {shore:best,level}
}
let spans:(Bridge&{c:number,s:number})[]=[]
export function deck(x:number,z:number){
 for(const b of spans){
   const u=x-b.x,v=z-b.z
   if(Math.abs(u)<9&&Math.abs(v)<9&&Math.abs(b.c*u-b.s*v)<=b.width/2&&Math.abs(b.s*u+b.c*v)<=b.length/2)return b
 }
}

export function load(data:CourseData){
 map=data;[width,depth]=data.size;({cols,rows,cell}=data.layers)
 heights=readHeights(data.layers);ground=bytes(data.layers.cover);forest=readTrees(data.layers)
 greens=data.holes.map(h=>shape(h.green))
 greenAt=index(greens,bounds)
 lawns=index([...data.fairways,...data.holes.flatMap(h=>h.pads)].map(shape),bounds)
 houses=index(data.buildings.map(b=>({...shape(b.ring),h:b.h})),bounds)
 reaches=readStreams();lakes=readPonds()
 spans=data.bridges.map(b=>({...b,c:Math.cos(b.angle),s:Math.sin(b.angle)}))
}
