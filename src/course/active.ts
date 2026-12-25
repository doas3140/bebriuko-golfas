import {layout,cards,type Point} from './layout'
export type {Point,Tee,Surface,Tree} from './layout'
export {cards}
export function distance(a:Point,b:Point=hole.pin){return Math.hypot(a.x-b.x,a.z-b.z)}

export type Hole=ReturnType<typeof layout>
export let active=layout(cards[0])
export let {hole,height,surface,trees,near,route,random,water,wet,wooded,deep,lost,out,house,pit}=active
export function activate(n:number){
 if(n!==hole.n)active=layout(cards[n-1])
 active.reset()
 ;({hole,height,surface,trees,near,route,random,water,wet,wooded,deep,lost,out,house,pit}=active)
}

// The nearest playable turf to where the ball last crossed into the water,
// no nearer the hole and on the bank that it was played from.
export function relief(entry:Point,from:Point){
 const min=Math.hypot(entry.x,entry.z)
 const length=distance(from,entry)||1,u=(from.x-entry.x)/length,v=(from.z-entry.z)/length
 for(const strict of [true,false])for(let r=1;r<120;r++)for(let i=0;i<64;i++){
   const dx=r*Math.sin(i*Math.PI/32),dz=r*Math.cos(i*Math.PI/32),x=entry.x+dx,z=entry.z+dz
   if(Math.hypot(x,z)<min||strict&&dx*u+dz*v<.35*r||water(x,z).shore<2.2||wooded(x,z))continue
   const s=surface(x,z)
   if(s!=='rafas'&&s!=='ferveis'&&s!=='viržiai'||pit(x,z)||out(x,z)||house(x,z))continue
   if(Math.hypot(height(x+.5,z)-height(x-.5,z),height(x,z+.5)-height(x,z-.5))>.13)continue
   if(!near(x,z).some(t=>Math.hypot(x-t.x,z-t.z)<2))return {x,z}
 }
 throw Error('Nerasta saugi vieta kamuoliukui')
}
