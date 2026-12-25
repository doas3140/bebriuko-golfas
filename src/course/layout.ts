import * as course from './map'
import {bunker} from './bunker'
import type {Point,XY,Area} from './map'

export type {Point} from './map'
export type Tee='white'|'yellow'|'red'
export type Surface='ferveis'|'rafas'|'greenas'|'bunkeris'|'viržiai'|'miškas'|'vanduo'|'tiltas'|'kelias'
// top is the centre of the crown as a fraction of the height.
export type Tree=course.Tree & {round:number,top:number,half:number,trunk:number}
export type Card=Pick<course.HoleData,'n'|'par'|'si'|'white'|'yellow'|'red'>
export const woods=10 // first cover code of the forest

// One hole as a window on the course. Its frame has the pin at the origin
// and the back tee on the +z axis; one unit is a metre everywhere.
export function layout(n:number){
 const data=course.map.holes.find(h=>h.n===n)!,{par,si,white,yellow,red}=data,score:Card={n,par,si,white,yellow,red}
 const [px,pz]=data.pin,[tx,tz]=data.tees.white
 const reach=Math.hypot(tx-px,tz-pz),wx=(tx-px)/reach,wz=(tz-pz)/reach
 const turn=Math.atan2(wx,wz)
 const east=(x:number,z:number)=>px+x*wz+z*wx
 const south=(x:number,z:number)=>pz-x*wx+z*wz
 const local=([a,b]:XY):Point=>({x:(a-px)*wz-(b-pz)*wx,z:(a-px)*wx+(b-pz)*wz})
 const outline=(area:Area)=>area.map(local)
 const datum=course.elevation(px,pz)

 const tees={white:local(data.tees.white),yellow:local(data.tees.yellow),red:local(data.tees.red)}
 const route=data.route.map(local),edge=outline(data.green)
 const all=[...route,...edge,...Object.values(tees)]
 const box={left:Math.min(...all.map(p=>p.x)),right:Math.max(...all.map(p=>p.x)),
   top:Math.min(...all.map(p=>p.z)),bottom:Math.max(...all.map(p=>p.z))}
 // Fine ground is drawn in this window, in whole 32 m tiles.
 const left=Math.floor((box.left-74)/32)*32,top=Math.floor((box.top-62)/32)*32
 const view={left,top,width:Math.ceil((box.right+74-left)/32)*32,depth:Math.ceil((box.bottom+34-top)/32)*32}
 const within=(p:Point,pad=0)=>p.x>view.left-pad&&p.z>view.top-pad&&
   p.x<view.left+view.width+pad&&p.z<view.top+view.depth+pad

 function base(x:number,z:number){
   const y=course.elevation(east(x,z),south(x,z))-datum
   // The hole is cut on a level spot.
   const d=Math.hypot(x,z)
   if(d>=1.1)return y
   const t=Math.max(0,(d-.25)/.85)
   return y*t*t*(3-2*t)
 }
 const shape=course.greens[course.map.holes.indexOf(data)]
 const green={contains:(x:number,z:number)=>shape.contains(east(x,z),south(x,z))}
 // Traps whose surroundings overlap are modelled together.
 const frame=(rings:Point[][])=>{
   const p=rings.flat()
   return [Math.min(...p.map(q=>q.x)),Math.min(...p.map(q=>q.z)),Math.max(...p.map(q=>q.x)),Math.max(...p.map(q=>q.z))]
 }
 const groups:Point[][][]=[]
 for(const ring of course.map.bunkers.map(outline).filter(ring=>ring.every(p=>within(p,-4)))){
   let group=[ring]
   for(let i=0;i<groups.length;i++){
     const a=frame(group),b=frame(groups[i])
     if(a[0]-6<b[2]&&b[0]-6<a[2]&&a[1]-6<b[3]&&b[1]-6<a[3]){group=[...group,...groups.splice(i,1)[0]];i=-1}
   }
   groups.push(group)
 }
 const bunkers=groups.map(rings=>bunker(rings,base))
 const pits=course.index(bunkers,b=>[b.left,b.top,b.right,b.bottom])
 const pit=(x:number,z:number)=>pits(x,z).find(b=>b.covers(x,z))
 function terrain(x:number,z:number){
   return pit(x,z)?.sample(x,z)??base(x,z)
 }
 const deck=(x:number,z:number)=>course.deck(east(x,z),south(x,z))
 function height(x:number,z:number){
   const bridge=deck(x,z)
   return bridge?bridge.y-datum:terrain(x,z)
 }
 function water(x:number,z:number){
   const w=course.water(east(x,z),south(x,z))
   return {shore:w.shore,level:w.level-datum}
 }
 function wet(x:number,z:number){
   const {shore,level}=water(x,z)
   return shore<.45&&base(x,z)<level&&!deck(x,z)
 }
 const cover=(x:number,z:number)=>{
   // Ragged natural edges instead of metre squares.
   const a=x+.55*Math.sin(z*1.9+x*.7)+.3*Math.sin(z*4.7),b=z+.55*Math.sin(x*2.1-z*.6)+.3*Math.sin(x*5.1)
   return course.cover(east(a,b),south(a,b))
 }
 function surface(x:number,z:number):Surface{
   if(deck(x,z))return 'tiltas'
   if(wet(x,z))return 'vanduo'
   if(green.contains(x,z))return 'greenas'
   if(pit(x,z)?.contains(x,z))return 'bunkeris'
   const a=east(x,z),b=south(x,z)
   if(course.mown(a,b)||course.putting(a,b))return 'ferveis'
   const c=cover(x,z)
   return c>=woods?'miškas':c===3?'kelias':c===2?'viržiai':'rafas'
 }
 // Trees as measured. Pines carry their crown high above a bare trunk.
 const trees:Tree[]=[],far:Tree[]=[]
 for(const t of course.forest){
   const p=local([t.x,t.z])
   if(!within(p,240))continue
   const shape=t.kind===0?{top:.77,half:.25}:t.kind===1?{top:.5,half:.5}:{top:.58,half:.44}
   ;(within(p)?trees:far).push({...t,...p,...shape,round:Math.max(t.r,.7),
     trunk:t.kind===3?.055*t.r+.22:.012*t.h+.07})
 }
 const near=course.index(trees,t=>[t.x-t.round-.6,t.z-t.round-.6,t.x+t.round+.6,t.z+t.round+.6])
 const large=trees.filter(t=>t.h>8)
 const tall=course.index(large,t=>[t.x-t.round,t.z-t.round,t.x+t.round,t.z+t.round])
 const wooded=(x:number,z:number)=>course.cover(east(x,z),south(x,z))>=woods||
   tall(x,z).some(t=>Math.hypot(t.x-x,t.z-z)<t.round)
 const deep=(x:number,z:number)=>Math.max(0,course.cover(east(x,z),south(x,z))-woods)
 // Lost: far inside the woods below the tree tops, or off the map.
 function lost(x:number,z:number,above:number){
   const a=east(x,z),b=south(x,z)
   return a<4||b<4||a>course.width-4||b>course.depth-4||above<14&&deep(x,z)>22
 }
 const stakes=data.ob?.map(local)
 function out(x:number,z:number){
   if(!stakes)return false
   for(let i=1;i<stakes.length;i++){
     const a=stakes[i-1],b=stakes[i],dx=b.x-a.x,dz=b.z-a.z
     const t=((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)
     if(t<0||t>1)continue
     // Out on the far side of the line from the fairway.
     const middle={x:(a.x+b.x)/2,z:(a.z+b.z)/2}
     const play=route.reduce((p,q)=>Math.hypot(q.x-middle.x,q.z-middle.z)<Math.hypot(p.x-middle.x,p.z-middle.z)?q:p)
     const side=dx*(z-a.z)-dz*(x-a.x),home=dx*(play.z-a.z)-dz*(play.x-a.x)
     if(side*home<0)return true
   }
   return false
 }
 // Where a drive from this spot is headed: down the route, at most 180 m.
 const toward=(t:Point)=>route.find((q,i)=>i===0?Math.hypot(t.x,t.z)<180:Math.hypot(q.x-t.x,q.z-t.z)<180&&Math.hypot(q.x-t.x,q.z-t.z)>40)??{x:0,z:0}
 const house=(x:number,z:number)=>course.house(east(x,z),south(x,z))
 const place=([a,b]:XY,level=0)=>({...local([a,b]),y:level-datum})
 const streams=course.map.streams.map(points=>points.map(([a,b,level,half])=>({...place([a,b],level),half})))
 const ponds=course.map.ponds.map(p=>({level:p.level-datum,ring:outline(p.ring)}))
 const bridges=course.map.bridges.map(b=>({...b,...place([b.x,b.z],b.y),angle:b.angle-turn}))
 const buildings=course.map.buildings.map(b=>({h:b.h,ring:outline(b.ring)}))
 const marks=data.marks.map(([m,a,b,c,d])=>({m,left:local([a,b]),right:local([c,d])}))
 // Two spots for Christmas trees behind the green, on plain level turf.
 const decor:Point[]=[]
 for(const from of [-.55,.55])for(let k=0;k<40&&decor.length<(from<0?1:2);k++){
   const a=from+(k%2?1:-1)*k*.045*Math.sign(from),r=21+k*.35
   const x=r*Math.sin(a),z=-r*Math.cos(a)
   if(surface(x,z)!=='rafas'||wooded(x,z)||Math.abs(base(x+1,z)-base(x-1,z))+Math.abs(base(x,z+1)-base(x,z-1))>.5)continue
   if([[3,0],[-3,0],[0,3],[0,-3]].every(([u,v])=>['rafas','viržiai'].includes(surface(x+u,z+v))))decor.push({x,z})
 }
 const hole={...score,tees,pin:{x:0,z:0},green,bunkers,marks,length:data.length,
   water:data.water.map(([m,a,b])=>({m,...local([a,b])}))}
 const initial=score.n
 let seed=initial
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 return {hole,view,box,edge,terrain,height,surface,water,wet,pit,trees,far,near,wooded,deep,lost,stakes,out,house,route,toward,
   streams,ponds,bridges,buildings,decor,east,south,local,turn,datum,cover,random,within,
   reset(){seed=initial}}
}
