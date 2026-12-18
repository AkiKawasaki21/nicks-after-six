import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const html = new URL('../index.html', import.meta.url);
const port = Number(process.env.PORT || 4317);
createServer(async(req,res) => {
  if(!['/','/index.html'].includes(req.url?.split('?')[0])){
    res.writeHead(404);res.end();return;
  }
  try{
    const file=await readFile(html);
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':file.length,'Cache-Control':'no-store'});
    res.end(file);
  }catch{res.writeHead(500);res.end('Run npm run build first.')}
}).listen(port,'127.0.0.1',()=>console.log('Serving http://127.0.0.1:'+port));
