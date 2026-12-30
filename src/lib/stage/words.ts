import { CanvasTexture, Color, LinearFilter, LinearMipmapLinearFilter, Mesh, PlaneGeometry, ShaderMaterial, SRGBColorSpace } from "three";
import type { Word } from "./scenes";

/** Text is drawn at this height and scaled down, so that it stays sharp on large screens. */
const LETTERS = 230;
const PADDING = 40;
const MAX_WIDTH = 4096;

/** One word or short line, standing in the 3D space of a scene. */
export type WordMesh = Mesh<PlaneGeometry, ShaderMaterial> & { ratio: number };

export function createWord(text: string, word: Word, family: string): WordMesh {
  const canvas = document.createElement("canvas");
  let context = canvas.getContext("2d")!;
  const font = (size: number) => `${word.weight ?? 640} ${size}px ${family}`;
  const prepare = (size: number) => {
    context.font = font(size);
    if ("fontStretch" in context) context.fontStretch = "semi-expanded";
    if ("letterSpacing" in context) context.letterSpacing = `${size * -0.03}px`;
  };
  prepare(LETTERS);
  let size = LETTERS;
  let width = context.measureText(text).width;
  if (width > MAX_WIDTH - PADDING * 2) {
    size *= (MAX_WIDTH - PADDING * 2) / width;
    prepare(size);
    width = context.measureText(text).width;
  }
  canvas.width = Math.ceil(width + PADDING * 2);
  canvas.height = Math.ceil(size * 1.25 + PADDING * 2);
  context = canvas.getContext("2d")!;
  prepare(size);
  context.fillStyle = "#fff";
  context.textBaseline = "alphabetic";
  context.fillText(text, PADDING, PADDING + size * 0.95);

  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.anisotropy = 8;
  const color = new Color(word.color ?? "#ffffff").multiplyScalar(word.glow ?? 1);
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { map: { value: map }, color: { value: color }, reveal: { value: 0 }, opacity: { value: word.opacity ?? 0.97 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D map;
      uniform vec3 color;
      uniform float reveal, opacity;
      varying vec2 vUv;
      void main() {
        float edge = reveal * 1.35;
        float shown = 1.0 - smoothstep(edge - 0.35, edge, vUv.x);
        float alpha = texture2D(map, vUv).a * shown * opacity;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(color, alpha);
      }`,
  });
  // One unit is the height of the letters.
  const mesh = new Mesh(new PlaneGeometry(canvas.width / size, canvas.height / size), material) as unknown as WordMesh;
  mesh.ratio = width / size;
  mesh.renderOrder = 2;
  return mesh;
}

export function disposeWord(mesh: WordMesh) {
  (mesh.material.uniforms.map.value as CanvasTexture).dispose();
  mesh.material.dispose();
  mesh.geometry.dispose();
}
