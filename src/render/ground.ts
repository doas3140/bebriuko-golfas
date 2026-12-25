import * as T from 'three'
import {map as course,cover,elevation,width,depth,type Area,type XY} from '../course/map'
import type {Surface} from '../course/layout'

export const colors:Record<Surface,number>={tiltas:0x775037,vanduo:0x3a90bb,ferveis:0x8ac746,rafas:0x539539,
 greenas:0xb6df61,bunkeris:0x8ac746,viržiai:0x5f9440,miškas:0x3f6f3c,kelias:0xcdb98f}
const dry=0x8f9d4a
// Vilkė, the course with heather, is green all over; only the heather on the
// banks stays brown.
export const bank=0x8a7048
let green:typeof course|undefined,heather=false
export function meadow(){
 if(green!==course){
   green=course;heather=false
   for(let z=0;z<depth&&!heather;z+=4)for(let x=0;x<width&&!heather;x+=4)heather=cover(x,z)===2
 }
 return heather?0x73a03f:dry
}
const css=(n:number)=>'#'+n.toString(16).padStart(6,'0')
export function trace(c:CanvasRenderingContext2D,ring:Area,closed=true){
 c.beginPath()
 ring.forEach(([x,z],i)=>i?c.lineTo(x,z):c.moveTo(x,z))
 if(closed)c.closePath()
}
// The whole course from above, one pixel per metre with relief shading. It
// colours the far ground in 3D and is the map in the menu.
let pictures:HTMLCanvasElement[]=[],drawn:typeof course|undefined
export function overview(relief:boolean){
 if(drawn!==course){pictures=[];drawn=course}
 if(pictures[+relief])return pictures[+relief]
 const canvas=pictures[+relief]=document.createElement('canvas')
 canvas.width=width;canvas.height=depth
 const c=canvas.getContext('2d',{willReadFrequently:true})!
 const image=c.createImageData(width,depth),data=image.data,grass=meadow()
 for(let j=0,k=0;j<depth;j++)for(let i=0;i<width;i++,k+=4){
   const s=cover(i,j),n=s>=10?colors.miškas:[colors.rafas,grass,colors.viržiai,colors.kelias][s]
   data[k]=n>>16;data[k+1]=n>>8&255;data[k+2]=n&255;data[k+3]=255
 }
 c.putImageData(image,0,0)
 const fill=(ring:Area,color:number)=>{c.fillStyle=css(color);trace(c,ring);c.fill()}
 for(const f of course.fairways)fill(f,colors.ferveis)
 for(const h of course.holes){for(const p of h.pads)fill(p,colors.ferveis);fill(h.green,colors.greenas)}
 for(const b of course.bunkers)fill(b,0xf4d38a)
 c.lineCap=c.lineJoin='round'
 c.strokeStyle=css(colors.vanduo)
 for(const s of course.streams){
   c.lineWidth=Math.max(2.4,2*s[s.length>>1][3])
   trace(c,s.map(([x,z]):XY=>[x,z]),false);c.stroke()
 }
 for(const p of course.ponds)fill(p.ring,colors.vanduo)
 c.strokeStyle='#d8d2c2'
 for(const b of course.bridges){
   c.lineWidth=b.width
   const x=Math.sin(b.angle)*b.length/2,z=Math.cos(b.angle)*b.length/2
   trace(c,[[b.x-x,b.z-z],[b.x+x,b.z+z]],false);c.stroke()
 }
 for(const b of course.buildings)fill(b.ring,0x9d5a48)
 if(!relief){
   // Match the darker, mottled turf of the detailed ground.
   c.fillStyle='rgba(16,40,12,.12)';c.fillRect(0,0,width,depth)
   return canvas
 }
 const shaded=c.getImageData(0,0,width,depth),p=shaded.data
 for(let j=0,k=0;j<depth;j++)for(let i=0;i<width;i++,k+=4){
   const dx=elevation(i+1.5,j+.5)-elevation(i-.5,j+.5),dz=elevation(i+.5,j+1.5)-elevation(i+.5,j-.5)
   const light=Math.max(.6,Math.min(1.4,1-(dx+dz)*.62))
   for(let n=0;n<3;n++)p[k+n]*=light
 }
 c.putImageData(shaded,0,0)
 return canvas
}
