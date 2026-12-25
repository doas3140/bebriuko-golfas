import {layout,type Card,type Point} from './layout'
import {load,type CourseData} from './map'
export type {Point,Tee,Surface,Tree} from './layout'
export function distance(a:Point,b:Point=hole.pin){return Math.hypot(a.x-b.x,a.z-b.z)}

export type Hole=ReturnType<typeof layout>
export let active:Hole
export let hole:Hole['hole'],height:Hole['height'],surface:Hole['surface'],trees:Hole['trees'],near:Hole['near'],
 route:Hole['route'],random:Hole['random'],water:Hole['water'],wet:Hole['wet'],wooded:Hole['wooded'],deep:Hole['deep'],
 lost:Hole['lost'],out:Hole['out'],house:Hole['house'],pit:Hole['pit']
export let cards:Card[]=[]
// Another club: read its course, then activate() one of its holes.
export function visit(data:CourseData){
 load(data);cards=data.holes;active=undefined!
}
export function activate(n:number){
 if(!active||n!==hole.n)active=layout(n)
 active.reset()
 ;({hole,height,surface,trees,near,route,random,water,wet,wooded,deep,lost,out,house,pit}=active)
}

// The nearest playable turf to where the ball last crossed into the water,
// no nearer the hole and on the bank that it was played from.
export function relief(entry:Point,from:Point){
 const min=Math.hypot(entry.x,entry.z)
 const length=distance(from,entry)||1,u=(from.x-entry.x)/length,v=(from.z-entry.z)/length
 // First near the water on this bank, then on any bank, then farther away.
 for(const [start,stop,strict] of [[1,32,true],[1,32,false],[32,120,true],[32,120,false]] as const)for(let r=start;r<stop;r++)for(let i=0;i<64;i++){
   const dx=r*Math.sin(i*Math.PI/32),dz=r*Math.cos(i*Math.PI/32),x=entry.x+dx,z=entry.z+dz
   if(Math.hypot(x,z)<min||strict&&dx*u+dz*v<.35*r||water(x,z).shore<2.2||wooded(x,z))continue
   const s=surface(x,z)
   if(s!=='rafas'&&s!=='ferveis'&&s!=='viržiai'||pit(x,z)||out(x,z)||house(x,z))continue
   if(Math.hypot(height(x+.5,z)-height(x-.5,z),height(x,z+.5)-height(x,z-.5))>.13)continue
   if(!near(x,z).some(t=>Math.hypot(x-t.x,z-t.z)<2))return {x,z}
 }
 throw Error('Nerasta saugi vieta kamuoliukui')
}
