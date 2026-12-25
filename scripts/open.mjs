import { spawn } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const [page,model] = process.argv.slice(2)
const urls = []
if(page==='paveikslai'){
  const dir='public/models/previews'
  try {
    for(const file of readdirSync(dir).sort())
      if(/\.png$/i.test(file)) urls.push(pathToFileURL(dir+'/'+file).href)
  } catch(error){ if(error.code!=='ENOENT') throw error }
  if(!urls.length) console.log('Peržiūros paveikslų dar nėra.')
} else {
  const url=pathToFileURL('dist-local/'+page+'.html')
  if(model) url.hash='model='+model
  urls.push(url.href)
}
if(urls.length){
  const child=spawn(process.env.BROWSER || 'google-chrome',urls,{detached:true,stdio:'ignore'})
  child.on('error',error=>{ console.error('Nepavyko paleisti naršyklės',error.message); process.exitCode=1 })
  child.unref()
}
