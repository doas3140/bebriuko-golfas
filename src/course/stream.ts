import type {Point} from './plan'

export type Stream=ReturnType<typeof channel>
export function channel(points:Point[],bridge:Point){
 const level=-1.5,deckY=.55
 const segments=points.slice(1).map((b,i)=>{
   const a=points[i],dx=b.x-a.x,dz=b.z-a.z
   return {...a,dx,dz,length2:dx*dx+dz*dz}
 })
 // Positive on the tee side. Ordered downstream from left to right.
 function signed(x:number,z:number){
   let best=Infinity,side=1
   for(const a of segments){
     const u=x-a.x,v=z-a.z
     const t=Math.max(0,Math.min(1,(u*a.dx+v*a.dz)/a.length2))
     const d=(u-t*a.dx)**2+(v-t*a.dz)**2
     if(d<best){best=d;side=a.dx*v>=a.dz*u?1:-1}
   }
   return side*Math.sqrt(best)
 }
 const angle=.71,c=Math.cos(angle),s=Math.sin(angle)
 function deck(x:number,z:number){
   const u=x-bridge.x,v=z-bridge.z
   return Math.abs(c*u-s*v)<1.55&&Math.abs(s*u+c*v)<6
 }
 const wet=(x:number,z:number)=>Math.abs(signed(x,z))<=2&&!deck(x,z)
 function cut(x:number,z:number,y:number){
   // Grade both approaches up to the ends of the plank deck.
   const u=x-bridge.x,v=z-bridge.z
   const gap=Math.max(0,Math.abs(c*u-s*v)-1.55,Math.abs(s*u+c*v)-6)
   if(gap<3)y+=(deckY-y)*(1-gap/3)**2
   const d=Math.abs(signed(x,z))
   if(d<=2)return level-.18*(1-d/2)
   // Widen the shoulders where the surrounding meadow is higher.
   const run=Math.max(4,(y-level)*2.65)
   const t=Math.min(1,(d-2)/run)
   return level+(y-level)*t*(1+t-t*t)
 }
 return {level,points,bridge,deckY,angle,deck,signed,wet,cut}
}
