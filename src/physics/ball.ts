import {Cup,ballRadius,cupRadius,stick} from './cup'
import {Vector3} from 'three'
import {distance,height,hole,surface,near,water,wet,deep,lost,out,house,pit,type Point,type Surface} from '../course/active'

// Six clubs with the full-swing totals chosen by the player: 200, 160,
// 130, 90 and 60 m including roll on level fairway without wind.
// Name, carry in metres, m/s, degrees, rpm.
export const clubs = ([
 ['Draiveris',172.6,54.03,15.5,3000],['5 geležinė',141.6,46.98,16.5,5100],
 ['7 geležinė',118.9,42.51,20,6500],['9 geležinė',85.6,35.28,27,8000],
 ['Sandas',59,28.47,36,9000],['Pateris',24,0,0,0]
] as const).map(([name,carry,speed,angle,spin])=>({name,carry,speed,angle:angle*Math.PI/180,spin}))
export const putter=clubs.length-1
export const lie:Record<Surface,number>={kelias:.8,tiltas:1,vanduo:0,ferveis:1,rafas:.87,bunkeris:.66,viržiai:.73,miškas:.76,greenas:1}
export const radius=.021335,stepTime=1/240
const gravity=9.81,mass=.04593,density=1.225
const airFactor=.5*density*Math.PI*radius**2/mass
export {ballRadius,cupRadius}
export const greenDrag=1.83**2/(2*9.5*.3048)
// Equivalent sliding resistance until the club-imparted slip runs out.
// Allocate 12% of the flat finish distance to skid, 88% to true roll.
const slide=1.85
export function launch(metres:number){
 const rollSpeed=Math.sqrt(2*greenDrag*.88*metres)
 const speed=Math.sqrt(rollSpeed**2+2*slide*.12*metres)
 return {speed,skid:(speed-rollSpeed)/slide}
}
export function greenStep(v:Vector3,n:Vector3,dt:number,skid:number){
 const speed=v.length()
 const sliding=Math.min(dt,skid)
 // Grass holds a ball on the steepest parts of the real greens.
 const steep=1.2*gravity*5/7*Math.sqrt(Math.max(0,1-n.y*n.y))
 const loss=(slide*sliding+Math.max(greenDrag,steep)*(dt-sliding))*n.y
 v.projectOnPlane(n).setLength(speed)
 const downhill=new Vector3(0,-gravity,0).projectOnPlane(n)
 v.addScaledVector(downhill,sliding+(dt-sliding)*5/7)
 v.setLength(Math.max(0,v.length()-loss))
}
// Restitution as a share of that of golf turf, how much the ball tilts its
// own dent, rolling deceleration in m/s².
const ground:Record<Surface,[number,number,number]>={
 kelias:[1.35,.35,1.9],tiltas:[1.35,.3,.9],vanduo:[0,1,10],ferveis:[1,.87,1.05],greenas:[1,1.1,greenDrag],rafas:[.7,1.2,3.7],
 bunkeris:[.1,1,2.1],viržiai:[.45,1.3,5],miškas:[.5,1.25,4]
}
// A.R. Penner, "The run of a golf ball" (2002): turf returns less of a hard
// hit than of a soft one, and the dent of a fast shallow ball leans back
// against it as if the ground were tilted.
const restitution=(v:number)=>v<20?.51-.0375*v+.000903*v*v:.12
const lean=15.4*Math.PI/180/18.6/(44.4*Math.PI/180)
export const rollDrag=(s:Surface)=>ground[s][2]
export const onGround=(p:Point)=>new Vector3(p.x,height(p.x,p.z)+radius,p.z)
function normal({x,z}:Point){
 const b=pit(x,z)
 if(b){
   const slope=b.gradient(x,z)
   return new Vector3(-slope.x,1,-slope.z).normalize()
 }
 const d=.05
 return new Vector3(height(x-d,z)-height(x+d,z),2*d,height(x,z-d)-height(x,z+d)).normalize()
}
export class Ball {
 p:Vector3
 v=new Vector3()
 // Angular velocity in world coordinates, rad/s.
 omega=new Vector3()
 rolling=false
 entry?:Point
 touch?:{on:Surface|'medis'|'siena'|'kotas',speed:number}
 cooldown=0
 private flagIn:boolean
 cupMotion?:Cup
 openCup=true
 skid=0
 constructor(start:Point,index:number,aim:number,power:number,error:number){
   this.p=onGround(start)
   const club=clubs[index],s=surface(start.x,start.z)
   const angle=aim+error*.09,tilt=error*.27
   this.rolling=index===putter
   // The flag is taken out only for a putt on the green.
   this.flagIn=!this.rolling||s!=='greenas'
   const startRoll=this.rolling&&s==='greenas'?launch(club.carry*power**2):undefined
   this.skid=startRoll?.skid??0
   const speed=this.rolling?(startRoll?.speed??Math.sqrt(2*greenDrag*club.carry)*power):
     club.speed*power*lie[s]**.58
   // Open the wedge for a splash shot from sand.
   const loft=s==='bunkeris'&&index===putter-1?48*Math.PI/180:club.angle
   const forward=speed*Math.cos(loft)
   this.v.set(Math.sin(angle)*forward,speed*Math.sin(loft),-Math.cos(angle)*forward)
   this.omega.set(Math.cos(angle)*Math.cos(tilt),-Math.sin(tilt),Math.sin(angle)*Math.cos(tilt))
     .multiplyScalar(club.spin*power*lie[s]*Math.PI/30)
   if(startRoll)this.spin(normal(start))
 }
 private spin(n:Vector3){
   // A sliding sphere gains 5/2 units of surface speed per unit of
   // translational speed lost to friction. Slip reaches zero at roll.
   const surfaceSpeed=Math.max(0,this.v.length()-3.5*slide*this.skid)
   this.omega.crossVectors(n,this.v).setLength(surfaceSpeed/ballRadius)
 }
 private flight(dt:number,wind:Point,above:number){
   // Wind is specified at 10 m. Approximate boundary layer over open turf.
   const shear=(Math.max(.1,above)/10)**.16
   const u=this.v.clone()
   u.x-=wind.x*shear;u.z-=wind.z*shear
   const speed=u.length()
   const magnus=new Vector3().crossVectors(this.omega,u)
   const ratio=Math.min(.65,radius*magnus.length()/Math.max(.01,speed**2))
   // Smooth empirical approximation of the dimpled ball drag transition
   // and saturating lift vs perpendicular spin ratio. F = ½ rho A C |u|².
   const transition=1/(1+(speed/21)**6)
   const cd=.203+.27*transition+.18*ratio
   const cl=.37*(1-Math.exp(-5.5*ratio))*(1-.45*transition)
   this.v.addScaledVector(u,-airFactor*cd*speed*dt)
     .addScaledVector(magnus.normalize(),airFactor*cl*speed**2*dt)
   this.v.y-=gravity*dt
   this.omega.multiplyScalar(Math.exp(-.045*dt))
 }
 private bounce(n:Vector3,s:Surface){
   const [e,soft]=ground[s],down=Math.max(0,-this.v.dot(n))
   if(down>.5)this.touch={on:s,speed:down}
   const flat=n,along=this.v.clone().projectOnPlane(n),speed=this.v.length()
   const tilt=Math.min(.6,soft*lean*speed*Math.atan2(along.length(),down))
   n=n.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(along.normalize(),-Math.sin(tilt))
   const incoming=Math.max(0,-this.v.dot(n)),rebound=e*restitution(incoming)*incoming
   // A friction impulse opposes the slip of the contact. I=2mr²/5 gives an
   // effective tangential mass of 2m/7.
   this.v.projectOnPlane(n)
   const arm=n.clone().multiplyScalar(-radius)
   const slip=this.omega.clone().cross(arm).add(this.v)
   const impulse=slip.multiplyScalar(-2/7).clampLength(0,.4*(incoming+rebound))
   // Loose sand absorbs most of the spin instead of kicking the ball forward.
   if(s==='bunkeris'){
     impulse.multiplyScalar(.16)
     // A shallow strike still ploughs through loose sand.
     this.v.multiplyScalar(.47)
   }
   this.v.add(impulse)
   this.omega.addScaledVector(arm.cross(impulse),2.5/radius**2)
   this.v.addScaledVector(n,rebound)
   const up=this.v.dot(flat)
   if(up<.45){
     this.v.addScaledVector(flat,-up);this.rolling=true
   }
 }
 private roll(n:Vector3,s:Surface,dt:number){
   if(s==='greenas'){
     greenStep(this.v,n,dt,this.skid)
     this.skid=Math.max(0,this.skid-dt)
     this.spin(n)
     if(!this.v.lengthSq())return 'rest'
     return
   }
   const drag=ground[s][2]*n.y+(s==='bunkeris'?.42*this.v.lengthSq():0)
   const downhill=new Vector3(0,-gravity*5/7,0).projectOnPlane(n)
   const speed=this.v.length()
   if(speed<=drag*dt&&downhill.length()<=drag){
     this.v.setScalar(0)
     return s==='miškas'&&deep(this.p.x,this.p.z)>9?'penalty':'rest'
   }
   this.v.projectOnPlane(n).setLength(speed)
   this.v.addScaledVector(downhill,dt)
   this.v.setLength(Math.max(0,this.v.length()-drag*dt))
 }
 // Hands the ball to the cup where it crosses the lip, rolling or hopping.
 private enter(x:number,y:number,z:number){
   const {p,v}=this
   if(!this.openCup||Math.min(Math.abs(x),Math.abs(p.x))>cupRadius&&x*p.x>0)return
   const dx=p.x-x,dz=p.z-z,length2=dx*dx+dz*dz||1
   const t=Math.max(0,Math.min(1,-(x*dx+z*dz)/length2))
   const closest=Math.hypot(x+t*dx,z+t*dz)
   if(closest>=cupRadius)return
   const lip=Math.max(0,t-Math.sqrt((cupRadius**2-closest**2)/length2))
   const up=y+(p.y-y)*lip-radius
   if(up<.5){
     p.set(x+lip*dx,p.y,z+lip*dz)
     this.cupMotion=new Cup(false,this.rolling||up<.002?0:up,this.flagIn)
     this.skid=0
     if(this.rolling||up<.002)v.y=0
     return true
   }
   if(this.flagIn&&closest<=ballRadius+stick&&up<2.9){
     this.touch={on:'kotas',speed:v.length()}
     this.flagIn=false
     v.multiplyScalar(v.length()<6?.05:.24);this.omega.multiplyScalar(.24)
   }
 }
 step(dt:number,wind:Point){
   if(this.cupMotion&&!this.cupMotion.exit){
     const struck=this.cupMotion.struck,speed=this.v.length()
     const result=this.cupMotion.advance(this.p,this.v,dt)
     this.p.y=this.cupMotion.y+radius-ballRadius
     this.rolling=!this.cupMotion.flying
     if(this.cupMotion.struck){
       if(!struck)this.touch={on:'kotas',speed}
       this.omega.setScalar(0)
     }
     return result
   }
   const travel=this.v.length()*dt
   if(travel>.03&&(water(this.p.x,this.p.z).shore<travel+3||hole.bunkers.some(b=>b.covers(this.p.x,this.p.z,travel)))){
     const count=Math.ceil(travel/.03)
     for(let i=0;i<count;i++){
       const end=this.advance(dt/count,wind)
       if(end)return end
     }
     return
   }
   return this.advance(dt,wind)
 }
 private advance(dt:number,wind:Point){
   const {p,v}=this
   const {x,y,z}=p
   const floor=height(p.x,p.z)+radius
   const before=v.clone()
   if(this.rolling){
     const end=this.roll(normal(p),surface(p.x,p.z),dt)
     if(end){
       if(this.openCup&&distance(p)<=cupRadius+ballRadius){
         this.cupMotion=new Cup(true)
         return
       }
       return end
     }
   }else this.flight(dt,wind,p.y-floor)
   p.addScaledVector(before,dt/2).addScaledVector(v,dt/2)
   if(wet(p.x,p.z)){
     this.entry??={x:p.x,z:p.z}
     const {level}=water(p.x,p.z)
     if(p.y<=level+radius){
       p.y=level
       v.setScalar(0)
       return 'water'
     }
   }else this.entry=undefined
   if(out(p.x,p.z)&& (this.rolling||p.y<=height(p.x,p.z)+radius))return 'ob'
   if(lost(p.x,p.z,p.y-floor))return 'penalty'
   const wall=house(p.x,p.z)
   if(wall&&p.y<height(p.x,p.z)+wall.h){
     this.touch={on:'siena',speed:v.length()}
     p.x=x;p.z=z
     v.x*=-.35;v.z*=-.35
     // Lying against the wall on a slope.
     if(this.rolling&&v.lengthSq()<.01){v.setScalar(0);p.y=height(x,z)+radius;return 'rest'}
   }
   this.cooldown-=dt
   if(this.cooldown<=0){
     for(const t of near(p.x,p.z)){
       const h=(p.y-height(t.x,t.z))/t.h
       const reach=t.kind===1?t.round*Math.min(1,1.03-h):Math.max(t.trunk,t.round*Math.sqrt(Math.max(0,1-((h-t.top)/t.half)**2)))
       if(h>1.03||distance(p,t)>reach)continue
       const n=new Vector3(p.x-t.x,0,p.z-t.z).normalize()
       if(v.dot(n)>=0)continue
       this.touch={on:'medis',speed:v.length()}
       v.reflect(n).multiplyScalar(.39)
       this.omega.multiplyScalar(.39)
       this.cooldown=.15
       break
     }
   }
   // There is no turf over the hole to bounce on.
   if(this.enter(x,y,z))return
   const nextFloor=height(p.x,p.z)+radius
   if(this.rolling&&p.y>nextFloor+.001&&pit(p.x,p.z)?.contains(p.x,p.z)){
     this.rolling=false
     this.omega.crossVectors(new Vector3(0,1,0),v).divideScalar(radius)
   }
   if(this.rolling||p.y<=nextFloor){
     p.y=nextFloor
     if(!this.rolling)this.bounce(normal(p),surface(p.x,p.z))
   }
 }
}
