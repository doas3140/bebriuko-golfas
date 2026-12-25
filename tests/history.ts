import assert from 'node:assert/strict'
const kept=new Map<string,string>()
Object.assign(globalThis,{localStorage:{getItem:(k:string)=>kept.get(k)??null,setItem:(k:string,v:string)=>{kept.set(k,v)}}})
const {parse,record,door,reveal,save,birds,waiting,newRound}=await import('../src/game/history')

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
console.log('history ok')
