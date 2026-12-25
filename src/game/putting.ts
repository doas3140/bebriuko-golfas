import {distance,height,surface,type Point} from '../course/active'
import {Ball,clubs,greenDrag,rollDrag,onGround,putter,stepTime} from '../physics/ball'

export function putt(start:Point,aim:number,metres:number,error=0){
 return new Ball(start,putter,aim,Math.sqrt(metres*(1-.12*Math.abs(error))/clubs[putter].carry),error)
}

// From off the green: the green roll with the same starting speed as a
// ball needs to cover these metres over the slower grass on the way.
export function bump(start:Point,aim:number,metres:number){
 let sum=0
 for(let d=.125;d<metres;d+=.25){
   const s=surface(start.x+d*Math.sin(aim),start.z-d*Math.cos(aim))
   sum+=rollDrag(s)*Math.min(.25,metres-d+.125)
 }
 // A firm putt is about 8 m/s. Long grass takes the rest.
 return Math.min(32/greenDrag,sum/greenDrag)
}

const calm={x:0,z:0}
export function predict(start:Point,aim:number,metres:number,error=0,openCup=true){
 const ball=putt(start,aim,metres,error),path=[ball.p.clone()]
 ball.openCup=openCup
 let nearest=ball.p.clone()
 for(let i=0;i<4800;i++){
   const end=ball.step(stepTime,calm)
   if(distance(ball.p)<distance(nearest))nearest.copy(ball.p)
   if(end){
     path.push(end==='cup'?onGround({x:0,z:0}):ball.p.clone())
     break
   }
   if(distance(ball.p,path[path.length-1])>.065)path.push(ball.p.clone())
 }
 return {path,nearest}
}

export function readGreen(start:Point){
 const d=distance(start)
 // Flat-equivalent roll, allowing for potential energy and a little
 // run past the pin. Correct the bearing by the simulated cross-track miss.
 let pace=d+.38-height(start.x,start.z)*9.81*5/7/greenDrag
 let aim=Math.atan2(-start.x,start.z)
 for(let i=0;i<5;i++){
   const {nearest,path}=predict(start,aim,pace,0,false)
   const stop=path[path.length-1]
   const correction=.38-(stop.x*Math.sin(aim)-stop.z*Math.cos(aim))
   pace=Math.max(.1,pace+correction)
   const miss=nearest.x*Math.cos(aim)+nearest.z*Math.sin(aim)
   if(Math.abs(miss)<.005&&Math.abs(correction)<.01)break
   aim-=miss/Math.max(.2,d)
 }
 return {aim,pace}
}
