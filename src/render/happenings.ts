import * as T from 'three'
import {crocodile,geese,magpie} from './animals'
import {height,surface,water} from '../course/active'
import type {Happening} from '../game/chance'

const smooth=T.MathUtils.smoothstep,mix=T.MathUtils.lerp
// Plays the animals: the crocodile, the magpie and geese passing overhead.
export function happenings(scene:T.Scene){
 const croc=crocodile(),pie=magpie(),flock=geese(5)
 for(const {root} of [croc,pie,flock]){root.visible=false;scene.add(root)}
 let act:Happening|undefined,t=0,level=0,released=-1
 flock.root.scale.setScalar(1.5)
 const held=new T.Vector3(),start=new T.Vector3(),end=new T.Vector3()
 const ground=(p:{x:number,z:number},out:T.Vector3)=>out.set(p.x,height(p.x,p.z)+.021,p.z)
 function begin(h:Happening){
   act=h;t=0;released=-1
   ground(h.from,start);ground(h.to,end)
   if(h.kind==='magpie')return
   const pool=water(h.at.x,h.at.z)
   level=Number.isFinite(pool.level)?pool.level:height(h.at.x,h.at.z)
   croc.root.position.set(h.at.x,level,h.at.z)
   // Faces the ball it is after, or the bank it throws to.
   const face=h.kind==='snatch'?h.from:h.to
   croc.root.rotation.y=Math.atan2(face.x-h.at.x,face.z-h.at.z)
   croc.root.scale.setScalar(.85)
 }
 // Moves the ball; true when everything is over.
 function step(dt:number,ball:T.Vector3){
   if(!act)return true
   t+=dt
   if(act.kind==='magpie'){
     const dx=end.x-start.x,dz=end.z-start.z,far=Math.hypot(dx,dz)||1,carry=far/8,turn=Math.atan2(dx,dz)
     const root=pie.root,top=.31
     root.visible=true
     if(t<1.5){ // glides in from behind, over the player's shoulder
       const k=smooth(t,0,1.5)
       root.position.set(start.x-dx/far*13*(1-k),start.y+top+7*(1-k)**2,start.z-dz/far*13*(1-k));root.rotation.y=turn
       pie.update('fly',t)
     }else if(t<2.2){root.position.set(start.x,start.y+top+.05*Math.sin(t*9),start.z);pie.update('grab',t-1.5)}
     else{
       const k=Math.min(1,(t-2.2)/carry),after=Math.max(0,t-2.2-carry)
       root.position.set(mix(start.x,end.x,k)+dx/far*after*6,0,mix(start.z,end.z,k)+dz/far*after*6)
       root.position.y=Math.max(mix(start.y,end.y,k),height(root.position.x,root.position.z))+top+2.6*smooth(k,0,.45)*(1-.35*smooth(k,.7,1))+after*after*2.4
       pie.update('fly',t)
       if(k<1){root.updateMatrixWorld();pie.claw.getWorldPosition(ball)}
       else{
         if(released<0){released=t;held.copy(ball)}
         // Falls straight down with one small bounce.
         const drop=held.y-end.y,fall=Math.sqrt(2*drop/9.81),u=t-released
         ball.set(end.x,u<fall?held.y-4.905*u*u:end.y+Math.max(0,.9*(u-fall)-4.905*(u-fall)**2),end.z)
         if(u>fall+1){act=undefined;root.visible=false;return true}
       }
     }
     return false
   }
   const snatch=act.kind==='snatch',root=croc.root,lurk=snatch?1:.45,snapped=snatch?1:0
   root.visible=true
   root.position.y=level-.9*(1-smooth(t,0,lurk*.8))
   const rise=t-lurk,snap=rise-1,toss0=snap-snapped,sink=toss0-1.1
   if(rise<0)croc.update('lurk',t)
   else if(rise<1)croc.update('rise',rise)
   else if(snap<snapped)croc.update('snap',snap)
   else if(sink<0)croc.update('throw',toss0)
   else croc.update('sink',Math.min(1.2,sink))
   if(released<0){root.updateMatrixWorld();croc.mouth.getWorldPosition(held)}
   if(toss0<.55){
     if(snatch)ball.lerpVectors(start,held,smooth(snap,.2,.6));else ball.copy(held)
   }else{
     if(released<0)released=t
     const k=Math.min(1,(t-released)/1.15)
     ball.lerpVectors(held,end,k);ball.y+=2.6*4*k*(1-k)
   }
   if(sink>1.25){act=undefined;root.visible=false;ball.copy(end);return true}
   return false
 }

 // Geese cross the hole now and then.
 const from=new T.Vector3(),way=new T.Vector3()
 let flight=-1,next=18+Math.random()*30,hurt=0
 function fly(dt:number,p:T.Vector3,dir:T.Vector3){
   if(flight<0){
     next-=dt
     if(next>0)return
     const side=Math.random()<.5?-1:1,ahead=14+Math.random()*7,slant=(Math.random()-.5)*.6
     way.set(side*dir.z,0,-side*dir.x).addScaledVector(dir,slant).normalize()
     from.copy(p).addScaledVector(dir,ahead)
     // Only over open ground, low enough to be seen under the buttons.
     let top=p.y
     for(let d=-32;d<=32;d+=8){
       const x=from.x+way.x*d,z=from.z+way.z*d
       if(surface(x,z)==='miškas'){next=9;return}
       if(Math.abs(d)<=16)top=Math.max(top,height(x,z))
     }
     flight=0;hurt=0;next=55+Math.random()*70
     from.addScaledVector(way,-64);from.y=top+1.5+Math.random()*.4
     flock.root.rotation.y=Math.atan2(way.x,way.z)
   }
   flight+=dt
   flock.root.visible=true
   flock.root.position.copy(from).addScaledVector(way,flight*8)
   flock.root.position.y+=.15*Math.sin(flight*.9)
   if(hurt>0){hurt-=dt;flock.root.rotation.z=.25*Math.sin(hurt*14)*Math.min(1,hurt)}
   else flock.root.rotation.z=0
   flock.update(flight)
   if(flight>16){flight=-1;flock.root.visible=false}
 }
 const at=new T.Vector3()
 // A ball that meets a goose.
 function bump(ball:T.Vector3){
   if(flight<0||hurt>0||Math.abs(ball.y-flock.root.position.y)>1.9)return false
   flock.root.updateMatrixWorld()
   if(!flock.birds.some(b=>b.getWorldPosition(at).setY(ball.y).distanceTo(ball)<1))return false
   hurt=1.6
   return true
 }
 return {begin,step,fly,bump,get flying(){return flight>=0},
   clear(){act=undefined;flight=-1;croc.root.visible=pie.root.visible=flock.root.visible=false}}
}
