import { build } from 'esbuild';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { launchChrome } from './browser.mjs';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const {outputFiles} = await build({
  stdin:{
    resolveDir:process.cwd(),
    contents:`
      import { Box3, Vector3 } from 'three';
      import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
      import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
      import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
      import { makeTruck } from './src/truck.js';
      window.exportVan=async()=>{
        const {truck,body}=makeTruck(document.querySelector('#block'));
        // Camera-facing glow sprites and street contact shadows belong to the
        // interactive scene. Keep only the physical truck in the exchange file.
        truck.remove(...truck.children.filter(part=>part.isMesh));
        body.remove(...body.children.filter(part=>part.isSprite));
        const geometries=new Map();
        let count=0;
        truck.traverse(part=>{
          if(!part.isMesh)return;
          const geom=part.geometry;
          if(!geometries.has(geom))geometries.set(geom,mergeVertices(geom,0.00001));
          part.geometry=geometries.get(geom);
          if(!part.material.name)part.material.name='Finish '+String(++count).padStart(2,'0');
          part.name=part.material.name;
        });
        const binary=await new GLTFExporter().parseAsync(truck,{binary:true,trs:true});
        const {scene}=await new GLTFLoader().parseAsync(binary,'');
        const size=new Box3().setFromObject(scene).getSize(new Vector3()).toArray();
        let wheels=0,meshes=0,paint=false;
        scene.traverse(part=>{
          if(/wheel$/i.test(part.name))wheels++;
          if(!part.isMesh)return;
          meshes++;
          if(part.material.name==='Painted service side'&&part.material.map?.image.width>2000)paint=true;
        });
        if(wheels!==4||!paint||meshes<25||size[0]<7||size[1]<3||size[2]<3||!size.every(Number.isFinite))
          throw new Error('Truck round trip failed '+JSON.stringify({wheels,meshes,paint,size}));
        const data=await new Promise((resolve,reject)=>{
          const reader=new FileReader();
          reader.onload=()=>resolve(reader.result.split(',')[1]);
          reader.onerror=reject;
          reader.readAsDataURL(new Blob([binary]));
        });
        return {size,wheels,meshes,data};
      };
    `
  },
  bundle:true,write:false,format:'iife',minify:true,target:'es2020'
});
const browser=await launchChrome();
try{
  const page=await browser.newPage({reducedMotion:'reduce'});
  await page.goto(new URL('../index.html',import.meta.url).href);
  await page.waitForSelector('body.ready');
  await page.addScriptTag({content:outputFiles[0].text});
  const {data,...validation}=await page.evaluate(()=>window.exportVan());
  await writeFile('Nicks-Sandwich-Truck.glb',Buffer.from(data,'base64'));
  console.log('Wrote Nicks-Sandwich-Truck.glb and checked it in GLTFLoader.',validation);
}finally{
  await browser.close();
}
