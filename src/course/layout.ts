import {treeBoundary,projection,type Point,type Row,type Surface} from './plan'
import {bunker} from './bunker'
import card from './scorecard.json'
import type {Stream} from './stream'

export type Tree=Point & {h:number,round?:boolean}
type XY=[number,number]
type Layout={
 direct?:{red:XY,yellow:XY},n:number,scale:number,controls:Row[],profile:XY[],fairways:Row[][],green:Row[],notch?:Row[],
 overview:{middle:number,span:number},clearing:Row[],pits:[number,XY[]][],marks:Row[],route:XY[],
 singles:[number,number,number,boolean?][],forest?:Row[][],ob?:[XY,XY],
 stream?:(plan:(u:number,v:number)=>Point)=>Stream
}
const clamp=(t:number)=>Math.max(0,Math.min(1,t))
// Shape-preserving Hermite interpolation, horizontal at turning points.
function curve(rows:XY[]){
 const slopes=rows.slice(1).map(([x,y],i)=>(y-rows[i][1])/(x-rows[i][0]))
 const tangents=rows.map((_,i)=>{
   const a=slopes[i-1],b=slopes[i]
   return a*b>0?2*a*b/(a+b):0
 })
 return (x:number)=>{
   let i=1
   while(i<rows.length-1&&x>rows[i][0])i++
   const [u,a]=rows[i-1],[v,b]=rows[i],t=clamp((x-u)/(v-u))
   return a+(b-a)*t*t*(3-2*t)+(v-u)*t*(1-t)*((1-t)*tangents[i-1]-t*tangents[i])
 }
}
export function layout(data:Layout){
 const score=card.holes.find(h=>h.n===data.n)!
 const {plan,trace,lineOfPlay}=projection(data.scale,data.controls)
 const point=([u,v]:XY)=>plan(u,v)
 const station=(m:number):Point=>lineOfPlay.find(p=>p.metres===m)!
 const tees={white:station(score.white),yellow:data.direct?point(data.direct.yellow):station(score.yellow),red:data.direct?point(data.direct.red):station(score.red)}
 const green=trace(data.green),fairways=data.fairways.map(trace),clearing=trace(data.clearing)
 if(data.notch){
   const notch=trace(data.notch),inside=green.contains
   green.contains=(x,z)=>inside(x,z)&&!notch.contains(x,z)
 }
 const woods=data.forest?.map(trace)
 const stream=data.stream?.(plan)
 const elevation=curve(data.profile)
 const along=curve(lineOfPlay.map(p=>[p.z,1-p.metres/score.white]))
 const progress=data.direct?(z:number)=>1-z/score.white:along
 const datum=elevation(1)
 function base(x:number,z:number){
   const f=progress(z)
   const wave=.085*Math.sin(x*.085+z*.064)+.055*Math.sin(z*.123-x*.05)
   const y=elevation(f)-datum+wave
   return stream?stream.cut(x,z,y):y
 }
 const bunkers=data.pits.map(([d,p])=>bunker(d,p.map(point),base))
 const markers=data.marks.map(m=>m[0]),stations=data.marks.map(([,u,v])=>plan(u,v))
 const hole={...score,tees,pin:station(0),green,bunkers,markers,stations}
 function terrain(x:number,z:number){
   for(const b of bunkers)if(b.covers(x,z)&&!green.contains(x,z))return b.sample(x,z)
   return base(x,z)
 }
 function height(x:number,z:number){
   return stream?.deck(x,z)?stream.deckY:terrain(x,z)
 }
 function margin(x:number,z:number){
   const r=clearing.at(z)
   return r?Math.max(r.left-x,x-r.right):Infinity
 }
 const stakes=data.ob?.map(point)
 function out(x:number,z:number){
   if(!stakes)return false
   const [a,b]=stakes
   return x>=a.x&&x<=b.x&&z<a.z+(b.z-a.z)*(x-a.x)/(b.x-a.x)
 }
 const beyondTrees=treeBoundary(margin)
 const starts=Object.values(tees)
 function surface(x:number,z:number):Surface{
   if(stream?.deck(x,z))return 'tiltas'
   if(stream?.wet(x,z))return 'vanduo'
   if(green.contains(x,z))return 'greenas'
   for(const b of bunkers)if(b.contains(x,z))return 'bunkeris'
   for(const f of fairways)if(f.contains(x,z))return 'ferveis'
   for(const t of starts)if(Math.abs(z-t.z)<6&&Math.abs(x-t.x)<3.8)return 'ferveis'
   return margin(x,z)>0?'miškas':'rafas'
 }
 let seed=data.n
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const trees:Tree[]=data.singles.map(([u,v,h,round])=>({...plan(u,v),h,round}))
 for(let z=-68;z<tees.white.z+37;z+=4.4)for(let x=-140;x<90;x+=4.6){
   const a=x+random()*3,b=z+random()*3
   if(woods?woods.some(w=>w.contains(a,b)):margin(a,b)>1&&!beyondTrees(a,b))
     trees.push({x:a,z:b,h:7+random()*10})
 }
 const initial=seed
 function post(m:number){
   const z=stations[markers.indexOf(m)].z
   return fairways[0].at(z)??clearing.at(z)!
 }
 const centre=(m:number)=>{const r=post(m);return (r.left+r.right)/2}
 const width=(m:number)=>{const r=post(m);return (r.right-r.left)/2}
 return {overview:data.overview,hole,lineOfPlay,terrain,height,surface,margin,trees,route:data.route.map(point),random,
   reset(){seed=initial},centre,width,beyondTrees,stakes,out,stream}
}
