import * as THREE from 'three';
import { scene } from './core.js';
import { box, runMap } from './world.js';
import { worldX, worldZ, areas } from './stage-layout.js';
import { buildMaterials as m } from './stage-surfaces.js';

scene.background.setHex(0x211c13);
scene.fog.color.copy(scene.background);
scene.fog.density = .029;
scene.add(new THREE.HemisphereLight(0xe2dbc1, 0x65543b, .44));
const dark = new THREE.MeshBasicMaterial({ color: 0x36362c });
const amber = new THREE.MeshBasicMaterial({ color: 0xf9e6bf });
const green = new THREE.MeshBasicMaterial({ color: 0xb2dbbd });
for (const fitting of runMap.fixtures) {
  const x = worldX(fitting.x), z = worldZ(fitting.z), y = areas[fitting.area].height - .06;
  const exit = fitting.id === runMap.exitRoom;
  const body = box(1.38, .07, .45, x, y, z, m.steel);
  body.castShadow = false;
  const bulb = box(1.22, .014, .363, x, y - .041, z, fitting.live ? (exit ? green : amber) : dark);
  bulb.castShadow = false;
  if (!fitting.live) continue;
  const light = new THREE.PointLight(exit ? 0xb9dfb7 : 0xffe6b8, exit ? 19 : 17.5, 8.1, 2);
  light.position.set(x, y - .15, z);
  scene.add(light);
}
