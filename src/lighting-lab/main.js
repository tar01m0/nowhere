import * as THREE from 'three';
import { createLabScene } from './scene.js';
import { createVhsPreview } from './vhs.js';

const viewport = document.querySelector('#viewport');
const form = document.querySelector('#controls');
const status = document.querySelector('#status');
const controls = form.elements;
const playtest = document.querySelector('#playtest');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
viewport.append(renderer.domElement);

const camera = new THREE.PerspectiveCamera(64, 1, .05, 30);
const { scene, fill, lights, diffuser, plain, samples } = createLabScene(renderer);
let vhs;
const views = {
  room: [[-2.65, 1.62, 4.5], [.5, 1.27, -2.8]],
  corridor: [[0, 1.62, -3.6], [.15, 1.34, -8.8]],
  surface: [[2.85, 1.12, 1.05], [1.7, .3, -1.65]],
};
const presets = {
  office: { color: 0xfff1d7, intensity: 46 },
  warm: { color: 0xffad62, intensity: 32 },
  off: { color: 0xfff1d7, intensity: 0 },
};

function render() {
  const [position, target] = views[controls.view.value];
  camera.position.set(...position);
  camera.lookAt(...target);
  const preset = presets[controls.lighting.value];
  for (const light of lights) {
    light.color.setHex(preset.color);
    light.intensity = preset.intensity;
    light.castShadow = controls.shadows.checked;
  }
  diffuser.emissive.setHex(preset.color);
  diffuser.emissiveIntensity = preset.intensity > 0 ? 2.6 : 0;

  for (const [mesh, textured] of samples) {
    mesh.material = controls.textures.checked ? textured : plain.get(textured);
  }

  fill.intensity = controls.fill.valueAsNumber;
  renderer.toneMappingExposure = controls.exposure.valueAsNumber;
  document.querySelector('#fill-value').value = fill.intensity.toFixed(2);
  document.querySelector('#exposure-value').value = renderer.toneMappingExposure.toFixed(2);
  playtest.href = controls.vhs.checked ? './index.html?vhs=1' : './index.html';
  if (controls.vhs.checked) {
    vhs ??= createVhsPreview(renderer, scene, camera);
    vhs.render();
  } else {
    vhs?.stop();
    renderer.render(scene, camera);
  }
}

function resize() {
  const { clientWidth: width, clientHeight: height } = viewport;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.setSize(width, height, false);
  render();
}

form.addEventListener('input', render);
form.addEventListener('reset', () => requestAnimationFrame(render));
const observer = new ResizeObserver(resize);
observer.observe(viewport);
renderer.domElement.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  vhs?.stop();
  status.textContent = 'WebGL コンテキストを失いました。';
});
renderer.domElement.addEventListener('webglcontextrestored', () => {
  resize();
  status.textContent = '';
});
resize();
status.textContent = '';
