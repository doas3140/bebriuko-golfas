import type {CourseData} from './map'

// The four clubs. Their courses are large, so each is read only when it is
// about to be played. The id is stored in every player's saved history: the
// name may change, the id never.
export const clubs=[
 {id:'vilkes',name:'Vilkė'},
 {id:'europos',name:'Europa'},
 {id:'vgolf',name:'V Golf'},
 {id:'klaipeda',name:'National'},
] as const
export type ClubId=typeof clubs[number]['id']
export const clubOf=(id:ClubId)=>clubs.find(c=>c.id===id)!

// The website keeps the courses beside the page. The offline page and the
// development server have them as modules.
declare const __WEB__:string|false|undefined
const modules:Record<ClubId,()=>Promise<{default:unknown}>>|undefined=typeof __WEB__!=='undefined'&&__WEB__?undefined:{
 vilkes:()=>import('./data/vilkes.json'),
 europos:()=>import('./data/europos.json'),
 vgolf:()=>import('./data/vgolf.json'),
 klaipeda:()=>import('./data/klaipeda.json'),
}
export async function read(id:ClubId):Promise<CourseData>{
 if(modules)return (await modules[id]()).default as CourseData
 const answer=await fetch('aikstes/'+id+'.json?v='+__WEB__)
 if(!answer.ok)throw Error('Aikštė neįkelta: '+answer.status)
 return answer.json()
}
