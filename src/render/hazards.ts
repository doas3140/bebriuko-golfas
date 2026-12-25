import * as T from 'three'
import {active,height,stream,surface} from '../course/active'

export function hazards(scene:T.Scene){
 const box=new T.BoxGeometry()
 if(active.stakes){
   const [a,b]=active.stakes
   const posts=new T.InstancedMesh(box,new T.MeshStandardMaterial({color:0xffffff}),13)
   for(let i=0;i<=12;i++){
     const x=a.x+(b.x-a.x)*i/12,z=a.z+(b.z-a.z)*i/12
     posts.setMatrixAt(i,new T.Matrix4().makeScale(.24,1.45,.24).setPosition(x,height(x,z)+.69,z))
   }
   scene.add(posts)
 }
 if(!stream)return
 const {points,bridge,angle,deckY,level}=stream
 const water=new T.MeshStandardMaterial({color:0x288ec0,roughness:.38})
 for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i]
   const dx=b.x-a.x,dz=b.z-a.z
   const sheet=new T.Mesh(box,water)
   sheet.scale.set(6,.05,Math.hypot(dx,dz)+5)
   sheet.rotation.y=Math.atan2(dx,dz)
   sheet.position.set((a.x+b.x)/2,level-.025,(a.z+b.z)/2)
   sheet.receiveShadow=true
   scene.add(sheet)
 }
 const planks=new T.InstancedMesh(box,new T.MeshStandardMaterial(),40)
 planks.position.set(bridge.x,deckY-.14,bridge.z)
 planks.rotation.y=angle
 for(let i=0;i<40;i++){
   planks.setMatrixAt(i,new T.Matrix4().makeScale(3.1,.28,.291).setPosition(0,0,(i-19.5)*.3))
   planks.setColorAt(i,new T.Color([0xc37d40,0xd49959,0xb87a43][i%3]))
 }
 planks.castShadow=planks.receiveShadow=true
 scene.add(planks)
 // The cut hides the water from the tee. Red penalty stakes and reeds
 // show where the stream runs.
 const stakes:T.Matrix4[]=[],reeds:T.Matrix4[]=[]
 const clear=(x:number,z:number)=>Math.hypot(x-bridge.x,z-bridge.z)>8&&surface(x,z)==='rafas'
 for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],length=Math.hypot(b.x-a.x,b.z-a.z)
   const u=(b.x-a.x)/length,v=(b.z-a.z)/length
   for(let d=2;d<length;d+=1.1)for(const side of [-1,1]){
     const at=(along:number,off:number)=>({x:a.x+u*along-v*off*side,z:a.z+v*along+u*off*side})
     const n=Math.round(d/1.1)
     if(n%9===4){
       const {x,z}=at(d,6.4)
       if(Math.abs(stream.signed(x,z))>5&&surface(x,z)!=='greenas')
         stakes.push(new T.Matrix4().makeScale(.16,1.3,.16).setPosition(x,height(x,z)+.6,z))
     }
     // Uneven clumps with open water between them.
     if(Math.sin(n*.9+i*2+side)<.1)continue
     for(let k=0;k<5;k++){
       const {x,z}=at(d+Math.sin(n*7+k*3)*.5,2.5+.45*Math.sin(n*5+k*2.1))
       if(!clear(x,z)||Math.abs(stream.signed(x,z))<2.05)continue
       const h=1.25+.45*Math.sin(n*3+k*4)
       reeds.push(new T.Matrix4().makeRotationZ(.13*Math.sin(n+k*2)).scale(new T.Vector3(.055,h,.055)).setPosition(x,height(x,z)+h*.45,z))
     }
   }
 }
 for(const [list,shape,color] of [[stakes,box,0xd8322e],[reeds,new T.ConeGeometry(1,1,3,1,true),0x9aa04c]] as const){
   const mesh=new T.InstancedMesh(shape,new T.MeshStandardMaterial({color}),list.length)
   list.forEach((m,i)=>mesh.setMatrixAt(i,m))
   mesh.castShadow=list===stakes
   scene.add(mesh)
 }
 const spray=new T.InstancedMesh(new T.IcosahedronGeometry(.085),new T.MeshBasicMaterial({color:0xb8f6ff}),32)
 spray.frustumCulled=false
 scene.add(spray)
 const matrix=new T.Matrix4()
 return (p:T.Vector3,t:number)=>{
   spray.visible=t>=0
   if(!spray.visible)return
   spray.position.copy(p)
   for(let i=0;i<32;i++){
     const r=t*(1+(i%5)*.45)
     spray.setMatrixAt(i,matrix.makeScale(1,1.6,1).setPosition(r*Math.cos(i*2.4),t*(3+i%7*.6-9*t),r*Math.sin(i*2.4)))
   }
   spray.instanceMatrix.needsUpdate=true
 }
}
