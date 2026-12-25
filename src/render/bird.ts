import * as T from 'three'
import {height} from '../course/active'
import type {Look} from '../ui/birds'

// A small bird in a Santa hat, the reward for a birdie, in the colours of the
// bird that lives behind this hole's calendar door. It faces +z and its feet
// are at the origin. Units are metres at the scale used beside the cup.
export function bird(scene:T.Scene){
 const root=new T.Group(),body=new T.Group(),head=new T.Group()
 const ball=new T.SphereGeometry(1,14,10),cone=new T.ConeGeometry(1,1,10)
 const materials=new Map<number,T.Material>()
 const painted=new Map<string,T.MeshStandardMaterial>()
 function part(parent:T.Object3D,shape:T.BufferGeometry,color:number|string,[x,y,z]:number[],[a,b,c]:number[]){
   if(typeof color==='string'&&!painted.has(color))painted.set(color,new T.MeshStandardMaterial({roughness:.85}))
   if(typeof color==='number'&&!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.85}))
   const mesh=new T.Mesh(shape,typeof color==='string'?painted.get(color):materials.get(color))
   mesh.position.set(x,y,z);mesh.scale.set(a,b,c);mesh.castShadow=true
   parent.add(mesh)
   return mesh
 }
 const cream=0xfff1da,hat=0xd9212f,black=0x20141a
 part(body,ball,'back',[0,.062,0],[.045,.046,.055])
 part(body,ball,'belly',[0,.052,.012],[.037,.036,.05])
 part(body,ball,'breast',[0,.071,.025],[.037,.034,.036])
 part(body,ball,'tail',[0,.073,-.07],[.018,.007,.042]).rotation.x=.45
 const legs=new T.Group()
 for(const i of [-1,1])part(legs,ball,'legs',[i*.018,.011,.012],[.006,.014,.013])
 head.position.set(0,.113,.018)
 part(head,ball,'head',[0,0,0],[.036,.034,.035])
 part(head,ball,'cheek',[0,-.007,.013],[.029,.024,.026])
 part(head,cone,'beak',[0,-.003,.045],[.009,.025,.009]).rotation.x=Math.PI/2
 for(const i of [-1,1]){
   part(head,ball,black,[i*.018,.008,.03],[.0065,.0075,.005])
   part(head,ball,0xffffff,[i*.0165,.011,.0345],[.002,.002,.002])
 }
 part(head,ball,cream,[0,.023,-.003],[.031,.009,.031])
 part(head,cone,hat,[.003,.048,-.005],[.026,.052,.026]).rotation.z=-.25
 part(head,ball,cream,[.012,.075,-.005],[.009,.009,.009])
 const wings=[-1,1].map(side=>{
   const wing=new T.Group()
   wing.position.set(side*.038,.077,-.004)
   part(wing,ball,'wing',[side*.03,0,-.01],[.038,.006,.026])
   body.add(wing)
   return wing
 })
 root.rotation.order='YXZ'
 body.add(head,legs);root.add(body);scene.add(root)
 const smooth=T.MathUtils.smoothstep

 // open: 0 folded, 1 flying.
 function pose(open:number,time:number){
   wings.forEach((wing,i)=>{
     const side=i?1:-1
     wing.rotation.set(0,0,side*T.MathUtils.lerp(-1.4,.25+.95*Math.sin(time*46),open))
   })
   legs.rotation.x=.9*open
 }
 // Seconds since the ball dropped: out of the cup, a look around, away.
 function hatch(t:number,dir:T.Vector3){
   root.visible=t>.3
   if(!root.visible)return
   const jump=smooth(t,.3,.85),leave=Math.max(0,t-1.85)
   const hop=t>1.2&&t<1.62?Math.abs(Math.sin((t-1.2)/.21*Math.PI))*.022:0
   const side=.185*jump,ahead=.05*jump
   const x=side*-dir.z+ahead*dir.x,z=side*dir.x+ahead*dir.z
   const from=-.13,ground=height(x,z)
   const y=T.MathUtils.lerp(height(0,0)+from,ground,jump)+.34*Math.sin(jump*Math.PI)*(1-.3*jump)
   root.position.set(x-dir.z*leave*.05,y+hop+leave**2*1.9,z+dir.x*leave*.05)
   // Look back and up at the player, turning a full circle in the air.
   root.rotation.set(-.55*jump,Math.atan2(-dir.x,-dir.z)+(1-jump)*Math.PI*2,0)
   root.scale.setScalar(.7+.75*smooth(t,.3,.7))
   // Squash on landing.
   const squash=t>.85?.24*Math.exp(-(t-.85)*9)*Math.cos((t-.85)*24):0
   body.scale.set(1+squash/2,1-squash,1+squash/2)
   head.rotation.set(0,leave?0:.65*Math.sin(Math.max(0,t-.95)*7),leave?0:.2*Math.sin(Math.max(0,t-.95)*5))
   pose(Math.max(1-smooth(t,.72,.88),smooth(t,1.78,1.88)),t)
 }
 // Circles the celebrating beaver.
 function circle(t:number,at:T.Vector3){
   root.visible=true
   const a=-.6+t*4.3,r=.78
   root.position.set(at.x+r*Math.sin(a),at.y+1.5+.13*Math.sin(t*6),at.z+r*Math.cos(a))
   root.rotation.set(0,a+Math.PI/2,-.22)
   root.scale.setScalar(2.1)
   body.scale.setScalar(1);head.rotation.set(0,0,0)
   pose(1,t)
 }
 function plumage(look:Look){
   for(const [name,material] of painted)material.color.set(look[name as 'back'])
 }
 root.visible=false
 return {plumage,hatch,circle,hide(){root.visible=false}}
}
