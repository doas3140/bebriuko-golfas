import {world} from './render/world'
import {predict} from './game/putting'
import {Round} from './game/round'
import {sound,unlock} from './game/sound'
import {music} from './game/music'
import {clubs,onGround,putter} from './physics/ball'
import {active,cards,activate,hole,distance,type Tee} from './course/active'
import {map as course} from './course/map'
import {overview} from './render/ground'

const $=(id:string)=>document.getElementById(id)!
const select=(id:string)=>$(id) as HTMLSelectElement
const dialog=(id:string)=>$(id) as HTMLDialogElement
const canvas=$('course') as HTMLCanvasElement
let view:Awaited<ReturnType<typeof world>>
let loading=true
const scores=new Map<number,number>()
const delta=()=>Array.from(scores).reduce((sum,[n,v])=>sum+v-cards[n-1].par,0)
const signed=(n:number)=>n>0?'+'+n:String(n)
const picker=select('picker')
for(const h of cards)picker.add(new Option(h.n+' duobutė',String(h.n)))
function teeLabels(){
 const h=cards[picker.selectedIndex]
 for(const o of select('tee').options)o.text=o.text.split(' ·')[0]+' · '+h[o.value as Tee]+' m'
}
picker.onchange=teeLabels
teeLabels()
// The whole course on one map; tapping a flag picks that hole.
const chart=$('chart')
function openChart(){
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
     button.onclick=()=>{picker.value=String(h.n);teeLabels();mark()}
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
$('chartPlay').onclick=()=>{dialog('chartBox').close();scores.clear();start()}
let intro=0,reactionTime=0
let reaction:'Celebrate'|'Sad'|undefined
let previousDistance=0
let game=new Round('yellow'),menu=true,map=false,hold=0,dirty=true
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
 button.onclick=()=>{if(aiming()&&!stage){game.club=index;refresh()}}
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
 $('strokes').textContent=String(game.strokes)+(scores.size?' · Σ '+signed(delta()):'')
 $('wind').textContent=number(game.speed)+' m/s'
 $('clubs').hidden=!!reaction||map||game.phase!=='aim'
 clubButtons.forEach((button,index)=>{
   button.classList.toggle('active',index===game.club)
   button.setAttribute('aria-pressed',String(index===game.club))
   button.disabled=!!stage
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
   loading=true
   $('loading').hidden=false
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
   const renderer=view.renderer
   view.dispose()
   activate(n)
   try{
     view=await world(canvas,renderer)
     view.warm()
   }catch(error){failed(error);return}
   loading=false
   $('loading').hidden=true
   last=lastFrame=performance.now()
 }

 menu=home;game=new Round(select('tee').value as Tee)
 stage=hold=notice=0;map=false;pointer=null
 $('message').hidden=true
 reaction=undefined
 intro=menu?0:.001
 if(!menu){sound('bells');view.start(game)}
 refresh()
}
$('skip').onclick=skip
function skip(){
 intro=0
 message(dragMode()?'Tempk žemyn per aikštę':'Brauk į šoną ir taikykis',2.4)
 refresh()
}
$('play').onclick=()=>{scores.clear();start()}
$('again').onclick=()=>{scores.delete(hole.n);start(false,hole.n)}
$('next').onclick=()=>{picker.value=String(hole.n%18+1);teeLabels();start()}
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
function result(){
 const n=game.strokes-hole.par
 $('rank').textContent=['Albatrosas','Erelis','Paukštelis','Par','Bogis','Dvigubas bogis','Trigubas bogis'][n+3]??(n<0?'Vienu smūgiu!':'+'+n)
 scores.set(hole.n,game.strokes)
 const end=hole.n===18
 $('heading').textContent=hole.n+' duobutė · Par '+hole.par+' · '+game.strokes+' sm.'
 $('next').hidden=end
 $('again').textContent='Kartoti duobutę'
 $('total').textContent=(end?'Žaidimo pabaiga\n'+Array.from(scores,([n,v])=>n+' → '+v).join('   ·   ')+'\n':'')+
   'Iš viso '+[...scores.values()].reduce((a,b)=>a+b,0)+' sm. ('+signed(delta())+' nuo par)'
 dialog('result').showModal()
}
dialog('result').oncancel=e=>e.preventDefault()
let last=0,lastDraw=0,lastFrame=0
let preview:ReturnType<typeof predict>['path']|undefined
function frame(now:number){
 requestAnimationFrame(frame)
 const dt=last?(now-last)/1000:0;last=now
 if(loading||dialog('settings').open||dialog('result').open)return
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
 const event=game.update(dt)
 if(event){
   if(event==='hit'||event==='cup')sound(event)
   if(event==='cup'&&game.birdie)sound('bird')
   if(event==='water')message('Vanduo · +1 · Kamuoliukas krante',3)
   if(event==='ob')message('Už ribų · +1 · Kartok smūgį',3)
   if(event==='penalty')message('Miškas · +1 baudos smūgis',3)
   if(event==='finished'){
     sound('bells')
     reaction=game.strokes<=hole.par?'Celebrate':'Sad'
   }else if(event==='penalty'||event==='rest'&&(game.terrain==='bunkeris'||game.remaining>previousDistance)){
     reaction='Sad'
   }else if(event==='rest'&&(game.terrain==='greenas'&&previousDistance>20||game.terrain==='ferveis'&&previousDistance-game.remaining>100)){
     reaction='Celebrate'
   }
   if(reaction)reactionTime=0
   refresh()
 }
 const dropping=game.phase==='drop'||game.phase==='finished'
 const follow=game.phase==='splash'||game.phase==='follow'||dropping,moving=follow||game.phase==='swing'
 if(moving)view.pace((now-lastFrame)/1000)
 lastFrame=now
 if(!dirty&&!moving&&!intro&&!reaction&&(map||now-lastDraw<50))return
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
   $('distance').innerHTML='Iki ⚑ <b>'+(d<10?number(d):Math.round(d))+' m</b> · '+(follow?'Smūgis':game.terrain)
   $('arrow').style.transform='rotate('+game.windAngle+'rad)'
   labels()
 }
}
addEventListener('resize',()=>dirty=true)
world(canvas).then(scene=>{
 view=scene
 view.warm()
 loading=false
 refresh()
 frame(performance.now())
 $('loading').hidden=true
}).catch(failed)
function failed(error:unknown){
 $('menu').hidden=true
 $('loading').textContent='Nepavyko įkelti 3D modelių. Atnaujinkite puslapį ir bandykite dar kartą.'
 console.error(error)
}
