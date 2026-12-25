import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {greenStep,launch,stepTime as dt,onGround,putter} from '../src/physics/ball'
import {Cup,cupRadius as R,g} from '../src/physics/cup'
import {predict,putt,readGreen} from '../src/game/putting'
import {Round} from '../src/game/round'
import {activate,cards,distance,surface,visit} from '../src/course/active'
import vilkes from '../src/course/data/vilkes.json'

visit(vilkes as never)
activate(1)
function plane(grade:number,initial={speed:1.83,skid:0}){
 const n=new Vector3(-grade,1,0).normalize()
 const v=new Vector3(1,grade,0).setLength(initial.speed)
 let d=0,skid=initial.skid
 for(let i=0;i<5000&&v.length();i++){
   const before=v.length()
   greenStep(v,n,dt,skid)
   if(!grade)assert(v.length()<=before)
   d+=(before+v.length())*dt/2
   skid=Math.max(0,skid-dt)
 }
 assert.equal(v.length(),0)
 return d
}
for(const slope of [-.02,0,.02]){
 const feet=plane(slope)/.3048
 console.log('stimp',slope,feet.toFixed(2))
 assert(Math.abs(feet-9.5/(1+slope*9.81*5/7/(1.83**2/(2*9.5*.3048))))<.01)
}
for(const m of [.15,.5,1,2,4,8,12,20])assert(Math.abs(plane(0,launch(m))-m)<.001)

const calm={x:0,z:0}
function finish(b:ReturnType<typeof putt>){
 for(let i=0;i<5000;i++){
   const end=b.step(dt,calm)
   if(end)return end
 }
 throw Error('did not settle')
}
const errors=[[0,0],...[-10,10,20,30,40].map(e=>[e,0]),...[.5,1,2,3].flatMap(a=>[[0,-a],[0,a]])]
console.log('distance',errors.map(([p,a])=>p?p+'%':a+'°').join(' '))
// The surveyed greens fall up to 5 % around the pins, so every hole gets its
// own reading. Spots off the green are left out.
let total=0,good=0
const totals=errors.map(()=>0)
let spots=0
for(const {n} of cards){
 activate(n)
 const row:string[]=[]
 for(const d of [.5,1,2,3,5,8]){
   let holed=0,count=0
   for(let i=0;i<12;i++){
     const a=i*Math.PI/6,start={x:d*Math.sin(a),z:d*Math.cos(a)}
     if(surface(start.x,start.z)!=='greenas')continue
     count++
     const {aim,pace}=readGreen(start)
     errors.forEach(([p,e],j)=>{
       if(j&&d!==3)return
       const end=finish(putt(start,aim+e*Math.PI/180,pace*(1+p/100)))==='cup'
       if(!j&&end)holed++
       if(d===3&&end)totals[j]++
     })
     if(d===3)spots++
   }
   row.push(holed+'/'+count)
   total+=count;good+=holed
 }
 console.log(n,'holed from .5 1 2 3 5 8 m:',row.join(' '))
}
console.log('3 m with errors',spots,totals.join(' '))
console.log('read putts holed',good,'of',total)
assert(good>=.97*total)
activate(1)
for(const x of [R,R+.04])assert.equal(finish(putt({x,z:0},0,0)),'cup')
for(const error of [-.22,0,.22]){
 const start={x:0,z:8},b=putt(start,0,6,error)
 const preview=predict(start,0,6,error).path.at(-1)!
 for(let i=0;i<5000;i++)if(b.step(dt,{x:10,z:-10}))break
 assert.deepEqual(b.p,preview)
}
console.log('m/s | offset 0 to 100% in 10% steps. D drop, R rebound in, A around in, L lip-out, S skip')
for(const speed of [.6,.9,1.2,1.5,1.9,2.1,3]){
 const row=[]
 for(let i=0;i<=10;i++){
   const c=new Cup(),x=R*(i/10),p=new Vector3(x,0,Math.sqrt(R*R-x*x)),v=new Vector3(0,0,-speed)
   for(let j=0;j<800;j++){
     const energy=v.lengthSq()+2*g*c.y
     const end=c.advance(p,v,dt)
     assert(v.lengthSq()+2*g*c.y<=energy+1e-9)
     if(end||c.exit){
       row.push(end?c.arc>2?'A':c.contact?'R':'D':Math.atan2(Math.abs(v.x),-v.z)>.45?'L':'S')
       if(i===0)assert.equal(!!end,speed<=1.9)
       break
     }
   }
 }
 assert.equal(row.length,11)
 console.log(speed,row.join(' '))
}
for(const factor of [1,1.59]){
 const shots=[30,60,144].map(fps=>{
   const round=new Round('yellow')
   round.pos=onGround({x:0,z:8});round.prepare()
   round.shoot(factor*round.pace/round.reach,0)
   for(let i=0;i<30*fps;i++){
     round.update(1/fps)
     if(round.phase==='finished'||round.phase==='aim')return [round.phase,...(round.ball?.p??round.pos).toArray()]
   }
   throw Error('round stuck')
 })
 assert.equal(shots[0][0],factor===1?'finished':'aim')
 assert.deepEqual(shots[0],shots[1]);assert.deepEqual(shots[0],shots[2])
}

// Both clips sample contact before any flight or roll, then advance
// the ball while the golfer completes the stroke.
for(const [club,frame] of [[0,22],[putter,17]]){
 const round=new Round('yellow')
 round.club=club
 round.shoot(1,0)
 const start=round.ball!.p.clone()
 assert.equal(round.update((frame-.25)/30),undefined)
 assert.equal(round.phase,'swing')
 assert.equal(round.update(.02),'hit')
 assert.equal(round.shotTime,frame/30)
 assert.deepEqual(round.ball!.p,start)
 round.update(.1)
 assert(round.showingStroke)
 assert(round.ball!.p.distanceTo(start)>0)
 round.update(1)
 assert(!round.showingStroke)
}
