import {strFromU8,strToU8,unzlibSync,zlibSync} from 'three/addons/libs/fflate.module.js'
import {key,merge,parse} from './history'

// The browser keeps separate histories for the http and https address of the
// website. Visitors of the first are sent to the second and bring theirs along.
const mark='#istorija='
declare const __WEB__:string|false|undefined
export function secure(){
 if(typeof __WEB__==='undefined'||!__WEB__)return false
 if(location.protocol==='http:'&&/\.[a-z]{2,}$/.test(location.hostname)){
   let kept=null
   try{kept=localStorage.getItem(key)}catch{}
   let bytes=''
   if(kept)for(const b of zlibSync(strToU8(kept)))bytes+=String.fromCharCode(b)
   const packed=bytes?mark+btoa(bytes).replace(/\+/g,'-').replace(/\//g,'_'):''
   location.replace('https://'+location.host+location.pathname+packed)
   return true
 }
 if(location.hash.startsWith(mark)){
   const packed=location.hash.slice(mark.length)
   history.replaceState(null,'',location.pathname)
   // Only from this website: a link from elsewhere must not add results.
   let from=''
   try{from=new URL(document.referrer).hostname}catch{}
   if(from===location.hostname)try{
     merge(parse(strFromU8(unzlibSync(Uint8Array.from(atob(packed.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))))))
   }catch(error){console.error(error)}
 }
 return false
}
