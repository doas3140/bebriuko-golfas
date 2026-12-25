import * as T from 'three'
import {active,distance,height,random,trees} from '../course/active'
const sphere=new T.SphereGeometry(1,12,9), box=new T.BoxGeometry(), cone=new T.ConeGeometry(1,1,9),rod=new T.CylinderGeometry(1,1,1,10)
const mats=new Map<string,T.Material>()
function part(parent:T.Object3D,g:T.BufferGeometry,color:string,x:number,y:number,z:number,a:number,b:number,c:number){
 if(!mats.has(color))mats.set(color,color.startsWith('!')?new T.MeshBasicMaterial({color:color.slice(1)}):new T.MeshStandardMaterial({color,flatShading:true}))
 const m=new T.Mesh(g,mats.get(color))
 m.position.set(x,y,z);m.scale.set(a,b,c);m.castShadow=true;m.receiveShadow=true;parent.add(m)
 return m
}
const cream='#fff4d9',red='#e42b37',black='#24151c',brown='#88401e',tan='#ec9951',gold='#ffb428'
export function beaver(){
 const body=new T.Group(),swing=new T.Group()
 const add=part.bind(null,body)
 add(sphere,'#512729',-.32,.17,-.41,.24,.085,.57).rotation.y=.76
 for(const i of [-1,1])add(sphere,'#532722',.21*i,.105,.1,.169,.11,.235)
 add(sphere,brown,0,.53,0,.385,.48,.32)
 add(sphere,tan,0,.49,.155,.31,.375,.19)
 add(sphere,'#ab5224',0,1.076,0,.498,.456,.416)
 for(const i of [-1,1]){
   add(sphere,brown,i*.407,1.32,-.035,.13,.142,.091)
   add(sphere,'#562323',i*.43,1.33,.034,.071,.085,.04)
   add(sphere,black,i*.195,1.16,.378,.051,.07,.036)
   add(sphere,'!white',i*.184,1.185,.41,.014,.017,.011)
   add(sphere,'#59261a',i*.203,1.266,.331,.074,.022,.028).rotation.z=i*-.17
   add(sphere,'#e47843',i*.314,1.021,.312,.074,.037,.027)
   add(box,cream,i*.052,.848,.446,.096,.156,.069).rotation.z=.04*i
   add(sphere,tan,i*.122,.962,.39,.188,.128,.116)
   for(let j=0;j<3;j++)add(sphere,brown,i*(.15+j*.033),.977-j%2*.036,.506-j*.006,.009,.009,.009)
 }
 add(sphere,black,0,1.052,.487,.117,.079,.064)
 add(sphere,'#795356',-.025,1.085,.54,.037,.012,.009)
 add(sphere,red,0,1.463,-.01,.421,.306,.37)
 add(cone,red,-.166,1.68,0,.295,.461,.273).rotation.z=.81
 add(cone,red,-.405,1.689,0,.144,.352,.156).rotation.z=2.19
 add(sphere,cream,-.568,1.557,.034,.137,.137,.137)
 add(rod,cream,0,1.401,0,.457,.139,.41).rotation.z=-.064
 add(rod,'#b4142a',0,.759,0,.354,.143,.33)
 add(box,red,-.236,.626,.283,.155,.37,.09).rotation.z=-.28
 add(box,cream,-.268,.53,.288,.159,.052,.095).rotation.z=-.28
 add(sphere,brown,-.194,.594,.338,.123,.129,.326).rotation.y=-1.24
 add(sphere,brown,.327,.61,.215,.131,.148,.246).rotation.y=-.12
 swing.position.set(.19,.57,.45);body.add(swing)
 part(swing,sphere,'#632d19',0,0,0,.183,.124,.116)
 part(swing,rod,'#c7dee0',.381,-.243,0,.019,.93,.019).rotation.z=1.003
 part(swing,rod,black,.064,-.041,0,.029,.28,.029).rotation.z=1.003
 part(swing,box,'#3b5055',.796,-.496,0,.234,.108,.122).rotation.z=-.12
 return {body,swing}
}
// Dissolve trees right in front of the camera, so a ball in the woods and
// the player stay in view. The overview camera is far above the limit.
const dissolve:T.Material['onBeforeCompile']=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
   float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   if(smoothstep(6.,9.,length(vViewPosition))<=grain)discard;`)
}
// An old open-grown oak: flared trunk, heavy limbs and a crown of leafy
// masses filling the same ellipsoid that the ball collides with.
function oak(scene:T.Scene,x:number,z:number,h:number,r:number){
 const cell=new T.LOD()
 cell.autoUpdate=false
 cell.position.set(x,0,z)
 let seed=Math.round(Math.abs(x*31+z*17))+7
 const rnd=()=>(seed=seed*16807%2147483647)/2147483647
 const root=new T.Group()
 root.position.y=height(x,z)
 const bark=new T.MeshStandardMaterial({color:'#5d4632',flatShading:true,roughness:1})
 const profile=[[1.5,-.3],[1.02,.25],[.78,.9],[.68,2],[.72,3.2],[.6,4.6],[.36,h*.5]].map(([a,b])=>new T.Vector2(a*r/8.7,b))
 const trunk=new T.LatheGeometry(profile,11),at=trunk.getAttribute('position')
 // Buttress roots and ridged bark.
 for(let i=0;i<at.count;i++){
   const px=at.getX(i),pz=at.getZ(i),py=at.getY(i),a=Math.atan2(pz,px)
   const k=1+.09*Math.sin(a*5+.6)*(1+2.2*Math.exp(-Math.max(0,py)*2))+.03*Math.sin(py*4+a*3)
   at.setXYZ(i,px*k,py,pz*k)
 }
 trunk.computeVertexNormals()
 root.add(new T.Mesh(trunk,bark))
 const up=new T.Vector3(0,1,0),limb=new T.CylinderGeometry(.35,1,1,7,1,true).translate(0,.5,0)
 const limbs=new T.InstancedMesh(limb,bark,11),m=new T.Matrix4(),q=new T.Quaternion()
 for(let i=0;i<11;i++){
   const a=i*2.4+rnd()*.5,from=new T.Vector3(0,2.7+i*.33,0)
   const to=new T.Vector3(Math.sin(a)*r*(.62+.2*rnd()),h*(.3+.34*i/11+.08*rnd()),Math.cos(a)*r*(.62+.2*rnd()))
   const d=to.clone().sub(from),l=d.length(),w=.36-.012*i
   limbs.setMatrixAt(i,m.compose(from,q.setFromUnitVectors(up,d.normalize()),new T.Vector3(w,l,w)))
 }
 root.add(limbs)
 // Leafy masses: a few lumpy shapes, instanced over the crown.
 const mass=new T.IcosahedronGeometry(1,2),points=mass.getAttribute('position')
 for(let i=0;i<points.count;i++){
   const v=new T.Vector3().fromBufferAttribute(points,i)
   v.multiplyScalar(1+.13*Math.sin(v.x*7+v.y*3)*Math.sin(v.z*6-v.y*4)+.07*Math.sin(v.y*13+v.x*9))
   points.setXYZ(i,v.x,v.y,v.z)
 }
 mass.computeVertexNormals()
 const leaves=new T.MeshStandardMaterial({color:'white',flatShading:true,roughness:.95})
 leaves.onBeforeCompile=bark.onBeforeCompile=dissolve
 const count=44,crown=new T.InstancedMesh(mass,leaves,count),tone=new T.Color()
 const surfacePoint=(i:number,n:number,k:number)=>{
   const y=1-2*(i+.5)/n,s=Math.sqrt(1-y*y),a=i*2.39996
   return new T.Vector3(s*Math.sin(a)*r*k,h*.58+y*h*.46*k,s*Math.cos(a)*r*k)
 }
 for(let i=0;i<count;i++){
   const p=i<36?surfacePoint(i,36,.72+.05*rnd()):surfacePoint(i-36,8,.34)
   const size=r*(.3+.09*rnd())
   crown.setMatrixAt(i,m.compose(p,q.setFromEuler(new T.Euler(rnd()*6,rnd()*6,rnd()*6)),new T.Vector3(size,size*.82,size)))
   const light=(p.y-h*.2)/(h*.8)
   crown.setColorAt(i,tone.setHSL(.275+.03*rnd()-.02*light,.46+.1*rnd(),.2+.14*light+.03*rnd()))
 }
 root.add(crown)
 // Sprigs break up the outline of the crown.
 const sprigs=new T.InstancedMesh(new T.OctahedronGeometry(1),leaves,900)
 for(let i=0;i<900;i++){
   const p=surfacePoint(i,900,.97+.07*rnd()),size=.17+.2*rnd(),light=(p.y-h*.2)/(h*.8)
   sprigs.setMatrixAt(i,m.compose(p,q.setFromEuler(new T.Euler(rnd()*6,rnd()*6,rnd()*6)),new T.Vector3(size*1.5,size*.45,size)))
   sprigs.setColorAt(i,tone.setHSL(.265+.045*rnd(),.5+.12*rnd(),.22+.15*light+.05*rnd()))
 }
 root.add(sprigs)
 // Only the great tree beside a green wears Christmas baubles.
 if(distance({x,z})<45){
 const baubles=new T.InstancedMesh(new T.SphereGeometry(.26,10,8),new T.MeshStandardMaterial({color:'white',roughness:.25,metalness:.25}),26)
 for(let i=0;i<26;i++){
   const a=i*2.39996,y=-.62+.95*((i*7)%26)/26,s=Math.sqrt(1-y*y)
   baubles.setMatrixAt(i,m.makeTranslation(s*Math.sin(a)*r*1.05,h*.58+y*h*.46*1.05,s*Math.cos(a)*r*1.05))
   baubles.setColorAt(i,tone.set(['#e42b37','#ffb428','#f6f1e4'][i%3]))
 }
 root.add(baubles)
 }
 for(const mesh of root.children){mesh.castShadow=true;mesh.receiveShadow=true}
 // The same limbs under fewer, plainer masses from further away.
 const plain=new T.Group(),coarse=new T.InstancedMesh(lump(1),leaves,count)
 plain.position.copy(root.position)
 for(let i=0;i<count;i++){
   crown.getMatrixAt(i,m);coarse.setMatrixAt(i,m.scale(new T.Vector3(1.08,1.08,1.08)))
   crown.getColorAt(i,tone);coarse.setColorAt(i,tone)
 }
 plain.add(new T.Mesh(trunk,bark),coarse)
 cell.addLevel(root,0).addLevel(plain,62,.1)
 scene.add(cell)
 return cell
}
// A lumpy ball for crowns, already in its final flat-shaded form.
function lump(detail:number){
 const shape=new T.IcosahedronGeometry(1,detail),p=shape.getAttribute('position'),v=new T.Vector3()
 for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i)
   v.multiplyScalar(1+.12*Math.sin(v.x*5+v.y*3)*Math.sin(v.z*4-v.y*4))
   p.setXYZ(i,v.x,v.y,v.z)
 }
 shape.computeVertexNormals()
 return shape
}
// Every tree stands where the survey found it, with the measured height and
// crown. Cells of 32 m hold instances at three levels of detail.
export function forest(scene:T.Scene){
 const shapes={
   trunk:new T.CylinderGeometry(.62,1,1,6,1,true).translate(0,.5,0),
   stem:new T.CylinderGeometry(.62,1,1,3,1,true).translate(0,.5,0),
   cone:new T.ConeGeometry(1,1,8,1,true),spike:new T.ConeGeometry(1,1,5,1,true),
   crown:lump(1),blob:new T.IcosahedronGeometry(1,0)
 }
 type Shape=keyof typeof shapes
 const material=new T.MeshStandardMaterial({color:'white',flatShading:true,roughness:.95})
 material.onBeforeCompile=dissolve
 type Level=Map<Shape,{matrices:T.Matrix4[],colors:T.Color[]}>
 const cells=new Map<string,{cell:T.LOD,levels:Level[]}>()
 const matrix=new T.Matrix4(),turn=new T.Quaternion(),up=new T.Vector3(0,1,0)
 const tone=(h:number,s:number,l:number)=>new T.Color().setHSL(h,s,l)
 function place(key:string,cx:number,cz:number){
   let entry=cells.get(key)
   if(!entry){
     const cell=new T.LOD()
     cell.autoUpdate=false
     cell.position.set(cx,0,cz)
     entry={cell,levels:[new Map(),new Map(),new Map()]}
     cells.set(key,entry)
     scene.add(cell)
   }
   return entry
 }
 const oaks:T.LOD[]=[]
 for(const [i,tree] of [...trees,...active.far].entries()){
   const {x,z,h,round:r,kind}=tree,inside=i<trees.length
   const cx=Math.floor(x/32)*32+16,cz=Math.floor(z/32)*32+16,y=active.terrain(x,z)
   const {levels}=place(cx+','+cz,cx,cz)
   const a=random()*6.28,b=random(),dark=.9+.2*random()
   const put=(level:number,shape:Shape,color:T.Color,px:number,py:number,pz:number,sx:number,sy:number,sz=sx,spin=a)=>{
     const map=levels[level]
     if(!map.has(shape))map.set(shape,{matrices:[],colors:[]})
     const list=map.get(shape)!
     list.matrices.push(matrix.compose(new T.Vector3(px-cx,py,pz-cz),turn.setFromAxisAngle(up,spin),new T.Vector3(sx,sy,sz)).clone())
     list.colors.push(color)
   }
   if(kind===3&&h>13&&inside){oaks.push(oak(scene,x,z,h,r));continue}
   if(kind===1){
     // Young conifers grow down to the ground.
     const leaf=(j:number)=>tone(.36+.05*b,.34+.1*b,(.17+.05*j)*dark)
     for(let j=0;j<3;j++)put(0,'cone',leaf(j),x,y+h*(.3+j*.21),z,r*(1-.26*j),h*.44,r*(1-.26*j),a+j)
     for(let j=0;j<2;j++)put(1,'spike',leaf(j),x,y+h*(.33+j*.3),z,r*(1-.35*j),h*(.6-.12*j))
     put(2,'spike',leaf(.7),x,y+h*.5,z,r*.9,h)
     continue
   }
   if(kind===0){
     // Scots pine: a bare reddish trunk under a high, broken crown.
     const bark=tone(.055+.015*b,.42,.3*dark),leaf=(k:number)=>tone(.33+.05*b,.29+.09*b,(.17+.075*k)*dark)
     const wide=Math.max(r,h*.085),top=h*.77,half=h*.24
     put(0,'trunk',bark,x,y-.2,z,tree.trunk,h*.86)
     put(1,'stem',bark,x,y-.2,z,tree.trunk*1.15,h*.8)
     put(2,'stem',bark,x,y-.2,z,tree.trunk*1.3,h*.75)
     for(let j=0;j<4;j++){
       const t=a+j*2.4,o=wide*[.42,.46,.3,0][j]
       put(0,j===3?'crown':'blob',leaf(j/3),x+o*Math.cos(t),y+top+half*[-.52,-.12,.2,.52][j],z+o*Math.sin(t),wide*[.7,.68,.7,.62][j],half*[.36,.38,.4,.48][j],wide*[.7,.68,.7,.62][j],t)
     }
     for(let j=0;j<2;j++)put(1,'blob',leaf(j*.8),x+wide*.16*Math.cos(a+j*3),y+top+half*(j*.8-.38),z+wide*.16*Math.sin(a+j*3),wide*(.95-.2*j),half*.62)
     put(2,'blob',leaf(.5),x,y+top,z,wide,half)
     continue
   }
   // Birch, alder and other broadleaved trees.
   const bark=b>.55?tone(.1,.1,.72):tone(.07,.25,.27),leaf=(k:number)=>tone(.255+.05*b,.4+.12*b,(.24+.09*k)*dark)
   put(0,'trunk',bark,x,y-.2,z,tree.trunk,h*.6)
   put(1,'stem',bark,x,y-.2,z,tree.trunk*1.15,h*.5)
   for(let j=0;j<4;j++){
     const t=a+j*2.1,o=j===3?0:r*.36
     put(0,'crown',leaf(j/3),x+o*Math.cos(t),y+h*[.4,.52,.62,.76][j],z+o*Math.sin(t),r*(j===3?.62:.7),h*.23,r*(j===3?.62:.7),t)
   }
   for(let j=0;j<2;j++)put(1,'blob',leaf(j),x,y+h*(.46+.24*j),z,r*(1-.25*j),h*.3)
   put(2,'blob',leaf(.5),x,y+h*.57,z,r*1.05,h*.45)
 }
 for(const {cell,levels} of cells.values())levels.forEach((level,i)=>{
   const group=new T.Group()
   for(const [shape,{matrices,colors}] of level){
     const mesh=new T.InstancedMesh(shapes[shape],material,matrices.length)
     matrices.forEach((m,k)=>{mesh.setMatrixAt(k,m);mesh.setColorAt(k,colors[k])})
     mesh.castShadow=i===0;mesh.receiveShadow=i===0
     group.add(mesh)
   }
   cell.addLevel(group,[0,48,125][i],.1)
 })
 return [...[...cells.values()].map(e=>e.cell),...oaks]
}
