import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {Script} from 'node:vm'
const file=name=>new URL(name,import.meta.url)
let html=readFileSync(file('index.html'),'utf8')
for (const ext of ['js','css']) {
  const start='/* studio desks '+ext+' */',end='/* end studio desks '+ext+' */'
  if(html.split(start).length!==2||html.split(end).length!==2)throw Error('Missing or duplicate integration markers')
  const source=readFileSync(file('desks.'+ext),'utf8')
  if(/<\/(script|style)/i.test(source))throw Error('Invalid embedded code')
  html=html.slice(0,html.indexOf(start)+start.length)+'\n'+source+'\n'+html.slice(html.indexOf(end))
}
const script=html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>'))
new Script(script)
const hash=createHash('sha256').update(script).digest('base64')
if(!html.match(/script-src 'sha256-[^']+'/))throw Error('Check Studio CSP')
html=html.replace(/script-src 'sha256-[^']+'/,()=> "script-src 'sha256-"+hash+"'")
writeFileSync(file('index.html'),html)
