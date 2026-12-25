import {Vector3} from 'three'

export const ballRadius=.055,cupRadius=.054*ballRadius/.021335
// Local coordinates at the lip. The enlarged cup uses an effective gravity
// calibrated for the game's slightly more generous centre entry speed.
export const g=3
export class Cup {
 contact=false
 arc=0
 exit=false
 y=ballRadius
 constructor(private tipping=false){}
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
     const energy=v.lengthSq()+2*g*this.y
     p.x+=v.x*h;p.z+=v.z*h
     this.y+=h*(v.y-g*h/2);v.y-=g*h
     const d=Math.hypot(p.x,p.z)
     if(d>=cupRadius&&this.y>=0){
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
