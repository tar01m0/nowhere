import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { magazineInspection } from './magazine-inspection.js';
import { weaponMaterial } from './weapon-materials.js';

let loading;
const source = (import.meta.env?.BASE_URL ?? './public/') + 'models/field-pistol.glb';

export function installFieldPistol(parent, proxy, inspectionHand) {
  const state = { animate() {}, setRounds() {}, ready: false };
  loading ??= new GLTFLoader().loadAsync(source);
  loading.then(({ scene, animations }) => {
    const model = clone(scene);
    model.name = 'field-pistol-3d';
    model.scale.setScalar(.00043);
    model.rotation.y = Math.PI / 2;
    model.position.set(0, -.079, -.085);
    const hiddenFlash = new THREE.MeshBasicMaterial({ visible: false });
    const tones = {
      Magazine: weaponMaterial('edge'),
      Metal: weaponMaterial('slide'),
      Wood: weaponMaterial('polymer'),
      'Material.003': weaponMaterial('rubber'),
      DarkerMetal: weaponMaterial('steel'),
    };
    const surfaces = [];
    model.traverse(object => {
      if (!object.isMesh) return;
      if (object.isSkinnedMesh) surfaces.push(object);
      const convert = material => material.name === 'Muzzle' ? hiddenFlash : (tones[material.name] ?? tones.Metal);
      object.material = Array.isArray(object.material) ? object.material.map(convert) : convert(object.material);
      object.frustumCulled = false;
    });
    const mixer = new THREE.AnimationMixer(model);
    const clips = Object.fromEntries(animations.map(animation =>
      [animation.name.split('|').at(-1).toLowerCase(), animation]));
    for (const object of proxy) object.visible = false;
    parent.add(model);
    const magazine = model.getObjectByName('Magazine');
    const probe = new THREE.Vector3();
    const hold = new THREE.Vector3();
    const lateral = new THREE.Vector3(-.153, 0, .06);
    let syncGrip;
    let moveMagazine;
    if (magazine && surfaces.length) {
      const idle = mixer.clipAction(clips.slide);
      idle.play();
      mixer.update(0);
      parent.updateWorldMatrix(true, false);
      model.updateMatrixWorld(true);
      const bounds = new THREE.Box3();
      const vertex = new THREE.Vector3();
      function movesWithMagazine(object, index) {
        const joint = object.skeleton.bones.indexOf(magazine);
        const skin = object.geometry.attributes.skinIndex;
        const weight = object.geometry.attributes.skinWeight;
        return [0, 1, 2, 3].some(i => skin.getComponent(index, i) === joint && weight.getComponent(index, i) > .01);
      }
      const sampledVertices = [];
      const points = [];
      for (const object of surfaces) {
        const count = object.geometry.index?.count ?? object.geometry.attributes.position.count;
        for (let i = 0; i < count; i++) {
          const index = object.geometry.index?.getX(i) ?? i;
          if (!movesWithMagazine(object, index)) continue;
          sampledVertices.push({ object, index });
          object.getVertexPosition(index, vertex);
          const point = parent.worldToLocal(object.localToWorld(vertex));
          bounds.expandByPoint(point);
          points.push(point.clone());
        }
      }
      if (!bounds.isEmpty()) {
        const center = bounds.getCenter(new THREE.Vector3());
        // The top and base of the installed magazine define the grip's insertion axis.
        const axis = new THREE.Vector3();
        const top = new THREE.Vector3();
        let lowerCount = 0;
        let upperCount = 0;
        const band = (bounds.max.y - bounds.min.y) * .22;
        for (const point of points) {
          if (point.y < bounds.min.y + band) {
            axis.add(point);
            lowerCount++;
          }
          if (point.y > bounds.max.y - band) {
            top.add(point);
            upperCount++;
          }
        }
        axis.divideScalar(lowerCount).sub(top.divideScalar(upperCount)).normalize();
        const depth = (bounds.max.y - bounds.min.y) / Math.abs(axis.y) + .025;
        const rest = magazine.position.clone();
        moveMagazine = (pull, expose) => {
          magazine.position.copy(rest);
          if (!pull) return;
          // This model splits magazine vertices equally between its magazine and control joints.
          hold.copy(axis).multiplyScalar(depth * pull).addScaledVector(lateral, expose).multiplyScalar(2);
          magazine.getWorldPosition(probe);
          parent.worldToLocal(probe).add(hold);
          parent.localToWorld(probe);
          magazine.position.copy(magazine.parent.worldToLocal(probe));
        };
        const grip = new THREE.Group();
        grip.name = 'magazine-inspection-grip';
        parent.add(grip);
        if (inspectionHand.parent) {
          grip.add(inspectionHand);
          inspectionHand.position.set(center.x, bounds.min.y + .041, center.z + .028);
          inspectionHand.rotation.set(0, 0, .17);
        }
        const ray = new THREE.Raycaster();
        const front = new THREE.Vector3(0, 0, 1);
        const forward = front.clone().negate().transformDirection(parent.matrixWorld);
        const inverse = parent.matrixWorld.clone().invert();
        const markers = [];
        for (let i = 0; i < 6; i++) {
          const height = THREE.MathUtils.lerp(bounds.max.y, bounds.min.y, .25 + i * .09);
          ray.set(parent.localToWorld(vertex.set(center.x, height, bounds.max.z + .2)), forward);
          const hit = ray.intersectObjects(surfaces).find(({ object, face }) =>
            [face.a, face.b, face.c].every(index => movesWithMagazine(object, index)));
          if (!hit?.normal) continue;
          const normal = hit.normal.transformDirection(hit.object.matrixWorld).transformDirection(inverse);
          const rim = new THREE.Mesh(new THREE.CircleGeometry(.0034, 12), weaponMaterial('soot'));
          rim.position.copy(parent.worldToLocal(hit.point)).addScaledVector(normal, .001);
          rim.quaternion.setFromUnitVectors(front, normal);
          const brass = new THREE.Mesh(new THREE.CircleGeometry(.00225, 12), weaponMaterial('brass'));
          brass.position.z = .0003;
          brass.visible = false;
          rim.add(brass);
          grip.add(rim);
          markers.push({ brass, threshold: 2 * (i + 1) });
        }
        // The asset blends magazine and control weights, so follow the deformed mesh.
        const posedBounds = new THREE.Box3();
        const pos = new THREE.Vector3();
        syncGrip = visible => {
          grip.visible = visible;
          if (!visible) return;
          model.updateMatrixWorld(true);
          posedBounds.makeEmpty();
          for (const { object, index } of sampledVertices) {
            object.getVertexPosition(index, vertex);
            posedBounds.expandByPoint(parent.worldToLocal(object.localToWorld(vertex)));
          }
          grip.position.copy(posedBounds.getCenter(pos)).sub(center);
        };
        state.setRounds = rounds => markers.forEach(({ brass, threshold }) => { brass.visible = rounds >= threshold; });
      }
    }
    state.ready = true;
    const inspectSampler = clips.reload?.tracks.find(track => track.name.endsWith('Magazine.position'))?.createInterpolant();
    let current;
    let lastKind;
    state.animate = (kind, phase, inspectWeight, shotAge, slideHeld) => {
      let clip, sample;
      if (kind === 'reload') {
        clip = clips.reload;
        sample = phase;
      } else if (kind === 'cycle') {
        clip = clips.slide;
        sample = phase;
      } else if (kind === 'inspect') {
        clip = clips.slide;
        sample = slideHeld ? .56 : 0;
      } else if (shotAge < .21) {
        clip = clips.fire;
        sample = .36 + shotAge / .21 * .63;
      } else if (slideHeld) {
        clip = clips.slide;
        sample = .56;
      } else {
        clip = clips.slide;
        sample = 0;
      }
      if (!clip) return;
      if (lastKind === 'inspect' && kind !== 'inspect') moveMagazine?.(0, 0);
      lastKind = kind;
      if (!current || current.getClip() !== clip) {
        current?.stop();
        current = mixer.clipAction(clip);
        current.setLoop(THREE.LoopOnce, 1);
        current.play();
      }
      current.time = Math.min(.999, Math.max(0, sample)) * clip.duration;
      mixer.update(0);
      if (kind === 'inspect') {
        const { pull, expose } = magazineInspection(phase);
        moveMagazine?.(pull, expose);
      }
      syncGrip?.(kind === 'inspect' && inspectWeight > .14);
    };
    state.animate();
  }).catch(error => console.warn('Field pistol asset could not be loaded; fallback mesh active.', error));
  return state;
}
