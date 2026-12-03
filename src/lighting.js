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
// Fixed fixture positions: no light teleportation as the player moves.
for(const p of working){const l=new T.PointLight(0xfff1d7,12,5,2);l.position.copy(p);scene.add(l);}
export function updateShadows(){}
