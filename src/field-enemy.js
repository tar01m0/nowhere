import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

const assets = new Map();
const loader = new GLTFLoader();
const rootUrl = import.meta.env?.BASE_URL ?? './public/';
const point = new THREE.Vector3();

function load(helmet) {
  const file = helmet ? 'field-guard.glb' : 'field-searcher.glb';
  if (!assets.has(file)) assets.set(file, loader.loadAsync(rootUrl + 'models/' + file));
  return assets.get(file);
}

export function attachEnemyModel(root, armored, proxy, handDevice, headBox, helmetBox) {
  const art = { ready: false, update() {} };
  load(armored).then(({ scene, animations }) => {
    const model = clone(scene);
    model.name = armored ? 'rigged-guard' : 'rigged-searcher';
    model.traverse(node => {
      if (!node.isMesh) return;
      node.receiveShadow = true;
      node.castShadow = true;
      node.frustumCulled = false;
      const tint = armored ? 0x9aaa99 : 0xa5a38f;
      const tintMaterial = material => {
        const copy = material.clone();
        copy.color?.multiply(new THREE.Color(tint));
        return copy;
      };
      node.material = Array.isArray(node.material) ? node.material.map(tintMaterial) : tintMaterial(node.material);
    });
    for (const piece of proxy) {
      if (piece !== handDevice) piece.visible = false;
    }
    if (armored) handDevice.children[0].visible = false;
    root.add(model);
    const mixer = new THREE.AnimationMixer(model);
    const clips = new Map(animations.map(clip => [clip.name, clip]));
    const head = model.getObjectByName('Head');
    const wrist = model.getObjectByName('WristR');
    let current, name = '', accent = '', accentTime = 0;
    function play(next, once) {
      if (!clips.has(next) || (name === next && !once)) return;
      const action = mixer.clipAction(clips.get(next));
      action.reset().setEffectiveTimeScale(1).setEffectiveWeight(1);
      action.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity);
      action.clampWhenFinished = once;
      if (current && current !== action) current.fadeOut(.12);
      action.fadeIn(.11).play();
      current = action;
      name = next;
    }

    art.update = (dt, { dead, speed = 0, aim = false, shot = false, hit = false }) => {
      if (dead) {
        if (name !== 'Death') play('Death', true);
      } else {
        if (shot || hit) {
          accent = shot ? 'Gun_Shoot' : 'HitRecieve';
          accentTime = shot ? .29 : .24;
          play(accent, true);
        } else if ((accentTime -= dt) <= 0) {
          play(speed > 2 ? (aim ? 'Run_Shoot' : 'Run') : speed > .2 ? 'Walk' :
            aim ? 'Idle_Gun_Pointing' : 'Idle_Gun', false);
        }
      }

      mixer.update(dt);
      model.updateMatrixWorld(true);
      if (dead) {
        handDevice.visible = false;
        return;
      }
      if (head) {
        root.worldToLocal(head.getWorldPosition(point));
        headBox.position.set(point.x, point.y + .117, point.z + .026);
        if (helmetBox) helmetBox.position.set(point.x, point.y + .144, point.z + .013);
      }
      if (wrist) {
        root.worldToLocal(wrist.getWorldPosition(point));
        handDevice.position.set(point.x, point.y, point.z + .087);
        handDevice.rotation.x = aim ? 0 : .68;
      }
    };
    art.ready = true;
    play('Idle_Gun', false);
  }).catch(error => console.warn('Rigged enemy could not be loaded; fallback mesh active.', error));
  return art;
}
