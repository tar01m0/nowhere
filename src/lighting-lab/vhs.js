import { Vector2 } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { createVhsPass } from '../vhs-pass.js';

export function createVhsPreview(renderer, scene, camera) {
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(1);
  composer.renderToScreen = false;
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new OutputPass());

  const tape = createVhsPass();
  tape.renderToScreen = true;
  const size = new Vector2();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let request = 0;
  let previousFrame = -1;
  let enabled = false;

  function draw(now) {
    request = 0;
    const frame = reducedMotion.matches ? 0 : Math.floor(now * .024);
    if (frame !== previousFrame) {
      tape.uniforms.tapeFrame.value = frame % 2400;
      tape.render(renderer, null, composer.readBuffer);
      previousFrame = frame;
    }
    if (!reducedMotion.matches) request = requestAnimationFrame(draw);
  }

  function stop() {
    enabled = false;
    cancelAnimationFrame(request);
    request = 0;
  }

  function render() {
    stop();
    renderer.getDrawingBufferSize(size);
    composer.setSize(size.x, size.y);
    tape.uniforms.aspect.value = size.x / size.y;
    composer.render();
    previousFrame = -1;
    enabled = true;
    draw(performance.now());
  }

  reducedMotion.addEventListener('change', () => {
    if (!enabled) return;
    cancelAnimationFrame(request);
    draw(performance.now());
  });

  return { render, stop };
}
