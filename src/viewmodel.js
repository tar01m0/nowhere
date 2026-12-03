import * as THREE from 'three';
import { camera } from './core.js';
import { createWeaponModel } from './weapon-model.js';

const { root: gun, magazine, setRounds, supportHand, flash, slide, casePort, art } = createWeaponModel(camera);
gun.position.set(.25, -.24, -.59);

const flashMesh = new THREE.Mesh(
  new THREE.IcosahedronGeometry(.058),
  new THREE.MeshBasicMaterial({ color: 0xffd69c })
);
flashMesh.position.copy(flash.position);
flashMesh.scale.set(.68, .68, 1.75);
flashMesh.visible = false;
gun.add(flashMesh);

export { gun, magazine, setRounds, supportHand, flash, slide, casePort, art, flashMesh };
