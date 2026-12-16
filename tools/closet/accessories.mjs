// Generate thumbnails from the actual run-time meshes, including the
// hair-only views. No mock icons or separate display models.
import { buildSync } from 'esbuild';
import { chromium } from 'playwright-core';
import { writeFileSync, readFileSync } from 'node:fs';
import { hairstyles, bags, assetIds, outfits } from './catalog.mjs';
import { assemble, read } from './assemble.mjs';
const b = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
);
try {
  const p = await b.newPage();
  const source = buildSync({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import * as T from 'three';
 import {hangingBag} from './tools/study/bags.js';
 import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
 renderer.setSize(288,288);
 const scene=new T.Scene();
 scene.add(new T.HemisphereLight(0xfff9ef,0xffe4cd,1.64));
 for(const [x,y,z,c,f] of [[-2,4,3,0xfff4df,2.12],[3,1,4,0xeaf4ff,1.06],[2,3,-3,0xffd9b6,2.1]]){
   const l=new T.DirectionalLight(c,f);l.position.set(x,y,z); scene.add(l);
 }
 window.render=async(id,base)=>{
   let model;
   if(base){
     const bytes=Uint8Array.from(atob(base),ch=>ch.charCodeAt());
     const gltf=await new GLTFLoader().parseAsync(bytes.buffer,'');
     model=gltf.scene;
     model.traverse(o=>{if(o.isMesh&&!o.name.startsWith('Hair_'))o.visible=false});
     scene.add(model);
   }else model=hangingBag(scene,id);
   model.updateMatrixWorld(true);
   const bounds=new T.Box3();
   model.traverse(o=>{if(o.visible&&o.isMesh)bounds.expandByObject(o)});
   const c=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
   const half=Math.max(size.y,size.x)*.56;
   const camera=new T.OrthographicCamera(-half,half,half,-half,.01,12);
   camera.position.copy(c).add(new T.Vector3(-1.3,.62,4));
   camera.lookAt(c);
   renderer.render(scene,camera);
   scene.remove(model);
   return renderer.domElement.toDataURL('image/png').split(',')[1];
 };
 `,
    },
    bundle: true,
    write: false,
    format: 'iife',
    minify: true,
  }).outputFiles[0].text;
  await p.addScriptTag({ content: source });
  for (const { id, source } of [...bags.items, ...hairstyles.items]) {
    if (process.argv.includes('--fringe') && source !== 'fringe') continue;
    if (process.argv.includes('--bags') && source) continue;
    const asset = (key) => readFileSync('assets/wardrobe/' + key + '.glb');
    let base = source ? asset(source).toString('base64') : null;
    if (source === 'fringe') {
      const choice = { ...outfits.find((l) => l.person === '06'), hair: id };
      const files = Object.fromEntries(assetIds(choice).map((key) => [key, read(asset(key))]));
      base = Buffer.from(assemble(files, choice)).toString('base64');
    }
    const data = await p.evaluate(([id, base]) => window.render(id, base), [id, base]);
    writeFileSync('assets/wardrobe/thumbs/' + id + '.png', Buffer.from(data, 'base64'));
  }
} finally {
  await b.close();
}
