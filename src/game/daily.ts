import {clubs,type ClubId} from '../course/clubs'
import type {Tee} from '../course/layout'
import {save} from './history'

// One hole a day, with the same tee and wind for everybody.
export type Daily={day:string,club:ClubId,hole:number,tee:Tee,speed:number,bearing:number}
const two=(n:number)=>String(n).padStart(2,'0')
export const dayOf=(d=new Date())=>d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate())
const count=(day:string)=>Math.round(Date.parse(day+'T00:00:00Z')/864e5)
export function daily(day=dayOf()):Daily{
 // 29 shares no factor with 72: every hole comes once in 72 days and the
 // club changes daily.
 const n=count(day),k=n*29%72
 let seed=n
 const random=()=>{seed=(Math.imul(seed^seed>>>15,2246822519)+3266489917)>>>0;return seed/4294967296}
 random()
 return {day,club:clubs[k%4].id,hole:Math.floor(k/4)+1,tee:(['yellow','white','yellow','red'] as const)[Math.floor(random()*4)],
   speed:1+random()*4,bearing:random()*2*Math.PI}
}
// Days in a row up to today; today may still be ahead.
export function streak(day=dayOf()){
 const days=save.daily??{}
 let n=count(day),length=0
 const has=(n:number)=>new Date(n*864e5).toISOString().slice(0,10) in days
 if(!has(n))n--
 while(has(n)){length++;n--}
 return length
}
