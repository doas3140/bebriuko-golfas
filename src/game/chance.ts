import {deep,distance,height,house,near,out,pit,relief,surface,water,wet,wooded,type Point} from '../course/active'

// The animals of the course sometimes meddle: at most once a hole, never
// with a penalty, and never on the hole of the day.
export type Happening={kind:'rescue'|'snatch'|'magpie',
 from:Point, // the ball
 at:Point,   // the crocodile, or the ball for the magpie
 to:Point}   // where the ball ends up
export function dry(x:number,z:number){
 const s=surface(x,z)
 return (s==='ferveis'||s==='rafas')&&!wooded(x,z)&&!deep(x,z)&&!out(x,z)&&!house(x,z)&&!pit(x,z)&&!wet(x,z)&&water(x,z).shore>2.5&&
   Math.hypot(height(x+.5,z)-height(x-.5,z),height(x,z+.5)-height(x,z-.5))<.13&&!near(x,z).some(t=>Math.hypot(x-t.x,z-t.z)<2)
}
// Playable turf this far away, in the preferred direction when there is one.
function spot(p:Point,min:number,max:number,bearing:number,spread:number,random:()=>number){
 for(let i=0;i<60;i++){
   const r=min+(max-min)*random(),a=bearing+(random()*2-1)*Math.min(Math.PI,spread+i*.04)
   const x=p.x+r*Math.sin(a),z=p.z+r*Math.cos(a)
   if(dry(x,z)&&Math.hypot(x,z)>18)return {x,z}
 }
}
// entry: where the ball crossed the bank, sunk: where it went down.
export function afterWater(entry:Point,from:Point,sunk=entry,random=Math.random):Happening|undefined{
 if(random()<.35)return {kind:'rescue',from:sunk,at:{x:sunk.x,z:sunk.z},to:relief(entry,from)}
}
export function afterRest(p:Point,random=Math.random):Happening|undefined{
 if(!['ferveis','rafas'].includes(surface(p.x,p.z))||pit(p.x,p.z)||distance(p)<40)return
 const chance=random()
 if(chance<.22)for(let r=1;r<8;r+=.5)for(let i=0;i<24;i++){
   const x=p.x+r*Math.sin(i*Math.PI/12),z=p.z+r*Math.cos(i*Math.PI/12)
   if(!wet(x,z))continue
   // Thrown back over the bank, somewhere away from the water.
   const to=spot(p,7,15,Math.atan2(p.x-x,p.z-z),1.2,random)
   return to&&{kind:'snatch',from:p,at:{x:x+.5*Math.sin(i*Math.PI/12),z:z+.5*Math.cos(i*Math.PI/12)},to}
 }
 if(chance>=.07)return
 // More often towards the flag than away from it.
 const pin=Math.atan2(-p.x,-p.z),to=spot(p,12,26,random()<.62?pin:pin+Math.PI,.7,random)
 return to&&{kind:'magpie',from:p,at:p,to}
}
export const nearer=(h:Happening)=>distance(h.from)-distance(h.to)
