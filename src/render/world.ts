import * as T from 'three'
import {hazards} from './hazards'
import {bird} from './bird'
import {gifts} from './gifts'
import {happenings} from './happenings'
import type {Look} from '../ui/birds'
import {active,distance,height,surface,hole,random,pit as pitAt,type Surface} from '../course/active'
import * as course from '../course/map'
import {bank,colors,meadow,overview} from './ground'
import {forest} from './models'
import {density,grass,grassMap,soften,turf,turfNoise} from './grass'
import {assets,type Pose} from './assets'
import type {Round} from '../game/round'
import {onGround,radius,ballRadius,cupRadius,putter} from '../physics/ball'

import {resolution} from '../course/bunker'

function pitMesh(b:typeof hole.bunkers[number],map:T.Texture,stride=1){
 const rate=resolution/stride
 const cols=(b.right-b.left)*rate+1,rows=(b.bottom-b.top)*rate+1
 const profile=new Float32Array(cols*rows*2)
 const positions=[],uv=[],indices:number[]=[]
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const k=i+j*cols,x=b.left+i/rate,z=b.top+j/rate
   const source=(i+j*b.cols)*stride
   profile[2*k]=b.profile[2*source]
   profile[2*k+1]=b.profile[2*source+1]
   positions.push(x,b.heights[source],z)
   uv.push((x-active.view.left)/active.view.width,1-(z-active.view.top)/active.view.depth)
   if(i>0&&j>0&&i<cols-2&&j<rows-2)
     indices.push(k,k+cols,k+cols+1,k,k+cols+1,k+1)
 }
 // Zip each fine inner edge to whole-metre vertices on the cut.
 // Adjacent strips share their diagonal at the four corners.
 function strip(start:number,along:number,inward:number,length:number){
   let outer=start,inner=start+along+inward
   for(let i=1;i<length;i++){
     if(i%rate===rate/2){
       const next=outer+along*rate
       indices.push(outer,inner,next)
       outer=next
     }
     if(i<length-1){
       indices.push(outer,inner,inner+along)
       inner+=along
     }
   }
 }
 strip(0,1,cols,cols-1)
 strip(cols-1,cols,-1,rows-1)
 strip(cols*rows-1,-1,-cols,cols-1)
 strip(cols*(rows-1),-cols,1,rows-1)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setAttribute('profile',new T.BufferAttribute(profile,2))
 geo.setIndex(indices);geo.computeVertexNormals()
 const mat=new T.MeshStandardMaterial({map})
 mat.onBeforeCompile=shader=>{
   const varyings='varying vec2 bank; varying vec2 groundXZ;\n'
   shader.vertexShader=varyings+'attribute vec2 profile;\n'+shader.vertexShader.replace(
     '#include <begin_vertex>','#include <begin_vertex>\nbank=profile;groundXZ=position.xz;')
   shader.fragmentShader=varyings+shader.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     if(length(groundXZ)<${cupRadius}) discard;
     float d=bank.x, depth=bank.y;
     vec2 p=groundXZ;
     float grain=fract(52.982*fract(dot(floor(p*70.),vec2(.06711,.005837))));
     float detail=1.-smoothstep(.012,.065,fwidth(d));
     float rake=40.*d+.48*sin(p.x*3.+p.y);
     float ripple=(sin(rake)+.32*cos(2.*rake))*(1.-smoothstep(.7,3.,fwidth(rake)));
     vec3 sand=mix(vec3(1.,.795,.36),vec3(.76,.458,.15),depth);
     sand*=1.+.027*ripple+.082*(grain-.5)*detail;
     // At map scale the rim is subpixel. Broaden its shadow and
     // exaggerate the depth gradient so even a small trap reads clearly.
     float distant=smoothstep(.08,.38,length(fwidth(p)));
     sand*=1.-distant*(.32*depth+.51*(1.-smoothstep(.0,.65,d)));
     vec3 grass=mix(diffuseColor.rgb,vec3(.094,.255,.027),smoothstep(-.58,-.16,d));
     grass+=vec3(.16,.18,.036)*(1.-smoothstep(.0,.13,abs(d+.22)));
     sand*=.83+.17*smoothstep(.0,.24,d);
     float fringe=(grain-.5)*.022*detail;
     diffuseColor.rgb=mix(grass,sand,smoothstep(-.032,.032,d+fringe));
   `)
 }
 const mesh=new T.Mesh(geo,mat)
 // The sun is steeper than every bank. Sand only receives shadows.
 mesh.receiveShadow=true
 return mesh
}

// Keep every metre along the perimeter at both detail levels. A fan
// joins those samples to the coarse interior without T-junctions. Greens
// are drawn every half metre so that the ball touches the turf it rolls on.
function tile(left:number,top:number,w:number,h:number,step:number,
 paint=(x:number,z:number)=>[(x-active.view.left)/active.view.width,1-(z-active.view.top)/active.view.depth]){
 const positions:number[]=[],uv:number[]=[],indices:number[]=[]
 const vertices=new Map<number,number>()
 const fine=(i:number,j:number)=>step===1&&i>=0&&j>=0&&i<w&&j<h&&
   [0,1].some(a=>[0,1].some(b=>hole.green.contains(left+i+a,top+j+b)))
 function vertex(i:number,j:number){
   const key=2*i+2*j*(2*w+1),existing=vertices.get(key)
   if(existing!==undefined)return existing
   const x=left+i,z=top+j,id=positions.length/3
   vertices.set(key,id)
   // A midpoint shared with a metre square lies on that square's edge.
   const u=i%1,v=j%1,y=u&&!v&&!(fine(i-u,j)&&fine(i-u,j-1))?(active.terrain(x-u,z)+active.terrain(x+u,z))/2:
     v&&!u&&!(fine(i,j-v)&&fine(i-1,j-v))?(active.terrain(x,z-v)+active.terrain(x,z+v))/2:active.terrain(x,z)
   positions.push(x,y,z)
   uv.push(...paint(x,z))
   return id
 }
 for(let j=0;j<h;j+=step)for(let i=0;i<w;i+=step){
   if(step===1&&hole.bunkers.some(b=>b.covers(left+i,top+j)))continue
   const r=i+step,b=j+step
   if(fine(i,j)){
     for(const v of [j,j+.5])for(const u of [i,i+.5])
       indices.push(vertex(u,v),vertex(u,v+.5),vertex(u+.5,v),vertex(u,v+.5),vertex(u+.5,v+.5),vertex(u+.5,v))
     continue
   }
   if(step===1||i&&j&&r<w&&b<h){
     indices.push(vertex(i,j),vertex(i,b),vertex(r,j),vertex(i,b),vertex(r,b),vertex(r,j))
     continue
   }
   const center=vertex(i+step/2,j+step/2)
   let prev=vertex(i,j)
   function edge(x:number,z:number){
     const next=vertex(x,z)
     indices.push(center,prev,next)
     prev=next
   }
   if(i===0)for(let k=j+1;k<b;k++)edge(i,k)
   edge(i,b)
   if(b===h)for(let k=i+1;k<r;k++)edge(k,b)
   edge(r,b)
   if(r===w)for(let k=b-1;k>j;k--)edge(r,k)
   edge(r,j)
   if(j===0)for(let k=r-1;k>i;k--)edge(k,j)
   edge(i,j)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices)
 return geo
}

function land(scene:T.Scene){
 const {view:{left,top,width,depth}}=active
 const canvas=document.createElement('canvas')
 const w=canvas.width=width*density,h=canvas.height=depth*density
 const ctx=canvas.getContext('2d')!,im=ctx.createImageData(w,h)
 const kinds:Surface[]=new Array(w*h),dry=meadow()
 for(let j=0;j<h;j++)for(let i=0;i<w;i++)kinds[j*w+i]=surface(left+(i+.5)/density,top+(j+.5)/density)
 for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++){
   const x=left+(i+.5)/density,z=top+(j+.5)/density,s=kinds[k]
   const shore=s==='viržiai'&&active.water(x,z).shore<2.5
   const color=shore?bank:s==='rafas'&&active.cover(x,z)===1?dry:colors[s]
   let light=1+(random()-.5)*(s==='viržiai'?.16:.038)
   if(s==='ferveis'&&Math.sin((z-x*.28)*.39)>0)light*=.935
   if(s==='greenas'&&[k-3,k+3,k-3*w,k+3*w].some(n=>kinds[n]!=='greenas'))light*=.87
   im.data[4*k]=(color>>16)*light;im.data[4*k+1]=((color>>8)&255)*light;im.data[4*k+2]=(color&255)*light;im.data[4*k+3]=255
 }
 // The sun's shadow map only follows the ball, so trees get a painted shade.
 for(const t of active.trees){
   const r=t.round*1.12,cx=t.x+Math.min(9,t.h*.29),cz=t.z-Math.min(6,t.h*.2)
   for(let j=Math.max(0,Math.floor((cz-r-top)*density));j<Math.min(h,(cz+r-top)*density);j++)
     for(let i=Math.max(0,Math.floor((cx-r-left)*density));i<Math.min(w,(cx+r-left)*density);i++){
       const d=((left+(i+.5)/density-cx)**2+(top+(j+.5)/density-cz)**2)/(r*r),k=4*(j*w+i)
       if(d<1&&im.data[k+3]===255){
         const light=1-.3*Math.min(1,(1-d)*2.2)
         for(let c=0;c<3;c++)im.data[k+c]*=light
         im.data[k+3]=254 // overlapping crowns shade once
       }
     }
 }
 for(let k=3;k<im.data.length;k+=4)im.data[k]=255
 im.data.set(soften(im.data,w,h,4))
 ctx.putImageData(im,0,0)
 const mask=grassMap(kinds,w,h),noise=turfNoise()
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const material=new T.MeshStandardMaterial({map,flatShading:true})
 // Cut through the actual turf so the near lip occludes the falling ball.
 material.onBeforeCompile=shader=>{
   shader.uniforms.grass={value:mask};shader.uniforms.turfNoise={value:noise}
   shader.fragmentShader=turf.head+shader.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     vec2 ground=vMapUv*vec2(${width}.,-${depth}.)+vec2(${left.toFixed(1)},${(top+depth).toFixed(1)});
     if(length(ground)<${cupRadius}) discard;
     ${turf.body}
   `)
 }
 material.customProgramCacheKey=()=>'land'+[width,depth,left,top]
 const chunks:T.LOD[]=[]
 function chunk(x:number,z:number,near:T.Mesh,far:T.Mesh,range:number){
   const group=new T.LOD()
   group.autoUpdate=false
   group.position.set(x,0,z)
   for(const mesh of [near,far]){
     mesh.position.set(-x,0,-z)
     mesh.receiveShadow=true
   }
   group.addLevel(near,0).addLevel(far,range,.1)
   scene.add(group)
   chunks.push(group)
 }
 for(let z=top;z<top+depth;z+=32)for(let x=left;x<left+width;x+=32){
   const near=new T.Mesh(tile(x,z,32,32,1),material)
   near.receiveShadow=true
   const wet=[4,16,28].some(u=>[4,16,28].some(v=>active.water(x+u,z+v).shore<8))
   if(hole.bunkers.some(b=>x<b.right&&x+32>b.left&&z<b.bottom&&z+32>b.top))scene.add(near)
   else chunk(x+16,z+16,near,new T.Mesh(tile(x,z,32,32,4),material),wet?120:75)
 }
 // Beyond the window the same relief continues over the neighbouring holes.
 const picture=new T.CanvasTexture(overview(false));picture.colorSpace=T.SRGBColorSpace;picture.anisotropy=4
 const field=new T.MeshStandardMaterial({map:picture})
 const cuts=(from:number,size:number)=>{
   const out=[]
   for(let a=from-256;a<from;a+=64)out.push([a,64])
   for(let a=from;a<from+size;a+=64)out.push([a,Math.min(64,from+size-a)])
   for(let a=from+size;a<from+size+256;a+=64)out.push([a,64])
   return out
 }
 for(const [z,b] of cuts(top,depth))for(const [x,a] of cuts(left,width)){
   if(x>=left&&x<left+width&&z>=top&&z<top+depth)continue
   const mesh=new T.Mesh(tile(x,z,a,b,8,(x,z)=>[active.east(x,z)/course.width,1-active.south(x,z)/course.depth]),field)
   mesh.receiveShadow=true
   scene.add(mesh)
 }
 for(const b of hole.bunkers){
   const far=pitMesh(b,map,4)
   chunk(b.center.x,b.center.z,pitMesh(b,map),far,38)
 }
 return {chunks,map,mask,noise}
}
export async function world(canvas:HTMLCanvasElement,renderer=new T.WebGLRenderer({canvas,antialias:true})){
 const {body,pose,board,write,scenery,pin,tree}=await assets()

 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.05,1100)
 const mapCamera=new T.OrthographicCamera(-1,1,1,-1,.1,950)
 mapCamera.rotation.x=-Math.PI/2;mapCamera.position.y=500
 scene.background=new T.Color('#426b40')
 scene.fog=new T.FogExp2('#c4e3de',.0048)
 const sky=new T.Mesh(new T.SphereGeometry(800,32,20),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms:{aurora:{value:0},time:{value:0}},
   vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 dir;uniform float aurora,time;
   void main(){
     vec3 d=normalize(dir);
     vec3 c=mix(vec3(1.,.845,.62),vec3(.22,.74,.92),smoothstep(-.06,.27,d.y));
     c=mix(c,vec3(.025,.31,.71),smoothstep(.2,.65,d.y));
     float sun=distance(d,normalize(vec3(.39,.21,-1.)));
     c+=vec3(.99,.69,.32)*exp(-sun*8.)+vec3(1.)*(1.-smoothstep(.053,.056,sun));
     if(aurora>0.&&d.y>0.){
       // Three slow curtains over a sky that turns towards dusk.
       c=mix(c,vec3(.03,.07,.2),smoothstep(-.02,.13,d.y)*.86);
       float a=atan(d.x,-d.z);
       for(int i=0;i<3;i++){
         float k=float(i),low=.055+.065*k+.045*sin(a*(2.+k)+time*(.16+.05*k)+k*2.)+.018*sin(a*9.-time*.4+k);
         float up=(d.y-low)/(.17+.05*k),rays=.72+.28*sin(a*(58.+17.*k)+sin(time*.5+k)*3.);
         float glow=smoothstep(0.,.07,up)*exp(-3.1*max(up,0.))*rays;
         c+=glow*(.52-.1*k)*mix(vec3(.1,1.,.5),vec3(.62,.18,.95),clamp(up*1.4,0.,1.));
       }
     }
     gl_FragColor=vec4(c,1.);
     #include <colorspace_fragment>
   }`
 }))
 scene.add(sky,new T.HemisphereLight(0xfffaff,0xffdbbe,1.62))
 const sun=new T.DirectionalLight('#fff0cb',2.24)
 sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-10,right:10,bottom:-10,top:10,near:1,far:65})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.009;sun.shadow.bias=-.0002;sun.shadow.radius=3

 const cup=new T.Mesh(new T.CircleGeometry(cupRadius,64),new T.MeshBasicMaterial({color:0x17141c}))
 cup.rotation.x=-Math.PI/2
 cup.position.y=-.23
 const wall=new T.Mesh(new T.CylinderGeometry(cupRadius,cupRadius,.23,64,1,true),
   new T.MeshBasicMaterial({color:0x35292a,side:T.BackSide}))
 wall.position.y=-.115
 scene.add(wall)
 const rim=new T.Mesh(new T.RingGeometry(cupRadius,cupRadius+.014,64),new T.MeshBasicMaterial({color:0xfff6df}))
 rim.rotation.x=-Math.PI/2
 rim.position.y=.003
 scene.add(rim)
 const stop=new T.Mesh(new T.RingGeometry(.084,.118,36),new T.MeshBasicMaterial({color:0xffb418,side:T.DoubleSide}))
 stop.rotation.x=-Math.PI/2
 const arrows:number[]=[]
 for(let x=-16;x<=22;x+=1.25)for(let z=-16;z<=18;z+=1.25){
   if(!hole.green.contains(x,z)||Math.hypot(x,z)<.55)continue
   const dx=height(x-.5,z)-height(x+.5,z),dz=height(x,z-.5)-height(x,z+.5)
   const length=.12+6*Math.hypot(dx,dz),angle=Math.atan2(dz,dx)
   for(const [u,v] of [[-1,0],[1,0],[1,0],[.38,.36],[1,0],[.38,-.36]]){
     const a=x+length*(u*Math.cos(angle)-v*Math.sin(angle))
     const b=z+length*(u*Math.sin(angle)+v*Math.cos(angle))
     arrows.push(a,height(a,b)+.012,b)
   }
 }
 let lastPath:T.Vector3[]|undefined
 const tints=new T.BufferAttribute(new Float32Array(arrows.length/3*4).fill(1),4)
 const grid=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(arrows,3)),
   new T.LineBasicMaterial({color:0x154530,transparent:true,opacity:.23,vertexColors:true}))
 grid.geometry.setAttribute('color',tints)
 scene.add(sun,sun.target,scenery,cup,stop,grid)
 const terrain=land(scene),woods=forest(scene)
 const spray=hazards(scene),robin=bird(scene),animals=happenings(scene)
 const presents=gifts(scene,body.getObjectByName('head')!,sky.material)
 const chunks=[...terrain.chunks,...woods]
 const lawn=grass(terrain.map,terrain.mask)
 scene.add(lawn.mesh)
 for(const chunk of chunks)chunk.updateMatrixWorld()
 scene.add(body,tree,board)
 const ball=new T.Mesh(new T.SphereGeometry(ballRadius,16,12),new T.MeshStandardMaterial({color:'white'}))
 ball.castShadow=true
 const shadow=new T.Mesh(new T.CircleGeometry(.066,18),new T.MeshBasicMaterial({color:0x183310,transparent:true,opacity:.58}))
 shadow.rotation.x=-Math.PI/2
 scene.add(ball,shadow)
 const dots=new T.InstancedMesh(new T.SphereGeometry(1,6,5),new T.MeshBasicMaterial({color:0xfffbe0}),28)
 dots.frustumCulled=false;scene.add(dots)
 const matrix=new T.Matrix4(),dir=new T.Vector3(),target=new T.Vector3()
 const home=hole.tees.yellow
 let density=Math.min(2,devicePixelRatio)
 function resize(){
   const w=innerWidth,h=innerHeight
   renderer.setPixelRatio(density);renderer.setSize(w,h,false)
   camera.aspect=w/h
   const horizontal=w>h
   mapCamera.rotation.set(-Math.PI/2,0,horizontal?Math.PI/2:0,'XYZ')
   const {left,right,top,bottom}=active.box
   const middle=(left+right)/2,span=(right-left)/2+(horizontal?22:34),half=(bottom-top)/2
   const range=horizontal?Math.max(span/(1-80/h),(half+35)/camera.aspect):Math.max(half+48,span/camera.aspect)
   mapCamera.position.set(horizontal?middle-range*65/h:middle,500,(top+bottom)/2-(horizontal?0:12))
   mapCamera.top=range;mapCamera.bottom=-range;mapCamera.left=-range*camera.aspect;mapCamera.right=range*camera.aspect
   mapCamera.updateProjectionMatrix()
 }
 resize();addEventListener('resize',resize)
 const up=new T.Vector3(0,1,0)
 function start(game:Round){
   write(game.start)
   const {x,z}=game.tee
   const offset=new T.Vector3(2.42,0,.3).applyAxisAngle(up,-game.aim)
   board.position.set(x+offset.x,0,z+offset.z)
   board.position.y=height(board.position.x,board.position.z)
   board.rotation.y=-game.aim-.46
 }
 const still=new T.Vector3()
 const fromPosition=new T.Vector3(),fromRotation=new T.Quaternion()
 let fromOffset=0,blendStart:number|undefined
 // Upload every buffer and compile every shader behind the loading
 // screen, so nothing is prepared while the ball is in the air.
 function warm(){
   const hidden:T.Object3D[]=[],culled:T.Object3D[]=[]
   scene.traverse(o=>{
     if(!o.visible){hidden.push(o);o.visible=true}
     if(o.frustumCulled){culled.push(o);o.frustumCulled=false}
   })
   renderer.setSize(64,64,false)
   renderer.shadowMap.enabled=true
   renderer.render(scene,camera)
   scene.fog=null
   renderer.shadowMap.enabled=false
   renderer.render(scene,mapCamera)
   scene.fog=fog
   renderer.shadowMap.enabled=true
   for(const o of hidden)o.visible=false
   for(const o of culled)o.frustumCulled=true
   resize()
 }
 // Lower the resolution a little when a device cannot keep up in flight.
 let slowTime=0,frames=0
 function pace(dt:number){
   slowTime+=dt
   if(++frames<40)return
   if(slowTime/frames>.024){
     lawn.thin()
     if(density>1){density=Math.max(1,density-.3);resize()}
   }
   slowTime=frames=0
 }
 function draw(game:Round,menu:boolean,overview:boolean,time:number,intro:number,reaction?:Pose,path?:T.Vector3[]){
   const {aim,club,phase,showingStroke:swing}=game
   const putting=club===putter
   const dropping=phase==='drop'||phase==='finished'
   const following=phase==='splash'||phase==='event'||phase==='follow'&&!swing||dropping
   const p=menu?onGround(home):following?game.ball!.p:game.pos
   const at=following?game.pos:p
   const portrait=camera.aspect<.94
   // Blades are invisible from the air, so skip them in full flight.
   lawn.mesh.visible=!overview&&!(following&&p.y-height(p.x,p.z)>4)
   board.visible=!menu
   dir.set(Math.sin(aim),0,-Math.cos(aim))
   const greenView=!menu&&putting&&hole.green.contains(p.x,p.z)
   // The flag stays in for every shot from off the green, as in the physics.
   const fringe=putting&&!hole.green.contains(game.pos.x,game.pos.z)
   pin.visible=overview||!menu&&fringe&&!dropping||!dropping&&(!putting||greenView&&distance(p)>4)
   grid.visible=greenView&&!overview&&!following
   if(grid.visible&&path!==lastPath){
     lastPath=path
     // Fade whole arrows near the actual curved preview.
     for(let i=0;i<arrows.length;i+=18){
       const x=(arrows[i]+arrows[i+3])/2,z=(arrows[i+2]+arrows[i+5])/2
       const near=path?.some(q=>(q.x-x)**2+(q.z-z)**2<.55)
       for(let j=i/3;j<i/3+6;j++)tints.setXYZW(j,1,1,1,near?.21:1)
     }
     tints.needsUpdate=true
   }
   body.visible=!overview&&(!following||game.finishing||!!reaction)
   camera.clearViewOffset()
   const scale=1.55
   body.scale.setScalar(scale)
   body.rotation.set(0,Math.PI/2-aim,0,'YXZ')
   // The rig drives along local +X. Keep the face one drawn ball
   // radius behind centre. The rig fits feet and shaft independently.
   const face=club<1?.039:club===putter?.018:.013
   const stance=new T.Vector3(-face*scale-ballRadius,0,-.733*scale)
   body.position.copy(stance).applyQuaternion(body.quaternion).add(at)
   // Step a little closer when reaching down a steep bank.
   const drop=height(body.position.x,body.position.z)-at.y+radius
   const stepIn=.21*T.MathUtils.smoothstep(drop,.1,.65)
   body.position.addScaledVector(new T.Vector3(0,0,1).applyQuaternion(body.quaternion),stepIn)
   body.position.y=height(body.position.x,body.position.z)
   if(body.visible)pose(reaction??(menu?'Idle':swing||game.finishing?putting?'Putt':'Swing':'Address'),swing||game.finishing?game.shotTime:time,club,stepIn)
   if(menu){
     body.rotation.set(0,-.28,0)
     body.position.copy(p);body.position.y-=radius
     ball.position.set(.19,0,.57).multiplyScalar(scale).applyQuaternion(body.quaternion).add(p)
     ball.position.y=height(ball.position.x,ball.position.z)+ballRadius
     ball.scale.setScalar(1)
     const d=portrait?Math.max(4.4,.65+1.76/camera.aspect):Math.max(3.56,.8+3.1/camera.aspect)
     camera.position.copy(p).add(new T.Vector3(0,1.04,d))
     camera.lookAt(p.x,p.y+(portrait?1.09:.86),p.z)
     camera.setViewOffset(innerWidth,innerHeight,-innerWidth*(portrait?-.108:.168),0,innerWidth,innerHeight)
   }else{
     ball.position.copy(swing&&phase==='follow'?game.ball!.p:p)
     const zoom=phase==='follow'&&!putting?T.MathUtils.smoothstep(distance(p),20,30):0
     ball.scale.setScalar(1+zoom*Math.max(0,camera.position.distanceTo(ball.position)*.17-1))
     ball.position.y+=ballRadius*ball.scale.x-radius
     const pit=pitAt(p.x,p.z)
     const back=following&&!putting?7:putting?(portrait?5.7:3.5):portrait?Math.max(5.65,3.27/camera.aspect):5.25
     camera.position.copy(p).addScaledVector(dir,-back)
     camera.position.y+=following&&!putting?3.1:putting?2.45:2.08
     camera.position.y=Math.max(camera.position.y,height(camera.position.x,camera.position.z)+1.4)
     target.copy(p).addScaledVector(dir,following&&!putting?3:putting?1.55:6.5)
     target.y+=following&&!putting?1:putting?0:-.34
     if(pit){
       // Keep a clear sight line across the near rim, especially in portrait.
       for(let d=.22;d<back;d+=.16){
         const y=height(p.x-dir.x*d,p.z-dir.z*d)
         camera.position.y=Math.max(camera.position.y,p.y+(y-p.y+.045)*back/d)
       }
       if(!following){
         // The feet are offset from the line of play. A ridge can hide
         // them even when the ball is clearly visible.
         for(const side of [-.2,.2]){
           const foot=body.position.clone().addScaledVector(dir,side)
           const ground=height(foot.x,foot.z)
           for(let t=.035;t<1;t+=.025){
             const x=foot.x+(camera.position.x-foot.x)*t
             const z=foot.z+(camera.position.z-foot.z)*t
             camera.position.y=Math.max(camera.position.y,ground+(height(x,z)-ground+.008)/t)
           }
         }
       }
       const pitch=Math.atan2(camera.position.y-p.y,back)
       target.copy(p).addScaledVector(dir,back)
       target.y=camera.position.y-2*back*Math.tan(pitch-(following?.084:.165))
     }
     if(greenView||dropping){
       // Ease from the close overhead read to a low view down the line.
       // At distance, extra roll fits in perspective beyond the flag.
       const span=Math.max(distance(p),path?distance(p,path[path.length-1]):0)
       const far=T.MathUtils.smoothstep(span,1.9,6)
       const close=portrait&&!following?Math.max(3.9,1.86/camera.aspect):2.15
       const back=T.MathUtils.lerp(close*.65,portrait?Math.max(4.6,2.77/camera.aspect):4.65,far)
       const lift=T.MathUtils.lerp(close*(innerHeight<680&&!following?1.95:1.52),2.42,far)
       target.copy(p).addScaledVector(dir,T.MathUtils.lerp(close*.52,4.35,far))
       target.y=height(target.x,target.z)
       camera.position.copy(p).addScaledVector(dir,-back)
       camera.position.y=p.y+lift
       const shift=portrait&&!following?.165+.06*far:0
       camera.setViewOffset(innerWidth,innerHeight,-innerWidth*shift,innerHeight*(following?.035:.105-.07*far),innerWidth,innerHeight)
     }
     if(following&&p.y<.4&&distance(p)<1.9){
       const close=1-T.MathUtils.smoothstep(distance(p),.42,1.9)
       target.multiplyScalar(1-close)
       camera.position.lerp(dir.clone().multiplyScalar(-.72).setY(1.23),close)
     }
     camera.lookAt(target)
     if(!greenView&&!dropping&&portrait&&(!following||putting))camera.setViewOffset(innerWidth,innerHeight,-innerWidth*.245,0,innerWidth,innerHeight)
   }
   // Ease out of the stance view into the chase instead of cutting.
   if(phase==='swing'||phase==='follow'&&swing){
     fromPosition.copy(camera.position);fromRotation.copy(camera.quaternion)
     fromOffset=camera.view?.enabled?camera.view.offsetX/innerWidth:0
     blendStart=undefined
   }else if(phase==='follow'){
     blendStart??=game.shotTime
     const t=T.MathUtils.smootherstep(game.shotTime-blendStart,0,.9)
     if(t<1){
       const offset=camera.view?.enabled?camera.view.offsetX/innerWidth:0
       const y=camera.view?.enabled?camera.view.offsetY:0
       camera.position.lerp(fromPosition,1-t)
       camera.position.y=Math.max(camera.position.y,height(camera.position.x,camera.position.z)+.5)
       // Turn to the ball first, then settle on the view ahead of it.
       camera.lookAt(target.lerp(ball.position,1-t))
       camera.quaternion.slerp(fromRotation,1-T.MathUtils.smoothstep(t,0,.12))
       camera.setViewOffset(innerWidth,innerHeight,T.MathUtils.lerp(fromOffset,offset,t)*innerWidth,y*t,innerWidth,innerHeight)
     }
   }
   if(intro>0){
     const close=1-T.MathUtils.smoothstep(intro,1.55,2.2)
     const focus=board.position.clone().addScaledVector(up,.92)
     const front=new T.Vector3(0,0,1).applyQuaternion(board.quaternion)
     const from=focus.clone().addScaledVector(front,Math.max(2.58,1.82/camera.aspect))
     from.y+=.16
     const rotation=camera.quaternion.clone()
     camera.position.lerp(from,close)
     camera.lookAt(focus)
     camera.quaternion.slerp(rotation,1-close)
     camera.setViewOffset(innerWidth,innerHeight,(camera.view?.enabled?camera.view.offsetX:0)*(1-close),0,innerWidth,innerHeight)
   }
   if(reaction){
     camera.clearViewOffset()
     body.rotation.set(0,-.22,0)
     body.position.copy(p);body.position.y=height(p.x,p.z)
     camera.position.copy(body.position).add(new T.Vector3(0,1.23,portrait?4.25:3.1))
     camera.lookAt(p.x,body.position.y+.96,p.z)
   }
   camera.updateProjectionMatrix()
   const t=menu?home:game.tee
   tree.position.set(t.x+(menu?(portrait?1.02:1.38):4.1),0,t.z+(menu?-1.15:1.7))
   tree.position.y=height(tree.position.x,tree.position.z)
   tree.scale.setScalar(menu?(portrait?.74:.81):1.24)
   spray?.(p,phase==='splash'?game.elapsed:-1)
   if(menu||overview||!dropping||!game.birdie)robin.hide()
   else if(reaction)robin.circle(time,body.position)
   else robin.hatch(game.elapsed,dir)
   ball.visible=!reaction&&phase!=='splash'
   shadow.position.copy(ball.position);shadow.position.y=height(ball.position.x,ball.position.z)+.018
   presents.ball(ball.material,T.MathUtils.clamp(1+Math.min(0,distance(p)<cupRadius?ball.position.y:0)*5,.12,1))
   shadow.visible=ball.visible&&!dropping&&distance(p)>cupRadius
   stop.visible=!!path&&!overview&&!following&&!swing
   if(path&&stop.visible){
     stop.position.copy(path[path.length-1])
     stop.position.y+=.004
     if(distance(stop.position)<cupRadius)stop.scale.setScalar(1.55)
     else stop.scale.setScalar(1)
   }
   dots.visible=!intro&&!reaction&&!menu&&!following&&!overview&&!swing
   dots.count=path?Math.min(28,path.length-1):28
   if(dots.visible)for(let i=0;i<dots.count;i++){
     if(path){
       const q=path[Math.floor((i+1)*(path.length-1)/(dots.count+1))]
       const r=Math.min(.033,.011+distance(p)*.003)
       dots.setMatrixAt(i,matrix.makeScale(r,r,r).setPosition(q.x,q.y,q.z))
       continue
     }
     const d=.32+i*(putting?.24:.68),x=p.x+d*dir.x,z=p.z+d*dir.z,r=(putting?.022:.033)*(1+d*.065)
     dots.setMatrixAt(i,matrix.makeScale(r,r,r).setPosition(x,height(x,z)+.045,z))
   }
   dots.instanceMatrix.needsUpdate=true
   sun.target.position.copy(p);sun.position.copy(p).add(new T.Vector3(-10,16,7))
   // Centre the field a little ahead of the eye, where it is seen.
   lawn.update(ball.position,menu||reaction?still:dir,menu||reaction?0:4,time)
   sky.position.copy(camera.position);sky.visible=!overview
   scene.fog=overview?null:fog
   renderer.shadowMap.enabled=!overview
   presents.draw(camera,ball.position,following&&!dropping&&ball.visible,overview,innerHeight*density)
   const eye=overview?mapCamera:camera
   eye.updateMatrixWorld()
   for(const chunk of chunks)chunk.update(eye)
   for(const chunk of woods){
     const casts=distance(chunk.position,p)<42
     for(const child of chunk.children[0].children)child.castShadow=casts
   }
   renderer.render(scene,overview?mapCamera:camera)
 }
 const fog=scene.fog
 function dispose(){
   removeEventListener('resize',resize)
   const resources=new Set<{dispose():void}>([terrain.map,terrain.mask,terrain.noise,lawn.ground,sun.shadow])
   scene.traverse(o=>{
     if(o instanceof T.InstancedMesh)resources.add(o)
     if(o instanceof T.SkinnedMesh)resources.add(o.skeleton)
     if(o instanceof T.Mesh||o instanceof T.Line){
       resources.add(o.geometry)
       for(const mat of [o.material].flat()){
         resources.add(mat)
         for(const v of Object.values(mat))if(v instanceof T.Texture)resources.add(v)
       }
     }
   })
   for(const r of resources)r.dispose()
   renderer.renderLists.dispose()
   scene.clear()
 }
 return {renderer,animals,dir,dispose,start,draw,warm,pace,gifts:presents.set,plumage:(look:Look)=>robin.plumage(look),project(p:T.Vector3,overview:boolean){
   const v=p.clone().project(overview?mapCamera:camera)
   return {x:(1+v.x)*innerWidth/2,y:(1-v.y)*innerHeight/2,visible:v.z<1&&v.z> -1}
 }}
}
