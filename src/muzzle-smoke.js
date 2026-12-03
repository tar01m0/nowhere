import * as THREE from 'three';

function smokeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d');
  const lobes = [[31, 29, 26], [23, 35, 18], [37, 39, 19], [40, 22, 17], [23, 23, 13]];
  for (const [x, y, radius] of lobes) {
    const gradient = context.createRadialGradient(x, y, 1, x, y, radius);
    gradient.addColorStop(0, 'rgba(255,255,255,.31)');
    gradient.addColorStop(.48, 'rgba(255,255,255,.14)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = gradient;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  return new THREE.CanvasTexture(canvas);
}

export function createMuzzleSmoke(scene, muzzle) {
  const texture = smokeTexture();
  const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
  const origin = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const orientation = new THREE.Quaternion();
  const puffs = Array.from({ length: 12 }, () => {
    const material = new THREE.PointsMaterial({
      map: texture, color: 0xb6ada1, transparent: true, depthWrite: false, opacity: 0,
    });
    const cloud = new THREE.Points(geometry, material);
    cloud.name = 'muzzle-smoke';
    cloud.visible = false;
    scene.add(cloud);
    return { cloud, age: 0, life: 0, initialSize: 0, density: 0, speed: new THREE.Vector3() };
  });
  let next = 0;

  function emit(heat) {
    muzzle.getWorldPosition(origin);
    muzzle.getWorldQuaternion(orientation);
    direction.set(0, 0, -1).applyQuaternion(orientation);
    const count = heat < .4 ? 1 : heat < .74 ? 2 : 3;
    for (let i = 0; i < count; i++) {
      const puff = puffs[next];
      next = (next + 1) % puffs.length;
      puff.age = 0;
      puff.life = .35 + heat * .55 + i * .08;
      puff.initialSize = .047 + heat * .045;
      puff.density = .22 + heat * .38;
      puff.speed.copy(direction).multiplyScalar(.38 + i * .11);
      puff.speed.x += (i - .5) * .043;
      puff.speed.y += .14 + i * .035;
      puff.cloud.position.copy(origin).addScaledVector(direction, .045 + i * .055);
      puff.cloud.material.size = puff.initialSize;
      puff.cloud.material.opacity = puff.density;
      puff.cloud.visible = true;
    }
  }

  function update(dt) {
    for (const puff of puffs) {
      if (!puff.cloud.visible) continue;
      puff.age += dt;
      const progress = puff.age / puff.life;
      if (progress >= 1) {
        puff.cloud.visible = false;
        continue;
      }
      puff.cloud.position.addScaledVector(puff.speed, dt * (1 - progress * .68));
      puff.cloud.material.size = puff.initialSize + progress * .17;
      puff.cloud.material.opacity = puff.density * (1 - progress) ** 1.35;
    }
  }

  return { emit, update };
}
