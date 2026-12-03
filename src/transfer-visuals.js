import * as THREE from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

function makeDigits() {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.font = '24px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 10; i++) ctx.fillText(String(i), i * 32 + 16, 17);
  return new THREE.CanvasTexture(canvas);
}

export function createTransferPass() {
  return new ShaderPass({
    uniforms: {
      tDiffuse: { value: null }, digits: { value: makeDigits() },
      progress: { value: 0 }, aspect: { value: 1 }, motion: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform sampler2D digits;
      uniform float progress, aspect, motion;
      varying vec2 vUv;
      float hash(vec2 p) {
        vec3 q = fract(vec3(p.xyx) * .1031);
        q += dot(q, q.yzx + 33.33);
        return fract((q.x + q.y) * q.z);
      }
      void main() {
        if (progress >= .78) {
          vec3 arrival = texture2D(tDiffuse, vUv).rgb;
          gl_FragColor = vec4(arrival * smoothstep(.78, 1., progress), 1.);
          return;
        }
        vec2 scale = vec2(35. * aspect, 35.);
        vec2 f = vUv * scale;
        float flow = progress * (14. + 15. * hash(vec2(floor(f.x), 2.)));
        vec2 cell = floor(f + vec2(0., flow * motion));
        float noise = hash(floor(f));
        float reveal = smoothstep(noise * .47, noise * .47 + .14, progress);
        vec2 shift = vec2((hash(cell) - .5) * .033, -.013 * noise) * reveal * motion;
        vec3 original = texture2D(tDiffuse, vUv + shift).rgb;
        float digit = floor(hash(cell + vec2(7., 9.)) * 10.);
        float glyph = texture2D(digits, vec2((fract(f.x) + digit) * .1, fract(f.y + flow * motion))).a;
        float afterglow = 1. - smoothstep(.55, .78, progress);
        vec3 data = vec3(.012, .07, .033) + vec3(.18, .88, .45) * glyph * (.37 + noise * .63);
        gl_FragColor = vec4(mix(original, data, reveal) * afterglow, 1.);
      }
    `,
  });
}

export function createReturnScene(aspect) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x16283c);
  const camera = new THREE.PerspectiveCamera(60, aspect, .05, 28);
  camera.position.set(0, 1.53, 3.1);
  const solid = color => new THREE.MeshStandardMaterial({ color, roughness: .86 });
  function box(material, w, h, d, x, y, z) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    scene.add(mesh);
  }
  const concrete = solid(0x797e84), frame = solid(0x434744), bench = solid(0x746046);
  box(concrete, 9, .2, 9, 0, -.1, 0);
  box(frame, 6, .12, 3, 0, 2.93, -.7);
  for (const x of [-2.8, 2.8]) box(frame, .16, 3, .16, x, 1.5, .6);
  const blue = solid(0x24374e);
  for (let i = 0; i < 11; i++) {
    const height = .9 + (i % 4) * .62;
    box(blue, .61, height, 1.2, i * .72 - 3.6, height * .5, -6.5);
  }
  box(bench, 2.7, .091, .55, 0, .57, -1.3);
  box(bench, 2.7, .30, .08, 0, .88, -1.54);
  for (const x of [-1.12, 1.12]) box(frame, .10, .57, .39, x, .285, -1.3);
  box(new THREE.MeshBasicMaterial({ color: 0xffd8ab }), 1.45, .043, .19, 0, 2.855, -.1);
  const lamp = new THREE.PointLight(0xffc48a, 12, 9);
  lamp.position.set(0, 2.7, -.1);
  scene.add(lamp, new THREE.HemisphereLight(0xbcd6ef, 0x494140, .9));
  return { scene, camera };
}
