import * as T from 'three'
import {active,type Surface} from '../course/active'
import {ballRadius,radius} from '../physics/ball'

// The ball is drawn larger than life, so the grass uses the same scale:
// 5 cm in the rough and 1 cm on the fairway, relative to a real ball.
const tallest=.05*ballRadius/radius
const length:Record<Surface,number>={tiltas:0,vanduo:0,rafas:1,miškas:1,viržiai:.9,ferveis:.2,greenas:0,bunkeris:0,kelias:0}
export const density=3

// Fraction of the tallest grass, three samples per metre, softened so the
// cut between fairway and rough has no steps.
export function grassMap(kinds:Surface[],w:number,h:number){
 const raw=new Uint8Array(w*h)
 for(let i=0;i<raw.length;i++)raw[i]=255*length[kinds[i]]
 const map=new T.DataTexture(soften(raw,w,h,1),w,h,T.RedFormat)
 map.magFilter=map.minFilter=T.LinearFilter
 map.unpackAlignment=1
 map.needsUpdate=true
 return map
}
export function soften<A extends Uint8Array|Uint8ClampedArray>(data:A,w:number,h:number,channels:number){
 const out=data.slice() as A
 for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++)for(let c=0;c<Math.min(3,channels);c++){
   const k=(j*w+i)*channels+c,row=w*channels
   out[k]=(4*data[k]+2*(data[k-channels]+data[k+channels]+data[k-row]+data[k+row])+
     data[k-row-channels]+data[k-row+channels]+data[k+row-channels]+data[k+row+channels])/16
 }
 return out
}
function heightMap(){
 const {left,top,width,depth}=active.view
 const w=width+1,h=depth+1,data=new Uint16Array(w*h)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++)data[j*w+i]=T.DataUtils.toHalfFloat(active.terrain(left+i,top+j))
 const map=new T.DataTexture(data,w,h,T.RedFormat,T.HalfFloatType)
 map.magFilter=map.minFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}

// Tileable noise for the turf itself. Mipmaps average it out before it
// could shimmer in the distance.
export function turfNoise(){
 const n=256,data=new Uint8Array(n*n)
 let seed=11
 const random=()=>(seed=seed*16807%2147483647)/2147483647
 const layers=[[8,.24],[32,.3],[128,.46]].map(([cells,weight])=>
   ({cells,weight,value:Float32Array.from({length:cells*cells},random)}))
 const smooth=(t:number)=>t*t*(3-2*t)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   let sum=0
   for(const {cells,weight,value} of layers){
     const x=i*cells/n,y=j*cells/n,a=Math.floor(x),b=Math.floor(y),u=smooth(x-a),v=smooth(y-b)
     const at=(p:number,q:number)=>value[(q%cells)*cells+p%cells]
     sum+=weight*((at(a,b)*(1-u)+at(a+1,b)*u)*(1-v)+(at(a,b+1)*(1-u)+at(a+1,b+1)*u)*v)
   }
   data[j*n+i]=255*sum
 }
 const map=new T.DataTexture(data,n,n,T.RedFormat)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=true;map.needsUpdate=true
 return map
}
// Strong in the rough, faint on the fairway, absent on the green. Two
// unrelated scales hide the repeat.
export const turf={
 head:'uniform sampler2D grass,turfNoise;\n',
 body:`
   float tall=texture2D(grass,vec2(vMapUv.x,1.-vMapUv.y)).r;
   float mottle=texture2D(turfNoise,ground*.11).r+.7*texture2D(turfNoise,ground.yx*.023+.37).r-.85;
   diffuseColor.rgb*=1.+mottle*mix(0.,1.25,tall)-.1*smoothstep(.4,1.,tall);
 `
}

export function grass(map:T.Texture,mask:T.Texture){
 const {left,top,width,depth}=active.view
 const span=26,tufts=16000,blades=6
 // Fixed sequence: the lawn looks the same on every visit.
 let seed=7
 const random=()=>(seed=seed*16807%2147483647)/2147483647
 const position:number[]=[],offset=new Float32Array(tufts*4)
 for(let i=0;i<blades;i++){
   const a=i*2.4,r=.018+.02*i,x=r*Math.cos(a),z=r*Math.sin(a),t=a*1.7+.6
   const wide=.017,lean=.045
   position.push(x-wide*Math.cos(t),0,z-wide*Math.sin(t),x+wide*Math.cos(t),0,z+wide*Math.sin(t),
     x*1.5+lean*Math.sin(t),1-.07*i,z*1.5-lean*Math.cos(t))
 }
 for(let i=0;i<tufts;i++)offset.set([random()*span,random()*span,random(),random()],i*4)
 const geometry=new T.InstancedBufferGeometry()
 geometry.instanceCount=tufts
 geometry.setAttribute('position',new T.Float32BufferAttribute(position,3))
 geometry.setAttribute('normal',new T.Float32BufferAttribute(position.map((_,i)=>i%3===1?1:0),3))
 geometry.setAttribute('tuft',new T.InstancedBufferAttribute(offset,4))
 const uniforms={
   turfColor:{value:map},grass:{value:mask},ground:{value:heightMap()},
   middle:{value:new T.Vector2()},ball:{value:new T.Vector3()},time:{value:0}
 }
 const material=new T.MeshLambertMaterial({side:T.DoubleSide})
 material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,uniforms)
   shader.vertexShader=`attribute vec4 tuft;
     uniform sampler2D turfColor,grass,ground;
     uniform vec2 middle;uniform vec3 ball;uniform float time;
     varying vec3 blade;
   `+shader.vertexShader.replace('#include <begin_vertex>',`
     // Wrap a fixed field around the player, so tufts never slide.
     vec2 spot=middle+mod(tuft.xy-middle+${span/2}.,${span}.)-${span/2}.;
     vec2 at=(spot-vec2(${left.toFixed(1)},${top.toFixed(1)}))/vec2(${width}.,${depth}.);
     float tall=texture2D(grass,at).r;
     float away=distance(spot,middle);
     float size=${tallest.toFixed(4)}*tall*(.7+.55*tuft.z)*(1.-smoothstep(${(span*.33).toFixed(2)},${(span*.5).toFixed(2)},away));
     // The ball presses the grass down where it lies.
     size*=mix(.5,1.,smoothstep(.1,.42,distance(spot,ball.xz)));
     float turn=tuft.w*6.2832,s=sin(turn),c=cos(turn);
     vec2 p=mat2(c,s,-s,c)*position.xz*mix(.6,1.25,tall);
     p+=position.y*position.y*size*(vec2(s,c)*.35+.13*sin(time*1.7+spot*.8));
     vec3 transformed=vec3(spot.x+p.x,0.,spot.y+p.y);
     vec2 texel=(transformed.xz-vec2(${left.toFixed(1)},${top.toFixed(1)})+.5)/vec2(${width+1}.,${depth+1}.);
     transformed.y=texture2D(ground,texel).r+position.y*size-.004;
     if(size<.004)transformed=vec3(0.,-900.,0.);
     vec3 base=texture2D(turfColor,vec2(at.x,1.-at.y)).rgb;
     float shade=mix(.6,1.55,position.y)+(tuft.z-.5)*.24;
     blade=base*mix(1.,shade,mix(.35,1.,tall));
   `)
   shader.fragmentShader='varying vec3 blade;\n'+shader.fragmentShader
     .replace('#include <map_fragment>','diffuseColor.rgb=blade;')
     // Light both sides like the lawn below them.
     .replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
 }
 const mesh=new T.Mesh(geometry,material)
 // Draw blades after the solid scenery. Keep room for the transparent
 // ball shadow even when a wide camera sees several detailed bunkers.
 let densityLimit=tufts
 mesh.renderOrder=100
 mesh.onBeforeRender=renderer=>{
   const available=249000-renderer.info.render.triangles
   geometry.instanceCount=Math.min(densityLimit,Math.max(0,Math.floor(available/blades)))
 }
 mesh.frustumCulled=false
 mesh.receiveShadow=true
 return {mesh,ground:uniforms.ground.value,thin(){densityLimit=Math.max(5000,Math.floor(densityLimit*.65))},update(p:T.Vector3,dir:T.Vector3,ahead:number,time:number){
   uniforms.middle.value.set(p.x+dir.x*ahead,p.z+dir.z*ahead)
   uniforms.ball.value.copy(p)
   uniforms.time.value=time
 }}
}
