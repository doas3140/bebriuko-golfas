import * as T from 'three'

const oval=new T.SphereGeometry(1,10,6),round=new T.SphereGeometry(1,8,5)
const small=new T.SphereGeometry(1,6,4),dot=new T.IcosahedronGeometry(1)
const cone=new T.ConeGeometry(1,1,8),tooth=new T.ConeGeometry(1,1,5)
const band=new T.CylinderGeometry(1,1,1,10),box=new T.BoxGeometry()
const red=0xe42b37,cream=0xfff4d9,black=0x171727,white=0xfffefa
const smooth=T.MathUtils.smoothstep,sides=[-1,1]

function joint(parent:T.Object3D,x:number,y:number,z:number){
 const group=new T.Group()
 group.position.set(x,y,z)
 parent.add(group)
 return group
}

// Bake the colours and transforms into one indexed mesh per rigid part.
function model(shadow:boolean){
 const material=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.85})
 const matrix=new T.Matrix4(),point=new T.Vector3(),color=new T.Color()
 function part(parent:T.Object3D){
  const positions:number[]=[],colors:number[]=[],indices:number[]=[]
  const geometry=new T.BufferGeometry(),mesh=new T.Mesh(geometry,material)
  mesh.castShadow=shadow
  parent.add(mesh)
  function add(shape:T.BufferGeometry,tint:number,x:number,y:number,z:number,a:number,b:number,c:number,rx=0,ry=0,rz=0){
   matrix.makeRotationFromEuler(new T.Euler(rx,ry,rz)).scale(point.set(a,b,c)).setPosition(x,y,z)
   color.set(tint)
   const offset=positions.length/3,p=shape.getAttribute('position'),index=shape.index
   for(let i=0;i<p.count;i++){
    point.fromBufferAttribute(p,i).applyMatrix4(matrix)
    positions.push(point.x,point.y,point.z)
    colors.push(color.r,color.g,color.b)
   }
   if(index)for(let i=0;i<index.count;i++)indices.push(offset+index.getX(i))
   else for(let i=0;i<p.count;i++)indices.push(offset+i)
  }
  function finish(){
   geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
   geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   geometry.setIndex(indices)
   geometry.computeVertexNormals()
  }
  return {add,finish}
 }
 return part
}

export function crocodile(){
 const root=new T.Group(),body=joint(root,0,0,0),head=joint(body,0,0,.49)
 const jaw=joint(head,0,0,.06),eyes=joint(head,0,.27,.12)
 const mouth=new T.Object3D()
 mouth.position.set(0,.085,.56)
 jaw.add(mouth)
 const part=model(true),skin=0x62b741,back=0x369947,belly=0xd6e787,pine=0x087849
 const trunk=part(body)
 trunk.add(oval,back,0,-.055,-.075,.335,.245,.665)
 trunk.add(round,belly,0,-.145,.04,.3,.18,.55)
 trunk.add(cone,back,0,-.075,-.88,.255,.9,.18,-Math.PI/2)
 for(const i of sides){
  for(const z of [-.42,.235]){
   trunk.add(small,back,i*.3,-.155,z,.155,.095,.16)
   trunk.add(small,skin,i*.386,-.21,z+.085,.108,.064,.14)
  }
  for(let j=0;j<6;j++){
   const k=1-j*.11
   trunk.add(tooth,pine,i*.105*k,.178-.009*j*j,.205-j*.19,.085*k,.117*k,.12*k,-.35)
  }
 }
 for(let j=0;j<3;j++)trunk.add(band,j===1?pine:red,0,-.023,.337+j*.056,.318,.057,.247,Math.PI/2)
 trunk.add(box,red,-.308,-.115,.245,.092,.116,.34,-.44)
 trunk.add(box,pine,-.309,-.158,.155,.096,.12,.064,-.44)
 trunk.finish()

 const face=part(head)
 face.add(oval,skin,0,.034,.054,.308,.205,.294)
 face.add(oval,skin,0,.083,.4,.267,.123,.408)
 face.add(round,skin,0,.093,.642,.266,.143,.186)
 face.add(round,0x842f43,0,.003,.417,.235,.045,.367)
 for(const i of sides){
  face.add(round,back,i*.139,.22,.094,.145,.159,.133)
  face.add(small,skin,i*.12,.231,.69,.077,.09,.08)
  face.add(dot,0x204735,i*.12,.281,.728,.042,.032,.045)
  for(let j=0;j<5;j++){
   const z=.272+j*.12,x=[.216,.238,.225,.217,.151][j]
   face.add(tooth,cream,i*x,.006,z,.038,j%2?.126:.161,.04,Math.PI)
  }
 }
 face.add(band,cream,-.025,.336,-.034,.201,.072,.15,0,0,.16)
 face.add(cone,red,-.077,.462,-.034,.185,.236,.145,0,0,.43)
 face.add(cone,red,-.176,.513,-.03,.087,.192,.086,0,0,1.98)
 face.add(small,white,-.269,.468,-.025,.073,.073,.073)
 face.finish()
 const gaze=part(eyes)
 for(const i of sides){
  gaze.add(round,white,i*.132,0,.045,.115,.126,.097)
  gaze.add(small,black,i*.127,.003,.128,.063,.077,.037)
  gaze.add(dot,white,i*.127-.018,.033,.159,.021,.022,.014)
 }
 gaze.finish()
 const chin=part(jaw)
 chin.add(oval,belly,0,-.079,.347,.255,.105,.402)
 chin.add(round,0x9e384b,0,-.02,.36,.226,.045,.366)
 chin.add(round,0xf4767e,0,.001,.426,.155,.035,.23)
 for(const i of sides)for(let j=0;j<3;j++)chin.add(tooth,cream,i*.211,-.025,.272+j*.12,.032,.118,.035)
 chin.finish()

 // Keep the last float height and blink through the start of the rise.
 let bob=0,blink=0,snapped=false
 function update(action:'lurk'|'rise'|'throw'|'snap'|'sink',t:number){
  if(action!=='throw')snapped=action==='snap'
  if(action==='lurk'){
   bob=.013*Math.sin(t*2.7)
   blink=.93*Math.max(0,1-Math.abs(t%3.2-2.7)/.095)
  }
  const rise=action==='lurk'?0:action==='rise'?smooth(t,0,1):1
  const sink=action==='sink'?smooth(t,0,1.2):0
  const lift=rise*(1-sink),rest=1-smooth(rise,0,.25)
  let pitch=0,reach=0,release=0,surge=0,open=action==='sink'?0:.39*smooth(rise,.18,1)
  if(action==='throw'){
   const wind=smooth(t,0,.39),toss=smooth(t,.39,.66),settle=smooth(t,.66,1.1)
   pitch=-.66*wind+.89*toss-.23*settle
   if(snapped)open*=wind
   open+=.29*smooth(t,.39,.55)-.68*smooth(t,.65,1.06)
   reach=-.12*wind+.31*toss-.19*settle
   surge=.14*(smooth(t,.44,.63)-settle)
   // The ball rolls off the tongue as the head flicks forward at .55 s.
   release=smooth(t,.49,.61)-smooth(t,.65,1.06)
  }
  if(action==='snap'){
   const coil=smooth(t,0,.22),bite=smooth(t,.22,.49),recover=smooth(t,.56,1)
   reach=-.14*coil+.94*bite-.8*recover
   pitch=-.16*coil+.35*bite-.19*recover
   open+=.39*coil-.78*smooth(t,.36,.49)
   open+=.115*(smooth(t,.49,.56)-smooth(t,.56,.67))
  }
  body.position.set(0,-.26+bob*rest+.43*lift-.84*sink+surge,reach)
  body.rotation.x=-.29*lift
  head.rotation.x=.16*lift+pitch
  jaw.rotation.x=open
  mouth.position.set(0,.085+.36*release,.56+.093*release)
  eyes.scale.y=1-blink*rest
 }
 update('lurk',0)
 return {root,mouth,update}
}

// The outer feathers sweep back from the leading edge.
function wings(body:T.Group,part:ReturnType<typeof model>,goose:boolean){
 const base=goose?0xaaa79f:black,tip=goose?0x4c4950:0x185671
 return sides.map(i=>{
  const wing=joint(body,i*(goose?.095:.068),.035,.035)
  const feathers=part(wing)
  feathers.add(round,base,i*.144,0,-.024,.192,.032,.115)
  for(let j=0;j<5;j++){
   feathers.add(small,tip,i*(.316-.029*j),-.004,-.012-.036*j,.106,.017,.032,0,i*(.17+.115*j))
  }
  feathers.add(round,goose?0xd9d5cb:white,i*.217,.006,-.028,.105,.032,.088,0,i*.16)
  feathers.finish()
  if(goose)wing.scale.set(1.59,1.35,1.48)
  return wing
 })
}

export function magpie(){
 const root=new T.Group(),body=joint(root,0,0,0),head=joint(body,0,.088,.131)
 const legs=joint(body,0,-.068,.008),claw=new T.Object3D()
 legs.add(claw)
 const part=model(true),plumes=part(body),face=part(head),feet=part(legs)
 plumes.add(oval,black,0,0,0,.107,.106,.203,-.19)
 plumes.add(oval,white,0,-.031,-.018,.105,.085,.149,-.2)
 plumes.add(round,black,0,.029,.114,.094,.1,.101)
 for(const i of sides){
  plumes.add(round,0x12626c,i*.029,-.006,-.305,.047,.019,.205,.08,-i*.075)
  plumes.add(small,red,i*.031,-.013,.205,.033,.026,.015,0,0,i*.37)
  feet.add(band,black,i*.035,-.061,0,.009,.122,.009)
  for(const j of sides)feet.add(small,black,i*.035+j*.009,-.12,.016,.009,.012,.038,0,j*.24)
 }
 plumes.add(round,0x193459,0,-.004,-.344,.042,.021,.214,.08)
 plumes.add(small,0xff5353,0,-.013,.216,.019,.019,.015)
 plumes.finish()
 feet.finish()
 face.add(oval,black,0,.025,.02,.094,.093,.092)
 face.add(cone,0x343243,0,.014,.132,.034,.105,.025,Math.PI/2)
 for(const i of sides){
  face.add(round,white,i*.052,.04,.089,.027,.03,.021)
  face.add(small,black,i*.055,.039,.102,.018,.021,.014)
  face.add(dot,white,i*.054-.004,.047,.114,.006,.006,.005)
 }
 face.finish()
 const pair=wings(body,part,false)
 function update(state:'fly'|'grab'|'stand',t:number){
  const stand=state==='stand',grab=state==='grab',phase=t*(grab?39:25)
  const glide=smooth(Math.sin(t*3.4),.35,.8)
  const beat=grab?.24+Math.sin(phase):.14+.81*Math.sin(phase)*(1-glide)
  const hop=stand&&t%2.6<.6?.088*Math.abs(Math.sin(t*Math.PI/.3)):0
  body.position.y=hop
  head.rotation.set(grab?.58:stand?.12*Math.sin(7*t):.07,stand?.85*Math.sin(2.6*t):0,stand?.22*Math.sin(4*t):0)
  legs.scale.y=grab?1.32:1
  claw.position.set(0,-.12-.055/legs.scale.y,.017)
  claw.scale.y=1/legs.scale.y
  pair.forEach((wing,j)=>{
   const i=sides[j]
   wing.position.set(i*(stand?.091:.068),stand?-.005:.035,.035)
   wing.rotation.set(stand?1.52:0,stand?i*1.54:0,stand?-i*.37:i*beat,'YZX')
   wing.scale.set(stand?.69:1,1,stand?.72:1)
  })
 }
 update('fly',0)
 return {root,claw,update}
}

export function geese(count:number){
 const root=new T.Group(),part=model(false),leader=new T.Group()
 const bird=part(leader),grey=0x938e89,orange=0xf59229
 bird.add(oval,grey,0,0,0,.163,.148,.328)
 bird.add(round,cream,0,-.055,.019,.153,.114,.29)
 bird.add(small,0x514f57,0,.038,-.308,.115,.039,.145,.16)
 bird.add(round,0xcac6bd,0,.066,.323,.078,.073,.237,-.26)
 bird.add(round,grey,0,.126,.523,.1,.102,.124)
 bird.add(small,orange,0,.105,.658,.068,.04,.103)
 for(const i of sides){
  bird.add(small,black,i*.072,.147,.59,.021,.022,.021)
  bird.add(small,orange,i*.077,-.059,-.32,.036,.018,.088)
 }
 bird.add(band,red,0,.082,.393,.097,.083,.093,1.31)
 bird.add(box,red,-.09,.088,.283,.063,.033,.231,.03,.31)
 bird.add(box,cream,-.117,.09,.2,.064,.034,.028,.03,.31)
 bird.finish()
 wings(leader,part,true)
 // Clones share the three meshes' geometry and material.
 const birds:T.Object3D[]=Array.from({length:count},(_,i)=>{
  const goose=i?leader.clone():leader,row=Math.ceil(i/2)
  goose.position.set((i%2?1:-1)*1.76*row,0,-1.32*row)
  root.add(goose)
  return goose
 })
 function update(t:number){
  birds.forEach((goose,i)=>{
   const beat=.13+.69*Math.sin(t*10+i*2.4)
   goose.children[1].rotation.z=-beat
   goose.children[2].rotation.z=beat
  })
 }
 update(0)
 return {root,birds,update}
}
