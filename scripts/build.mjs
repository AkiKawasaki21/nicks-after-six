import { build } from 'esbuild';
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const read = path => readFile(path,'utf8');
const encoded = async path => (await readFile(path)).toString('base64');
const { outputFiles } = await build({
  entryPoints: ['src/main.js'], bundle:true, format:'iife', target:'es2020',
  minify:true, write:false, legalComments:'inline',
});
const assets = 'src/assets/';
const images = {};
for (const key of ['block','poster',...(await readdir(assets+'food'))
  .filter(file=>file.endsWith('.webp')).map(file=>'food/'+file.slice(0,-5))]) {
  images[key] = 'data:image/webp;base64,' + await encoded(assets+key+'.webp');
}
const faces = {Bang:'Bangers-Regular',Sign:'Yellowtail-Regular',Cond:'BarlowCondensed-Bold',Body:'Barlow-SemiBold'};
let fonts='';
for(const [name,file] of Object.entries(faces)){
  fonts += '@font-face{font-family:'+name+';src:url(data:font/ttf;base64,'+await encoded(assets+file+'.ttf')+') format("truetype");font-display:swap}\n';
}
const notices = await Promise.all(['node_modules/three/LICENSE',...(await readdir(assets))
  .filter(p=>p.endsWith('.txt')).map(p=>assets+p)].map(read));
const css = await read("src/style.css");
const doc = (await read('src/template.html'))
  .replace('/* FONTS */',()=>fonts).replace('/* STYLE */',()=>css)
  .replace('<!-- ASSETS -->',()=>'<script type="application/json" id="assets">'+JSON.stringify(images)+'</script>')
  .replace('/* APP */',()=>outputFiles[0].text.replace(/<\/script/gi, '<\\/script'))
  .replace('<!-- NOTICES -->',()=>'<script type="text/plain" id="licenses">'+notices.join('\n')+'</script>');
await writeFile('index.html',doc);
await mkdir('Pop-Menu',{recursive:true});
await writeFile('Pop-Menu/Nicks-After-Six.html',doc);
console.log('Built the offline site in index.html and Pop-Menu/Nicks-After-Six.html');
