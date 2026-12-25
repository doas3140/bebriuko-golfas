import {Vector3} from 'three'

export const ballRadius=.055,cupRadius=.054*ballRadius/.021335
// Local coordinates at the lip. The enlarged cup uses an effective gravity
// calibrated for the game's slightly more generous centre entry speed.
export const g=3
// The flagstick, drawn as wide as the ball and cup are enlarged.
export const stick=.024
export class Cup {
 contact=false
 arc=0
 exit=false
 struck=false
 y=ballRadius
 // Still in the air after crossing the hole.
 flying=false
 // up: height of a hopping ball over the lip. flag: the stick is in.
 constructor(private tipping=false,up=0,private flag=false){this.y+=up;this.flying=up>0}
 advance(p:Vector3,v:Vector3,dt:number){
   // Preserve the forgiving resting-overlap rule, visibly easing the
   // stationary ball over the lip before releasing it into free fall.
   if(this.tipping){
     const d=Math.hypot(p.x,p.z)
     if(d>cupRadius-.003+1e-9){
       const ratio=Math.max(cupRadius-.003,d-dt*.42)/d
       p.x*=ratio;p.z*=ratio
       return
     }
     this.tipping=false
   }
   // Resolve the circular edge in a radial cross-section. Above the rim
   // the closest solid point is the edge, below it the vertical wall.
   const count=Math.ceil(dt*2400),h=dt/count
   for(let i=0;i<count;i++){
     const energy=v.lengthSq()+2*(this.flying?9.81:g)*this.y
     p.x+=v.x*h;p.z+=v.z*h
     // Above the turf the ball falls as it does everywhere else.
     const fall=this.flying&&this.y>ballRadius?9.81:g
     this.y+=h*(v.y-fall*h/2);v.y-=fall*h
     if(this.y<=ballRadius)this.flying=false
     let d=Math.hypot(p.x,p.z)
     if(this.flag&&d<ballRadius+stick){
       // The stick gives way and takes nearly all of the speed.
       const nx=d?p.x/d:-v.x,nz=d?p.z/d:-v.z,impact=-(v.x*nx+v.z*nz),push=ballRadius+stick-d
       p.x+=nx*push;p.z+=nz*push;d=ballRadius+stick
       if(impact>0){
         // A firm chip drops; a ball hit far too hard springs back off it.
         // Higher up the stick bends away and the ball slides down along it.
         const back=1+(this.flying&&this.y>.12&&impact<5.5?.01*impact:Math.min(.5,.1+.04*impact))
         v.x+=back*impact*nx;v.z+=back*impact*nz
         const keep=1-Math.min(.72,.5*impact/Math.max(.001,Math.hypot(v.x,v.z)))
         v.x*=keep;v.z*=keep
         if(v.y>0)v.y*=.4
         this.struck=true
       }
     }
     if(d>=cupRadius&&this.y>=0){
       if(this.flying&&!this.contact){this.exit=true;return}
       if(this.y<=ballRadius&&v.y<=0){
         this.y=ballRadius;v.y=0
         v.clampLength(0,Math.sqrt(Math.max(0,energy-2*g*this.y)))
         this.exit=true
         return
       }
       continue
     }
     const gap=cupRadius-d,up=Math.max(0,this.y)
     const r=Math.hypot(gap,up)
     if(r<ballRadius){
       const n=new Vector3(-gap*p.x/d,up,-gap*p.z/d).normalize()
       const impact=Math.max(0,-v.dot(n))
       const first=!this.contact&&up>0&&impact>.025
       if(first)this.contact=true
       const push=ballRadius-r
       p.x+=push*n.x;p.z+=push*n.z;this.y+=push*n.y
       v.addScaledVector(n,impact)
       // Friction dissipates tangential motion. Bound rebound by the
       // incoming normal energy after correcting penetration.
       v.multiplyScalar(Math.max(0,1-.115*impact/Math.max(.001,v.length())))
       v.addScaledVector(n,.32*Math.sqrt(Math.max(0,impact**2-2*g*push*n.y)))
       // The turf fringe compresses under the ascending ball.
       if(v.y>0&&first)v.y*=.45
       v.clampLength(0,Math.sqrt(Math.max(0,energy-2*g*this.y)))
     }
     if(gap<ballRadius*1.05)this.arc+=Math.abs(p.x*v.z-p.z*v.x)*h/(d*d||1)
     if(this.y<-.17)return 'cup'
   }
 }
}
