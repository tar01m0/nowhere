import * as T from 'https://cdn.jsdelivr.net/npm/three@0.175.0/build/three.module.js';
import {scene} from './core.js';
import {mat,wall,floor,ceil,trim} from './materials.js';
const walls=[];function box(w,h,d,x,y,z,m,parent=scene){let o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}box(48,.2,48,0,-.1,0,floor);box(48,.2,48,0,3.25,0,ceil);function barrier(x,z,w,d){let wm=wall.clone();wm.map=wall.map.clone();wm.bumpMap=wall.bumpMap.clone();wm.map.repeat.set(Math.max(w,d)/1.2,2);wm.bumpMap.repeat.copy(wm.map.repeat);box(w,3.2,d,x,1.6,z,wm);box(w+.015,.11,d+.015,x,.055,z,trim);walls.push({x,z,w,d})}barrier(0,-23.8,48,.4);barrier(0,23.8,48,.4);barrier(-23.8,0,.4,48);barrier(23.8,0,.4,48);for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){if(i===0&&j===0)continue;let x=i*6,z=j*6;let n=((i*19+j*13+1000)%5);if(n<2)barrier(x,z,4.4,.24);else if(n<4)barrier(x,z,.24,4.4);else barrier(x,z,.8,.8)}
const laminate=mat(0x9b8360,.58), legs=mat(0x55534b,.42,.35), edgeMat=mat(0x534732,.65);
function table(x,z){
  box(1.55,.055,.78,x,.76,z,laminate);
  box(1.57,.025,.80,x,.73,z,edgeMat);
  for(const dx of [-.68,.68])for(const dz of [-.31,.31])box(.045,.72,.045,x+dx,.36,z+dz,legs);
  walls.push({x,z,w:1.55,d:.78});
}
table(2.3,-2.4);table(-3.1,2.5);
const plate=mat(0xb8b4a2,.72), slot=mat(0x35352d,.85);
for(const w of walls.slice(4,20)){
 if(w.w>2){box(.115,.075,.012,w.x,.33,w.z+w.d/2+.009,plate); for(const dx of [-.023,.023])box(.008,.026,.003,w.x+dx,.33,w.z+w.d/2+.017,slot);}
}
const aoCanvas=document.createElement('canvas');aoCanvas.width=128;aoCanvas.height=16;const ac=aoCanvas.getContext('2d');let ag=ac.createLinearGradient(0,0,0,16);ag.addColorStop(0,'rgba(27,20,10,.60)');ag.addColorStop(1,'rgba(27,20,10,0)');ac.fillStyle=ag;ac.fillRect(0,0,128,16);const aoTex=new T.CanvasTexture(aoCanvas);const aoMat=new T.MeshBasicMaterial({map:aoTex,transparent:true,depthWrite:false,side:T.DoubleSide});for(const w of walls.slice(0,-2)){for(const side of [-1,1]){let o=new T.Mesh(new T.PlaneGeometry(w.w,.52),aoMat);o.rotation.x=-Math.PI/2;o.rotation.z=side===1?Math.PI:0;o.position.set(w.x,.004,w.z+side*(w.d/2+.26));scene.add(o);let q=new T.Mesh(new T.PlaneGeometry(w.d,.52),aoMat);q.rotation.x=-Math.PI/2;q.rotation.z=side===1?Math.PI/2:-Math.PI/2;q.position.set(w.x+side*(w.w/2+.26),.005,w.z);scene.add(q)}}
export { walls,box };