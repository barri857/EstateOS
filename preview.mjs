import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {join,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('./public/',import.meta.url));
const mime={'.js':'text/javascript; charset=utf-8','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.webmanifest':'application/manifest+json','.png':'image/png','.svg':'image/svg+xml'};
const allowed=new Set(['index.html','app.js','quick-call.js','complexes.js','fees.js','style.css','sw.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png']);
http.createServer(async(req,res)=>{
 const path=new URL(req.url,'http://127.0.0.1').pathname;
 if(path.startsWith('/api/')){res.writeHead(503,{'Content-Type':'application/json'});return res.end(JSON.stringify({error:'Local device-only preview'}))}
 const name=path==='/'?'index.html':path.slice(1);
 if(!allowed.has(name)){res.writeHead(404);return res.end('Not found')}
 try{const b=await readFile(join(root,name));res.writeHead(200,{'Content-Type':mime[extname(name)]||'application/octet-stream','Cache-Control':'no-store'});res.end(b)}catch{res.writeHead(404);res.end('Not found')}
}).listen(4182,'127.0.0.1',()=>console.log('EstateOS V2 device preview: http://127.0.0.1:4182'));
