// Short percussive effects only. Bells use inharmonic metallic partials.
let context:AudioContext|undefined
export function unlock(){
 if(!window.AudioContext)return
 context??=new AudioContext()
 if(context.state==='suspended')void context.resume()
 return context
}
export function sound(event:'hit'|'cup'|'bells'|'bird'|'open'|'fanfare'){
 const ctx=context
 if(!ctx||!document.querySelector<HTMLInputElement>('#audio')!.checked)return
 function ping(freq:number,duration:number,volume:number,delay=0){
   if(!ctx)return
   const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+delay
   osc.frequency.value=freq
   gain.gain.setValueAtTime(volume,t);gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
   osc.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+duration)
 }
 if(event==='hit'){ping(186,.09,.35);ping(1450,.046,.16);ping(3270,.037,.06)}
 if(event==='cup')for(const t of [0,.072,.126]){ping(475,.105,.15,t);ping(821,.083,.08,t)}
 // Chirps, timed to the robin leaving the cup, looking around and flying off.
 if(event==='bird')for(const [at,from,to] of [[.32,2300,4100],[1.18,3300,4300],[1.36,3500,4600],[1.54,3300,4300],[1.86,2900,4700],[2,3100,4900]]){
   const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+at
   osc.frequency.setValueAtTime(from,t);osc.frequency.exponentialRampToValueAtTime(to,t+.06);osc.frequency.exponentialRampToValueAtTime(from,t+.12)
   gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.09,t+.02);gain.gain.exponentialRampToValueAtTime(.0001,t+.13)
   osc.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+.14)
 }
 // Three knocks on the door, a creak and then a small carol of bells.
 if(event==='open')for(const t of [0,.28,.56]){ping(150,.11,.4,t);ping(310,.05,.16,t)}
 if(event==='fanfare')[523,659,784,1047,988,1047,1319].forEach((f,i)=>{for(const [k,v] of [[1,.13],[2.76,.035],[5.4,.012]])ping(f*k,.55,v,i*.13)})
 if(event==='bells')for(let i=0;i<9;i++)for(const f of [2870,3913,5528])ping(f+Math.random()*180,.16,.017,Math.random()*.32)
}
