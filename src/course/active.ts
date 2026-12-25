import * as ten from './hole10'
import eleven from './hole11'
import twelve from './hole12'
import type {layout} from './layout'
import type {Point} from './plan'
export type {Point,Tee,Surface} from './plan'
export function distance(a:Point,b:Point=hole.pin){return Math.hypot(a.x-b.x,a.z-b.z)}

export type Hole=ReturnType<typeof layout>
// Vite discovers new layouts automatically. The CLI physics tests bundle
// directly with Rolldown, without the Vite glob transform.
const layouts=import.meta.env
 ?import.meta.glob<Hole>('./hole1[1-8].ts',{eager:true,import:'default'})
 :{eleven,twelve}
export const courses:Hole[]=[
 {...ten,overview:{middle:-56,span:126},terrain:ten.height,stream:undefined,stakes:undefined,out:()=>false},
 ...Object.values(layouts).sort((a,b)=>a.hole.n-b.hole.n)
]
export let active=courses[0]
export let {hole,height,surface,margin,trees,route,random,centre,width,beyondTrees,stream,out}=active
export const byDepth=new Map<number,Hole['trees']>()
export function activate(course:Hole){
 active=course
 active.reset()
 ;({hole,height,surface,margin,trees,route,random,centre,width,beyondTrees,stream,out}=active)
 byDepth.clear()
 for(const tree of trees){
   const reach=tree.round?5:3.4
   for(let k=Math.floor((tree.z-reach)/8);k<=Math.floor((tree.z+reach)/8);k++){
     if(!byDepth.has(k))byDepth.set(k,[])
     byDepth.get(k)!.push(tree)
   }
 }
}
activate(active)

// Search outward from the last entry, on stable turf on the tee bank.
export function relief(entry:Point){
 const min=Math.hypot(entry.x,entry.z)
 for(let r=1;r<250;r++)for(let i=0;i<64;i++){
   const x=entry.x+r*Math.sin(i*Math.PI/32),z=entry.z+r*Math.cos(i*Math.PI/32)
   if(Math.hypot(x,z)<min||stream!.signed(x,z)<6.5||margin(x,z)>-1)continue
   const s=surface(x,z)
   if(s!=='rafas'&&s!=='ferveis'||hole.bunkers.some(b=>b.covers(x,z,1)))continue
   if(Math.hypot(height(x+.5,z)-height(x-.5,z),height(x,z+.5)-height(x,z-.5))>.095)continue
   if(!trees.some(t=>Math.hypot(x-t.x,z-t.z)<2))return {x,z}
 }
 throw Error('Nerasta saugi vieta kamuoliukui')
}
