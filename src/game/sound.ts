let context:AudioContext|undefined,noise:AudioBuffer|undefined
let nextLand=0
export function unlock(){
 if(!window.AudioContext)return
 context??=new AudioContext()
 if(context.state==='suspended')void context.resume()
 return context
}

// Keep the noise independent of the game's random sequence.
function white(ctx:AudioContext){
 if(noise)return noise
 noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
 const samples=noise.getChannelData(0)
 let seed=12345
 for(let i=0;i<samples.length;i++){
   seed=Math.imul(seed,1664525)+1013904223|0
   samples[i]=seed/2147483648
 }
 return noise
}

function effects(level=1){
 const ctx=context
 if(!ctx||!document.querySelector<HTMLInputElement>('#audio')?.checked||!(level>0))return
 const now=ctx.currentTime
 const envelope=(t:number,duration:number,volume:number,attack:number)=>{
   const gain=ctx.createGain()
   gain.gain.setValueAtTime(0,t)
   gain.gain.linearRampToValueAtTime(volume*level,t+attack)
   gain.gain.exponentialRampToValueAtTime(volume*level*.001,t+duration-.002)
   gain.gain.linearRampToValueAtTime(0,t+duration)
   gain.connect(ctx.destination)
   return gain
 }
 const ping=(freq:number,duration:number,volume:number,delay=0,end=freq)=>{
   const osc=ctx.createOscillator(),t=now+delay
   osc.frequency.setValueAtTime(freq,t)
   if(end!==freq)osc.frequency.exponentialRampToValueAtTime(end,t+duration*.55)
   osc.connect(envelope(t,duration,volume,.001))
   osc.start(t)
   osc.stop(t+duration)
 }
 const hiss=(freq:number,duration:number,volume:number,delay=0,attack=.002)=>{
   const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),t=now+delay
   source.buffer=white(ctx)
   filter.type='bandpass'
   filter.frequency.value=freq
   filter.Q.value=.8
   source.connect(filter).connect(envelope(t,duration,volume,attack))
   source.start(t,t%.5)
   source.stop(t+duration)
 }
 return {ctx,ping,hiss}
}

export function strike(club:number,power:number){
 const fx=effects(Math.sqrt(Math.min(1,power)))
 if(!fx)return
 const {ping,hiss}=fx
 if(club===0){
   ping(205,.16,.2,0,105)
   ping(612,.085,.075)
   ping(2260,.06,.045)
   hiss(3200,.045,.15)
 }else if(club===5){
   ping(480,.065,.09,0,385)
   ping(1240,.032,.035)
   hiss(1600,.025,.035)
 }else if(club===4){
   ping(830,.055,.085)
   ping(190,.095,.075,.008,95)
   hiss(3100,.31,.2,.004,.014)
   hiss(1200,.19,.12,.028,.018)
 }else{
   ping(1450+club*175,.065,.11)
   ping(3450+club*210,.038,.055)
   hiss(4100,.036,.13)
   ping(178,.12,.16,.012,80)
   hiss(850,.105,.14,.012)
 }
}

export function land({on,speed}:{on:string,speed:number}){
 if(!context||context.currentTime<nextLand||speed<=0)return
 const fx=effects(speed/(speed+6))
 if(!fx)return
 const {ping,hiss,ctx}=fx
 switch(on){
   case 'greenas':
   case 'ferveis':
     ping(155,.125,.19,0,76)
     hiss(on==='greenas'?1150:800,.085,.14)
     break
   case 'rafas':
   case 'viržiai':
   case 'miškas':
     ping(115,.105,.12,0,60)
     hiss(490,.14,.14,0,.006)
     break
   case 'kelias':
     ping(415,.072,.16,0,310)
     ping(1670,.039,.08)
     hiss(2850,.05,.17)
     break
   case 'tiltas':
     ping(285,.17,.18)
     ping(743,.1,.095)
     hiss(1750,.05,.12)
     break
   case 'bunkeris':
     ping(120,.095,.1,0,60)
     hiss(960,.17,.22,0,.007)
     hiss(3650,.24,.14,.008,.015)
     break
   case 'medis':
     ping(213,.135,.2)
     ping(574,.08,.105)
     hiss(1480,.06,.12)
     for(const t of [.038,.105,.19])hiss(3700,.145,.09,t,.018)
     break
   case 'siena':
     ping(340,.08,.17)
     ping(970,.06,.1)
     hiss(2200,.075,.18)
     break
   case 'kotas':
     ping(1190,.62,.18)
     ping(3170,.39,.09)
     ping(5280,.19,.04)
     break
   default:return
 }
 nextLand=ctx.currentTime+.04
}

export function sound(event:'hit'|'cup'|'bells'|'bird'|'open'|'fanfare'|'splash'|'honk'|'caw'|'growl'){
 if(event==='hit')return strike(0,1)
 const fx=effects()
 if(!fx)return
 const {ctx,ping,hiss}=fx
 if(event==='splash'){
   ping(285,.16,.21,0,72)
   hiss(720,.23,.22,0,.006)
   hiss(3500,.34,.15,.016,.024)
   // Rising bubble tones and scattered droplets.
   ping(165,.15,.13,.055,480)
   for(const [t,f] of [[.095,630],[.139,1120],[.21,820],[.285,1430]]){
     ping(f,.07,.058,t,f*1.65)
     hiss(4200,.042,.065,t)
   }
 }
 if(event==='honk')for(const t of [0,.24,.62]){ping(410,.17,.15,t,300);ping(820,.14,.07,t,610);ping(1240,.1,.04,t,900)}
 if(event==='caw')for(let i=0;i<7;i++){ping(1650,.05,.07,i*.085,1050);hiss(2600,.045,.1,i*.085,.004)}
 if(event==='growl'){for(let i=0;i<9;i++)ping(78+i%2*14,.09,.2,i*.062,52);hiss(210,.6,.16,0,.08)}
 if(event==='cup')for(const t of [0,.072,.126]){
   ping(475,.105,.15,t)
   ping(821,.083,.08,t)
 }
 // Chirps, timed to the robin leaving the cup, looking around and flying off.
 if(event==='bird')for(const [at,from,to] of [[.32,2300,4100],[1.18,3300,4300],[1.36,3500,4600],[1.54,3300,4300],[1.86,2900,4700],[2,3100,4900]]){
   const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+at
   osc.frequency.setValueAtTime(from,t)
   osc.frequency.exponentialRampToValueAtTime(to,t+.06)
   osc.frequency.exponentialRampToValueAtTime(from,t+.12)
   gain.gain.setValueAtTime(.0001,t)
   gain.gain.exponentialRampToValueAtTime(.09,t+.02)
   gain.gain.exponentialRampToValueAtTime(.0001,t+.13)
   osc.connect(gain)
   gain.connect(ctx.destination)
   osc.start(t)
   osc.stop(t+.14)
 }
 // Three knocks on the door, a creak and then a small carol of bells.
 if(event==='open')for(const t of [0,.28,.56]){
   ping(150,.11,.35,t)
   ping(310,.05,.16,t)
 }
 if(event==='fanfare')[523,659,784,1047,988,1047,1319].forEach((f,i)=>{
   for(const [k,v] of [[1,.13],[2.76,.035],[5.4,.012]])ping(f*k,.55,v,i*.13)
 })
 if(event==='bells')for(let i=0;i<9;i++)for(const f of [2870,3913,5528])ping(f+Math.random()*180,.16,.017,Math.random()*.32)
}
