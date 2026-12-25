import {clubs,type ClubId} from '../course/clubs'
import type {Tee} from '../course/layout'

// Everything the player has done, kept in the browser and read back on every
// start. Every finished hole is stored, nothing is ever thrown away.
export type Play={club:ClubId,hole:number,tee:Tee,par:number,strokes:number,at:number}
export type Settings={club:ClubId,hole:number,tee:Tee,mode:'drag'|'tap',audio:boolean,music:boolean,gifts:boolean}
type Save={version:1,settings:Settings,plays:Play[],
 // The round being played: strokes by hole.
 round:{club:ClubId,scores:Record<number,number>},
 // Calendar doors that have been opened, by 'club/hole': the best result
 // under par (1 birdie, 2 eagle…) already shown behind the door.
 opened:Record<string,number>}
// Never rename this key or the club ids: players would lose what they saved.
const key='bebriuko-golfas'
const fresh=():Save=>({version:1,
 settings:{club:'vilkes',hole:1,tee:'yellow',mode:'drag',audio:true,music:true,gifts:true},
 plays:[],round:{club:'vilkes',scores:{}},opened:{}})

const whole=(n:unknown,min:number,max:number):n is number=>Number.isInteger(n)&&Number(n)>=min&&Number(n)<=max
const known=(id:unknown)=>clubs.some(c=>c.id===id)
// Read whatever is usable, so one damaged field never costs the whole history.
export function parse(text:string|null):Save{
 const save=fresh()
 let old:any
 try{old=JSON.parse(text??'null')}catch{return save}
 if(!old||typeof old!=='object')return save
 const s=old.settings??{}
 if(known(s.club))save.settings.club=s.club
 if(whole(s.hole,1,18))save.settings.hole=s.hole
 if(['white','yellow','red'].includes(s.tee))save.settings.tee=s.tee
 if(['drag','tap'].includes(s.mode))save.settings.mode=s.mode
 for(const k of ['audio','music','gifts'] as const)if(typeof s[k]==='boolean')save.settings[k]=s[k]
 if(Array.isArray(old.plays))save.plays=old.plays.filter((p:any)=>p&&known(p.club)&&whole(p.hole,1,18)&&
   whole(p.par,3,6)&&whole(p.strokes,1,999)&&['white','yellow','red'].includes(p.tee)&&Number.isFinite(p.at))
 if(known(old.round?.club)){
   save.round.club=old.round.club
   for(const [n,v] of Object.entries(old.round.scores??{}))if(whole(Number(n),1,18)&&whole(v,1,999))save.round.scores[Number(n)]=v
 }
 for(const [k,v] of Object.entries(old.opened??{})){
   const [club,n]=k.split('/')
   if(known(club)&&whole(Number(n),1,18)&&whole(v,1,9))save.opened[k]=v
 }
 return save
}
const storage=()=>{try{return globalThis.localStorage}catch{return undefined}}
export let save=parse(storage()?.getItem(key)??null)
export let kept=true // false when the browser refuses to store
export function store(){
 try{storage()!.setItem(key,JSON.stringify(save));kept=true}catch{kept=false}
}
export function remember(change:Partial<Settings>){Object.assign(save.settings,change);store()}

export function record(play:Play){
 save.plays.push(play)
 if(save.round.club!==play.club)save.round={club:play.club,scores:{}}
 save.round.scores[play.hole]=play.strokes
 store()
}
export function newRound(club:ClubId){save.round={club,scores:{}};store()}

// What the calendar knows about one hole.
export type Door={club:ClubId,hole:number,
 best?:number,   // fewest strokes
 under:number,   // best result under par: 1 birdie, 2 eagle, 0 or less none yet
 plays:number,   // times finished
 birdies:number, // times birdied or better
 first?:number,  // when the first birdie was made
 shown:number}   // the result under par already revealed behind the open door
export function door(club:ClubId,hole:number):Door{
 const plays=save.plays.filter(p=>p.club===club&&p.hole===hole)
 const birdies=plays.filter(p=>p.strokes<p.par)
 return {club,hole,plays:plays.length,birdies:birdies.length,
   best:plays.length?Math.min(...plays.map(p=>p.strokes)):undefined,
   under:plays.length?Math.max(...plays.map(p=>p.par-p.strokes)):-Infinity,
   first:birdies.length?Math.min(...birdies.map(p=>p.at)):undefined,
   shown:save.opened[club+'/'+hole]??0}
}
export function reveal(club:ClubId,hole:number){
 save.opened[club+'/'+hole]=Math.min(9,door(club,hole).under);store()
}
export const doors=(club:ClubId)=>Array.from({length:18},(_,i)=>door(club,i+1))
// Birds behind open doors, of 72, and doors with a bird waiting to be let out.
export const birds=()=>Object.keys(save.opened).length
export const waiting=()=>{
 const best=new Map<string,number>()
 for(const p of save.plays)best.set(p.club+'/'+p.hole,Math.max(best.get(p.club+'/'+p.hole)??0,p.par-p.strokes))
 return [...best].filter(([k,v])=>v>(save.opened[k]??0)).length
}
