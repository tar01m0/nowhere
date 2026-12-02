import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { scene, camera, renderer } from './core.js';

let composer;
try {
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene,camera));
  const ao = new GTAOPass(scene,camera,innerWidth,innerHeight);
  ao.updateGtaoMaterial({radius:0.35,distanceExponent:1.3,thickness:0.3,scale:1,samples:16});
  ao.blendIntensity=0.65;
  composer.addPass(ao);
  composer.addPass(new OutputPass());
} catch(error) {
  console.warn('Postprocessing unavailable',error);
  composer?.dispose();
  composer=null;
}
export function renderFrame(){
  if(composer){
    try {composer.render();return;}
    catch(error){console.warn('Postprocessing disabled',error);composer=null;}
  }
  renderer.render(scene,camera);
}
export function resizePostprocessing(){composer?.setSize(innerWidth,innerHeight);}
