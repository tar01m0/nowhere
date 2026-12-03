import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { scene, camera, renderer } from './core.js';
import { createVhsPass } from './vhs-pass.js';
import { createTransferPass, createReturnScene } from './transfer-visuals.js';
import { ARRIVAL_PHASE } from './transfer-state.js';

const setting = document.querySelector('#playtest-vhs');
const notice = document.querySelector('#render-status');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
setting.checked = new URL(location.href).searchParams.get('vhs') === '1';

let composer;
let tape, transferPass, worldPass, ao, arrival;
const fallbackFade = document.querySelector('#transfer-fade');
try {
  composer = new EffectComposer(renderer);
  worldPass = new RenderPass(scene, camera);
  composer.addPass(worldPass);
  ao = new GTAOPass(scene, camera, innerWidth, innerHeight);
  ao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.3, thickness: 0.3, scale: 1, samples: 16 });
  ao.blendIntensity = 0.65;
  composer.addPass(ao);
  composer.addPass(new OutputPass());
  tape = createVhsPass();
  tape.enabled = setting.checked;
  composer.addPass(tape);
  transferPass = createTransferPass();
  transferPass.enabled = false;
  composer.addPass(transferPass);
} catch (error) {
  disablePostprocessing(error);
}

setting.addEventListener('change', () => {
  tape.enabled = setting.checked;
  const url = new URL(location.href);
  if (setting.checked) url.searchParams.set('vhs', '1');
  else url.searchParams.delete('vhs');
  history.replaceState(null, '', url);
});

function disablePostprocessing(error) {
  console.warn('Postprocessing unavailable', error);
  for (const pass of composer?.passes ?? []) pass.dispose();
  composer?.dispose();
  composer = null;
  setting.checked = false;
  setting.disabled = true;
  notice.textContent = 'この環境ではVHS風フィルターを使用できません。';
}

export function renderFrame(now, transferProgress = 0) {
  if (transferProgress >= ARRIVAL_PHASE) arrival ??= createReturnScene(camera.aspect);
  if (composer) {
    try {
      if (arrival && worldPass.scene !== arrival.scene) {
        worldPass.scene = arrival.scene;
        worldPass.camera = arrival.camera;
        ao.enabled = false;
        tape.enabled = false;
      }
      transferPass.enabled = transferProgress > 0 && transferProgress < 1;
      transferPass.uniforms.progress.value = transferProgress;
      transferPass.uniforms.aspect.value = camera.aspect;
      transferPass.uniforms.motion.value = reducedMotion.matches ? 0 : 1;
      if (tape.enabled) {
        tape.uniforms.aspect.value = camera.aspect;
        tape.uniforms.tapeFrame.value = reducedMotion.matches ? 0 : Math.floor(now * .024) % 2400;
      }
      composer.render();
      return;
    } catch (error) {
      disablePostprocessing(error);
      renderer.setRenderTarget(null);
    }
  }
  renderer.render(arrival?.scene ?? scene, arrival?.camera ?? camera);
  fallbackFade.style.opacity = String(transferProgress < ARRIVAL_PHASE
    ? Math.min(1, transferProgress / ARRIVAL_PHASE)
    : (1 - transferProgress) / (1 - ARRIVAL_PHASE));
}

export function resizePostprocessing() {
  composer?.setSize(innerWidth, innerHeight);
  if (arrival) {
    arrival.camera.aspect = camera.aspect;
    arrival.camera.updateProjectionMatrix();
  }
}
