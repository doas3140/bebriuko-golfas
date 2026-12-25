import assert from 'node:assert/strict'
import {activate,cards,distance,height,surface,visit} from '../src/course/active'
import vilkes from '../src/course/data/vilkes.json'
import {stick} from '../src/physics/cup'
import {Ball,ballRadius,cupRadius,putter,radius,stepTime} from '../src/physics/ball'

// Shots from off the green that meet the hole. The ball may only pass it
// high in the air, faster than a cup can hold, or near its edge.
visit(vilkes as never)
const calm={x:0,z:0},table=new Map<string,[number,number]>()
let through=0,met=0
const holes=process.env.HOLES?.split(',').map(Number)??cards.map(c=>c.n)
for(const n of holes){
 activate(n)
 for(let i=0;i<8;i++){
   const a=i*Math.PI/4
   let d=3
   while(d<40&&surface(d*Math.sin(a),d*Math.cos(a))==='greenas')d+=.5
   d+=1.5
   const start={x:d*Math.sin(a),z:d*Math.cos(a)}
   if(!['ferveis','rafas'].includes(surface(start.x,start.z)))continue
   for(const club of [3,4,putter])for(let k=0;k<9;k++)for(const miss of [0,.003]){
     // Aim so that the ball really comes over the hole despite the slope.
     let aim=Math.atan2(-start.x,start.z)+miss
     const power=club===putter?.5+k*.13:.14+k*.06
     let hit:{off:number,up:number,speed:number}|undefined,end:string|undefined
     for(let turn=0;turn<3;turn++){
       const b=new Ball(start,club,aim,power,0);b.openCup=false
       let side=9,best=9
       for(let s=0;s<2400;s++){
         if(b.step(stepTime,calm))break
         const r=distance(b.p)
         if(r<best){best=r;side=b.p.x*Math.cos(aim)+b.p.z*Math.sin(aim)}
       }
       if(best<.01||best>4)break
       aim-=side/d
     }
     const b=new Ball(start,club,aim,power,0)
     let last=b.p.clone()
     for(let s=0;s<4800&&!end;s++){
       last.copy(b.p);const v=Math.hypot(b.v.x,b.v.z)
       end=b.step(stepTime,calm) as string|undefined
       const dx=b.p.x-last.x,dz=b.p.z-last.z,t=Math.max(0,Math.min(1,-(last.x*dx+last.z*dz)/(dx*dx+dz*dz||1)))
       const off=Math.hypot(last.x+t*dx,last.z+t*dz)
       if(off<cupRadius&&(!hit||off<hit.off))hit={off,up:Math.max(0,(last.y+b.p.y)/2-radius-height(b.p.x,b.p.z)),speed:hit?.speed??v}
     }
     if(!hit||hit.up>.6)continue
     const key=(club===putter?'putter':club===3?'9 iron':'wedge ')+' '+(hit.off<ballRadius+stick+.004?'stick':'side ')+' '+(hit.speed<1.5?'<1.5':hit.speed<3?'<3  ':hit.speed<5?'<5  ':'5+  ')
     const row=table.get(key)??[0,0]
     row[0]++;if(end==='cup')row[1]++
     table.set(key,row)
     if(hit.off<ballRadius+stick+.004&&hit.speed<5){met++;if(end!=='cup')through++}
   }
 }
}
for(const [key,[all,holed]] of [...table].sort())console.log(key.padEnd(20),'holed',holed,'of',all)
console.log('on the stick below 5 m/s and still missed',through,'of',met)
assert(through<=.05*met)
