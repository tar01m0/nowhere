import * as T from 'https://cdn.jsdelivr.net/npm/three@0.175.0/build/three.module.js';
import {scene,camera} from './core.js';
import {walls} from './world.js';
import {sound} from './audio.js';
export const run={health:100,reserve:24,ended:false,kills:0,collected:0};
const enemies=[], supplies=[];
const valid=(x,z)=>Math.abs(x)<22.8&&Math.abs(z)<22.8&&!walls.some(w=>Math.abs(x-w.x)<w.w/2+.38&&Math.abs(z-w.z)<w.d/2+.38);
function clear(a,b){const n=Math.ceil(a.distanceTo(b)*3);for(let i=1;i<n;i++){const t=i/n;if(!valid(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t))return false;}return true;}
function spot(min){for(let i=0;i<1000;i++){const x=Math.random()*42-21,z=Math.random()*42-21;if(valid(x,z)&&Math.hypot(x,z-2)>min&&enemies.every(e=>Math.hypot(x-e.root.position.x,z-e.root.position.z)>3))return new T.Vector3(x,0,z);}return new T.Vector3(3,0,3);}
const bodyMat=new T.MeshStandardMaterial({color:0x292724,roughness:.96});
const headMat=new T.MeshStandardMaterial({color:0x827969,roughness:.92});
function piece(root,geo,mat,x,y,z){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;root.add(m);return m;}
for(let i=0;i<5;i++){const root=new T.Group();root.position.copy(spot(12));const torso=piece(root,new T.CapsuleGeometry(.22,.62,4,8),bodyMat,0,1.19,0);torso.scale.set(1,.95,.68);piece(root,new T.SphereGeometry(.18,12,8),headMat,0,1.91,0).scale.set(.85,1.23,.9);const limbs=[];for(const side of [-1,1]){const a=piece(root,new T.CapsuleGeometry(.075,.57,4,8),bodyMat,side*.31,1.10,0);const b=piece(root,new T.CapsuleGeometry(.105,.58,4,8),bodyMat,side*.13,.46,0);limbs.push(a,b);}scene.add(root);enemies.push({root,limbs,hp:3,alert:false,phase:Math.random()*6,angle:Math.random()*6,turn:0,cooldown:0});}
for(let i=0;i<4;i++){const root=new T.Group();root.position.copy(spot(5));piece(root,new T.BoxGeometry(.27,.13,.18),new T.MeshStandardMaterial({color:0x535b37,roughness:.8}),0,.085,0);piece(root,new T.BoxGeometry(.23,.016,.15),new T.MeshStandardMaterial({color:0xb8a86e}),0,.157,0);scene.add(root);supplies.push(root);}
const exit=new T.Group();exit.position.copy(spot(19));piece(exit,new T.BoxGeometry(1.1,2.2,.13),new T.MeshStandardMaterial({color:0x304b42,roughness:.8}),0,1.1,0);piece(exit,new T.BoxGeometry(.85,.24,.08),new T.MeshStandardMaterial({color:0x9cfec7,emissive:0x32d77b,emissiveIntensity:2}),0,2.36,.01);const light=new T.PointLight(0x62ff9d,12,5);light.position.y=1.9;exit.add(light);scene.add(exit);
const status=document.createElement('div');status.id='survivalStatus';status.style.cssText='position:fixed;top:18px;left:18px;color:#eee;font:12px monospace;z-index:2;pointer-events:none;text-shadow:0 1px 4px black';status.textContent='緑の標識を探して脱出せよ';document.body.append(status);
const hurt=document.createElement('div');hurt.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:2;box-shadow:inset 0 0 120px 35px #8b1616;opacity:0';document.body.append(hurt);
let notice=0;
function say(s){status.textContent=s;notice=3;}
function finish(win){if(run.ended)return;run.ended=true;document.exitPointerLock?.();const menu=document.querySelector('#menu');menu.style.display='grid';menu.querySelector('h1').textContent=win?'ESCAPED':'LOST';menu.querySelector('article p').textContent='撃退 '+run.kills+' / 物資回収 '+run.collected;const button=document.querySelector('#start');button.textContent='RETRY';button.onclick=()=>location.reload();}
export function hitEntity(ray,worldDistance){const live=enemies.filter(e=>e.hp>0);const hits=ray.intersectObjects(live.map(e=>e.root),true);if(!hits.length||hits[0].distance>=worldDistance)return false;const e=live.find(e=>e.root===hits[0].object.parent);if(!e)return false;e.alert=true;e.hp--;if(e.hp<=0){e.root.visible=false;scene.remove(e.root);run.kills++;}return true;}
export function alertEntities(){for(const e of enemies)if(e.hp>0&&e.root.position.distanceTo(camera.position)<12)e.alert=true;}
export function updateSurvival(dt){if(run.ended)return;notice-=dt;if(notice<=0)status.textContent='';hurt.style.opacity=String((1-run.health/100)*.7);const player=camera.position;
for(const e of enemies){if(e.hp<=0)continue;const p=e.root.position,dist=Math.hypot(player.x-p.x,player.z-p.z);if(dist<9&&clear(p,player))e.alert=true;e.turn-=dt;e.cooldown-=dt;let angle=e.angle;if(e.alert&&clear(p,player))angle=Math.atan2(player.x-p.x,player.z-p.z);else if(e.turn<=0){e.angle+=Math.random()*3-1.5;e.turn=1+Math.random()*2;angle=e.angle;}const speed=e.alert?1.65:.55,dx=Math.sin(angle)*speed*dt,dz=Math.cos(angle)*speed*dt;let moved=false;if(valid(p.x+dx,p.z)){p.x+=dx;moved=true;}if(valid(p.x,p.z+dz)){p.z+=dz;moved=true;}if(!moved){e.angle+=1.7;e.turn=.3;}e.root.rotation.y=angle;e.phase+=dt*speed*5;e.limbs.forEach((m,i)=>m.rotation.x=Math.sin(e.phase+(i<2?0:Math.PI)+(i%2?Math.PI:0))*.24);if(dist<1.15&&e.cooldown<=0&&clear(p,player)){run.health=Math.max(0,run.health-20);e.cooldown=1.5;sound(.18,.2,300);if(!run.health){finish(false);return;}}}
for(let i=supplies.length-1;i>=0;i--){const s=supplies[i];if(Math.hypot(s.position.x-player.x,s.position.z-player.z)<.85){scene.remove(s);supplies.splice(i,1);run.reserve+=12;run.collected++;say('弾薬を回収した');sound(.1,.1,1800);}}
if(Math.hypot(exit.position.x-player.x,exit.position.z-player.z)<1.15)finish(true);
}
