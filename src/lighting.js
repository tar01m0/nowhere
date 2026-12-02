import * as T from 'three';
import {scene,camera} from './core.js';
import {box,fixtures} from './world.js';
import {mat} from './materials.js';
scene.add(new T.HemisphereLight(0xe0decf,0x77664a,.48));
const housing=mat(0xaaa79b,.62,.15), trim=mat(0x55554e,.7), diffuser=new T.MeshStandardMaterial({color:0xf4f2dc,emissive:0xfff3da,emissiveIntensity:2.6});
const dim=new T.MeshStandardMaterial({color:0x7e7c6f,roughness:.8});
const working=fixtures.filter((p,i)=>{
  const on=i%11!==7;
  const f=box(1.24,.08,.58,p.x,3.075,p.z,housing);f.castShadow=false;
  const panel=box(1.12,.035,.48,p.x,3.02,p.z,on?diffuser:dim);panel.castShadow=false;
  for(const x of [-.58,.58]){const e=box(.035,.045,.52,p.x+x,3.015,p.z,trim);e.castShadow=false;}
  return on;
});
const lights=Array.from({length:5},()=>{
 const l=new T.SpotLight(0xfff1d7,57,9,1.34,.65,2);l.castShadow=true;l.shadow.mapSize.set(1024,1024);l.shadow.camera.near=.12;l.shadow.camera.far=9;l.shadow.normalBias=.025;l.shadow.bias=-.0001;scene.add(l,l.target);return l;
});
let last='';
export function updateShadows(){
 const cell=Math.floor(camera.position.x)+':'+Math.floor(camera.position.z);
 if(cell===last)return;last=cell;
 const nearest=[...working].sort((a,b)=>a.distanceToSquared(camera.position)-b.distanceToSquared(camera.position));
 lights.forEach((l,i)=>{const p=nearest[i];l.position.copy(p);l.target.position.set(p.x,0,p.z);});
}
