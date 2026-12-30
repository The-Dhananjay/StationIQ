import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'

const paths = ['index.html','app.js','visuals.js','views.js','engine.js','fixtures.js','styles.css','evaluate.js']
const types = {html:'text/html', js:'text/javascript', css:'text/css'}
const assets = new Map(paths.map(file => ['/' + file, {
  body:readFileSync(new URL(file,import.meta.url)),
  type:types[file.split('.').pop()]
}]))
const port = Number(process.env.PORT || 4317)
createServer((req,res) => {
  const url = req.url.split('?')[0]
  const asset = assets.get(url === '/' ? '/index.html' : url)
  res.setHeader('Content-Security-Policy', "default-src 'self'; connect-src 'none'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Cache-Control','no-store')
  if (!asset || !['GET','HEAD'].includes(req.method)) {
    res.writeHead(404).end()
    return
  }
  res.writeHead(200,{'Content-Type':asset.type+'; charset=utf-8'}).end(asset.body)
}).listen(port,'127.0.0.1',()=>console.log('StationIQ • http://127.0.0.1:'+port))
