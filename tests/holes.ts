import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {activate,courses,hole,height,surface,active,distance,stream,relief,type Point} from '../src/course/active'
import card from '../src/course/scorecard.json'
import {Round} from '../src/game/round'
import {Ball,putter,clubs,stepTime,onGround} from '../src/physics/ball'

const calm={x:0,z:0}
const reference=readFileSync('reference/reljefas-11-12.md','utf8')
function position(m:number){
 const rows=active.lineOfPlay
 const i=rows.findIndex((p,i)=>i>0&&p.metres>=m)
 const a=rows[i-1],b=rows[i],t=(m-a.metres)/(b.metres-a.metres)
 return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}
}
function profile(){
 const samples=[...reference.split('\n'+hole.n+' duobutė')[1].split('\n\n')[0].matchAll(/([\d.]+):(\d+\.\d+)/g)]
 assert(samples.length>=10)
 const datum=hole.n===11?120.5:113.3
 const ys=samples.map(([,f])=>{
   const {x,z}=position((1-Number(f))*hole.white)
   return datum+height(x,z)
 })
 const rms=Math.sqrt(ys.reduce((s,y,i)=>s+(y-Number(samples[i][2]))**2,0)/ys.length)
 console.log(hole.n,'RMS',rms,ys.map(y=>y.toFixed(2)))
 assert(rms<.7)
 const low=hole.n===11?9:8
 for(let i=1;i<ys.length;i++)assert((ys[i]-ys[i-1])*(i<=low?-1:1)>-.3)
 assert(Math.abs(ys[0]-ys[low]-(hole.n===11?8.1:4.1))<.5)
}
function play(tee:'white'|'red'|'yellow'){
 const g=new Round(tee)
 g.wind=calm
 for(let shot=0;shot<15&&g.phase!=='finished';shot++){
   g.prepare()
   const power=g.club===putter?g.pace/g.reach:Math.min(1,g.remaining/g.reach)
   g.shoot(power,0)
   for(let i=0;i<600&&g.phase!=='finished'&&g.phase!=='aim';i++)g.update(.05)
   assert(g.phase==='aim'||g.phase==='finished')
 }
 assert.equal(g.phase,'finished')
 console.log(hole.n,tee,g.strokes,'strokes')
}
for(const course of courses){
 activate(course)
 const score=card.holes.find(h=>h.n===hole.n)!
 assert.equal(hole.par,score.par)
 assert.equal(hole.si,score.si)
 assert.equal(surface(0,0),'greenas')
 for(const tee of ['white','yellow','red'] as const){
   const t=hole.tees[tee]
   assert.equal(surface(t.x,t.z),'ferveis')
   const route=stream?[hole.pin,t]:active.lineOfPlay.filter(p=>p.z<=t.z)
   assert(distance(route.at(-1)!,t)<.01)
   const d=route.slice(1).reduce((sum,p,i)=>sum+distance(p,route[i]),0)
   assert(Math.abs(d-score[tee])<1)
 }
 for(let z=-80;z<=540;z+=2)for(let x=-220;x<=100;x+=2)assert(Number.isFinite(height(x,z)))
 for(const {center} of hole.bunkers)assert.equal(surface(center.x,center.z),'bunkeris')
 if(hole.n!==10)profile()
 for(const tee of ['white','yellow','red'] as const)play(tee)
}

activate(courses[1])
assert.equal(surface(-42,45),'ferveis')
assert(active.trees.some(t=>t.round))
assert(active.out(0,-35)&&!active.out(0,-18))
const ob=new Round('yellow')
const [a,b]=active.stakes!
ob.pos=onGround({x:(a.x+b.x)/2,z:(a.z+b.z)/2+.15})
assert(!active.out(ob.pos.x,ob.pos.z))
const original=ob.pos.clone()
ob.club=putter;ob.aim=0;ob.shoot(1,0)
ob.update(1)
assert.equal(ob.update(.2),'ob')
assert.equal(ob.strokes,2)
assert(ob.pos.equals(original))

activate(courses[2])
assert(stream)
assert.equal(surface(0,55),'ferveis')
assert.equal(surface(0,23),'vanduo')
assert.equal(surface(23,0),'vanduo')
assert(Math.abs(stream.level+1.5)<.05)
assert(Math.abs(height(0,30)-stream.level-1)<.45)
for(let z=15;z<31;z+=.1)assert(Math.abs(height(0,z+.1)-height(0,z))<.055)
assert.equal(surface(stream.bridge.x,stream.bridge.z),'tiltas')
function safe(p:Point,q=relief(p)){
 assert(distance(q)>=distance(p))
 assert(stream!.signed(q.x,q.z)>6)
 assert(['ferveis','rafas'].includes(surface(q.x,q.z)))
 assert(Math.hypot(height(q.x+.5,q.z)-height(q.x-.5,q.z),height(q.x,q.z+.5)-height(q.x,q.z-.5))<.1)
}
for(const p of stream.points)safe(p)
const fast=new Ball({x:0,z:30},putter,0,1,0)
fast.v.z=-80
assert.equal(fast.step(.18,calm),'water')
assert.equal(fast.v.length(),0)
safe(fast.entry!)
const fly=new Ball({x:0,z:30},0,0,1,0)
fly.p.y=5
assert.equal(fly.step(.3,calm),undefined)
assert(fly.p.z<20&&!fly.entry)
const bridge=new Ball(stream.bridge,4,0,1,0)
bridge.omega.setScalar(0);bridge.p.y+=2;bridge.v.set(0,-10,0)
for(let i=0;i<2400;i++){
 const end=bridge.step(stepTime,calm)
 if(end){assert.equal(end,'rest');break}
}
assert.equal(bridge.v.length(),0)
assert.equal(bridge.p.y,onGround(stream.bridge).y)
const wet=new Round('yellow')
wet.pos=onGround({x:0,z:29})
wet.club=putter;wet.aim=0;wet.shoot(1,0)
wet.ball!.v.z=-12
wet.update(1)
assert.equal(wet.update(.8),'water')
const entry=wet.ball!.entry!
assert.equal(wet.update(1),'relief')
safe(entry,wet.pos)
assert.equal(wet.strokes,2)

// A birdie leaves time for the robin to hop out of the cup.
for(const [before,seconds] of [[hole.par-2,2.45],[hole.par-1,.95]]){
 const g=new Round('yellow')
 g.wind=calm;g.pos=onGround({x:0,z:.5});g.prepare();g.strokes=before
 g.shoot(g.pace/g.reach,0)
 for(let i=0;i<900&&g.phase!=='drop';i++)g.update(1/60)
 assert.equal(g.phase,'drop')
 assert.equal(g.birdie,before===hole.par-2)
 let time=0
 while(g.phase!=='finished'){g.update(1/60);time+=1/60}
 assert(Math.abs(time-seconds)<.05)
}

// A harder 9 iron flies 100 m on level ground and carries the stream from
// the red tee even into the wind.
activate(courses[2])
for(const speed of [-5,0,4]){
 const g=new Round('red'),aim=Math.atan2(-g.pos.x,g.pos.z)
 g.wind={x:Math.sin(aim)*speed,z:-Math.cos(aim)*speed}
 g.club=3;g.aim=aim
 assert.equal(clubs[3].name.includes('9'),true)
 assert(Math.abs(g.total(3)*g.limit-100)<1)
 g.shoot(g.limit,0)
 let end
 for(let i=0;i<9600&&!end;i++)end=g.ball!.step(stepTime,g.wind)
 console.log('9 iron, wind',speed,'carried',distance(g.ball!.p,g.tee).toFixed(0),end,surface(g.ball!.p.x,g.ball!.p.z))
 assert(end==='rest'||end==='cup')
 assert(stream!.signed(g.ball!.p.x,g.ball!.p.z)<0)
}
for(const club of [0,1,2,4,5]){const g=new Round('red');g.club=club;assert.equal(g.limit,1)}
