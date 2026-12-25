import {clubs,type ClubId} from '../course/clubs'
import {cards} from '../course/active'
import {save,doors} from '../game/history'

const signed=(n:number)=>n>0?'+'+n:n?String(n).replace('-','−'):'0'
const names:Record<string,string>={white:'baltas',yellow:'geltonas',red:'raudonas'}
// The whole history: totals, the best card of this club and the latest holes.
export function results(box:HTMLElement,club:ClubId){
 const {plays}=save,here=doors(club)
 const at=(p:typeof plays[number])=>new Date(p.at).toLocaleString('lt-LT',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'})
 const cell=(tag:string,text:string,name='')=>{
   const e=document.createElement(tag);e.textContent=text;if(name)e.className=name
   return e
 }
 const row=(tag:string,values:[string,string?][])=>{
   const r=document.createElement('tr');r.append(...values.map(([text,name])=>cell(tag,text,name)))
   return r
 }
 const tone=(d:number)=>d<-1?'gold':d<0?'under':d>0?'over':''
 const known=here.filter(d=>d.best!==undefined)
 const best=document.createElement('table')
 best.append(row('th',[['Nr.'],['Par'],['Geriausias'],['Vidurkis'],['Kartai'],['Paukšteliai']]))
 for(const d of here){
   const {par}=cards[d.hole-1],all=plays.filter(p=>p.club===club&&p.hole===d.hole)
   best.append(row('td',[[String(d.hole)],[String(par)],
     d.best===undefined?['–']:[d.best+' ('+signed(d.best-par)+')',tone(d.best-par)],
     [all.length?(all.reduce((s,p)=>s+p.strokes,0)/all.length).toFixed(1).replace('.',','):'–'],[String(d.plays||'–')],[String(d.birdies||'–')]]))
 }
 const latest=document.createElement('table')
 for(const p of plays.slice(-60).reverse())latest.append(row('td',[[at(p)],[clubs.find(c=>c.id===p.club)!.name+', '+p.hole+' d.','wide'],
   [names[p.tee]],[p.strokes+' ('+signed(p.strokes-p.par)+')',tone(p.strokes-p.par)]]))
 const under=plays.filter(p=>p.strokes<p.par).length
 box.replaceChildren(
   cell('p','Sužaista duobučių: '+plays.length+' · paukštelių ir geriau: '+under+
     (save.longest?' · tolimiausias draiveris: '+save.longest.m+' m ('+clubs.find(c=>c.id===save.longest!.club)!.name+', '+save.longest.hole+' d.)':'')),
   cell('h3',clubs.find(c=>c.id===club)!.name),
   cell('p',known.length?'Geriausi smūgiai kartu: '+known.reduce((s,d)=>s+d.best!,0)+' ('+signed(known.reduce((s,d)=>s+d.best!-cards[d.hole-1].par,0))+') per '+known.length+' duob.':'Čia dar nežaista.'),
   best)
 if(plays.length)box.append(cell('h3','Paskutinės duobutės'),latest)
 box.scrollTop=0
}
