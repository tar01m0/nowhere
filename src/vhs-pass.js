import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const tapeShader = {
  uniforms: {
    tDiffuse: { value: null },
    tapeFrame: { value: 0 },
    aspect: { value: 1 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float tapeFrame;
    uniform float aspect;
    varying vec2 vUv;

    float noise(vec2 p) {
      vec3 q = fract(vec3(p.xyx) * 0.1031);
      q += dot(q, q.yzx + 33.33);
      return fract((q.x + q.y) * q.z);
    }

    float luma(vec3 color) {
      return dot(color, vec3(0.299, 0.587, 0.114));
    }

    void main() {
      const float lines = 480.0;
      vec2 pixel = vec2(1.0 / (lines * aspect), 1.0 / lines);
      float row = floor(vUv.y * lines);
      float time = tapeFrame / 24.0;
      float sway = sin(row * 0.09 + time * 2.0) * 0.55;
      float tracking = 1.0 - smoothstep(0.0, 0.034, abs(vUv.y - (0.052 + 0.018 * sin(time))));
      vec2 uv = vUv + vec2((sway + tracking * 2.2) * pixel.x, 0.0);
      vec3 center = texture2D(tDiffuse, uv).rgb;
      vec3 left = texture2D(tDiffuse, uv - vec2(1.4 * pixel.x, 0.0)).rgb;
      vec3 right = texture2D(tDiffuse, uv + vec2(1.4 * pixel.x, 0.0)).rgb;
      float signal = luma(center * 0.6 + (left + right) * 0.2);
      vec3 bleed = texture2D(tDiffuse, uv - vec2(2.6 * pixel.x, 0.0)).rgb;
      bleed = mix(bleed, (left + right) * 0.5, 0.35);
      vec3 color = vec3(signal) + (bleed - vec3(luma(bleed))) * 0.78;
      color = color * 0.89 + 0.045;

      float grain = noise(floor(vUv / pixel) + vec2(tapeFrame * 7.0, tapeFrame * 3.0)) - 0.5;
      float scan = cos(vUv.y * lines * 3.14159);
      color += grain * (0.085 + tracking * 0.055) + scan * 0.012;
      color *= 1.0 - dot(vUv - 0.5, vUv - 0.5) * 0.19;
      gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
    }
  `,
};

export function createVhsPass() {
  return new ShaderPass(tapeShader);
}
