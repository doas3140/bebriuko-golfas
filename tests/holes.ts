import assert from 'node:assert/strict'
import {active,activate,cards,distance,relief,visit,type Point,type Tee} from '../src/course/active'
import {elevation} from '../src/course/map'
import vilkes from '../src/course/data/vilkes.json'
import europos from '../src/course/data/europos.json'
import vgolf from '../src/course/data/vgolf.json'
import klaipeda from '../src/course/data/klaipeda.json'
import {Ball,onGround,putter,stepTime} from '../src/physics/ball'
import {Round} from '../src/game/round'
import {afterRest,afterWater,dry} from '../src/game/chance'
import points0 from './relief/vilkes.json'
import points1 from './relief/europos.json'
import points2 from './relief/vgolf.json'
import points3 from './relief/klaipeda.json'

// CLUB=vgolf HOLES=1,2,3 runs a part, so that parts can run side by side.
const all={vilkes:[vilkes,points0],europos:[europos,points1],vgolf:[vgolf,points2],klaipeda:[klaipeda,points3]} as const
const problems:string[]=[]
for(const club of (process.env.CLUB?.split(',')??Object.keys(all)) as (keyof typeof all)[]){
const [data,points]=all[club]
visit(data as never)
console.log('==',club)
const list=process.env.HOLES?.split(',').map(Number)??cards.map(c=>c.n)
const check=(ok:unknown,text:string)=>{if(!ok)problems.push(club+' '+text)}

// The game relief against single laser returns, not the grid made of them.
if(list.includes(1))for(const [k,name,limit] of [['g','greens',.05],['f','fairways',.07],['r','rough and woods',.2]] as const){
 const errors=points[k].map(([x,z,y])=>elevation(x,z)-y)
 const rms=Math.sqrt(errors.reduce((s,e)=>s+e*e,0)/errors.length),bias=errors.reduce((a,b)=>a+b,0)/errors.length
 console.log('relief',name,errors.length,'rms',rms.toFixed(3),'bias',bias.toFixed(3))
 check(rms<limit&&Math.abs(bias)<.03,'relief '+name)
}
for(const n of list){
 activate(n)
 const t0=performance.now(),{hole,surface,height,terrain}=active
 const say=(ok:unknown,text:string)=>check(ok,n+': '+text)
 say(height(0,0)===0&&surface(0,0)==='greenas','pin')
 for(const p of [...active.route,...Object.values(hole.tees)])say(!active.out(p.x,p.z),'out of bounds on the line of play at '+Math.round(p.z))
 for(let i=0;i<16;i++)say(hole.green.contains(2*Math.sin(i),2*Math.cos(i)),'pin near the edge')
 for(const [key,t] of Object.entries(hole.tees)){
   say(surface(t.x,t.z)==='ferveis',key+' tee on '+surface(t.x,t.z))
   const slope=Math.hypot(height(t.x+1,t.z)-height(t.x-1,t.z),height(t.x,t.z+1)-height(t.x,t.z-1))/2
   say(slope<.05,key+' tee slope '+slope.toFixed(3))
   say(!active.near(t.x,t.z).some(q=>Math.hypot(q.x-t.x,q.z-t.z)<2.5),key+' tee under a tree')
 }
 for(const {m,x,z} of hole.water)say(active.water(x,z).shore<1,'water label '+m)
 // Sand lies below its rim, and the fine patch joins the metre grid.
 const dips=hole.bunkers.map(b=>{
   let low=Infinity,rim=0,count=0
   for(let z=b.top+.1;z<b.bottom;z+=.25)for(let x=b.left+.1;x<b.right;x+=.25){
     const d=b.sample(x,z,b.profile,2)
     if(d>0)low=Math.min(low,height(x,z))
     else if(d>-.7&&d<-.3){rim+=height(x,z);count++}
   }
   for(let x=b.left+.5;x<b.right;x++)for(const z of [b.top,b.bottom-1e-6])say(Math.abs(b.sample(x,z)-active.terrain(x,z))<.02,'bunker seam')
   return rim/count-low
 })
 say(dips.every(d=>d>.15&&d<2),'bunker depth '+dips.map(d=>d.toFixed(2)))
 // Drops after a ball in the water, from every place it can cross the shore.
 let drops=0,far=0
 const from=hole.tees.white
 for(const line of [...active.streams.map(s=>s as Point[]),...active.ponds.map(p=>p.ring)])for(let i=0;i<line.length;i+=6){
   const p=line[i]
   if(!active.within(p,-20)||!active.wet(p.x,p.z)||distance(p)>distance(from)-15)continue
   const q=relief(p,from);drops++
   far=Math.max(far,distance(p,q))
   if(process.env.WHERE&&distance(p,q)>60)console.log('far drop',distance(p,q),[active.east(p.x,p.z),active.south(p.x,p.z)],[active.east(q.x,q.z),active.south(q.x,q.z)])
   say(distance(q)>=distance(p)-1e-6&&!active.wet(q.x,q.z),'drop')
 }
 say(far<65,'drop '+far.toFixed(0)+' m from the water')
 // A straight player finishes from every tee.
 const scores:string[]=[]
 for(const tee of ['white','yellow','red'] as Tee[]){
   const game=new Round(tee),seen:string[]=[]
   let left=Infinity,push=1
   Object.assign(game.wind,{x:0,z:0})
   game.prepare()
   while(game.phase!=='finished'&&game.strokes<20){
     if(game.phase==='aim'){
       seen.push(game.terrain[0]+Math.round(game.remaining)+'/'+game.club)
       const putts=game.club===putter
       // Harder when the last ball rolled back down a bank.
       push=game.remaining>.8*left&&game.remaining<30?push*1.25:1;left=game.remaining
       game.shoot(putts?game.pace/game.reach:Math.min(1,Math.max(.05,push*game.remaining/game.reach)),0)
     }
     const event=game.update(.05)
     if(event==='water'||event==='penalty'||event==='ob')seen.push(event.toUpperCase())
   }
   say(game.phase==='finished'&&game.strokes<=hole.par+4,tee+' '+game.strokes+' strokes: '+seen.join(' '))
   scores.push(game.strokes+(seen.some(s=>/[A-Z]{2}/.test(s))?'*':''))
 }
 // Out of every bunker with the 9 iron or the sand wedge, the clubs allowed there.
 let sand=0,stuck=0
 for(const b of hole.bunkers)for(let i=0;i<8;i++){
   const x=b.left+active.random()*(b.right-b.left),z=b.top+active.random()*(b.bottom-b.top)
   if(surface(x,z)!=='bunkeris'||active.wooded(x,z)||active.out(x,z))continue
   const game=new Round('yellow')
   Object.assign(game.wind,{x:0,z:0});game.strokes=1;game.pos=onGround({x,z});game.prepare()
   say([3,4].includes(game.club)&&[0,1,2,putter].every(c=>game.locked(c))&&!game.locked(3)&&!game.locked(4),'club in the sand')
   sand++
   for(let k=0;k<3&&game.phase!=='finished'&&game.terrain==='bunkeris';k++){
     game.shoot(Math.min(1,Math.max(.35,game.remaining/game.reach)),0)
     for(let t=0;t<900;t++){const e=game.update(.05);if(e==='rest'||e==='relief'||e==='ob'||e==='penalty'||e==='finished')break}
   }
   // Landing in the next bunker is bad luck, staying in this one is a fault.
   if(game.phase!=='finished'&&b.contains(game.pos.x,game.pos.z))stuck++
 }
 say(!stuck,stuck+' of '+sand+' not out of the sand in three')
 const drive=new Round('yellow');say(!drive.locked(0),'driver on the tee')
 drive.strokes=1;drive.prepare();say(drive.locked(0)&&drive.club!==0,'driver after the first stroke')
 // Balls dropped anywhere come to rest or meet a hazard; none sink.
 let moving=0
 for(let i=0;i<120;i++){
   const x=active.view.left+active.random()*active.view.width,z=active.view.top+active.random()*active.view.depth
   const p=onGround({x,z});p.y+=6
   const b=new Ball(p,3,0,.02,0);b.p.copy(p);b.rolling=false
   let end
   for(let k=0;k<9600&&!end;k++)end=b.step(stepTime,{x:0,z:0})
   if(!end||!Number.isFinite(b.p.y)||end==='rest'&&b.p.y<height(b.p.x,b.p.z)-.05){moving++;if(process.env.WHERE)console.log('ball',end,b.p.toArray(),b.v.toArray(),surface(b.p.x,b.p.z),active.water(b.p.x,b.p.z),[active.east(b.p.x,b.p.z),active.south(b.p.x,b.p.z)])}
 }
 say(!moving,moving+' balls never settle')
 // Whatever the animals do, the ball ends on open turf of the course.
 let lost=0
 for(let i=0;i<150;i++){
   const x=active.view.left+active.random()*active.view.width,z=active.view.top+active.random()*active.view.depth
   if(active.out(x,z))continue
   const h=active.wet(x,z)?afterWater({x,z},hole.tees.yellow,{x,z},()=>0):afterRest(onGround({x,z}),active.random)
   if(h&&(h.kind==='rescue'?active.wet(h.to.x,h.to.z)||active.out(h.to.x,h.to.z):!dry(h.to.x,h.to.z)))lost++
 }
 say(!lost,lost+' balls left by an animal in a bad place')
 console.log(n,'par',hole.par,'strokes',scores.join(' '),'· card/real',(['white','yellow','red'] as Tee[]).map(k=>hole[k]+'/'+Math.round(distance(hole.tees[k]))).join(' '),
   '· bunkers',dips.length,dips.map(d=>d.toFixed(1)).join(' '),'· drops',drops,far.toFixed(0)+' m · trees',active.trees.length,'· sand',stuck+'/'+sand,'· highest',Math.round(Math.max(...hole.bunkers.length?[terrain(from.x,from.z)]:[0])*10)/10,((performance.now()-t0)/1000).toFixed(1)+'s')
}
}
if(problems.length){console.log('\nPROBLEMS\n'+problems.join('\n'));process.exitCode=1}
