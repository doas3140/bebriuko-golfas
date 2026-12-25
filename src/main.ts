import {world} from './render/world'
import {predict} from './game/putting'
import {Round} from './game/round'
import {sound,strike,land,unlock} from './game/sound'
import {secure} from './game/secure'
import {daily,streak,type Daily} from './game/daily'
import {afterRest,afterWater,nearer,type Happening} from './game/chance'
import {share} from './ui/share'
import {music} from './game/music'
import {clubs,onGround,putter} from './physics/ball'
import {active,cards,activate,visit,hole,distance,type Tee} from './course/active'
import {map as course} from './course/map'
import {clubs as places,clubOf,read,type ClubId} from './course/clubs'
import {save,kept,remember,record,newRound,leave,drive,door,birds,waiting,type Settings} from './game/history'
import {createCalendar,peek} from './ui/calendar'
import {birdOf} from './ui/birds'
import {results} from './ui/results'
import {overview} from './render/ground'

const $=(id:string)=>document.getElementById(id)!
const select=(id:string)=>$(id) as HTMLSelectElement
const dialog=(id:string)=>$(id) as HTMLDialogElement
const canvas=$('course') as HTMLCanvasElement
let view:Awaited<ReturnType<typeof world>>
let loading=true
// Playing the hole of the day, and the hole of the player's own to go back to.
let today:Daily|undefined,own:{club:ClubId,hole:number}|undefined
let club:ClubId=save.settings.club
const delta=()=>Object.entries(save.round.scores).reduce((sum,[n,v])=>sum+v-cards[Number(n)-1].par,0)
const played=()=>save.round.club===club?Object.keys(save.round.scores).length:0
const signed=(n:number)=>n>0?'+'+n:String(n).replace('-','−')
const picker=select('picker'),clubPicker=select('club')
for(const c of places)clubPicker.add(new Option(c.name,c.id))
clubPicker.value=club
for(let n=1;n<=18;n++)picker.add(new Option(n+' duobutė',String(n)))
picker.value=String(save.settings.hole)
// Settings are kept the moment they change.
for(const id of ['mode','tee'] as const){
 select(id).value=save.settings[id]
 select(id).addEventListener('change',()=>remember({[id]:select(id).value}))
}
for(const id of ['audio','music','gifts'] as const){
 const box=$(id) as HTMLInputElement
 box.checked=save.settings[id]
 box.addEventListener('change',()=>remember({[id]:box.checked} as Partial<Settings>))
}
function teeLabels(){
 const h=cards[picker.selectedIndex]
 for(const o of select('tee').options)o.text=o.text.split(' ·')[0]+' · '+h[o.value as Tee]+' m'
}
function pick(n:number){picker.value=String(n);teeLabels();if(!today)remember({hole:n})}
picker.onchange=()=>{pick(Number(picker.value));menuLines()}
// The unfinished hole, when it is the one picked in the menu.
const unfinished=()=>{
 const c=save.current
 return c&&!c.day&&c.club===club&&c.hole===Number(picker.value)?c:undefined
}
function menuLines(){
 $('birdCount').textContent='Kalendorius '+birds()+'/72'
 $('calendarOpen').classList.toggle('waiting',waiting()>0)
 const n=played(),c=unfinished(),d=daily(),got=save.daily?.[d.day],row=streak()
 $('play').lastChild!.textContent=c?'Tęsti':'Žaisti'
 $('roundLine').hidden=!n&&!c
 $('newRound').textContent=c?'Iš naujo':'Naujas raundas'
 $('roundLine').firstElementChild!.textContent=c?c.hole+' duobutė: '+c.strokes+' sm.':'Raundas: '+n+' duob. · '+signed(delta())
 $('dailyOpen').lastElementChild!.textContent=got?'Dienos: '+got+' sm. ✓'+(row>1?' · '+row+' d.':''):
   save.current?.day===d.day?'Dienos: tęsti':'Dienos duobutė'
 $('dailyOpen').classList.toggle('done',!!got)
}
$('newRound').onclick=()=>{
 if(unfinished())leave()
 else{newRound(club);pick(1)}
 menuLines()
}
// The same hole, tee and wind for everybody today.
$('dailyOpen').onclick=async()=>{
 if(loading)return
 const d=daily()
 own={club,hole:Number(picker.value)};today=d
 if(!await travel(d.club,d.hole)){today=own=undefined;return}
 pick(d.hole);start(false,d.hole)
}
clubPicker.onchange=()=>void travel(clubPicker.value as ClubId)
// Draws the course again after another club or hole is put in place.
async function rebuild(change:()=>void|Promise<void>){
 loading=true
 $('loading').hidden=false
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
 try{
   await change()
   const renderer=view.renderer
   view.dispose()
   view=await world(canvas,renderer)
   view.warm()
 }catch(error){failed(error);return false}
 loading=false
 $('loading').hidden=true
 last=lastFrame=performance.now()
 return true
}
async function travel(to:ClubId,n=1){
 if(loading||to===club)return !loading
 $('loading').textContent=clubOf(to).name+'…'
 let data
 loading=true;$('loading').hidden=false
 try{data=await read(to)}catch(error){
   // Stay at the club that is already here when the network is away.
   console.error(error)
   $('loading').textContent='Nepavyko įkelti aikštės. Patikrink ryšį ir bandyk dar kartą.'
   await new Promise(resolve=>setTimeout(resolve,2600))
   loading=false;$('loading').hidden=true;clubPicker.value=club
   return false
 }
 if(!await rebuild(()=>{visit(data);activate(n)}))return false
 club=to;clubPicker.value=to
 chart.replaceChildren()
 if(!today)remember({club})
 pick(n)
 menu=true;game=new Round(select('tee').value as Tee)
 decorate();menuLines();refresh()
 return true
}
// The gifts already earned and the bird of this hole.
function decorate(){
 view.gifts(save.settings.gifts?birds():0)
 view.plumage(birdOf(club,hole.n).look)
}
$('gifts').addEventListener('change',()=>{decorate();dirty=true})
const surprises=$('surprises') as HTMLInputElement
surprises.checked=save.settings.surprises!==false
surprises.addEventListener('change',()=>remember({surprises:surprises.checked}))
const calendar=createCalendar({
 par:(id,n)=>id===club?cards[n-1].par:save.plays.find(p=>p.club===id&&p.hole===n)?.par,
 sound:name=>sound(name),
 closed(){menuLines();decorate();dirty=true},
 async play(id,n){
   if(!await travel(id,n))return
   pick(n);start()
 }
})
$('calendarOpen').onclick=()=>calendar.open(club)
$('historyOpen').onclick=()=>{results($('historyList'),club);dialog('historyBox').showModal()}
$('historyClose').onclick=()=>dialog('historyBox').close()
// The whole course on one map; tapping a flag picks that hole.
const chart=$('chart')
function openChart(){
 $('chartName').textContent=clubOf(club).name
 if(!chart.childElementCount){
   const {xs,zs}={xs:course.holes.flatMap(h=>h.route.map(p=>p[0])),zs:course.holes.flatMap(h=>h.route.map(p=>p[1]))}
   const left=Math.min(...xs)-45,top=Math.min(...zs)-45,width=Math.max(...xs)+45-left,height=Math.max(...zs)+45-top
   const canvas=document.createElement('canvas'),scale=1.5
   canvas.width=width*scale;canvas.height=height*scale
   const c=canvas.getContext('2d')!
   c.scale(scale,scale);c.translate(-left,-top)
   c.drawImage(overview(true),0,0)
   c.lineJoin=c.lineCap='round';c.setLineDash([7,7]);c.lineWidth=2.6;c.strokeStyle='#fffbe6d9'
   for(const h of course.holes){
     c.beginPath();h.route.forEach(([x,z],i)=>i?c.lineTo(x,z):c.moveTo(x,z));c.stroke()
   }
   c.setLineDash([])
   for(const h of course.holes)for(const [k,color] of [['white','#fff'],['yellow','#ffdc14'],['red','#f34643']] as const){
     c.beginPath();c.arc(...h.tees[k],4,0,7);c.fillStyle=color;c.fill();c.lineWidth=1.2;c.strokeStyle='#123c28';c.stroke()
   }
   chart.style.aspectRatio=width+'/'+height
   chart.append(canvas)
   // Three greens lie side by side at the clubhouse: spread the numbers.
   const spots=course.holes.map(h=>[...h.pin]),gap=70
   for(let round=0;round<60;round++)for(const a of spots)for(const b of spots){
     const x=b[0]-a[0],z=b[1]-a[1],d=Math.hypot(x,z)
     if(a===b||d>=gap)continue
     const k=(gap-d)/d/4
     a[0]-=x*k;a[1]-=z*k;b[0]+=x*k;b[1]+=z*k
   }
   for(const h of course.holes){
     const spot=spots[h.n-1]
     const button=document.createElement('button'),{par,white}=cards[h.n-1]
     button.textContent=String(h.n)
     button.setAttribute('aria-label',h.n+' duobutė, par '+par+', '+white+' m')
     button.style.left=100*(spot[0]-left)/width+'%';button.style.top=100*(spot[1]-top)/height+'%'
     button.onclick=()=>{pick(h.n);mark()}
     chart.append(button)
   }
 }
 mark()
 dialog('chartBox').showModal()
}
function mark(){
 const n=Number(picker.value),h=cards[n-1]
 chart.querySelectorAll('button').forEach((b,i)=>b.classList.toggle('active',i===n-1))
 $('chartPlay').textContent='Žaisti '+n+' duobutę · Par '+h.par+' · '+h[select('tee').value as Tee]+' m'
}
$('chartOpen').onclick=openChart
$('chartClose').onclick=()=>dialog('chartBox').close()
$('chartPlay').onclick=()=>{dialog('chartBox').close();start()}
let intro=0,reactionTime=0
let reaction:'Celebrate'|'Sad'|undefined
let previousDistance=0
// An animal at work with the ball; at most one a hole.
let happening:Happening|undefined,happened=false,arranged:Happening|undefined
let shot={x:0,z:0,club:0,power:0}
let game:Round,menu=true,map=false,hold=0,dirty=true
let stage=0,timer=0,power=0,error=0,notice=0
const dragMode=()=>select('mode').value==='drag'
const number=(n:number)=>n.toFixed(1).replace('.',',')
const aiming=()=>!loading&&!intro&&!reaction&&!menu&&game.phase==='aim'&&!dialog('settings').open
const paceLabel=(m:number)=>m<2?m.toFixed(2).replace('.',','):number(m)
const putting=()=>game.club===putter&&game.terrain==='greenas'
const clubButtons=clubs.map((club,index)=>{
 const button=document.createElement('button')
 button.innerHTML='<svg aria-hidden="true"><use href="#club'+index+'"/></svg>'
 button.setAttribute('aria-label',club.name)
 button.onclick=()=>{
   if(!aiming()||stage)return
   const why=game.locked(index)
   if(why){message(why);return}
   game.club=index;refresh()
 }
 $('clubs').firstElementChild!.append(button)
 return button
})
function refresh(){
 dirty=true
 $('menu').hidden=!menu;$('hud').hidden=menu||!!intro
 $('skip').hidden=!intro
 $('controls').hidden=!!reaction||map||game.phase!=='aim'
 $('distance').hidden=map
 $('overview').classList.toggle('active',map)
 $('overview').toggleAttribute('disabled',!!reaction||game.phase!=='aim')
 $('hole').textContent=String(hole.n)
 $('par').textContent='Par '+hole.par+' · SI '+hole.si
 $('strokes').textContent=String(game.strokes)+(played()?' · Σ '+signed(delta()):'')
 $('wind').textContent=number(game.speed)+' m/s'
 $('clubs').hidden=!!reaction||map||game.phase!=='aim'
 clubButtons.forEach((button,index)=>{
   button.classList.toggle('active',index===game.club)
   button.setAttribute('aria-pressed',String(index===game.club))
   button.disabled=!!stage
   button.classList.toggle('locked',!!game.locked(index))
   button.setAttribute('aria-disabled',String(!!game.locked(index)))
 })
 // Only the club in use shows its reach.
 $('clubReach').textContent=game.club!==putter?Math.round(game.total(game.club))+' m':
   (putting()?'⚑ '+paceLabel(game.pace):'25')+' m'
 $('meter').classList.toggle('putting',putting())
 $('meter').style.setProperty('--pace',100*game.pace/game.reach+'%')
 $('hit').textContent=dragMode()?'↑ Tempk ir paleisk':['Pradėti','Jėga','Tikslumas'][stage]
 $('meter').hidden=!stage;$('meter').classList.toggle('accuracy',stage===2)
 for(const id of ['left','right'])$(id).toggleAttribute('disabled',!!stage)
}
function message(text:string,seconds=2){
 $('message').textContent=text;notice=seconds;$('message').hidden=false
}
async function start(home=false,n=Number(picker.value)){
 if(loading)return
 dialog('settings').close();dialog('result').close()
 if(!home)music(unlock())
 if(n!==hole.n){
   $('loading').textContent=n+' duobutė…'
   if(!await rebuild(()=>activate(n)))return
 }
 // A finished round stays in the history and the next one starts clean.
 if(!home&&!today&&(save.round.club!==club||played()===18))newRound(club)
 if(home&&today){
   const to=own!
   today=own=undefined
   if(to.club!==club){menu=true;if(await travel(to.club,to.hole))return}
   pick(to.hole)
 }
 if(home)menuLines()
 const c=save.current,go=home||!c||c.day!==today?.day||c.club!==club||c.hole!==hole.n||active.out(c.x,c.z)||active.wet(c.x,c.z)?undefined:c
 menu=home
 game=go?new Round(go.tee,go.speed,go.bearing):today?new Round(today.tee,today.speed,today.bearing):new Round(select('tee').value as Tee)
 if(go)game.resume(go.strokes,go)
 happening=undefined;happened=false;view.animals.clear()
 stage=hold=notice=0;map=false;pointer=null
 $('message').hidden=true
 reaction=undefined
 intro=menu||go?0:.001
 decorate()
 if(!menu){sound('bells');view.start(game)}
 if(go)message('Tęsiame: '+go.strokes+' sm. jau padaryta',2.4)
 refresh()
}
$('skip').onclick=skip
function skip(){
 intro=0
 message(today?'Dienos duobutė · visiems tas pats vėjas':dragMode()?'Tempk žemyn per aikštę':'Brauk į šoną ir taikykis',2.4)
 refresh()
}
$('play').onclick=()=>start()
$('again').onclick=()=>{pick(hole.n);start(false,hole.n)}
$('next').onclick=()=>{pick(hole.n%18+1);start()}
$('openDoor').onclick=()=>{$('openDoor').hidden=true;$('peek').replaceChildren();calendar.open(club,hole.n)}
$('home').onclick=$('back').onclick=()=>start(true)
document.querySelectorAll('.settings').forEach(button=>button.addEventListener('click',()=>{
 hold=stage=0;pointer=null
 $('teeLabel').hidden=!menu;$('home').hidden=menu
 dialog('settings').showModal();refresh()
}))
$('close').onclick=()=>dialog('settings').close()
dialog('settings').onclose=refresh
$('overview').onclick=()=>{
 if(!aiming())return
 map=!map;stage=hold=0;pointer=null;notice=0;refresh()
}
for(const [id,direction] of [['left',-1],['right',1]] as const){
 $(id).onpointerdown=e=>{
   $(id).setPointerCapture(e.pointerId);hold=direction
   game.aim+=hold*.004;dirty=true
 }
 $(id).onlostpointercapture=()=>hold=0
}
function shoot(){
 if(!aiming())return
 previousDistance=game.remaining
 shot={x:game.pos.x,z:game.pos.z,club:game.club,power}
 game.shoot(Math.max(putting()?.001:.035,power),error)
 hold=stage=notice=0;refresh()
}
$('hit').onclick=()=>{
 if(dragMode()||!aiming())return
 unlock()
 if(stage===2){shoot();return}
 stage++;timer=0
 if(stage===1)power=error=0
 else error=-1
 refresh()
}
type Gesture={x:number,y:number,id:number,kind:'pending'|'aim'|'pull',angle:number,button:boolean}
let pointer:Gesture|null=null
for(const el of [canvas,$('hit')]){
 el.onpointerdown=e=>{
   const button=el!==canvas
   if(pointer||!aiming()||map||stage||button&&!dragMode())return
   unlock()
   el.setPointerCapture(e.pointerId)
   pointer={x:e.clientX,y:e.clientY,id:e.pointerId,kind:button?'pull':'pending',angle:game.aim,button}
   power=error=0
 }
 el.onpointermove=e=>{
   if(!pointer||e.pointerId!==pointer.id)return
   const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y
   if(pointer.kind==='pending'&&Math.hypot(dx,dy)>6){
     pointer.kind=dragMode()&&dy>Math.abs(dx)?'pull':'aim'
   }
   if(pointer.kind==='aim'){
     game.aim=pointer.angle+dx/innerWidth*(putting()?.38:1.28);dirty=true
   }else if(pointer.kind==='pull'){
     dirty=true
     // Hold at a full swing for a few pixels before going past it.
     const pull=(pointer.button?Math.abs(dy):Math.max(0,dy))/Math.min(innerHeight*.29,190)
     power=Math.min(game.limit,pull<1?pull:1+Math.max(0,pull-1.08)*.6)
     error=Math.max(-1,Math.min(1,-dx/110))
     if(!stage){stage=1;refresh()}
   }
 }
 el.onpointerup=e=>{
   if(!pointer||e.pointerId!==pointer.id)return
   if(pointer.kind==='pull'){
     if(power>(putting()?.001:.02))shoot()
     else{stage=0;refresh();message('Tempk žemyn per aikštę arba aukštyn nuo mygtuko')}
   }
   pointer=null
 }
 el.onpointercancel=()=>{pointer=null;stage=0;refresh()}
}
function meter(dt:number){
 if(!dragMode()){
   timer+=dt
   const duration=stage===1?(putting()?1.95:1.26):1.55
   const value=1-Math.abs(1-(timer/duration)%2)
   // Give a timed press a short window at the marked putting pace.
   if(stage===1){
     const mark=game.pace/game.reach
     power=putting()&&Math.abs(value-mark)<.03?mark:value*game.limit
   }
   else error=2*value-1
 }
 $('caption').textContent=stage===1?'Jėga '+Math.round(power*100)+' % · ~'+Math.round(game.reach*power)+' m'+
   (dragMode()&&Math.abs(error)>.04?'  '+(error>0?'↷':'↶')+' '+Math.round(Math.abs(error)*100)+' %':''):'Tikslumas · taikyk į vidurį'
 if(game.club===putter){
   if(!dragMode())dirty=true
   if(stage===1)$('caption').textContent=paceLabel(power*game.reach)+' m'+(putting()?'   ·   ⚑ '+paceLabel(game.pace)+' m':'')
 }
 const scale=100/game.limit
 $('meter').classList.toggle('extra',stage===1&&game.limit>1)
 $('meter').style.setProperty('--full',scale+'%')
 $('needle').style.left=(stage===1?power*scale:50+error*50)+'%'
 $('fill').style.width=stage===1?power*scale+'%':'0'
}
function labels(){
 const layer=$('labels');layer.replaceChildren()
 if(!map)return
 function label(point:{x:number,z:number},text:string){
   const {x,y}=view.project(onGround(point),true)
   const span=document.createElement('span')
   span.textContent=text;span.style.left=x+'px';span.style.top=y+'px'
   if(!text)span.className='dot'
   if(text==='stake'){span.textContent='';span.className='stake'}
   layer.append(span)
 }
 hole.marks.forEach(m=>{
   const {left,right}=m
   label({x:Math.max(left.x,right.x)+13,z:left.x>right.x?left.z:right.z},m.m+' m')
 })
 if(active.stakes){
   active.stakes.slice(1).forEach((b,j)=>{
     const a=active.stakes![j],n=Math.max(1,Math.round(Math.hypot(b.x-a.x,b.z-a.z)/20))
     for(let i=j?1:0;i<=n;i++)label({x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n},'stake')
   })
 }
 for(const {m,x,z} of hole.water)label({x:x-13,z},m+' m')
 label({x:-22,z:0},'⚑ '+hole.n)
 label(game.pos,'')
}
const buzz=(pattern:number|number[])=>{if(($('audio') as HTMLInputElement).checked)navigator.vibrate?.(pattern)}
// Keeps the hole as it stands, so that it goes on after the page is closed.
function keep(){
 if(menu||!game.strokes)return
 const {x,z}=game.pos
 leave({club,hole:hole.n,tee:game.start,strokes:game.strokes,x,z,speed:game.speed,bearing:game.bearing,...today&&{day:today.day}})
}
function meddle(h:Happening){
 happening=h;happened=true
 game.happen();view.animals.begin(h)
 sound(h.kind==='magpie'?'caw':'growl')
 message(h.kind==='magpie'?'Šarka nusižiūrėjo kamuoliuką…':h.kind==='rescue'?'Krokodilas kažką rado…':'Atsargiai, krokodilas!',2.4)
}
function settled(){
 const h=happening!,m=Math.round(nearer(h))
 happening=undefined
 // The crocodile returns the ball before the penalty stroke counts.
 game.settle(h.to,h.kind==='rescue'?-1:0)
 land({on:'rafas',speed:3})
 message(h.kind==='rescue'?'Krokodilas grąžino kamuoliuką – be baudos!':
   (h.kind==='magpie'?'Šarka nunešė ':'Krokodilas nusviedė ')+Math.abs(m)+' m '+(m>=0?'arčiau vėliavos!':'toliau nuo vėliavos'),3.2)
 keep();refresh()
}
function result(){
 const n=game.strokes-hole.par
 $('rank').textContent=['Albatrosas','Erelis','Paukštelis','Par','Bogis','Dvigubas bogis','Trigubas bogis'][n+3]??(n<0?'Vienu smūgiu!':'+'+n)
 const before=door(club,hole.n),first=today&&save.daily?.[today.day]===undefined
 record({club,hole:hole.n,tee:game.start,par:hole.par,strokes:game.strokes,at:Date.now()},today?.day)
 // The next start of the game continues at the following hole.
 if(!today)remember({hole:hole.n%18+1})
 const now=door(club,hole.n),done=played()===18
 $('next').hidden=!!today
 $('share').textContent='Pasidalinti'
 $('heading').textContent=(today?'⭐ '+clubOf(club).name+' '+hole.n:hole.n+' duobutė')+' · Par '+hole.par+' · '+game.strokes+' sm.'
 $('next').textContent=hole.n===18?'Nuo 1 duobutės':'Kita duobutė'
 $('again').textContent='Kartoti duobutę'
 const fresh=now.under>0&&now.under>now.shown
 $('peek').innerHTML=fresh||!now.shown?peek(club,hole.n,fresh?now.under:-n):''
 $('openDoor').hidden=!fresh
 const lines=[]
 if(before.best!==undefined&&game.strokes<before.best)lines.push('Naujas rekordas! Buvo '+before.best+' sm.')
 else if(before.best!==undefined)lines.push('Rekordas '+Math.min(before.best,game.strokes)+' sm.')
 if(today){
   lines.push(first?'Dienos rezultatas įrašytas'+(streak()>1?' · '+streak()+' d. iš eilės!':'!'):'Įskaitytas pirmas bandymas: '+save.daily![today.day]+' sm.')
 }else lines.push((done?'Raundas baigtas: ':'Raundas: ')+played()+' duob. · '+Object.values(save.round.scores).reduce((a,b)=>a+b,0)+' sm. ('+signed(delta())+')')
 if(!kept)lines.push('Naršyklė neleidžia išsaugoti istorijos.')
 $('total').textContent=lines.join('\n')
 dialog('result').showModal()
}
$('share').onclick=async()=>{
 const n=game.strokes-hole.par,line=n<0?'🐦'.repeat(Math.min(3,-n)):n?'⛳':'🎄'
 const web=/^https?:$/.test(location.protocol)&&/\.[a-z]{2,}$/.test(location.hostname)
 const text='Bebriuko kalėdinis žaidimas\n'+(today?'⭐ Dienos duobutė '+today.day+'\n':'')+clubOf(club).name+', '+hole.n+' duobutė, par '+hole.par+
   '\n'+line+' '+$('rank').textContent+' – '+game.strokes+' sm.'+(today&&streak()>1?'\n🔥 '+streak()+' d. iš eilės':'')+(web?'\n'+location.origin+location.pathname:'')
 const done=await share(text)
 if(done==='copied')$('share').textContent='Nukopijuota ✓'
 if(done==='failed')$('share').textContent='Nepavyko pasidalinti'
}
dialog('result').oncancel=e=>e.preventDefault()
let last=0,lastDraw=0,lastFrame=0
let preview:ReturnType<typeof predict>['path']|undefined
function frame(now:number){
 requestAnimationFrame(frame)
 const dt=last?(now-last)/1000:0;last=now
 if(loading||['settings','result','calendar','historyBox','chartBox'].some(id=>dialog(id).open))return
 if(notice>0)notice-=dt
 $('message').hidden=notice<=0
 if(hold){game.aim+=dt*hold*.42;dirty=true}
 if(stage)meter(dt)
 if(intro){
   intro+=Math.min(.1,dt)
   if(intro>=2.2)skip()
 }
 if(reaction){
   reactionTime+=dt
   if(reactionTime>=1.5){
     reaction=undefined
     if(game.phase==='finished'){result();return}
     refresh()
   }
 }
 if(happening&&view.animals.step(dt,game.ball!.p))settled()
 const event=game.update(dt),touch=game.ball?.touch
 if(touch){land(touch);game.ball!.touch=undefined}
 const flew=view.animals.flying
 if(!menu&&(flew||!map&&!putting()&&!today&&surprises.checked))view.animals.fly(dt,game.pos,view.dir)
 if(view.animals.flying&&!flew)sound('honk')
 if(game.phase==='follow'&&view.animals.bump(game.ball!.p)){
   game.ball!.v.multiplyScalar(.5);sound('honk');message('Pataikei į žąsį! Jai viskas gerai',2.6)
 }
 // The crocodile waits for the splash to settle.
 if(arranged&&game.hold&&game.elapsed>.6){meddle(arranged);arranged=undefined}
 if(event){
   if(event==='hit'){strike(shot.club,shot.power);buzz(12)}
   if(event==='cup'){sound('cup');buzz([25,40,60])}
   if(event==='cup'&&game.birdie)sound('bird')
   const lucky=!today&&!happened&&surprises.checked
   if(event==='water'){
     sound('splash')
     arranged=lucky?afterWater(game.ball!.entry??game.ball!.p,game.pos,game.ball!.p):undefined
     game.hold=!!arranged
     if(!arranged)message('Vanduo · +1 · Kamuoliukas krante',3)
   }
   if(event==='ob')message('Už ribų · +1 · Kartok smūgį',3)
   if(event==='penalty')message('Miškas · +1 baudos smūgis',3)
   const next=event==='rest'&&lucky?afterRest(game.pos):undefined
   if(event==='rest'&&shot.club!==putter){
     const m=Math.round(distance(game.pos,shot))
     if(shot.club===0&&drive({m,club,hole:hole.n,at:Date.now()}))message('Tolimiausias tavo draiveris: '+m+' m!',3)
     else if(m>15)message('Smūgis '+m+' m')
   }
   if(event==='finished'){
     sound('bells')
     reaction=game.strokes<=hole.par?'Celebrate':'Sad'
   }else if(next)meddle(next)
   else if(event==='penalty'||event==='rest'&&(game.terrain==='bunkeris'||game.remaining>previousDistance)){
     reaction='Sad'
   }else if(event==='rest'&&(game.terrain==='greenas'&&previousDistance>20||game.terrain==='ferveis'&&previousDistance-game.remaining>100)){
     reaction='Celebrate'
   }
   if(reaction)reactionTime=0
   if(game.phase==='aim')keep()
   refresh()
 }
 const dropping=game.phase==='drop'||game.phase==='finished'
 const follow=game.phase==='splash'||game.phase==='event'||game.phase==='follow'||dropping,moving=follow||game.phase==='swing'
 if(moving)view.pace((now-lastFrame)/1000)
 lastFrame=now
 if(!dirty&&!moving&&!intro&&!reaction&&!view.animals.flying&&(map||now-lastDraw<50))return
 lastDraw=now
 const pos=follow?game.ball!.p:game.pos
 // Idle animation frames can reuse the same fixed-step putting preview.
 if(dirty)preview=putting()&&aiming()&&!map?
   predict(pos,game.aim,stage?game.reach*power:game.pace,stage?game.shotError(error):0).path:undefined
 view.draw(game,menu,map,reaction?reactionTime:now*.001,intro,reaction,preview)
 if(!dirty&&!moving)return
 dirty=false
 if(!menu){
   const d=distance(pos)
   $('distance').innerHTML='Iki ⚑ <b>'+(d<10?number(d):Math.round(d))+' m</b> · '+(follow?'Smūgis':game.terrain==='viržiai'?'aukšta žolė':game.terrain)
   $('arrow').style.transform='rotate('+game.windAngle+'rad)'
   labels()
 }
}
addEventListener('resize',()=>dirty=true)
async function open(){
 let data
 try{data=await read(club)}catch(error){
   if(club==='vilkes')throw error
   clubPicker.value=club='vilkes';data=await read(club)
 }
 visit(data);activate(Number(picker.value));teeLabels();menuLines()
 game=new Round(select('tee').value as Tee)
 view=await world(canvas)
 view.warm()
 decorate()
 loading=false
 refresh()
 frame(performance.now())
 $('loading').hidden=true
}
if(!secure())open().catch(failed)
function failed(error:unknown){
 $('menu').hidden=true
 $('loading').textContent='Nepavyko įkelti 3D modelių. Atnaujinkite puslapį ir bandykite dar kartą.'
 console.error(error)
}
