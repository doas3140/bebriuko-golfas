import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {active,hole,height,type Tee} from '../course/active'
import {putter} from '../physics/ball'

function node(root:T.Object3D,name:string){
 const part=root.getObjectByName(name)
 if(!part)throw Error(name)
 return part
}

function lettering(face:T.Mesh){
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=576
 const c=canvas.getContext('2d')!
 const map=new T.CanvasTexture(canvas)
 map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 face.material=new T.MeshBasicMaterial({map})
 const cream='#fff8dc',gold='#ffda72',green='#073f36'
 const dots={white:'#ffffff',yellow:'#ffdc14',red:'#f34643'}
 function text(value:string,x:number,y:number,size:number,color=cream){
   c.fillStyle=color;c.font='900 '+size+'px sans-serif';c.textAlign='center'
   c.fillText(value,x,y,422)
 }
 let last:Tee|undefined
 return (tee:Tee)=>{
   if(last===tee)return
   last=tee
   c.fillStyle=green;c.fillRect(0,0,1024,576)
   c.strokeStyle=gold;c.lineWidth=7;c.strokeRect(14,14,996,548)
   c.fillStyle=gold;c.fillRect(479,61,5,454)
   text('DUOBUTĖ',247,132,79)
   text(String(hole.n),247,371,284,gold)
   text('PAR '+hole.par,247,503,109)
   for(const [i,key] of (Object.keys(dots) as Tee[]).entries()){
     const y=128+i*160
     if(key===tee){
       c.fillStyle=cream;c.beginPath();c.roundRect(507,y-73,477,146,32);c.fill()
     }
     c.beginPath();c.arc(575,y,39,0,2*Math.PI)
     c.fillStyle=dots[key];c.fill();c.strokeStyle='#04231c';c.stroke()
     text(hole[key]+' m',796,y+39,109,key===tee?green:cream)
   }
   map.needsUpdate=true
 }
}

export type Pose='Idle'|'Address'|'Putt'|'Swing'|'Celebrate'|'Sad'
export async function assets(){
 const loader=new GLTFLoader()
 const [player,clubs,props,sign]=await Promise.all(
   ['beaver','clubs','props','tee_sign'].map(id=>loader.loadAsync('/models/'+id+'.glb')))
 for(const asset of [player,clubs,props,sign])asset.scene.traverse(o=>{
   if(o instanceof T.Mesh)o.castShadow=true
 })
 const body=new T.Group().add(player.scene)
 const socket=node(body,'club_socket')
 const mixer=new T.AnimationMixer(player.scene)
 const actions=new Map(player.animations.map(clip=>[clip.name,mixer.clipAction(clip)]))
 for(const name of ['Idle','Address','Putt','Swing','Celebrate','Sad']){
   if(!actions.has(name))throw Error(name)
 }
 const equipment=['Driver','Wood','Iron','Wedge','Putter'].map(name=>node(clubs.scene,name))
 // Keep the entire bag in the scene for GPU warm-up and disposal.
 socket.clear().add(...equipment)
 // Restore the authored transforms before sampling again. The mixer can
 // skip writes for tracks that have not changed since the previous frame.
 const legs=['R','L'].map((side,i)=>({
   foot:node(body,'foot'+side),shin:node(body,'lower_leg'+side),side:i*2-1
 }))
 const tail=node(body,'tail_1')
 const saved=[tail,...legs.flatMap(l=>[l.shin,l.foot])].map(bone=>({
   bone,p:bone.position.clone(),q:bone.quaternion.clone()
 }))
 let adjusted=false
 const up=new T.Vector3(0,1,0)
 function plant(club:T.Object3D,stepIn:number){
   body.updateMatrixWorld(true)
   for(const state of saved){
     state.p.copy(state.bone.position)
     state.q.copy(state.bone.quaternion)
   }
   adjusted=true
   // Rotate about the centre of each sole, preserving the heel lift
   // during follow-through. Share the vertical step with the shin.
   for(const {foot,shin,side} of legs){
     const sole=body.localToWorld(new T.Vector3(side*.123,0,.053))
     const {x,z}=sole,d=.11
     const normal=new T.Vector3(height(x-d,z)-height(x+d,z),2*d,height(x,z-d)-height(x,z+d)).normalize()
     const tilt=new T.Quaternion().setFromUnitVectors(up,normal)
     // On a steep bank the feet dig into the sand instead of pointing
     // down the slope: cap the tilt and sink the raised edge.
     const steep=up.angleTo(normal),cap=.26
     if(steep>cap)tilt.slerp(new T.Quaternion(),1-cap/steep)
     const lift=height(x,z)-sole.y-Math.max(0,Math.tan(steep)-Math.tan(cap))*.09
     const ankle=foot.getWorldPosition(new T.Vector3()).sub(sole).applyQuaternion(tilt).add(sole)
     ankle.y+=lift
     const rotation=tilt.multiply(foot.getWorldQuaternion(new T.Quaternion()))
     const knee=shin.getWorldPosition(new T.Vector3())
     knee.y+=lift*.75
     shin.position.copy(shin.parent!.worldToLocal(knee))
     foot.position.copy(shin.worldToLocal(ankle))
     foot.quaternion.copy(shin.getWorldQuaternion(new T.Quaternion()).invert().multiply(rotation))
   }
   const tip=body.localToWorld(new T.Vector3(0,0,-.55))
   const slope=Math.atan2(height(tip.x,tip.z)-tip.y,.55*body.scale.x)
   const axis=new T.Vector3(1,0,0).applyQuaternion(body.quaternion)
   axis.applyQuaternion(tail.parent!.getWorldQuaternion(new T.Quaternion()).invert())
   tail.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(axis,slope))

   // Fit the shaft from the animated grip to the turf at the head.
   // Fade the correction as the head rises away from the contact plane.
   const head=new T.Vector3(0,-.55,.032).applyQuaternion(club.quaternion)
   const point=socket.localToWorld(head.clone())
   const weight=1-T.MathUtils.smoothstep(point.y-body.position.y,.09,.48)
   point.addScaledVector(new T.Vector3(0,0,-1).applyQuaternion(body.quaternion),stepIn*weight)
   point.y+=(height(point.x,point.z)-body.position.y)*weight
   const goal=socket.worldToLocal(point)
   club.scale.y=goal.length()/head.length()
   const shaft=new T.Vector3(0,-.55*club.scale.y,.032).applyQuaternion(club.quaternion)
   club.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(shaft.normalize(),goal.normalize()))
 }
 let current:T.AnimationAction|undefined
 function pose(name:Pose,time:number,index:number,stepIn:number){
   const club=equipment[index===putter?4:index===putter-1?3:index?2:0]
   for(const item of equipment)item.visible=item===club
   // Waggle the head back slightly at address so the ball is visible
   // along the line of play. Release to the authored swing before contact.
   const address=name==='Address'?1:name==='Putt'||name==='Swing'?1-T.MathUtils.smoothstep(time,0,.2):0
   club.rotation.set(0,0,-.22*address)
   club.scale.y=1
   if(adjusted){
     for(const {bone,p,q} of saved){bone.position.copy(p);bone.quaternion.copy(q)}
     adjusted=false
   }
   const action=actions.get(name)!
   const loop=name==='Idle'||name==='Address'
   if(current!==action){
     current?.stop()
     current=action.reset().setLoop(loop?T.LoopRepeat:T.LoopOnce,loop?Infinity:1).play()
     action.clampWhenFinished=true
   }
   // Sample against the shot clock, including the exact contact frame.
   const duration=action.getClip().duration
   action.time=loop?time%duration:Math.min(duration,time)
   mixer.update(0)
   if(name==='Address'||name==='Swing'||name==='Putt')plant(club,stepIn)
 }
 const board=sign.scene
 const write=lettering(node(board,'SignFace') as T.Mesh)
 const scenery=new T.Group()
 function prop(name:string,x=0,z=0,parent:T.Object3D=scenery){
   const obj=node(props.scene,name).clone()
   obj.position.set(x,parent===scenery?height(x,z):0,z)
   parent.add(obj)
   return obj
 }
 const pin=prop('Flag',hole.pin.x,hole.pin.z)
 for(const side of [-1,1]){
   for(const {m,left,right} of hole.marks)if(m<400){
     const {x,z}=side<0?left:right
     if(!active.wet(x,z))prop('DistanceMarker_'+m,x,z)
   }
   for(const [key,t] of Object.entries(hole.tees)){
     // Square to the first leg of the hole.
     const to=active.toward(t),l=Math.hypot(to.x-t.x,to.z-t.z)
     prop('TeeMarker_'+key[0].toUpperCase()+key.slice(1),t.x-2.3*side*(to.z-t.z)/l,t.z+2.3*side*(to.x-t.x)/l)
   }
 }
 active.decor.forEach(({x,z},i)=>prop('XmasTree',x,z).scale.setScalar(i?1.6:1.28))
 const tree=new T.Group()
 prop('XmasTree',0,0,tree)
 prop('Gift_Red',-.55,.66,tree)
 prop('Gift_Green',-.09,.88,tree)
 prop('Gift_Gold',.36,.74,tree)
 prop('CandyCane',.73,.54,tree)
 prop('Lantern',-.98,.41,tree)
 return {body,pose,board,write,scenery,pin,tree}
}
