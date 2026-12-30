import {
  Color,
  HalfFloatType,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Texture,
  Vector2,
  WebGLRenderTarget,
  type WebGLRenderer,
} from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

const VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }`;

/**
 * Joins two scenes. On the way from one to the other the camera seems to fly through a cloud: both
 * pictures rush forward, the cloud closes in, and the next scene opens through its holes.
 */
const FRAGMENT = `
  uniform sampler2D from, to;
  uniform float blend, time, aspect, shadeFrom, shadeTo, brightFrom, brightTo, sideFrom, sideTo, grain, narrow;
  uniform vec3 mistFrom, mistTo;
  varying vec2 vUv;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float speck(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float cloud(vec2 p) {
    float sum = 0.0, size = 0.5;
    for (int i = 0; i < OCTAVES; i++) {
      sum += noise(p) * size;
      p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3;
      size *= 0.5;
    }
    return sum;
  }
  vec3 rush(sampler2D picture, vec2 uv, float scale, float blur) {
    vec2 centre = uv - 0.5;
    vec3 sum = vec3(0.0);
    for (int i = 0; i < TAPS; i++) {
      float spread = scale * (1.0 - blur * float(i) / float(TAPS));
      sum += texture2D(picture, centre * spread + 0.5).rgb;
    }
    return sum / float(TAPS);
  }
  /** Keeps the text of the page readable: a soft shade on its side and along the bottom. */
  vec3 veil(vec3 color, float strength, float bright, float side) {
    float across = side > 0.0 ? 1.0 - vUv.x : vUv.x;
    float beside = 1.0 - smoothstep(0.0, 0.62, across);
    float below = 1.0 - smoothstep(0.0, 0.62, vUv.y);
    float corner = beside * (0.35 + 0.65 * below);
    float amount = strength * mix(max(corner, below * 0.62), smoothstep(0.66, 0.2, vUv.y), narrow);
    amount = max(amount, strength * 0.4 * smoothstep(0.86, 1.0, vUv.y));
    return mix(color, mix(vec3(0.004, 0.006, 0.012), vec3(0.94, 0.97, 0.98), bright), clamp(amount, 0.0, 0.94));
  }
  void main() {
    vec3 color;
    if (blend < 0.001) {
      color = veil(texture2D(from, vUv).rgb, shadeFrom, brightFrom, sideFrom);
    } else if (blend > 0.999) {
      color = veil(texture2D(to, vUv).rgb, shadeTo, brightTo, sideTo);
    } else {
      float out1 = smoothstep(0.0, 0.7, blend), in1 = smoothstep(0.3, 1.0, blend);
      vec3 a = rush(from, vUv, 1.0 - out1 * 0.42, out1 * 0.2);
      vec3 b = rush(to, vUv, 1.0 - (1.0 - in1) * 0.3, (1.0 - in1) * 0.16);
      a = veil(a, shadeFrom * (1.0 - out1), brightFrom, sideFrom);
      b = veil(b, shadeTo * in1, brightTo, sideTo);
      vec2 centre = (vUv - 0.5) * vec2(aspect, 1.0);
      vec2 way = centre * (2.6 - blend * 1.7);
      float warp = cloud(way * 1.3 + time * 0.05);
      float density = cloud(way * 1.7 + warp * 1.5 + vec2(time * 0.04, -blend * 0.8));
      float light = cloud(way * 1.7 + warp * 1.5 + vec2(time * 0.04 - 0.09, -blend * 0.8 + 0.12));
      float open = smoothstep(0.0, 0.22, blend * 1.5 - 0.42 - density * 0.5);
      color = mix(a, b, open);
      float amount = sin(blend * 3.14159);
      float cover = smoothstep(1.02 - amount * 0.66, 1.36 - amount * 0.5, density + 0.22);
      vec3 mist = mix(mistFrom, mistTo, smoothstep(0.3, 0.7, blend));
      mist *= 0.72 + (density - light) * 3.2 + density * 0.5;
      color = mix(color, max(mist, 0.0), cover * 0.96);
    }
    vec2 edge = (vUv - 0.5) * vec2(0.9, 1.0);
    color *= 1.0 - dot(edge, edge) * 0.55 * (1.0 - mix(brightFrom, brightTo, step(0.5, blend)));
    color += (speck(gl_FragCoord.xy + floor(fract(time) * 24.0) * 37.0) - 0.5) * grain * (0.25 + color);
    gl_FragColor = vec4(max(color, 0.0), 1.0);
    #include <colorspace_fragment>
  }`;

export type Look = { mist: Color; shade: number; bright: number; side: number; glow: number };

export function createComposite(gl: WebGLRenderer, small: boolean) {
  const makeTarget = () => new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: small ? 0 : 4 });
  const targets = [makeTarget(), makeTarget()];
  const material = new ShaderMaterial({
    defines: { OCTAVES: small ? 3 : 5, TAPS: small ? 3 : 8 },
    depthTest: false,
    depthWrite: false,
    uniforms: {
      from: { value: null as Texture | null },
      to: { value: null as Texture | null },
      blend: { value: 0 },
      time: { value: 0 },
      aspect: { value: 1 },
      narrow: { value: 0 },
      grain: { value: 0.035 },
      shadeFrom: { value: 0 },
      shadeTo: { value: 0 },
      brightFrom: { value: 0 },
      brightTo: { value: 0 },
      sideFrom: { value: -1 },
      sideTo: { value: -1 },
      mistFrom: { value: new Color() },
      mistTo: { value: new Color() },
    },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
  });
  const screen = new Scene();
  const quad = new Mesh(new PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  screen.add(quad);
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const bloom = new UnrealBloomPass(new Vector2(256, 256), 0.34, 0.65, 1.02);
  const composer = small ? null : new EffectComposer(gl, new WebGLRenderTarget(4, 4, { type: HalfFloatType }));
  if (composer) {
    const pass = new ShaderPass(material);
    // The pass looks for its own uniforms object, so hand it the live one.
    pass.uniforms = material.uniforms;
    pass.material = material;
    composer.addPass(pass);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }

  return {
    targets,
    setSize(width: number, height: number, dpr: number) {
      const w = Math.max(1, Math.round(width * dpr));
      const h = Math.max(1, Math.round(height * dpr));
      targets.forEach((target) => target.setSize(w, h));
      composer?.setPixelRatio(dpr);
      composer?.setSize(width, height);
      material.uniforms.aspect.value = width / height;
      material.uniforms.narrow.value = width / height < 1.05 ? 1 : 0;
    },
    render({ blend, time, from, to, glow }: { blend: number; time: number; from: Look; to: Look; glow: boolean }) {
      const { uniforms } = material;
      uniforms.from.value = targets[0].texture;
      uniforms.to.value = targets[1].texture;
      uniforms.blend.value = blend;
      uniforms.time.value = time % 100;
      uniforms.shadeFrom.value = from.shade;
      uniforms.shadeTo.value = to.shade;
      uniforms.brightFrom.value = from.bright;
      uniforms.brightTo.value = to.bright;
      uniforms.sideFrom.value = from.side;
      uniforms.sideTo.value = to.side;
      uniforms.mistFrom.value.copy(from.mist);
      uniforms.mistTo.value.copy(to.mist);
      bloom.strength = from.glow + (to.glow - from.glow) * blend;
      gl.setRenderTarget(null);
      if (composer && glow) composer.render();
      else gl.render(screen, camera);
    },
    dispose() {
      targets.forEach((target) => target.dispose());
      material.dispose();
      quad.geometry.dispose();
      bloom.dispose();
      composer?.dispose();
    },
  };
}
