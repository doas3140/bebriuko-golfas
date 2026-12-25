import {Ball,radius,clubs,lie,onGround,putter,stepTime} from '../physics/ball'
import {bump,putt,readGreen} from './putting'
import {relief,route,height,distance,hole,surface,wooded,type Point,type Tee} from '../course/active'

// Full-shot rollout on level fairway and green, in club order.
const fairway=[27.4,18.4,11.1,4.4,1]
const green=[17.3,11.8,6.8,2.4,.1]
// Distance grows as swing speed to this power, so the meter can be
// linear in metres.
const response=[1.36,1.32,1.26,1.29,1.42]
export class Round{
 pace=0
 strokes=0
 aim=0
 club=0
 phase:'aim'|'swing'|'follow'|'splash'|'event'|'drop'|'finished'='aim'
 shotTime=0
 get impact(){return (this.club===putter?17:22)/30}
 get birdie(){return this.strokes<hole.par}
 get finish(){return (this.club===putter?1.2:1.6)+.18}
 // The camera leaves shortly after contact, while the golfer completes
 // the follow-through.
 get showingStroke(){return this.phase==='swing'||this.phase==='follow'&&this.shotTime<this.impact+(this.club===putter?.3:.55)}
 get finishing(){return this.phase==='follow'&&this.shotTime<this.finish+.5}
 elapsed=0
 ball?:Ball
 readonly wind:{x:number,z:number}
 get windAngle(){return this.bearing-this.aim}
 get terrain(){return surface(this.pos.x,this.pos.z)}
 get remaining(){return distance(this.pos)}
 total(index:number,roll=fairway){
   return (clubs[index].carry+roll[index])*lie[this.terrain]
 }
 get reach(){
   if(this.club===putter)return this.terrain==='greenas'?Math.max(2,this.remaining*1.6):25
   return this.total(this.club,this.remaining<=this.total(this.club,green)+3?green:fairway)
 }
 // The 9 iron can be swung past full, 90 m up to 100 m, to bridge the gap
 // to the 7 iron. The other clubs stop at the player's chosen maximum.
 get limit(){return this.club===3?10/9:1}
 get tee(){return hole.tees[this.start]}
 pos:ReturnType<typeof onGround>
 constructor(public start:Tee,readonly speed=1+Math.random()*4,readonly bearing=Math.random()*2*Math.PI){
   this.wind={x:speed*Math.sin(bearing),z:-speed*Math.cos(bearing)}
   this.pos=onGround(this.tee)
   this.prepare()
 }
 // An animal has the ball: update() waits until settle() puts it down.
 hold=false
 happen(){
   this.ball??=new Ball(this.pos,1,this.aim,0,0)
   this.phase='event';this.hold=false
   return this.ball.p
 }
 settle(at:Point,strokes=0){
   this.strokes+=strokes;this.pos=onGround(at);this.ball=undefined;this.prepare()
 }
 // Goes on with a hole that was left unfinished.
 resume(strokes:number,at:Point){
   this.strokes=strokes;this.pos=onGround(at);this.prepare()
 }
 prepare(){
   this.autoClub()
   this.phase='aim';this.shotTime=0
 }
 private target():Point{
   if(this.remaining<60)return hole.pin
   // Look for a reachable landing area with clearance on launch and
   // descent. A full flight can carry trees around the middle of its arc.
   const clear=(q:Point)=>{
     for(let i=1;i<20;i++){
       const t=i/20
       const x=this.pos.x+(q.x-this.pos.x)*t,z=this.pos.z+(q.z-this.pos.z)*t
       if(wooded(x,z)&&4*t*(1-t)*23<16)return false
     }
     return true
   }
   if(this.remaining<=this.total(this.club,green)+3&&clear(hole.pin))return hole.pin
   for(let i=1;i<route.length;i++){
     const a=route[i-1],b=route[i]
     for(let j=0;j<20;j++){
       const q={x:a.x+(b.x-a.x)*j/20,z:a.z+(b.z-a.z)*j/20}
       if(q.z>=this.pos.z||distance(q,this.pos)>this.reach||!clear(q))continue
       if(surface(q.x,q.z)!=='ferveis')continue
       while(this.club<putter-1&&this.total(this.club+1)>=distance(q,this.pos)-2)this.club++
       return q
     }
   }
   return hole.pin
 }
 // Why a club cannot be used here: only the 9 iron and the sand wedge play
 // out of a bunker and the driver is for the first stroke of the hole.
 locked(index:number){
   if(this.terrain==='bunkeris'&&index!==putter-1&&index!==putter-2)return 'Iš smėlio – tik devynkė arba sandas'
   if(index===0&&this.strokes)return 'Draiveris – tik pirmam smūgiui'
 }
 autoClub(){
   if(this.terrain==='greenas'){
     this.club=putter
     const {aim,pace}=readGreen(this.pos)
     this.pace=pace;this.aim=aim
     return
   }
   const sand=this.terrain==='bunkeris'
   this.club=sand?putter-2:this.strokes?1:0
   while(this.club<putter-1&&this.total(this.club+1,green)>=this.remaining-3)this.club++
   const target=this.target()
   const bearing=Math.atan2(target.x-this.pos.x,this.pos.z-target.z)
   this.aim=bearing
   // The 9 iron only where it carries the lip of this bunker.
   if(sand&&this.club===putter-2){
     const shot=new Ball(this.pos,this.club,bearing,Math.min(1,this.remaining/this.reach)**(1/response[this.club]),0)
     let end
     for(let i=0;i<4800&&!end;i++)end=shot.step(stepTime,this.wind)
     if(end!=='cup'&&(end!=='rest'||surface(shot.p.x,shot.p.z)==='bunkeris'))this.club=putter-1
   }
   if(this.remaining<60)return
   // Check actual runout with wind, slopes and hazards. Try a shorter
   // club too if a full swing would roll through the landing area.
   let best=Infinity
   const first=this.club
   for(let index=first;index<=Math.min(first+2,putter-1);index++){
     for(const offset of [0,-.04,.04,-.09,.09,-.16,.16]){
       const shot=new Ball(this.pos,index,bearing+offset,1,0)
       let end
       for(let i=0;i<4800&&!end;i++)end=shot.step(stepTime,this.wind)
       if(end!=='rest'&&end!=='cup')continue
       const s=surface(shot.p.x,shot.p.z)
       const cost=distance(shot.p,target)+(s==='bunkeris'?100:s==='ferveis'||s==='greenas'?0:20)
       if(cost<best){
         best=cost;this.club=index;this.aim=bearing+offset
       }
       if(best<4)return
     }
   }
 }
 shotError(error:number){return this.club===putter?error*.22:error}
 shoot(power:number,error:number){
   this.shotTime=0;this.elapsed=0;this.phase='swing'
   this.ball=this.club===putter?putt(this.pos,this.aim,this.terrain==='greenas'?this.reach*power:bump(this.pos,this.aim,this.reach*power),this.shotError(error)):
     new Ball(this.pos,this.club,this.aim,power**(1/response[this.club]),error)
 }
 update(dt:number){
   if(!this.ball)return
   if(this.phase==='swing'){
     this.shotTime=Math.min(this.impact,this.shotTime+dt)
     if(this.shotTime<this.impact)return
     this.phase='follow';this.strokes++
     return 'hit'
   }
   this.shotTime+=dt
   this.elapsed+=dt
   if(this.phase==='splash'){
     if(this.elapsed<.75||this.hold)return
     this.pos=onGround(relief(this.ball.entry!,this.pos))
     this.ball=undefined
     this.prepare()
     return 'relief'
   }
   if(this.phase==='drop'){
     if(this.elapsed>=(this.birdie?2.45:.95)){this.phase='finished';return 'finished'}
     return
   }
   if(this.phase!=='follow')return
   while(this.elapsed>=stepTime){
     // Slow the playback clock only. The prediction and shot integrate
     // identical fixed steps, independent of the display frame rate.
     const close=distance(this.ball.p)<.37&&this.ball.p.y<.3
     // A nearly stationary ball can creep over the lip for several
     // seconds. Compress only this part of playback.
     const cup=this.ball.cupMotion
     const creeping=cup&&!cup.exit&&this.ball.v.lengthSq()<.0004
     const frame=creeping?stepTime/8:close?stepTime*4:stepTime
     if(this.elapsed<frame)break
     this.elapsed-=frame
     const end=this.ball.step(stepTime,this.wind)
     if(end){
       if(end==='cup'){
         this.phase='drop';this.elapsed=0
         return end
       }
       if(end==='water'){
         this.phase='splash';this.elapsed=0;this.strokes++
         return end
       }
       if(end==='penalty'||end==='ob')this.strokes++
       else this.pos=this.ball.p.clone()
       this.ball=undefined
       this.prepare()
       return end
     }
   }
 }
}
