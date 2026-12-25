import * as T from 'three'
import {height,random,trees} from '../course/active'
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
// Batch static geometry by shape and shading.
function batch(group:T.Group){
 const buckets=new Map<string,T.Mesh[]>()
 for(const m of group.children)if(m instanceof T.Mesh){
   const key=m.geometry.uuid+m.material.type
   if(!buckets.has(key))buckets.set(key,[])
   buckets.get(key)!.push(m)
 }
 for(const list of buckets.values()){
   const mesh=new T.InstancedMesh(list[0].geometry,(list[0].material as T.MeshStandardMaterial).clone(),list.length)
   mesh.material.color.set('white')
   mesh.material.onBeforeCompile=dissolve
   list.forEach((m,i)=>{
     m.updateMatrix();mesh.setMatrixAt(i,m.matrix);mesh.setColorAt(i,(m.material as T.MeshStandardMaterial).color);group.remove(m)
   })
   mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
 }
}
export function forest(scene:T.Scene){
 const trunk=new T.CylinderGeometry(.13,.25,1,5)
 const foliage=new T.ConeGeometry(1,1,7)
 const distantTrunk=new T.CylinderGeometry(.13,.25,1,3,1,true)
 const distantCrown=new T.ConeGeometry(1,1,5,1,true)
 const cells=new Map<string,T.LOD>()
 for(const {x,z,h,round} of trees){
   const cx=Math.floor(x/32)*32+16,cz=Math.floor(z/32)*32+16,key=cx+','+cz
   let cell=cells.get(key)
   if(!cell){
     cell=new T.LOD()
     cell.autoUpdate=false
     cell.position.set(cx,0,cz)
     cell.addLevel(new T.Group(),0).addLevel(new T.Group(),115,.1)
     cells.set(key,cell)
     scene.add(cell)
   }
   const [near,far]=cell.children as T.Group[]
   const y=height(x,z)
   part(near,trunk,'#583b29',x-cx,y+h*.19,z-cz,1,h*.46,1)
   part(far,distantTrunk,'#583b29',x-cx,y+h*.19,z-cz,1,h*.46,1)
   if(round){
     for(const group of [near,far])part(group,sphere,'#669735',x-cx,y+h*.58,z-cz,4.4,h*.46,4.4)
     continue
   }
   const tint=Math.floor(random()*12)/12
   for(let j=0;j<3;j++){
     const r=h*(.195-j*.034)
     const color='#'+new T.Color().setHSL(.405+tint*.058,.39+tint*.19,.112+tint*.102+j*.033).getHexString()
     const m=part(near,foliage,color,x-cx,y+h*(.44+j*.175),z-cz,r,h*.48,r)
     m.rotation.y=random()*6
     if(j!==1)part(far,distantCrown,color,x-cx,y+h*(j?.755:.495),z-cz,r,h*(j?.55:.59),r).rotation.y=m.rotation.y
   }
 }
 for(const cell of cells.values()){
   for(const group of cell.children)batch(group as T.Group)
   for(const mesh of cell.children[1].children)mesh.castShadow=false
 }
 return [...cells.values()]
}
