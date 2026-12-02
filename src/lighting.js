import * as T from 'https://cdn.jsdelivr.net/npm/three@0.175.0/build/three.module.js';
import {scene,camera} from './core.js';
import {box} from './world.js';
import {mat} from './materials.js';
scene.add(new T.HemisphereLight(0xe3dfd1,0x71654a,.48));
const fixtures=[];
const housing=mat(0x77766c,.6,.15), diffuser=new T.MeshStandardMaterial({color:0xf8f5de,emissive:0xfff5ce,emissiveIntensity:3.0});
for(let x=-18;x<=18;x+=6)for(let z=-18;z<=18;z+=6){
 box(1.65,.09,.62,x,3.10,z,housing);const panel=box(1.52,.045,.52,x,3.035,z,diffuser);panel.castShadow=false;
 for(let j=-3;j<=3;j++){const grille=box(.012,.018,.51,x+j*.20,3.003,z,housing);grille.castShadow=false;}
 fixtures.push(new T.Vector3(x,2.99,z));
}
const lights=Array.from({length:6},(_,i)=>{
 const l=new T.SpotLight(0xfff4df,85,13,1.23,.85,2);l.castShadow=i<3;
 if(l.castShadow){l.shadow.mapSize.set(1024,1024);l.shadow.camera.near=.15;l.shadow.camera.far=13;l.shadow.bias=-.00015;l.shadow.normalBias=.018;}
 scene.add(l,l.target);return l;
});
let previousCell='';
function updateShadows(){
 const cell=`${Math.round(camera.position.x/2)}:${Math.round(camera.position.z/2)}`;
 if(cell===previousCell)return;previousCell=cell;
 const nearest=[...fixtures].sort((a,b)=>a.distanceToSquared(camera.position)-b.distanceToSquared(camera.position));
 lights.forEach((l,i)=>{l.position.copy(nearest[i]);l.target.position.set(l.position.x,0,l.position.z);});
}
export { updateShadows };