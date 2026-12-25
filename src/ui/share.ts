// Hands a text to the phone's share sheet, or to the clipboard.
export async function share(text:string):Promise<'shared'|'copied'|'failed'>{
 if(navigator.share)try{
   await navigator.share({text});return 'shared'
 }catch(error){if((error as Error).name==='AbortError')return 'shared'}
 try{await navigator.clipboard.writeText(text);return 'copied'}catch{}
 // Pages without https have no clipboard interface.
 const box=document.createElement('textarea');box.value=text
 ;(document.querySelector('dialog[open]')??document.body).append(box);box.select()
 const done=document.execCommand('copy');box.remove()
 return done?'copied':'failed'
}
