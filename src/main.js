import * as T from 'https://cdn.jsdelivr.net/npm/three@0.175.0/build/three.module.js';
import {scene,camera,renderer} from './core.js';
import {renderFrame,resizePostprocessing} from './postprocessing.js';
import {walls} from './world.js';
import {updateShadows} from './lighting.js';
import {gun,flash,flashMesh} from './viewmodel.js';
import {initAudio,sound} from './audio.js';
import {run,hitEntity,alertEntities,updateSurvival} from './survival.js';
let keys={},yaw=0,pitch=0,active=false,aim=false,rounds=12,heat=0,jam=false,action='',until=0,kick=0,flashTime=0,step=0;
camera.position.set(0,1.65,2);
const hint=document.querySelector('#hint'),menu=document.querySelector('#menu');
function msg(s){hint.textContent=s;setTimeout(()=>{if(hint.textContent===s)hint.textContent=''},1700)}
function begin(a,ms){if(action)return;action=a;until=performance.now()+ms;sound(.15,.13,3500)}
function fire(){
 if(!active||action||run.ended)return;
 if(jam||!rounds){sound(.12,.07,2200);return}
 if(Math.random()<Math.pow(heat,3)*.22){jam=true;sound(.15,.09,1400);msg('動作不良');return}
 rounds--;heat=Math.min(1,heat+.13);kick=.19;flashTime=performance.now()+65;sound(1,.36,2500);setTimeout(()=>sound(.13,.4,900),75);
 let ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(),camera);
 let hits=ray.intersectObjects(scene.children,false);let hit=hits.find(h=>h.distance>.05&&h.object.isMesh&&!h.object.material?.transparent);
 alertEntities();if(hitEntity(ray,hit?.distance??Infinity))return;
 if(hit){let dot=new T.Mesh(new T.CircleGeometry(.035,9),new T.MeshBasicMaterial({color:0x252019,polygonOffset:true,polygonOffsetFactor:-2}));dot.position.copy(hit.point).addScaledVector(hit.face.normal,.009);dot.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),hit.face.normal);scene.add(dot);setTimeout(()=>{scene.remove(dot);dot.geometry.dispose();dot.material.dispose()},45000)}
}
document.querySelector('#start').onclick=()=>{initAudio();renderer.domElement.requestPointerLock()};
document.addEventListener('pointerlockchange',()=>{active=document.pointerLockElement===renderer.domElement;menu.style.display=active?'none':'grid';keys={};aim=false});
document.addEventListener('pointerlockerror',()=>document.querySelector('#error').textContent='ポインターロックを許可してください。');
document.addEventListener('mousemove',e=>{if(active){yaw-=e.movementX*.002;pitch=T.MathUtils.clamp(pitch-e.movementY*.002,-1.4,1.4)}});
document.addEventListener('keydown',e=>{keys[e.code]=true;if(!active||e.repeat)return;if(e.code==='KeyR'&&run.reserve>0&&rounds<12)begin('reload',1050);if(e.code==='KeyF')begin('recover',650);if(e.code==='KeyV'){begin('inspect',1200);msg('残弾の確認：'+rounds+' / 12 ・予備 '+run.reserve)}});
document.addEventListener('keyup',e=>keys[e.code]=false);
document.addEventListener('mousedown',e=>{if(e.button===0)fire();if(e.button===2)aim=true});
document.addEventListener('mouseup',e=>{if(e.button===2)aim=false});
document.addEventListener('contextmenu',e=>e.preventDefault());
function valid(x,z){return !walls.some(w=>Math.abs(x-w.x)<w.w/2+.28&&Math.abs(z-w.z)<w.d/2+.28)}
let clock=new T.Clock();
function loop(){
 requestAnimationFrame(loop);let dt=Math.min(clock.getDelta(),.05),now=performance.now();
 if(active&&!run.ended){
 let x=(keys.KeyD?1:0)-(keys.KeyA?1:0),z=(keys.KeyS?1:0)-(keys.KeyW?1:0),moving=x||z;let speed=keys.KeyC?1.5:keys.ShiftLeft?4.8:2.8;
 let v=new T.Vector3(x,0,z).normalize().applyAxisAngle(new T.Vector3(0,1,0),yaw).multiplyScalar(speed*dt);
 if(valid(camera.position.x+v.x,camera.position.z))camera.position.x+=v.x;
 if(valid(camera.position.x,camera.position.z+v.z))camera.position.z+=v.z;
 step+=moving?dt*speed*3:0;
 if(moving&&Math.floor(step/3.14)!==Math.floor((step-dt*speed*3)/3.14))sound(.09,.12,500);
 camera.position.y=T.MathUtils.lerp(camera.position.y,(keys.KeyC?1.05:1.65)+(moving?Math.sin(step)*.025:0),dt*12);
 camera.rotation.set(pitch,yaw,moving?Math.sin(step*.5)*.004:0,'YXZ');
 heat=Math.max(0,heat-dt*.045);
 if(action&&now>=until){if(action==='reload'){const n=Math.min(12-rounds,run.reserve);rounds+=n;run.reserve-=n;}if(action==='recover')jam=false;action='';sound(.13,.1,3200)}
 kick*=Math.exp(-dt*17);
 let targetX=aim?0:.25,targetY=aim?-.105:-.25;
 gun.position.lerp(new T.Vector3(targetX,targetY+(moving?Math.sin(step)*.012:0)-(action==='reload'?.22:0),-.52+kick),dt*15);
 gun.rotation.x=T.MathUtils.lerp(gun.rotation.x,kick*.9+(action==='reload'?.7:0),dt*18);
 gun.rotation.z=T.MathUtils.lerp(gun.rotation.z,action==='inspect'?-.65:action==='recover'?.25:0,dt*12);
 camera.fov=T.MathUtils.lerp(camera.fov,aim?57:72,dt*10);camera.updateProjectionMatrix();updateSurvival(dt);
 }
 flash.intensity=now<flashTime?7:0;flashMesh.visible=now<flashTime;updateShadows();renderFrame()
}
loop();
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);resizePostprocessing()});
