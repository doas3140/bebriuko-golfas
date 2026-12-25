import * as T from 'three'
import {active,height,surface,water,type Point} from '../course/active'

export function hazards(scene:T.Scene){
 const box=new T.BoxGeometry(),matrix=new T.Matrix4()
 const {streams,ponds,bridges,buildings,within}=active
 function instances(list:T.Matrix4[],shape:T.BufferGeometry,color:number,shadow=false){
   if(!list.length)return
   const mesh=new T.InstancedMesh(shape,new T.MeshStandardMaterial({color}),list.length)
   list.forEach((m,i)=>mesh.setMatrixAt(i,m))
   mesh.castShadow=shadow
   scene.add(mesh)
 }
 if(active.stakes){
   // White out-of-bounds stakes every 12 m along the line on the club plan.
   const posts:T.Matrix4[]=[]
   active.stakes.slice(1).forEach((b,i)=>{
     const a=active.stakes![i],n=Math.max(1,Math.round(Math.hypot(b.x-a.x,b.z-a.z)/12))
     for(let k=i?1:0;k<=n;k++){
       const x=a.x+(b.x-a.x)*k/n,z=a.z+(b.z-a.z)*k/n
       if(within({x,z})&&!active.wet(x,z))posts.push(new T.Matrix4().makeScale(.1,1.1,.1).setPosition(x,height(x,z)+.5,z))
     }
   })
   instances(posts,box,0xffffff,true)
 }
 // The sheets run a little into the banks, which cut the real shoreline.
 const vertices:number[]=[],faces:number[]=[]
 for(const points of streams){
   points.forEach((p,i)=>{
     const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)
     const u=(b.x-a.x)/l,v=(b.z-a.z)/l,w=p.half+.45,n=vertices.length/3
     vertices.push(p.x-v*w,p.y,p.z+u*w,p.x+v*w,p.y,p.z-u*w)
     if(i&&within(p,240))faces.push(n-2,n,n-1,n-1,n,n+1)
   })
 }
 for(const {level,ring} of ponds){
   const area=ring.reduce((s,p,i)=>{const q=ring[(i+1)%ring.length];return s+p.x*q.z-q.x*p.z},0)
   const wide=ring.map((p,i)=>{
     const a=ring[(i+ring.length-1)%ring.length],b=ring[(i+1)%ring.length],l=Math.hypot(b.x-a.x,b.z-a.z)*Math.sign(area)
     return new T.Vector2(p.x+(b.z-a.z)/l*.45,p.z-(b.x-a.x)/l*.45)
   })
   const n=vertices.length/3
   for(const p of wide)vertices.push(p.x,level,p.y)
   for(const [a,b,c] of T.ShapeUtils.triangulateShape(wide,[]))faces.push(n+a,n+b,n+c)
 }
 const sheet=new T.BufferGeometry()
 sheet.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 sheet.setAttribute('normal',new T.Float32BufferAttribute(vertices.map((_,i)=>i%3===1?1:0),3))
 sheet.setIndex(faces)
 const lake=new T.Mesh(sheet,new T.MeshStandardMaterial({color:0x288ec0,roughness:.32}))
 lake.receiveShadow=true
 // Water is flat, so light both windings of the triangles from above.
 lake.material.side=T.DoubleSide
 lake.material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
 }
 scene.add(lake)

 for(const {x,z,y,angle,length,width,kind} of bridges){
   if(!within({x,z},240))continue
   const count=kind==='wood'?Math.round(length/.3):1,span=length/count
   const planks=new T.InstancedMesh(box,new T.MeshStandardMaterial(),count+(kind==='wood'?0:2))
   planks.position.set(x,y-.14,z)
   planks.rotation.y=angle
   const shades=kind==='wood'?[0xc37d40,0xd49959,0xb87a43]:[0xc9c5ba]
   for(let i=0;i<count;i++){
     planks.setMatrixAt(i,matrix.makeScale(width,.28,span*.97).setPosition(0,0,(i-(count-1)/2)*span))
     planks.setColorAt(i,new T.Color(shades[i%shades.length]))
   }
   // Low kerbs along a concrete slab, below the height of the deck.
   if(kind!=='wood')for(const side of [-1,1]){
     planks.setMatrixAt(count+(side+1)/2,matrix.makeScale(.2,.34,length).setPosition(side*(width/2+.08),.03,0))
     planks.setColorAt(count+(side+1)/2,new T.Color(0xaaa69b))
   }
   planks.castShadow=planks.receiveShadow=true
   scene.add(planks)
 }
 for(const {h,ring} of buildings){
   const middle={x:ring.reduce((s,p)=>s+p.x,0)/ring.length,z:ring.reduce((s,p)=>s+p.z,0)/ring.length}
   if(!within(middle,240))continue
   const ground=Math.min(...ring.map(p=>active.terrain(p.x,p.z)))
   const eaves=h*.62,plan=(k:number)=>new T.Shape(ring.map(p=>new T.Vector2(middle.x+(p.x-middle.x)*k,-middle.z-(p.z-middle.z)*k)))
   const walls=new T.Mesh(new T.ExtrudeGeometry(plan(1),{depth:eaves+.5,bevelEnabled:false}),new T.MeshStandardMaterial({color:0xe9dcc2,flatShading:true}))
   walls.rotation.x=-Math.PI/2;walls.position.y=ground-.5
   // A hipped roof over the measured height.
   const roof:number[]=[]
   ring.forEach((p,i)=>{
     const q=ring[(i+1)%ring.length],e=(r:Point)=>[middle.x+(r.x-middle.x)*1.08,ground+eaves,middle.z+(r.z-middle.z)*1.08]
     const k=(r:Point)=>[middle.x+(r.x-middle.x)*.3,ground+h,middle.z+(r.z-middle.z)*.3]
     roof.push(...e(p),...e(q),...k(p),...k(p),...e(q),...k(q),...k(p),...k(q),middle.x,ground+h,middle.z)
   })
   const top=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(roof,3))
   top.computeVertexNormals()
   scene.add(walls,new T.Mesh(top,new T.MeshStandardMaterial({color:0x9d4a3a,flatShading:true,side:T.DoubleSide})))
 }

 // The cut hides the water from the tee. Red penalty stakes and reeds
 // show where it runs.
 const stakes:T.Matrix4[]=[],reeds:T.Matrix4[]=[]
 const clear=(x:number,z:number)=>within({x,z})&&bridges.every(b=>Math.hypot(x-b.x,z-b.z)>b.length/2+2)&&!['ferveis','greenas','vanduo','bunkeris'].includes(surface(x,z))
 function bank(a:Point,b:Point,side:number,half:number,i:number){
   const length=Math.hypot(b.x-a.x,b.z-a.z),u=(b.x-a.x)/length,v=(b.z-a.z)/length
   const at=(d:number,off:number)=>({x:a.x+u*d-v*off*side,z:a.z+v*d+u*off*side})
   for(let d=.6;d<length;d+=1.1){
     const n=i*7+Math.round(d/1.1)
     // Uneven clumps with open water between them.
     if(Math.sin(n*.9+side)<.1)continue
     for(let k=0;k<5;k++){
       const {x,z}=at(d+Math.sin(n*7+k*3)*.5,half+.5+.45*Math.sin(n*5+k*2.1))
       if(!clear(x,z)||water(x,z).shore<.1)continue
       const h=.75+.3*Math.sin(n*3+k*4)
       reeds.push(new T.Matrix4().makeRotationZ(.13*Math.sin(n+k*2)).scale(new T.Vector3(.045,h,.045)).setPosition(x,height(x,z)+h*.45,z))
     }
   }
 }
 let walk=0
 function post(p:Point,q:Point){
   walk+=Math.hypot(q.x-p.x,q.z-p.z)
   if(walk<13)return
   if(!clear(q.x,q.z)||water(q.x,q.z).shore<2)return
   walk=0
   stakes.push(new T.Matrix4().makeScale(.1,.95,.1).setPosition(q.x,height(q.x,q.z)+.42,q.z))
 }
 for(const points of streams)for(const side of [-1,1]){
   let old:Point|undefined
   for(let i=1;i<points.length;i++){
     const a=points[i-1],b=points[i],l=Math.hypot(b.x-a.x,b.z-a.z)
     bank(a,b,side,a.half,i)
     const off=side*(b.half+3.6),q={x:b.x-(b.z-a.z)/l*off,z:b.z+(b.x-a.x)/l*off}
     if(old)post(old,q)
     old=q
   }
 }
 for(const {ring} of ponds)ring.forEach((a,i)=>{
   const b=ring[(i+1)%ring.length],middle={x:(a.x+b.x)/2,z:(a.z+b.z)/2},l=Math.hypot(b.x-a.x,b.z-a.z)
   if(l<.2)return
   const n={x:-(b.z-a.z)/l,z:(b.x-a.x)/l},side=water(middle.x+n.x,middle.z+n.z).shore>0?1:-1
   bank(a,b,side,0,i)
   post({x:a.x+n.x*side*3,z:a.z+n.z*side*3},{x:b.x+n.x*side*3,z:b.z+n.z*side*3})
 })
 instances(stakes,box,0xd8322e,true)
 instances(reeds,new T.ConeGeometry(1,1,3,1,true),0x9aa04c)

 const spray=new T.InstancedMesh(new T.IcosahedronGeometry(.085),new T.MeshBasicMaterial({color:0xb8f6ff}),32)
 spray.frustumCulled=false
 scene.add(spray)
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
