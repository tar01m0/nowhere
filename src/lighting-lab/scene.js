import * as THREE from 'three';
import { createSurfaceMaterials, mat } from '../surface-materials.js';

function tile(material, x, y) {
  for (const map of [material.map, material.bumpMap, material.roughnessMap]) {
    map.repeat.set(x, y);
    map.needsUpdate = true;
  }
  return material;
}

export function createLabScene(renderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x242218);
  const surfaces = createSurfaceMaterials(renderer);
  const wallpaper = tile(surfaces.wall, 4, 2);
  const carpet = tile(surfaces.floor, 5, 7);
  const ceiling = tile(surfaces.ceil, 10, 14);
  const plain = new Map([
    [wallpaper, mat(0xb4a16c)],
    [carpet, mat(0x71654b, 1)],
    [ceiling, mat(0xb7b5a6)],
  ]);
  const samples = [];
  const trim = mat(0x494238);
  const housing = mat(0xa8a598, .62, .15);
  const diffuser = new THREE.MeshStandardMaterial({ color: 0xb7b3a1 });

  function box(width, height, depth, x, y, z, material, castShadow = false) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    scene.add(mesh);
    if (plain.has(material)) samples.push([mesh, material]);
    return mesh;
  }

  // Fixed office with a doorway into a narrower corridor.
  box(8, .12, 14, 0, -.06, -2, carpet);
  box(8, .12, 14, 0, 3.18, -2, ceiling);
  box(.16, 3.12, 8, -4, 1.56, 1, wallpaper);
  box(.16, 3.12, 8, 4, 1.56, 1, wallpaper);
  box(8, 3.12, .16, 0, 1.56, 5, wallpaper);
  for (const side of [-1, 1]) {
    box(2.9, 3.12, .18, side * 2.55, 1.56, -3, wallpaper, true);
    box(2.9, .11, .22, side * 2.55, .055, -3, trim);
    box(.16, 3.12, 6, side * 1.1, 1.56, -6, wallpaper);
    box(.19, .11, 6, side * 1.1, .055, -6, trim);
    box(.19, .11, 8, side * 4, .055, 1, trim);
  }
  box(2.2, .8, .18, 0, 2.72, -3, wallpaper, true);
  box(2.2, 3.12, .16, 0, 1.56, -9, wallpaper);
  box(.48, 3.12, .48, -1.6, 1.56, -1.4, wallpaper, true);

  const laminate = mat(0x88724e, .67);
  const metal = mat(0x747775, .38, .25);
  box(1.65, .07, .82, 1.9, .76, -.85, laminate, true);
  for (const x of [1.24, 2.56]) {
    for (const z of [-1.17, -.53]) box(.055, .73, .055, x, .365, z, metal, true);
  }
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.17, 32, 16), mat(0x777b7d, .22, .45));
  ball.position.set(2.1, .965, -.85);
  ball.castShadow = ball.receiveShadow = true;
  scene.add(ball);

  const fill = new THREE.HemisphereLight(0xe0decf, 0x77664a);
  scene.add(fill);
  const lights = [];
  for (const [x, z, targetZ] of [[.9, .8, -1.1], [0, -5.7, -7.1]]) {
    box(1.24, .08, .58, x, 3.075, z, housing);
    box(1.12, .035, .48, x, 3.02, z, diffuser);
    const light = new THREE.SpotLight(0xfff1d7, 45, 9, 1.05, .5, 2);
    light.position.set(x, 2.97, z);
    light.target.position.set(x, 0, targetZ);
    light.shadow.mapSize.set(1024, 1024);
    light.shadow.camera.near = .15;
    light.shadow.normalBias = .025;
    scene.add(light, light.target);
    lights.push(light);
  }

  return { scene, fill, lights, diffuser, plain, samples };
}
