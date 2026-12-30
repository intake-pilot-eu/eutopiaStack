import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NormalBlending,
  Object3D,
  PlaneGeometry,
  Points,
  QuadraticBezierCurve3,
  ShaderMaterial,
  Shape,
  TubeGeometry,
  Vector2,
  Vector3,
  type Material,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BORDER, HUB, RIVER, SPOTS, isInside } from "./geography";

/**
 * Poland as a glass plate, with Warsaw's skyline, beacons on the other tech cities and light arcs that
 * lead to Berlin and Paris. Two more plates sit below it: processors and servers. Together they are the
 * three layers of a product. Everything is built from code, so there are no models to download.
 * Windows, traffic and light waves run on the graphics card.
 */

const DECK = 0.6;
const GROUND = 130;

export type Theme = "dark" | "light";
const LOOKS = {
  dark: {
    tower: "#1b2638",
    chip: "#16202f",
    server: "#111a28",
    deck: "#0b1324",
    metalness: 0.72,
    roughness: 0.3,
    a: "#4f9bff",
    b: "#2ff0b0",
    glass: 0.8,
    ink: 0,
  },
  light: {
    tower: "#dfe7f4",
    chip: "#cfdaeb",
    server: "#d5dfee",
    deck: "#dce5f3",
    metalness: 0.12,
    roughness: 0.38,
    a: "#1d4ed8",
    b: "#059669",
    glass: 0.86,
    ink: 1,
  },
} as const;

function randomizer(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

/** Values that every part of the scene shares. */
const createUniforms = () => ({
  uTime: { value: 0 },
  uGrow: { value: 0 },
  /** How far the lights are on, from 0 to 1. */
  uWake: { value: 1 },
  /** Warsaw, where the light waves start. */
  uHub: { value: new Vector2(HUB.x, HUB.z) },
  /** Pointer position on the ground (x, z), and its strength. */
  uPointer: { value: new Vector3() },
  uA: { value: new Color() },
  uB: { value: new Color() },
  /** 0 makes the lines glow, 1 prints them as ink for the light theme. */
  uInk: { value: 0 },
});
type Uniforms = ReturnType<typeof createUniforms>;

const GLSL = `
uniform float uTime;uniform float uGrow;uniform float uWake;uniform float uInk;uniform vec2 uHub;uniform vec3 uA;uniform vec3 uB;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float wave(vec2 p){float l=length(p-uHub);return smoothstep(1.8,0.,abs(l-mod(uTime*7.,58.)))*(1.-smoothstep(16.,30.,l));}
`;
/** A line that keeps its brightness when it gets thinner than a pixel. */
const STRIPE =
  "float stripe(float v, float size){float w = fwidth(v) + .0001; return smoothstep(size + w, size, abs(v)) * min(1., size * 3. / w + .25);}\n";
const PRINT = `
glow *= mix(.12, 1., uWake);
float strength = max(glow.r, max(glow.g, glow.b));
diffuseColor.rgb = mix(diffuseColor.rgb, glow / max(.001, strength), clamp(strength, 0., 1.) * uInk * .9);`;
/** Cools and darkens reflected light in the dark theme. Lines and windows keep their full brightness. */
const cool = (tint: string) =>
  `outgoingLight = totalEmissiveRadiance + (outgoingLight - totalEmissiveRadiance) * mix(vec3(${tint}), vec3(1.), uInk);\n#include <opaque_fragment>`;
const GLOW = "#include <emissivemap_fragment>\ntotalEmissiveRadiance += glow * (1. - uInk);";

/** Metal or ceramic with lit windows, a lit roof line and light waves that travel out from Warsaw. */
function buildingMaterial(
  uniforms: Uniforms,
  { cell, lit, roof, light }: { cell: [number, number]; lit: number; roof: number; light: number },
) {
  const own = { uCell: { value: new Vector2(...cell) }, uLit: { value: lit }, uRoof: { value: roof }, uLight: { value: light } };
  const material = new MeshStandardMaterial();
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, own);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        attribute float aSeed;uniform float uGrow;uniform vec2 uHub;uniform vec3 uPointer;
        varying vec3 vL;varying vec3 vN;varying vec3 vP;varying vec2 vC;varying float vSeed;varying float vNear;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec3 dims = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vC = instanceMatrix[3].xz;
        float grown = clamp(uGrow * 1.9 - length(vC - uHub) * .04 - aSeed * .2, 0., 1.);
        grown = 1. - pow(1. - grown, 4.);
        vNear = uPointer.z * exp(-dot(vC - uPointer.xy, vC - uPointer.xy) * .045);
        float tall = max(.002, grown) * (1. + vNear * .35);
        transformed.y *= tall;
        vL = vec3(position.x * dims.x, position.y * dims.y * tall, position.z * dims.z);
        vP = position; vN = normal; vSeed = aSeed;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        ${GLSL}
        uniform float uLit;uniform float uRoof;uniform float uLight;uniform vec2 uCell;
        varying vec3 vL;varying vec3 vN;varying vec3 vP;varying vec2 vC;varying float vSeed;varying float vNear;`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float side = 1. - smoothstep(.35, .6, abs(vN.y));
        vec2 q = vec2(abs(vN.x) > abs(vN.z) ? vL.z : vL.x, vL.y) / uCell;
        vec2 room = floor(q), f = fract(q);
        // Far away, single windows would flicker, so they blend into an even light.
        float far = clamp(max(fwidth(q.x), fwidth(q.y)) * 1.3 - .35, 0., 1.);
        float pane = smoothstep(.14, .22, f.x) * smoothstep(.86, .78, f.x) * smoothstep(.2, .3, f.y) * smoothstep(.84, .74, f.y);
        float dice = hash(room + vSeed * 71.), tone = hash(room.yx + vSeed * 13.);
        float on = step(uLit, dice) * (.45 + .55 * tone) * (.75 + .25 * sin(uTime * (.4 + tone) + dice * 50.));
        float window = mix(pane * on, (1. - uLit) * .32, far) * side;
        float ring = wave(vC);
        vec2 r = abs(vP.xz);
        float line = max(r.x, r.y);
        float w = fwidth(line);
        float roofLine = (1. - side) * step(0., vN.y) * smoothstep(.405 - w, .41, line) * smoothstep(.445 + w, .44, line);
        vec3 glow = mix(uA, uB, step(.9, tone)) * window * uLight;
        glow += uA * side * ring * (.12 + pane * .9);
        glow += uB * vNear * (roofLine * 1.6 + side * pane * .5);
        glow += mix(uA, uB, step(.8, vSeed)) * roofLine * (uRoof + ring * 1.2);
        diffuseColor.rgb *= mix(mix(.32, .72, uInk), 1., clamp(smoothstep(0., 2.4, vL.y) + (1. - side) * .6, 0., 1.));
        ${PRINT}`,
      )
      .replace("#include <emissivemap_fragment>", GLOW)
      .replace("#include <opaque_fragment>", cool(".62, .8, 1.15"));
  };
  material.customProgramCacheKey = () => "building";
  return material;
}

/** The plates: a map grid on the glass one, circuit paths on the others. */
function deckMaterial(uniforms: Uniforms, map: boolean) {
  const material = new MeshStandardMaterial({ transparent: map });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vL;varying vec3 vN;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvL = position; vN = normal;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        ${GLSL}
        ${STRIPE}
        varying vec3 vL;varying vec3 vN;
        // Lights along one line. Each line has its own direction, speed and spacing.
        float traffic(float along, float line){float h = hash(vec2(line, 3.7)); float way = h > .5 ? 1. : -1.; return pow(fract(along * way * .07 - uTime * (.09 + h * .12) + h * 9.), 14.);}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float top = step(.5, vN.y);
        vec2 p = vL.xz;
        vec2 fine = mod(p + .5, 1.) - .5; vec2 id = floor(p + .5);
        vec3 glow = vec3(0.);
        ${
          map
            ? `glow += uA * max(stripe(fine.x, .012), stripe(fine.y, .012)) * .16;
        vec2 wide = mod(p + 2., 4.) - 2.;
        glow += uA * max(stripe(wide.x, .02), stripe(wide.y, .02)) * .28;
        glow += uA * stripe(wide.x, .045) * traffic(p.y, id.x) * 2.;
        glow += uB * stripe(wide.y, .045) * traffic(p.x, id.y + 20.) * 2.;
        // Small lights on the grid, like settlements seen at night. More of them close to Warsaw.
        vec2 cell = floor(p * 2.); float dice = hash(cell);
        float away = length(p - uHub);
        float lamp = smoothstep(.13, .03, length(fract(p * 2.) - .5)) * step(.62 + away * .02, dice);
        glow += mix(uA, uB, step(.9, dice)) * lamp * (.6 + .4 * sin(uTime + dice * 60.)) * 1.3;
        glow += uA * exp(-away * .55) * .5;`
            : `float path = stripe(fine.x, .03) * step(.55, hash(vec2(id.x, floor(p.y / 3.)))) + stripe(fine.y, .03) * step(.55, hash(vec2(floor(p.x / 3.), id.y)));
        glow += uB * path * .4;
        glow += uB * stripe(fine.x, .05) * traffic(p.y, id.x) * 2.2;`
        }
        glow += uA * wave(p) * .22;
        glow *= top * smoothstep(0., .5, uGrow);
        // A line of light around the coast and the borders.
        glow += uA * (1. - abs(vN.y)) * smoothstep(.09, .02, abs(vL.y)) * 1.5;
        ${PRINT}`,
      )
      .replace("#include <emissivemap_fragment>", GLOW)
      .replace("#include <opaque_fragment>", cool(".2, .29, .5"));
  };
  material.customProgramCacheKey = () => (map ? "map" : "circuits");
  return material;
}

/** The coordinate grid that the plates float over. It fades out toward its edge. */
function gridMaterial(uniforms: Uniforms) {
  return new ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: "varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `${GLSL}${STRIPE}varying vec2 vP;
      void main(){
        vec2 a = mod(vP + 2., 4.) - 2., b = mod(vP + 10., 20.) - 10.;
        float line = max(stripe(a.x, .02), stripe(a.y, .02)) * .3 + max(stripe(b.x, .04), stripe(b.y, .04)) * .5;
        line += smoothstep(.16, .06, length(b)) * 1.2;
        line += wave(vP) * .12;
        float fade = 1. - smoothstep(14., 48., length(vP));
        gl_FragColor = vec4(uA, clamp(line, 0., 1.) * fade * mix(.35, .6, uWake) * smoothstep(0., .6, uGrow));
        #include <colorspace_fragment>
      }`,
  });
}

/** Rings that spread from a city. */
function pulseMaterial(uniforms: Uniforms) {
  return new ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader:
      "attribute float aSeed;varying vec2 vP;varying float vSeed;void main(){vP=position.xz;vSeed=aSeed;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}",
    fragmentShader: `${GLSL}varying vec2 vP;varying float vSeed;
      void main(){
        float d = length(vP) * 2., a = smoothstep(.16, .1, d);
        for (float i = 0.; i < 2.; i++) {float r = fract(uTime * .35 + vSeed + i * .5); a += smoothstep(.05, 0., abs(d - r)) * (1. - r);}
        gl_FragColor = vec4(mix(uA, uB, step(.5, vSeed)) * mix(1.6, 1., uInk), clamp(a, 0., 1.) * uWake * smoothstep(.6, 1., uGrow));
        #include <colorspace_fragment>
      }`,
  });
}

/** Light that runs along a tube, or up a beam. */
function flowMaterial(uniforms: Uniforms, beam: boolean) {
  return new ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    vertexShader: `attribute float aPhase;varying vec2 vUv;varying float vPhase;varying vec3 vSide;varying vec3 vEye;
      void main(){vUv=uv;vPhase=aPhase;vec4 p=modelViewMatrix*vec4(position,1.);vSide=normalize(normalMatrix*normal);vEye=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`,
    fragmentShader: `uniform float uTime;uniform float uGrow;uniform float uWake;uniform float uInk;uniform vec3 uA;uniform vec3 uB;varying vec2 vUv;varying float vPhase;varying vec3 vSide;varying vec3 vEye;
      void main(){
        ${
          beam
            ? `float core = pow(abs(dot(normalize(vSide), normalize(vEye))), 3.);
        float a = core * (.22 + (.5 + .5 * sin(vUv.y * 46. - uTime * 5.)) * .3) * smoothstep(1., .55, vUv.y);
        vec3 c = mix(uB, uA, vUv.y);`
            : `float d = fract(uTime * .22 + vPhase) - vUv.x;
        float a = .1 + smoothstep(.3, 0., d) * step(0., d) * 1.6;
        a *= smoothstep(0., .05, vUv.x) * smoothstep(1., .95, vUv.x);
        vec3 c = mix(uA, uB, step(.6, vPhase));`
        }
        a *= smoothstep(.7, 1., uGrow) * uWake;
        gl_FragColor = vec4(c * mix(1.5, 1., uInk), clamp(a, 0., 1.));
        #include <colorspace_fragment>
      }`,
  });
}

/** Gives every corner of a shape the same phase, so that lights don't all run in step. */
function withPhase<T extends BufferGeometry>(geometry: T, phase: number) {
  geometry.setAttribute("aPhase", new BufferAttribute(new Float32Array(geometry.getAttribute("position").count).fill(phase), 1));
  return geometry;
}

/** The country as a plate, lying flat around the origin. */
function countryPlate() {
  const outline = new Shape(BORDER.map(({ x, z }) => new Vector2(x, -z)));
  const geometry = new ExtrudeGeometry(outline, { depth: DECK, bevelEnabled: false });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, -DECK / 2, 0);
  return geometry;
}

/** A tube along points on the ground. */
function groundTube(points: { x: number; z: number }[], height: number, radius: number, closed: boolean) {
  const curve = new CatmullRomCurve3(
    points.map(({ x, z }) => new Vector3(x, height, z)),
    closed,
    "catmullrom",
    closed ? 0.05 : 0.5,
  );
  return new TubeGeometry(curve, points.length * (closed ? 4 : 6), radius, 5, closed);
}

/** One box of a tower. All sizes are fractions of the whole tower. */
function part(width: number, depth: number, bottom: number, top: number, x = 0, z = 0) {
  const box = new BoxGeometry(width, top - bottom, depth);
  box.translate(x, (bottom + top) / 2, z);
  return box;
}

function merge(parts: BufferGeometry[]) {
  const whole = mergeGeometries(parts);
  parts.forEach((item) => item.dispose());
  return whole;
}

function slab(radius: number) {
  const block = new RoundedBoxGeometry(1, 1, 1, 2, radius);
  block.translate(0, 0.5, 0);
  return block;
}

/** Shapes with a footprint of 1 by 1 and a height of 1. The first three are Warsaw landmarks. */
function towerShapes() {
  const twisted = new BoxGeometry(0.84, 1, 0.84, 4, 32, 4);
  twisted.translate(0, 0.5, 0);
  const spot = twisted.getAttribute("position");
  for (let i = 0; i < spot.count; i++) {
    const y = spot.getY(i);
    const taper = 1 - y * 0.28;
    const x = spot.getX(i) * taper;
    const z = spot.getZ(i) * taper;
    const cos = Math.cos(y * 0.9);
    const sin = Math.sin(y * 0.9);
    spot.setXYZ(i, x * cos - z * sin, y, x * sin + z * cos);
  }
  twisted.computeVertexNormals();
  // Warsaw Spire: an ellipse with a narrow waist and an open crown.
  const waist = Array.from({ length: 15 }, (_, i) => {
    const y = i / 14;
    return new Vector2(0.3 + 0.62 * (y - 0.52) ** 2, y);
  });
  const spire = new LatheGeometry(waist, 28);
  spire.scale(1.15, 1, 0.8);
  return [
    // Palace of Culture: wide base, side towers, stepped centre and needle.
    merge([
      part(1, 1, 0, 0.1),
      part(0.22, 0.22, 0.1, 0.22, -0.38, -0.38),
      part(0.22, 0.22, 0.1, 0.22, 0.38, -0.38),
      part(0.22, 0.22, 0.1, 0.22, -0.38, 0.38),
      part(0.22, 0.22, 0.1, 0.22, 0.38, 0.38),
      part(0.46, 0.46, 0.1, 0.6),
      part(0.36, 0.36, 0.6, 0.7),
      part(0.24, 0.24, 0.7, 0.79),
      part(0.12, 0.12, 0.79, 0.85),
      part(0.035, 0.035, 0.85, 1),
    ]),
    // Varso Tower: a slim shaft with a stepped roof and a mast.
    merge([
      part(0.8, 0.8, 0, 0.62),
      part(0.8, 0.5, 0.62, 0.7, 0, -0.15),
      part(0.55, 0.3, 0.7, 0.75, 0, -0.25),
      part(0.05, 0.05, 0.75, 1, 0, -0.3),
    ]),
    merge([spire, part(0.03, 0.3, 0.9, 1.08, 0.42), part(0.03, 0.3, 0.9, 1.08, -0.42)]),
    slab(0.03),
    merge([part(1, 1, 0, 0.55), part(0.76, 0.76, 0.55, 0.85), part(0.5, 0.5, 0.85, 1)]),
    twisted,
  ];
}

type Spot = { x: number; z: number; width: number; depth: number; height: number; kind: number };

/** Warsaw's skyline around its landmarks, and a few towers in each of the other cities. */
function planSkyline() {
  const random = randomizer(2027);
  const at = (x: number, z: number, width: number, height: number, kind: number): Spot => ({ x, z, width, depth: width, height, kind });
  const spots = [
    at(HUB.x, HUB.z, 1.7, 6.6, 0),
    at(HUB.x - 1.75, HUB.z + 0.5, 0.95, 9, 1),
    at(HUB.x - 1.5, HUB.z - 1.45, 1.05, 6.4, 2),
    at(HUB.x + 0.3, HUB.z - 1.75, 0.95, 5.4, 5),
  ];
  for (let i = -3; i <= 3; i++) {
    for (let j = -3; j <= 3; j++) {
      const x = HUB.x + i * 1.08 + (random() - 0.5) * 0.25;
      const z = HUB.z + j * 1.08 + (random() - 0.5) * 0.25;
      const away = Math.hypot(x - HUB.x, z - HUB.z);
      const taken = spots.some((spot) => Math.max(Math.abs(spot.x - x), Math.abs(spot.z - z)) < (spot.width + 0.75) / 2);
      if (away > 3.7 || taken || !isInside(x, z, 0.4)) continue;
      const height = 0.4 + 3.9 * Math.exp(-(away ** 2) / 6) * (0.45 + random() * 0.75);
      spots.push(at(x, z, 0.55 + random() * 0.22, height, 3 + Math.floor(random() * 3)));
    }
  }
  for (const { x, z } of SPOTS.slice(1, 5)) {
    for (let i = 0; i < 9; i++) {
      const angle = i * 2.4;
      const away = 0.55 + i * 0.13;
      const height = (2.3 - i * 0.2) * (0.6 + random() * 0.5);
      const spot = at(x + Math.cos(angle) * away, z + Math.sin(angle) * away, 0.4 + random() * 0.12, height, 3 + (i % 3));
      if (isInside(spot.x, spot.z, 0.25)) spots.push(spot);
    }
  }
  return spots;
}

/** A large processor under Warsaw and smaller chips around it. */
function planChips() {
  const random = randomizer(77);
  const spots: Spot[] = [{ x: HUB.x, z: HUB.z, width: 5, depth: 5, height: 0.9, kind: 0 }];
  for (let x = -14; x <= 14; x += 3) {
    for (let z = -13; z <= 13; z += 3) {
      const width = 1.1 + random() * 1.1;
      const depth = 1.1 + random() * 1.1;
      if (!isInside(x, z, 1.2) || Math.max(Math.abs(x - HUB.x), Math.abs(z - HUB.z)) < 4.2) continue;
      spots.push({ x, z, width, depth, height: 0.35 + random() * 0.5, kind: 0 });
    }
  }
  return spots;
}

/** Rows of servers. */
function planServers() {
  const spots: Spot[] = [];
  for (let x = -14; x <= 14; x += 2.3) {
    for (let z = -11; z <= 13; z += 3.6) {
      if (isInside(x, z, 1.4)) spots.push({ x, z, width: 1.05, depth: 2.9, height: 1.9, kind: 0 });
    }
  }
  return spots;
}

function build(shapes: BufferGeometry[], material: MeshStandardMaterial, spots: Spot[]) {
  const random = randomizer(9);
  const helper = new Object3D();
  return shapes.map((shape, kind) => {
    const mine = spots.filter((spot) => spot.kind === kind);
    const mesh = new InstancedMesh(shape, material, mine.length);
    mine.forEach((spot, i) => {
      helper.position.set(spot.x, DECK / 2, spot.z);
      helper.scale.set(spot.width, spot.height, spot.depth);
      helper.updateMatrix();
      mesh.setMatrixAt(i, helper.matrix);
    });
    shape.setAttribute("aSeed", new InstancedBufferAttribute(Float32Array.from(mine, random), 1));
    mesh.frustumCulled = false;
    return mesh;
  });
}

/** What the scene needs to know for one frame. */
export type PolandFrame = {
  time: number;
  /** Space between the layers. */
  gap: number;
  /** Runs from 0 to 1 while the skyline appears. */
  grow: number;
  /** Runs from 0 to 1 while the lights come on. */
  wake: number;
  pointer: { x: number; z: number; strength: number };
  /** Size of a dust particle in device pixels. */
  dust: number;
};

export function createPoland(small: boolean) {
  const root = new Group();
  const uniforms = createUniforms();
  const random = randomizer(313);

  const towers = buildingMaterial(uniforms, { cell: [0.13, 0.17], lit: 0.5, roof: 0.22, light: 2.3 });
  const chips = buildingMaterial(uniforms, { cell: [0.3, 0.3], lit: 0.5, roof: 1.3, light: 0.5 });
  const servers = buildingMaterial(uniforms, { cell: [0.28, 0.2], lit: 0.4, roof: 0.35, light: 1.5 });
  const map = deckMaterial(uniforms, true);
  const circuits = deckMaterial(uniforms, false);

  const country = countryPlate();
  const contents = [
    build(towerShapes(), towers, planSkyline()),
    build([slab(0.04)], chips, planChips()),
    build([slab(0.03)], servers, planServers()),
  ];
  const border = new MeshBasicMaterial();
  const borderShape = groundTube(BORDER, DECK / 2, 0.045, true);
  const layers = contents.map((meshes, i) => {
    const layer = new Group();
    layer.add(new Mesh(country, i === 0 ? map : circuits), new Mesh(borderShape, border), ...meshes);
    root.add(layer);
    return layer;
  });

  const groundShape = new PlaneGeometry(GROUND, GROUND);
  groundShape.rotateX(-Math.PI / 2);
  const grid = gridMaterial(uniforms);
  const ground = new Mesh(groundShape, grid);
  ground.renderOrder = -1;
  root.add(ground);

  // Beams of light rise from the cities, and columns hold the layers together.
  const flow = flowMaterial(uniforms, true);
  const beamShape = withPhase(new CylinderGeometry(1, 1, 1, 16, 1, true), 0);
  const addBeam = (x: number, z: number, radius: number, height: number) => {
    const beam = new Mesh(beamShape, flow);
    beam.scale.set(radius, height, radius);
    beam.position.set(x, height / 2, z);
    layers[0].add(beam);
  };
  addBeam(HUB.x - 1.75, HUB.z + 0.36, 0.2, 21);
  addBeam(HUB.x, HUB.z, 0.28, 17);
  addBeam(HUB.x - 1.5, HUB.z - 1.45, 0.2, 15);
  SPOTS.slice(1, 5).forEach(({ x, z }) => addBeam(x, z, 0.16, 8));
  const columns = new Group();
  for (const { x, z } of SPOTS.slice(0, 5)) {
    const column = new Mesh(beamShape, flow);
    column.position.set(x, 0, z);
    column.scale.set(0.3, 1, 0.3);
    columns.add(column);
  }
  root.add(columns);

  // Every city sends out rings. Berlin and Paris stand on the grid outside the country.
  const pulse = pulseMaterial(uniforms);
  const pulseShape = new PlaneGeometry(1, 1);
  pulseShape.rotateX(-Math.PI / 2);
  pulseShape.setAttribute("aSeed", new InstancedBufferAttribute(new Float32Array([0.1, 0.62, 0.7, 0.55, 0.85, 0.3, 0.45]), 1));
  const pulses = new InstancedMesh(pulseShape, pulse, SPOTS.length);
  pulses.frustumCulled = false;
  SPOTS.forEach(({ x, z }, i) => {
    const size = i === 0 ? 11 : 5;
    pulses.setMatrixAt(i, new Matrix4().makeScale(size, 1, size).setPosition(x, DECK / 2 + 0.06, z));
  });
  layers[0].add(pulses);

  // Arcs of light from Warsaw to the other cities and on to Berlin and Paris, and the Vistula on the ground.
  const link = (to: { x: number; z: number }, height: number, radius: number, phase: number) => {
    const start = new Vector3(HUB.x, DECK / 2, HUB.z);
    const end = new Vector3(to.x, DECK / 2, to.z);
    const top = start.clone().add(end).multiplyScalar(0.5).setY(height);
    return withPhase(new TubeGeometry(new QuadraticBezierCurve3(start, top, end), 64, radius, 6), phase);
  };
  const [, krakow, wroclaw, gdansk, poznan, berlin, paris] = SPOTS;
  const signal = flowMaterial(uniforms, false);
  layers[0].add(
    new Mesh(
      merge([
        link(krakow, 8, 0.05, 0.1),
        link(wroclaw, 10, 0.05, 0.7),
        link(gdansk, 9, 0.05, 0.35),
        link(poznan, 9, 0.05, 0.85),
        link(berlin, 15, 0.075, 0.2),
        link(berlin, 17, 0.045, 0.75),
        link(paris, 21, 0.075, 0.5),
        link(paris, 24, 0.045, 0.95),
        withPhase(groundTube(RIVER, DECK / 2 + 0.03, 0.06, false), 0.4),
      ]),
      signal,
    ),
  );

  // Fine dust in the light.
  const count = small ? 110 : 280;
  const grains = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const reach = 5 + random() * 22;
    grains.set([Math.cos(angle) * reach, random() * 22 - 4, Math.sin(angle) * reach], i * 3);
  }
  const dustShape = new BufferGeometry();
  dustShape.setAttribute("position", new BufferAttribute(grains, 3));
  dustShape.setAttribute("aPhase", new BufferAttribute(Float32Array.from({ length: count }, random), 1));
  const dust = new ShaderMaterial({
    uniforms: { ...uniforms, uSize: { value: 1 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute float aPhase;uniform float uTime;uniform float uSize;varying float vPhase;varying float vShine;
      void main(){vPhase=aPhase;vec3 p=position;p.y+=sin(uTime*.3+aPhase*40.)*1.4;vShine=.35+.65*pow(.5+.5*sin(uTime*(.5+aPhase)+aPhase*60.),3.);gl_PointSize=uSize*(.5+aPhase);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform vec3 uA;uniform vec3 uB;uniform float uGrow;varying float vPhase;varying float vShine;
      void main(){float a=smoothstep(.5,.05,length(gl_PointCoord-.5))*vShine*uGrow;gl_FragColor=vec4(mix(uA,uB,step(.7,vPhase)),a);
        #include <colorspace_fragment>
      }`,
  });
  const points = new Points(dustShape, dust);
  points.frustumCulled = false;
  root.add(points);

  function setTheme(theme: Theme) {
    const look = LOOKS[theme];
    uniforms.uA.value.set(look.a);
    uniforms.uB.value.set(look.b);
    uniforms.uInk.value = look.ink;
    const surfaces: [MeshStandardMaterial, string][] = [
      [towers, look.tower],
      [chips, look.chip],
      [servers, look.server],
      [map, look.deck],
      [circuits, look.deck],
    ];
    for (const [material, colour] of surfaces) {
      material.color.set(colour);
      material.metalness = look.metalness;
      material.roughness = look.roughness;
    }
    // The plates stay dark and matt, so that the traffic stands out.
    for (const material of [map, circuits]) {
      material.metalness = theme === "dark" ? 0.35 : 0;
      material.roughness = 0.75;
    }
    map.opacity = look.glass;
    border.color.set(look.a);
    for (const material of [flow, signal, dust, grid, pulse]) material.blending = theme === "dark" ? AdditiveBlending : NormalBlending;
  }

  function update({ time, gap, grow, wake, pointer, dust: size }: PolandFrame) {
    uniforms.uTime.value = time;
    uniforms.uGrow.value = grow;
    uniforms.uWake.value = wake;
    uniforms.uPointer.value.set(pointer.x, pointer.z, pointer.strength);
    dust.uniforms.uSize.value = size;
    layers.forEach((layer, i) => (layer.position.y = -i * gap));
    // The lower layers show their parts once there is room for them.
    contents[1][0].visible = gap > 2.2;
    contents[2][0].visible = gap > 3;
    ground.position.y = -gap * 2 - 1;
    columns.visible = gap > 2.2;
    columns.children.forEach((column) => (column.scale.y = gap * 2));
    columns.position.y = -gap;
  }

  function dispose() {
    root.traverse((item) => {
      if (item instanceof InstancedMesh) item.dispose();
      if (item instanceof Mesh || item instanceof Points) {
        item.geometry.dispose();
        (item.material as Material).dispose();
      }
    });
  }

  return { root, setTheme, update, dispose };
}
