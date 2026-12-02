import * as T from 'three';
import {scene} from './core.js';
import {mat,wall,floor,ceil} from './materials.js';
export const walls=[], fixtures=[], cells=new Set();
const size=2, origin=-22;
const key=(x,z)=>x+','+z;
function room(x,z,w,d){for(let i=x;i<x+w;i++)for(let j=z;j<z+d;j++)cells.add(key(i,j));}
room(9,10,5,4);room(10,6,2,5);room(5,4,7,3);room(3,6,3,6);
room(2,11,6,5);room(7,13,4,2);room(11,13,2,4);room(11,16,7,4);
room(16,8,3,9);room(12,7,6,3);room(13,3,5,5);room(17,1,3,4);
room(4,2,3,3);room(7,2,2,3);room(3,9,2,3);room(14,11,3,2);
const center=i=>origin+i*size+size/2;
export const spawnPoints=[...cells].map(k=>{const [i,j]=k.split(',').map(Number);return new T.Vector3(center(i),0,center(j))});
export const exitPosition=new T.Vector3(center(19),0,center(1)-.72);
export function box(w,h,d,x,y,z,m,parent=scene){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
const base=mat(0x494238,.68);
function tiled(source,x,y){const m=source.clone();for(const name of ['map','bumpMap','roughnessMap'])if(source[name]){m[name]=source[name].clone();m[name].repeat.set(x,y);m[name].needsUpdate=true;}return m;}
function barrier(x,z,w,d){const m=tiled(wall,Math.max(w,d)/1.2,2);box(w,3.12,d,x,1.56,z,m);box(w+.025,.105,d+.025,x,.0525,z,base);walls.push({x,z,w,d});}
const floorMat=tiled(floor,1,1),ceilingMat=tiled(ceil,3,3);
for(const k of cells){const [i,j]=k.split(',').map(Number),x=center(i),z=center(j);const f=box(2,.12,2,x,-.06,z,floorMat);f.castShadow=false;box(2,.1,2,x,3.17,z,ceilingMat);
for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]])if(!cells.has(key(i+di,j+dj)))barrier(x+di,z+dj,di?.16:2.16,dj?.16:2.16);
if((i+j)%3===0)fixtures.push(new T.Vector3(x,2.98,z));}
const frame=mat(0x333b37,.44,.35), door=mat(0x46594f,.55,.12), inset=mat(0x18251f,.7);
const ex=exitPosition.x,ez=exitPosition.z;
box(1.27,2.32,.12,ex,1.16,ez,frame);
box(1.12,2.19,.15,ex,1.095,ez+.07,door);
box(.15,.43,.02,ex+.24,1.63,ez+.16,inset);
box(.97,.09,.07,ex,1.02,ez+.18,frame);
box(.04,.21,.1,ex+.42,1.02,ez+.19,frame);
const sign=document.createElement('canvas');sign.width=512;sign.height=128;const ctx=sign.getContext('2d');ctx.fillStyle='#164f38';ctx.fillRect(0,0,512,128);ctx.fillStyle='#dcffe7';ctx.font='bold 76px sans-serif';ctx.textAlign='center';ctx.fillText('EXIT',256,91);const signMap=new T.CanvasTexture(sign);signMap.colorSpace=T.SRGBColorSpace;
box(.85,.22,.08,ex,2.53,ez+.09,new T.MeshBasicMaterial({map:signMap}));
const light=new T.PointLight(0x8bffc5,3,3);light.position.set(ex,2.5,ez+.35);scene.add(light);
const laminate=mat(0x826e50,.68),metal=mat(0x676963,.48,.4);
function desk(x,z){box(1.6,.055,.8,x,.75,z,laminate);for(const dx of [-.68,.68])for(const dz of [-.3,.3])box(.045,.72,.045,x+dx,.36,z+dz,metal);walls.push({x,z,w:1.6,d:.8});}
desk(center(3),center(13));desk(center(14),center(17));
export function walkable(x,z,r=.28){const i=Math.floor((x-origin)/size),j=Math.floor((z-origin)/size);return cells.has(key(i,j))&&!walls.some(w=>Math.abs(x-w.x)<w.w/2+r&&Math.abs(z-w.z)<w.d/2+r);}
