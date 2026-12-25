import * as T from 'three'

// The calendar's gifts, seen in the game once enough doors are open.
export function gifts(scene:T.Scene,head:T.Object3D,sky:T.ShaderMaterial){
 let count=0
 const colors=[new T.Color('#ffffff'),new T.Color('#e5283c'),new T.Color('#ffbe2e')]
 // 3: a tail of stars behind the flying ball.
 const n=46,matrix=new T.Matrix4(),turn=new T.Matrix4()
 const shape=new T.Shape()
 for(let i=0;i<10;i++){
   const a=i*Math.PI/5,r=i%2?.42:1
   shape[i?'lineTo':'moveTo'](r*Math.sin(a),r*Math.cos(a))
 }
 const stars=new T.InstancedMesh(new T.ShapeGeometry(shape),new T.MeshBasicMaterial({color:0xffe27a,side:T.DoubleSide,fog:false}),n)
 stars.frustumCulled=false;stars.count=0;scene.add(stars)
 for(let i=0;i<n;i++)stars.setColorAt(i,new T.Color(['#ffe27a','#ffffff','#ff8d7a','#a8f0ff'][i%4]))
 const past:{p:T.Vector3,born:number,spin:number}[]=[]
 let clock=0,last=0
 // 10: snow in a box around the camera, moved by the graphics card.
 const flakes=700,box=26,seeds=new Float32Array(flakes*3)
 for(let i=0;i<seeds.length;i++)seeds[i]=Math.random()*box
 const snowShape=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(seeds,3))
 const snowLook=new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   uniforms:{time:{value:0},eye:{value:new T.Vector3()},size:{value:1}},
   vertexShader:`uniform float time,size;uniform vec3 eye;varying float fade;
   void main(){
     vec3 q=position+vec3(sin(time*.7+position.y*3.)*.5+time*.35,-time*(1.1+fract(position.x*7.)*.7),cos(time*.6+position.x*2.)*.5);
     q=mod(q-eye,${box}.)-${box/2}.;
     vec4 view=viewMatrix*vec4(q+eye,1.);
     fade=(1.-smoothstep(${box/2-4}.,${box/2}.,length(q)))*smoothstep(.6,1.6,-view.z);
     gl_Position=projectionMatrix*view;
     gl_PointSize=min(size*(.032+.03*fract(position.z*5.))/max(.2,-view.z),size*.02);
   }`,
   fragmentShader:'varying float fade;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,1.,1.,fade*.9*(1.-smoothstep(.28,.5,d)));}'
 })
 const snow=new T.Points(snowShape,snowLook)
 snow.frustumCulled=false;snow.visible=false;scene.add(snow)
 // 72: a golden crown over the brim of the Santa hat.
 const crown=new T.Group(),metal=new T.MeshStandardMaterial({color:0xffc02e,metalness:.35,roughness:.28,emissive:0x6b3c00,side:T.DoubleSide})
 const band=new T.Mesh(new T.CylinderGeometry(.212,.2,.062,32,1,true),metal)
 crown.add(band)
 for(let i=0;i<8;i++){
   const a=i*Math.PI/4,x=.21*Math.sin(a),z=.21*Math.cos(a)
   const spike=new T.Mesh(new T.ConeGeometry(.05,.12,4),metal)
   spike.position.set(x,.085,z);spike.rotation.y=a
   const gem=new T.Mesh(new T.SphereGeometry(.02,10,8),new T.MeshStandardMaterial({color:i%2?0xe5283c:0x20a060,roughness:.2}))
   gem.position.set(x*1.02,.15,z*1.02)
   crown.add(spike,gem)
 }
 crown.position.set(0,.245,-.004);crown.rotation.x=-.06;crown.visible=false
 crown.traverse(o=>{o.castShadow=true})
 head.add(crown)

 return {
   set(value:number){
     count=value
     snow.visible=count>=10;crown.visible=count>=72
     sky.uniforms.aurora.value=count>=36?1:0
   },
   ball(material:T.MeshStandardMaterial,shade:number){
     const kind=count>=18?2:count>=6?1:0
     material.color.copy(colors[kind]).multiplyScalar(shade)
     material.roughness=kind?.24:1;material.metalness=kind===2?.3:0
     material.emissive.copy(colors[kind]).multiplyScalar(kind?.16*shade:0)
   },
   draw(camera:T.PerspectiveCamera,p:T.Vector3,flying:boolean,overview:boolean,height:number){
     const now=performance.now()/1000,dt=Math.min(.1,now-last);last=now;clock+=dt
     snow.visible=count>=10&&!overview
     snowLook.uniforms.time.value=clock;snowLook.uniforms.eye.value.copy(camera.position);snowLook.uniforms.size.value=height*.9
     sky.uniforms.time.value=clock
     if(count<3||!flying||overview){past.length=0;stars.count=0;return}
     const gap=Math.max(.16,camera.position.distanceTo(p)*.035)
     // Evenly along the flight, however few frames are drawn.
     const from=past.length?past[past.length-1]:undefined,steps=from?Math.min(12,Math.floor(from.p.distanceTo(p)/gap)):1
     for(let i=1;i<=steps;i++)past.push({p:from?from.p.clone().lerp(p,i/steps):p.clone(),born:from?from.born+(clock-from.born)*i/steps:clock,spin:Math.random()*6})
     while(past.length>n||past.length&&clock-past[0].born>1.1)past.shift()
     stars.count=past.length
     past.forEach((s,i)=>{
       const age=(clock-s.born)/1.1,r=camera.position.distanceTo(s.p)*.0095*(1-age)*(.7+.3*Math.sin(clock*14+s.spin))
       matrix.makeRotationFromQuaternion(camera.quaternion).multiply(turn.makeRotationZ(s.spin+clock*2)).scale(new T.Vector3(r,r,r))
       matrix.setPosition(s.p.x,s.p.y+.05-age*.12,s.p.z)
       stars.setMatrixAt(i,matrix)
     })
     stars.instanceMatrix.needsUpdate=true
   }
 }
}
