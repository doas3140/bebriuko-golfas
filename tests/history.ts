import assert from 'node:assert/strict'
const kept=new Map<string,string>()
Object.assign(globalThis,{localStorage:{getItem:(k:string)=>kept.get(k)??null,setItem:(k:string,v:string)=>{kept.set(k,v)}}})
const {parse,record,door,reveal,save,birds,waiting,newRound,leave,drive,merge}=await import('../src/game/history')

// Nothing, rubbish and half-damaged saves: keep everything that can be read.
for(const text of [null,'','{','null','[]','7','{"plays":5,"settings":null,"round":[],"opened":"x"}'])assert.equal(parse(text).plays.length,0)
const good={club:'vgolf',hole:3,tee:'red',par:3,strokes:2,at:5}
const half=parse(JSON.stringify({settings:{club:'nera',hole:99,tee:'red'},plays:[good,null,{...good,strokes:'x'},{...good,hole:19}],opened:{'vgolf/3':1,'x/3':1}}))
assert.deepEqual(half.plays,[good]);assert.equal(half.settings.club,'vilkes');assert.equal(half.settings.tee,'red')
assert.deepEqual(half.opened,{'vgolf/3':1})

const play=(strokes:number,hole=5,par=4)=>record({club:'europos',hole,tee:'yellow',par,strokes,at:strokes})
play(4);assert.equal(door('europos',5).under,0);assert.equal(waiting(),0)
play(3);assert.equal(waiting(),1);assert.equal(birds(),0)
reveal('europos',5);assert.equal(waiting(),0);assert.equal(birds(),1)
play(6);assert.equal(door('europos',5).best,3)
play(2);assert.equal(waiting(),1) // an eagle opens it again, for the gold
reveal('europos',5);assert.equal(birds(),1);assert.equal(door('europos',5).shown,2)
newRound('vgolf');assert.equal(save.plays.length,4)
// The same after the page is opened again.
assert.deepEqual(parse(kept.get('bebriuko-golfas')!),save)

// Saves made by the first published version must always be read back whole.
const {clubs}=await import('../src/course/clubs')
assert.deepEqual([...kept.keys()],['bebriuko-golfas'])
for(const id of ['vilkes','europos','vgolf','klaipeda'])assert(clubs.some(c=>c.id===id),'club id '+id+' is gone')
const first={version:1,settings:{club:'klaipeda',hole:7,tee:'white',mode:'tap',audio:false,music:false,gifts:false},
 plays:['vilkes','europos','vgolf','klaipeda'].map((club,i)=>({club,hole:i+1,tee:'yellow',par:4,strokes:3+i,at:1798214447542+i})),
 round:{club:'klaipeda',scores:{4:6}},opened:{'vilkes/1':1,'klaipeda/18':2}}
assert.deepEqual(parse(JSON.stringify(first)),first)

// An unfinished hole, the hole of the day and the longest drive.
const left={club:'europos' as const,hole:2,tee:'red' as const,strokes:2,x:3,z:-80.5,speed:2,bearing:1}
const again=()=>parse(kept.get('bebriuko-golfas')!)
leave(left);assert.deepEqual(again().current,left)
assert.equal(parse(JSON.stringify({current:{...left,x:null}})).current,undefined)
const scores={...save.round.scores}
record({club:'vilkes',hole:1,tee:'red',par:4,strokes:5,at:90},'2026-12-25')
record({club:'vilkes',hole:1,tee:'red',par:4,strokes:3,at:91},'2026-12-25')
assert.equal(again().daily!['2026-12-25'],5);assert.equal(again().current,undefined)
assert.deepEqual(save.round.scores,scores)
const far={m:214,club:'vgolf' as const,hole:4,at:7}
assert(drive(far)&&!drive({...far,m:213}));assert.deepEqual(again().longest,far)
// Joining the history of the http address: all of both, nothing twice.
const mine=save.plays.length
merge(parse(JSON.stringify(first)));merge(parse(JSON.stringify(first)))
assert.equal(again().plays.length,mine+4);assert.equal(save.opened['klaipeda/18'],2)
assert.equal(save.daily!['2026-12-25'],5);assert.deepEqual(save.longest,far)
const {daily,streak}=await import('../src/game/daily')
const days=Array.from({length:72},(_,i)=>daily(new Date(Date.UTC(2026,11,25+i)).toISOString().slice(0,10)))
assert.equal(new Set(days.map(d=>d.club+d.hole)).size,72);assert.deepEqual(daily('2026-12-25'),days[0])
save.daily={'2026-12-23':4,'2026-12-24':4,'2026-12-25':4}
assert.equal(streak('2026-12-25'),3);assert.equal(streak('2026-12-26'),3);assert.equal(streak('2026-12-27'),0)
console.log('history ok')
