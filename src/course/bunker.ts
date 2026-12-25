import type {Point} from './plan'

export const resolution=8 // samples per metre
const clamp=(t:number)=>Math.max(0,Math.min(1,t))
const smooth=(t:number)=>clamp(t)**2*(3-2*clamp(t))

// Round the traced corners while keeping the waist and asymmetric ends.
function round(points:Point[]){
 return points.flatMap((p,i)=>{
   const q=points[(i+1)%points.length]
   return [.2,.8].map(t=>({x:p.x+t*(q.x-p.x),z:p.z+t*(q.z-p.z)}))
 })
}
function inset(points:Point[],x:number,z:number){
 let inside=false,best=Infinity
 for(let i=0;i<points.length;i++){
   const a=points[i],b=points[(i+1)%points.length]
   const dx=b.x-a.x,dz=b.z-a.z,u=x-a.x,v=z-a.z
   if((a.z>z)!==(b.z>z)&&u<dx*v/dz)inside=!inside
   const t=clamp((u*dx+v*dz)/(dx*dx+dz*dz))
   best=Math.min(best,(u-t*dx)**2+(v-t*dz)**2)
 }
 return Math.sqrt(best)*(inside?1:-1)
}

export function bunker(depth:number,outline:Point[],base:(x:number,z:number)=>number){
 const points=round(round(outline))
 const xs=points.map(p=>p.x),zs=points.map(p=>p.z)
 const left=Math.floor(Math.min(...xs))-2,right=Math.ceil(Math.max(...xs))+2
 const top=Math.floor(Math.min(...zs))-2,bottom=Math.ceil(Math.max(...zs))+2
 const center={x:(left+right)/2,z:(top+bottom)/2}
 const cols=(right-left)*resolution+1,rows=(bottom-top)*resolution+1
 const heights=new Float32Array(cols*rows)
 // Smooth the distance field itself so the two slopes meet in a
 // rounded trough even along the medial axis of a narrow bend.
 const distances=new Float32Array(cols*rows)
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)
   distances[j*cols+i]=inset(points,left+i/resolution,top+j/resolution)
 const width=resolution*1.5
 const kernel=Array.from({length:2*width+1},(_,i)=>Math.exp(-.5*((i-width)/(.58*resolution))**2))
 for(const step of [1,cols]){
   const src=distances.slice()
   for(let k=0;k<src.length;k++){
     if(src[k]<-1.6||k<width*step||k>=src.length-width*step)continue
     let sum=0,total=0
     for(let i=-width;i<=width;i++){
       if(step===1&&(k%cols+i<0||k%cols+i>=cols))continue
       sum+=src[k+i*step]*kernel[i+width]
       total+=kernel[i+width]
     }
     distances[k]=sum/total
   }
 }
 // Distance inside the rim and normalized depth for contour shading.
 const profile=new Float32Array(cols*rows*2)
 const bearing=Math.atan2(-center.x,-center.z)
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const k=j*cols+i,x=left+i/resolution,z=top+j/resolution
   const front=(x-center.x)*Math.sin(bearing)-(z-center.z)*Math.cos(bearing)
   const d=distances[k]
   const run=depth/(.38+.034*Math.tanh(front/3))
   const lip=.115
   const drop=d<0?-lip*smooth(1+d/.82):depth*smooth(d/run)-lip
   heights[k]=base(x,z)-drop
   profile[2*k]=d
   profile[2*k+1]=(drop+lip)/depth
 }
 function covers(x:number,z:number,pad=0){
   return x>=left-pad&&x<right+pad&&z>=top-pad&&z<bottom+pad
 }
 // Same NW–SE diagonal as the indexed mesh. Outside the lip the last
 // row of cells is reserved for the transition to the metre grid.
 function sample(x:number,z:number,field=heights,stride=1){
   const u=(x-left)*resolution,v=(z-top)*resolution
   const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
   const k=(i+j*cols)*stride
   return field[k]*(1-Math.max(a,b))+field[k+(cols+1)*stride]*Math.min(a,b)
     +field[k+(a>b?1:cols)*stride]*Math.abs(a-b)
 }
 function gradient(x:number,z:number){
   const u=(x-left)*resolution,v=(z-top)*resolution
   const i=Math.floor(u),j=Math.floor(v),k=i+j*cols
   const a=k+(u-i>v-j?0:cols),b=k+(u-i>v-j?1:0)
   return {x:(heights[a+1]-heights[a])*resolution,z:(heights[b+cols]-heights[b])*resolution}
 }
 const contains=(x:number,z:number)=>covers(x,z)&&sample(x,z,profile,2)>0
 return {depth,center,left,right,top,bottom,cols,rows,heights,profile,covers,contains,sample,gradient}
}
