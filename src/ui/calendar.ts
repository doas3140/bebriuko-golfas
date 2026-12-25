import {clubs,type ClubId} from '../course/clubs'
import {door,doors,reveal,type Door} from '../game/history'
import {birdOf,drawBird} from './birds'
import './calendar.css'

export const gifts:{count:number,name:string,icon:string}[]=[
 {count:3,name:'Žvaigždžių uodega',icon:'🌠'},
 {count:6,name:'Kalėdinis burbuliukas',icon:'🎄'},
 {count:10,name:'Snygis',icon:'❄️'},
 {count:18,name:'Auksinis kamuoliukas',icon:'🟡'},
 {count:36,name:'Šiaurės pašvaistė',icon:'🌌'},
 {count:72,name:'Bebriuko karūna',icon:'👑'}
]
// The page's own copy of the picture: the offline page has it built in.
const logo=()=>`<img src="${document.querySelector<HTMLImageElement>('.brand img')!.src}" alt="">`
const pending=(d:Door)=>d.under>0&&d.under>d.shown
const order=[8,17,3,12,1,15,5,10,14,7,18,4,13,2,9,16,6,11]
const colors=['#b52f42','#19625f','#436492','#a33a2a','#32734d','#78456a','#276b86']
const eyes='<i class="bird-blink">● ●</i>'
function panel(n:number,state:string){
 const decoration=['❄','✦','🎀','🔔','✧','❅','★',''][n%8]
 return `<span class="leaf motif${n%3}" style="--paint:${colors[n%7]}">
 <i>${decoration}</i><b>${n}</b></span>${state==='ready'?'<span class="gleam">✦ ⋆ ✧</span>':''}`
}
export function peek(club:ClubId,hole:number,under:number){
 const state=under>0?'ready':under===0?'ajar':''
 return `<span class="bird-peek" data-club="${club}"><span class="nest ${state}">${under===0?eyes:''}${panel(hole,state)}</span>
 ${under>0?'Už durelių kažkas krebžda…':under===0?'Paukštelis žvilgtelėjo… trūko 1 smūgio':''}</span>`
}
function windowDoor(d:Door){
 const n=d.hole,b=birdOf(d.club,n)
 const state=pending(d)?'ready':d.shown?'found':d.plays?'ajar':''
 const label=state==='ready'?'Atidaryk!':state==='found'?b.name:state==='ajar'?d.under===0?'Trūko 1 smūgio!':'Geriausia – '+d.best:''
 return `<button data-hole="${n}" aria-label="${n} duobutė. ${label}" class="window ${state}">
 <span class="nest ${d.shown>=2?'gilded':''}" style="width:${76+n%4*5}%">
 ${state==='found'?drawBird(b,{gold:d.shown>=2}):state==='ajar'?eyes:''}${panel(n,state)}
 ${state==='found'?`<small>${n}</small>`:''}</span><span class="caption">${label}</span></button>`
}

// Hand-cut skylines above the snowy eaves.
const skyline:Record<ClubId,string>={
 vilkes:`<circle cx="301" cy="50" r="44" fill="#ffedbd"/>
 <path d="M259 93L276 74 280 51 292 38 298 24 302 37 317 22 314 40 310 44 322 67 327 64 335 85 359 96Z"/>
 ${[20,80,134,173,227,370,422,485,542,580].map((x,i)=>`<path transform="translate(${x} 98) scale(${.55+i%3*.22})" d="M-50 0L-21 -31H-36L-13 -59H-24L0 -96 24 -59H13L36 -31H21L50 0" />`).join('')}`,
 europos:`<path fill="#ffe895" d="M300 0L310 29 340 30 316 48 325 73 300 57 275 73 284 48 260 30 290 29Z"/>
 <path d="M0 24Q82 20 161 63L278 82H330Q500 23 600 42V105H0"/>
 <path fill="#5698ac" d="M110 100L213 78H427L557 100Z"/><path stroke="#ffdf84" stroke-width="4" d="M276 81H322M290 88H345M250 96H316"/>`,
 vgolf:`<path d="M0 97V67L53 36 103 64V48H119V65L158 40 196 63V30L210 4 224 30V65H240V30L254 4 268 30V71L321 33 382 74 415 54V24H471V49L511 27 600 72V105Z"/>
 <path stroke="#e1faff" stroke-width="6" d="M0 67L53 36 101 64M120 65L158 40 193 62M269 71L321 33 382 74M415 24H471M473 48L511 27 600 72" fill="none"/>
 <path fill="#e83f43" d="M439 24V2L471 8 442 14V24Z"/>
 ${[38,69,150,206,250,304,330,424,451,516,544].map(x=>`<rect x="${x}" y="${x===424||x===451?34:66}" width="8" height="13" rx="4" fill="#ffda78"/>`).join('')}`,
 klaipeda:`<path fill="#62adbe" d="M0 74H600V105H0Z"/><path fill="#ffe7bc" d="M0 23Q87 13 230 99H0M405 99Q554 24 600 54V99"/>
 <path d="M225 69H386L362 90H254ZM298 69V4H303V69M342 69V20H346V69M80 64L86 20H109L116 64ZM80 19L98 4 117 19Z"/>
 <path fill="#fff5da" d="M290 10L245 61H290ZM309 17V61H336ZM352 29V61H381Z"/><path fill="#ffda78" d="M89 23H107V34H89Z"/><path fill="#e84348" d="M303 4L330 9 303 15Z"/>`
}
const scenery=(id:ClubId)=>`<svg class="sky" viewBox="0 0 600 100" aria-hidden="true"><g fill="#102f40">${skyline[id]}</g></svg>`
const dismiss='<button data-close aria-label="Uždaryti" class="dismiss">×</button>'
type Options={play:(club:ClubId,hole:number)=>void,par:(club:ClubId,hole:number)=>number|undefined,sound:(name:'open'|'fanfare')=>void,closed:()=>void}

export function createCalendar(options:Options){
 const dialog=document.createElement('dialog')
 dialog.id='calendar'
 dialog.setAttribute('aria-label','Paukštelių kalendorius')
 const book=document.createElement('div'),layer=document.createElement('div')
 book.className='book'
 layer.className='veil'
 layer.hidden=true
 layer.tabIndex=-1
 dialog.append(book,layer)
 document.body.append(dialog)
 let club:ClubId=clubs[0].id,total=0,focusHole=0
 let finish:(()=>void)|undefined
 let timers:number[]=[]
 const later=(ms:number,f:()=>void)=>timers.push(window.setTimeout(f,ms))
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
 const target=(n:number)=>book.querySelector<HTMLButtonElement>(`[data-hole="${n}"]`)!
 function paint(){
  const pages=clubs.map(c=>doors(c.id))
  const counts=pages.map(page=>page.filter(d=>d.shown>0).length)
  total=counts.reduce((a,b)=>a+b,0)
  const index=clubs.findIndex(c=>c.id===club),next=gifts.find(g=>g.count>total)
  const previous=gifts.filter(g=>g.count<=total).pop()?.count??0
  const progress=next?(total-previous)/(next.count-previous):1
  const offset=book.scrollTop
  book.innerHTML=`<header><div class="heading"><h2>Paukštelių kalendorius</h2><b>${total} / 72</b>${dismiss}</div>
   <nav>${clubs.map((c,i)=>`<button data-tab="${i}" aria-pressed="${c.id===club}">${c.name}<span>${counts[i]}/18</span></button>`).join('')}</nav>
   <div class="parcels">${gifts.map(g=>`<span title="${g.name}" aria-label="${g.name} · ${g.count}">${total>=g.count?g.icon:'🎁'}<small>${g.count}</small></span>`).join('')}</div>
   <div class="ribbon"><i style="transform:scaleX(${progress})"></i></div>
   ${next?`${next.name} · ${total} / ${next.count}`:'Visos dovanos tavo!'}</header>
   <div class="scene ${club} ${counts[index]===18?'lit':''} ${total===72?'complete':''}">
   ${scenery(club)}<div class="house">${order.map(n=>windowDoor(pages[index][n-1])).join('')}</div>
   <div class="snow"></div></div>`
  book.scrollTop=offset
 }
 function overlay(html:string){
  book.inert=true
  layer.innerHTML=html
  layer.hidden=false
  layer.scrollTop=0
  layer.focus({preventScroll:true})
 }
 function clear(){
  timers.forEach(t=>clearTimeout(t))
  timers=[]
  finish=undefined
  layer.hidden=true
  layer.replaceChildren()
  book.inert=false
 }
 function back(){
  clear()
  if(focusHole)target(focusHole).focus({preventScroll:true})
 }
 function card(d:Door){
  const n=d.hole,b=birdOf(club,n),found=d.shown>0
  const first=d.first===undefined?'':new Date(d.first).toLocaleDateString('lt-LT')
  overlay(`<article>${dismiss}<small>${n} duobutė · Par ${options.par(club,n)??'–'}</small>
   <div class="portrait">${drawBird(b,{shadow:!found,gold:d.shown>=2})}</div>
   <h2>${found?b.name:'Kas čia slepiasi?'}</h2><p>${b.fact}</p>
   <div class="stats">Geriausias rezultatas – ${d.best??'dar nežaista'}
   ${found?`<br>Paukštelių – ${d.birdies}${first?'<br>Pirmasis – '+first:''}`:''}</div>
   ${found&&d.shown<2?'<p class="tip">Erelis (−2) nuauksuos paukštelį</p>':''}
   <button class="play" data-play>${found?'Žaisti dar kartą':`Žaisti ${n} duobutę`}</button></article>`)
 }
 function confetti(count:number){
  return Array.from({length:count},(_,i)=>`<i class="flake" style="--angle:${i*137}deg;--reach:${70+i%8*16}px;background:${[...colors,'#ffd651','#fff'][i%9]}"></i>`).join('')
 }
 function reward(g:typeof gifts[number]){
  const finale=g.count===72
  overlay(`<article class="reward ${finale?'finale':''}">${dismiss}
   <small>${finale?'Visi 72 paukšteliai surinkti!':'Tavo dovana!'}</small>
   <div class="prize">${finale?logo():''}<span>${g.icon}</span><i>🎁</i>${reduced()?'':confetti(finale?48:18)}</div>
   <h2>${g.name}</h2><button class="play" data-close>Valio!</button></article>`)
  later(1600,()=>layer.querySelectorAll('.flake,.prize i').forEach(el=>el.remove()))
 }
 function ceremony(d:Door){
  const n=d.hole,b=birdOf(club,n),quiet=reduced()
  const origin=target(n).getBoundingClientRect()
  const variants=['<i class="ball"></i>',logo(),'🎁','🪶',eyes]
  overlay(`<button class="show v${n%5}" aria-label="Praleisti">
   <span class="stage"><span class="nest">${panel(n,'')}</span>
   <span class="visitor">${variants[n%5]}</span>
   <span class="burst"></span>${quiet?'':confetti(24)}
   <span class="pop">${drawBird(b,{gold:d.under>=2})}</span></span>
   <span class="story"><b>${b.name}</b>${b.fact}</span></button>`)
  const stage=layer.querySelector<HTMLElement>('.stage')!,dest=stage.getBoundingClientRect()
  stage.style.setProperty('--from',`translate(${origin.left+origin.width/2-dest.left-dest.width/2}px,${origin.top+origin.height/2-dest.top-dest.height/2}px) scale(${origin.width/dest.width*.8})`)
  options.sound('open')
  let rang=false
  function fanfare(){
   if(!rang)options.sound('fanfare')
   rang=true
  }
  finish=()=>{
   clear()
   fanfare()
   const before=total
   reveal(club,n)
   paint()
   const gift=gifts.find(g=>g.count===total&&total>before)
   if(gift)reward(gift)
   else card(door(club,n))
  }
  if(quiet)finish()
  else{
   later(1450,fanfare)
   later(4300,()=>finish?.())
  }
 }
 function close(){
  clear()
  dialog.close()
  options.closed()
 }
 function open(id:ClubId,hole?:number){
  clear()
  club=id
  focusHole=hole??0
  paint()
  book.scrollTop=0
  if(!dialog.open)dialog.showModal()
  if(hole){
   target(hole).scrollIntoView({block:'center'})
   target(hole).focus({preventScroll:true})
   const d=door(id,hole)
   if(pending(d))ceremony(d)
  }
 }
 dialog.oncancel=e=>{
  e.preventDefault()
  if(finish)finish()
  else if(!layer.hidden)back()
  else close()
 }
 dialog.onclick=e=>{
  if(finish){finish();return}
  const el=e.target
  if(!(el instanceof Element))return
  const button=el.closest('button')
  if(el===layer||button?.hasAttribute('data-close')){
   if(layer.hidden)close()
   else back()
  }else if(button?.hasAttribute('data-play')){
   close()
   options.play(club,focusHole)
  }else if(button?.dataset.tab){
   open(clubs[Number(button.dataset.tab)].id)
   book.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus({preventScroll:true})
  }else if(button?.dataset.hole){
   focusHole=Number(button.dataset.hole)
   const d=door(club,focusHole)
   if(pending(d))ceremony(d)
   else card(d)
  }
 }
 return {open,close}
}
