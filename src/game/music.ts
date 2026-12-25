// Quiet music-box arrangement of "Jingle Bells" (J. Pierpont, 1857, public
// domain), synthesised so the game needs no audio files.
// [semitones above C5, length in beats]
const chorus:[number,number][]=[
 [4,1],[4,1],[4,2],[4,1],[4,1],[4,2],[4,1],[7,1],[0,1.5],[2,.5],[4,4],
 [5,1],[5,1],[5,1.5],[5,.5],[5,1],[4,1],[4,1],[4,.5],[4,.5],[4,1],[2,1],[2,1],[4,1],[2,2],[7,2],
 [4,1],[4,1],[4,2],[4,1],[4,1],[4,2],[4,1],[7,1],[0,1.5],[2,.5],[4,4],
 [5,1],[5,1],[5,1.5],[5,.5],[5,1],[4,1],[4,1],[4,.5],[4,.5],[7,1],[7,1],[5,1],[2,1],[0,4]
]
// Chord root for every bar of four beats, semitones relative to C3.
const bass=[0,0,0,0,5,0,2,7,0,0,0,0,5,0,7,0]
const beat=.36,rest=8
let context:AudioContext|undefined,out:GainNode|undefined
let next=0

const enabled=()=>['audio','music'].every(id=>
 document.querySelector<HTMLInputElement>('#'+id)!.checked)
function note(freq:number,at:number,duration:number,volume:number){
 for(const [ratio,level] of [[1,1],[3,.18]]){
   const osc=context!.createOscillator(),gain=context!.createGain()
   osc.type='sine';osc.frequency.value=freq*ratio
   gain.gain.setValueAtTime(.0001,at)
   gain.gain.linearRampToValueAtTime(volume*level,at+.008)
   gain.gain.exponentialRampToValueAtTime(.0001,at+duration)
   osc.connect(gain);gain.connect(out!)
   osc.start(at);osc.stop(at+duration)
 }
}
function verse(){
 let t=next
 for(const [pitch,length] of chorus){
   note(523.25*2**(pitch/12),t,Math.min(1.6,length*beat+.5),.16)
   t+=length*beat
 }
 bass.forEach((root,bar)=>{
   for(const [step,offset] of [[0,0],[2,7]])note(130.81*2**((root+offset)/12),next+(bar*4+step)*beat,.8,.11)
 })
 next=t+rest
}
function mix(){
 if(!context||!out)return
 out.gain.setTargetAtTime(enabled()&&!document.hidden?.3:0,context.currentTime,.15)
}
export function music(ctx?:AudioContext){
 if(!ctx||context)return
 context=ctx
 out=ctx.createGain();out.gain.value=0;out.connect(ctx.destination)
 next=ctx.currentTime+2.4
 // Queue one verse at a time, shortly before it is due.
 setInterval(()=>{
   if(next<ctx.currentTime)next=ctx.currentTime+.2
   if(next-ctx.currentTime<3)verse()
 },1000)
 for(const id of ['audio','music'])document.getElementById(id)!.addEventListener('change',mix)
 document.addEventListener('visibilitychange',mix)
 mix()
}
