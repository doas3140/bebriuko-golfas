import { build } from 'vite'
import { createHash } from 'node:crypto'
import { copyFileSync, readFileSync, readdirSync, renameSync, writeFileSync, rmSync, mkdirSync } from 'node:fs'
import { extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
mkdirSync('dist-local', {recursive:true})
// zaidimas is one file that works offline. svetaine is the website: the same
// page with the courses of the clubs beside it, each loaded when it is played.
const pages = { modeliai: ['viewer.html','viewer/main.ts'], zaidimas: ['index.html','src/main.ts'],
  svetaine: ['index.html','src/main.ts'] }
const mime = {svg:'image/svg+xml', png:'image/png', jpg:'image/jpeg', jpeg:'image/jpeg',
  webp:'image/webp', avif:'image/avif', gif:'image/gif', ico:'image/x-icon',
  woff2:'font/woff2', woff:'font/woff', glb:'model/gltf-binary'}

function inline(url) {
  if (/^(data:|#)/i.test(url)) return url
  const path = decodeURIComponent(url.split(/[?#]/)[0]).replace(/^\.?\//,'')
  const type = mime[extname(path).slice(1).toLowerCase()]
  if (!type || path.includes('..') || url.includes('://')) throw Error('Nežinomas išteklius ' + url)
  return 'data:' + type + ';base64,' + readFileSync('public/' + path).toString('base64')
}

async function render(name) {
  const [template, entry] = pages[name], web = name==='svetaine'
  // Changes with the courses, so that a browser never pairs a new page with old course files.
  const version = createHash('sha256')
  for (const file of readdirSync('src/course/data').sort()) version.update(readFileSync('src/course/data/'+file))
  const models = {}
  for (const file of readdirSync('public',{recursive:true})) {
    if (/^models\/.*\.glb$/i.test(file)) models['/'+file] = inline(file)
  }
  // Bundle the stylesheet links with the entry so Vite processes relative URLs too.
  let imports = 'import "/scripts/offline.ts";'
  let html = readFileSync(template,'utf8')
    .replace(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/gi, (_,url)=>{
      imports += 'import '+JSON.stringify(url)+';'
      return ''
    })
    .replace(/<script\b[^>]*src="[^"]+"[^>]*>\s*<\/script>/gi,'')
    .replace(/\b(src|href)=(["'])(.*?)\2/gi, (_,attr,q,url)=>attr+'='+q+inline(url)+q)
  const result = await build({
    configFile:false, envDir:false, logLevel:'warn',
    define:{__MODELS__:JSON.stringify(models),__WEB__:web?JSON.stringify(version.digest('hex').slice(0,10)):'false'},
    plugins:[{
      name:'offline-entry',
      resolveId(id){ if(id==='virtual:offline') return '\0offline' },
      load(id){ if(id==='\0offline') return imports+'import "/'+entry+'";' }
    }],
    build:{
      write:false, copyPublicDir:false, assetsInlineLimit:()=>true, cssCodeSplit:false,
      rolldownOptions:{input:'virtual:offline',output:{format:'iife',codeSplitting:false}}
    }
  })
  let js='', css=''
  for(const item of result.output){
    if(item.type==='chunk') js+=item.code
    else if(item.fileName.endsWith('.css')) css+=item.source
    else throw Error('Neįterptas failas '+item.fileName)
  }
  css=css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi,(_,q,url)=> 'url("'+inline(url)+'")')
  const escape = s=>s.replace(/<\/(script|style)/gi, match=>'<\\'+match.slice(1))
  const policy = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src "+(web?"'self' ":'')+"data: blob:; manifest-src 'self'; connect-src "+(web?"'self' ":'')+"data: blob:; font-src data:; media-src data: blob:"
  html=html.replace('<head>', '<head><meta http-equiv="Content-Security-Policy" content="'+policy+'">')
    .replace('</head>',()=>'<style>'+escape(css)+'</style></head>')
    .replace('</body>',()=>'<script>'+escape(js)+'</script></body>')
  if(web){
    // An icon for the home screen of a phone, and a preview for shared links.
    const title='Bebriuko kalėdinis žaidimas',about='Kalėdinis golfas tikrose Lietuvos aikštėse: 4 klubai, 72 duobutės'
    html=html.replace('</title>',()=>'</title><link rel="manifest" href="programa.webmanifest"><link rel="apple-touch-icon" href="ikona.png"><meta name="theme-color" content="#07382f">'+
      `<meta name="description" content="${about}"><meta property="og:title" content="${title}"><meta property="og:description" content="${about}">`)
    mkdirSync('site/aikstes',{recursive:true})
    for(const file of readdirSync('src/course/data'))copyFileSync('src/course/data/'+file,'site/aikstes/'+file)
  }
  if(web){
    copyFileSync('public/ikona.png','site/ikona.png')
    writeFileSync('site/programa.webmanifest',JSON.stringify({name:'Bebriuko kalėdinis žaidimas',short_name:'Bebriukas',lang:'lt',start_url:'./',
      display:'standalone',background_color:'#07382f',theme_color:'#07382f',icons:[{src:'ikona.png',sizes:'512x512',type:'image/png',purpose:'any'}]}))
  }
  const target=web?resolve('site/index.html'):resolve('dist-local',name+'.html')
  const temp=target+'.'+process.pid+'.tmp'
  try {
    writeFileSync(temp,html)
    renameSync(temp,target)
  } finally { rmSync(temp,{force:true}) }
  console.log(target)
}

for(const name of process.argv.length>2 ? process.argv.slice(2) : ['modeliai','zaidimas']){
  try { await render(name) }
  catch(error){ console.error(name,error); process.exitCode=1 }
}
