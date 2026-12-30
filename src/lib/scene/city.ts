import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  EdgesGeometry,
  ExtrudeGeometry,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NormalBlending,
  Object3D,
  Points,
  QuadraticBezierCurve3,
  ShaderMaterial,
  Shape,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * A small city on a floating plate, with two more plates below it: processors and servers. Together
 * they are the three layers of a product, and our glass logo floats above them. Everything is built
 * from code, so there are no models to download. Windows, traffic and light waves run on the
 * graphics card.
 */

const PITCH = 4; // one block with its street
const BLOCKS = 7;
const HALF = (BLOCKS * PITCH) / 2;
const EDGE = HALF + 1;
const DECK = 0.7;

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
    glass: ["#2f7bff", "#8fb4e8", "#10b981"],
    edge: ["#a9ccff", "#ffffff", "#8ffbd4"],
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
    glass: ["#2563eb", "#334155", "#059669"],
    edge: ["#1e40af", "#0b1220", "#065f46"],
    ink: 1,
  },
} as const;

function randomizer(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

/** Values that every part of the city shares. */
const createUniforms = () => ({
  uTime: { value: 0 },
  uGrow: { value: 0 },
  /** Pointer position on the ground (x, z), and its strength. */
  uPointer: { value: new Vector3() },
  uA: { value: new Color() },
  uB: { value: new Color() },
  /** 0 makes the lines glow, 1 prints them as ink for the light theme. */
  uInk: { value: 0 },
});
type Uniforms = ReturnType<typeof createUniforms>;

const GLSL = `
uniform float uTime;uniform float uGrow;uniform float uInk;uniform vec3 uA;uniform vec3 uB;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float wave(vec2 p){float d=length(p)-mod(uTime*7.,58.);return smoothstep(1.8,0.,abs(d))*(1.-smoothstep(16.,26.,length(p)));}
`;
const PRINT = `
float strength = max(glow.r, max(glow.g, glow.b));
diffuseColor.rgb = mix(diffuseColor.rgb, glow / max(.001, strength), clamp(strength, 0., 1.) * uInk * .9);`;
/** Cools and darkens reflected light in the dark theme. Lines and windows keep their full brightness. */
const cool = (tint: string) =>
  `outgoingLight = totalEmissiveRadiance + (outgoingLight - totalEmissiveRadiance) * mix(vec3(${tint}), vec3(1.), uInk);\n#include <opaque_fragment>`;
const GLOW = "#include <emissivemap_fragment>\ntotalEmissiveRadiance += glow * (1. - uInk);";

/** Metal or ceramic with lit windows, a lit roof line and light waves that travel through the city. */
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
        attribute float aSeed;uniform float uGrow;uniform vec3 uPointer;
        varying vec3 vL;varying vec3 vN;varying vec3 vP;varying vec2 vC;varying float vSeed;varying float vNear;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec3 dims = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vC = instanceMatrix[3].xz;
        float grown = clamp(uGrow * 1.9 - length(vC) * .045 - aSeed * .2, 0., 1.);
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

/** The plates: streets with moving traffic on the top one, circuit paths on the others. */
function deckMaterial(uniforms: Uniforms, streets: boolean) {
  const material = new MeshStandardMaterial();
  const offset = (HALF + PITCH / 2).toFixed(1);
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
        varying vec3 vL;varying vec3 vN;
        // A line that keeps its brightness when it gets thinner than a pixel.
        float stripe(float v, float size){float w = fwidth(v) + .0001; return smoothstep(size + w, size, abs(v)) * min(1., size * 3. / w + .25);}
        // Lights along one street. Each street has its own direction, speed and spacing.
        float traffic(float along, float street){float h = hash(vec2(street, 3.7)); float way = h > .5 ? 1. : -1.; return pow(fract(along * way * .07 - uTime * (.09 + h * .12) + h * 9.), 14.);}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float top = step(.5, vN.y);
        vec2 p = vL.xz;
        vec2 block = floor((p + ${offset}) / ${PITCH.toFixed(1)});
        vec2 lane = mod(p + ${offset}, ${PITCH.toFixed(1)});
        lane -= ${PITCH.toFixed(1)} * step(${(PITCH / 2).toFixed(1)}, lane);
        vec2 street = floor((p + ${offset}) / ${PITCH.toFixed(1)} + .5);
        float inside = step(max(abs(p.x), abs(p.y)), ${(HALF + 0.2).toFixed(1)});
        vec3 glow = vec3(0.);
        ${
          streets
            ? `glow += uA * max(stripe(lane.x, .035), stripe(lane.y, .035)) * .32 * inside;
        glow += uA * stripe(lane.x - .16, .05) * traffic(p.y, street.x) * 3.2 * inside;
        glow += uB * stripe(lane.y + .16, .05) * traffic(p.x, street.y + 20.) * 3.2 * inside;`
            : `vec2 fine = mod(p + .5, 1.) - .5; vec2 id = floor(p + .5);
        float path = stripe(fine.x, .03) * step(.55, hash(vec2(id.x, floor(p.y / 3.)))) + stripe(fine.y, .03) * step(.55, hash(vec2(floor(p.x / 3.), id.y)));
        glow += uB * path * .4 * inside;
        glow += uB * stripe(fine.x, .05) * traffic(p.y, id.x) * 2.2 * inside;`
        }
        glow += uA * wave(p) * .16;
        glow *= top * smoothstep(0., .5, uGrow);
        // A line of light around the rim.
        glow += uA * (1. - top) * smoothstep(.09, .02, abs(vL.y)) * 1.5;
        ${PRINT}`,
      )
      .replace("#include <emissivemap_fragment>", GLOW)
      .replace("#include <opaque_fragment>", cool(".2, .29, .5"));
  };
  material.customProgramCacheKey = () => (streets ? "streets" : "circuits");
  return material;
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
    fragmentShader: `uniform float uTime;uniform float uGrow;uniform float uInk;uniform vec3 uA;uniform vec3 uB;varying vec2 vUv;varying float vPhase;varying vec3 vSide;varying vec3 vEye;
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
        a *= smoothstep(.7, 1., uGrow);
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

/** A square plate with round corners, lying flat around the origin. */
function plate(half: number, radius: number, thickness: number, bevel: number) {
  const inner = half - radius;
  const outline = new Shape();
  outline.absarc(inner, -inner, radius, -Math.PI / 2, 0, false);
  outline.absarc(inner, inner, radius, 0, Math.PI / 2, false);
  outline.absarc(-inner, inner, radius, Math.PI / 2, Math.PI, false);
  outline.absarc(-inner, -inner, radius, Math.PI, Math.PI * 1.5, false);
  outline.closePath();
  const geometry = new ExtrudeGeometry(outline, {
    depth: thickness - bevel * 2,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, bevel - thickness / 2, 0);
  return geometry;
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

/** Tower shapes with a footprint of 1 by 1 and a height of 1. */
function towerShapes() {
  const twisted = new BoxGeometry(0.84, 1, 0.84, 4, 32, 4);
  twisted.translate(0, 0.5, 0);
  const spot = twisted.getAttribute("position");
  for (let i = 0; i < spot.count; i++) {
    const y = spot.getY(i);
    const taper = 1 - y * 0.28;
    const x = spot.getX(i) * taper;
    const z = spot.getZ(i) * taper;
    const cos = Math.cos(y * 1.25);
    const sin = Math.sin(y * 1.25);
    spot.setXYZ(i, x * cos - z * sin, y, x * sin + z * cos);
  }
  twisted.computeVertexNormals();
  return [
    slab(0.03),
    merge([part(1, 1, 0, 0.55), part(0.76, 0.76, 0.55, 0.8), part(0.5, 0.5, 0.8, 0.94), part(0.06, 0.06, 0.94, 1.16)]),
    merge([part(0.42, 1, 0, 1, -0.29), part(0.42, 1, 0, 0.82, 0.29), part(0.3, 0.4, 0.5, 0.58)]),
    twisted,
    merge([part(1, 1, 0, 0.12), part(0.8, 0.8, 0.12, 0.9), part(0.92, 0.92, 0.9, 0.95), part(0.04, 0.04, 0.95, 1.12, 0.3, 0.3)]),
  ];
}

type Spot = { x: number; z: number; width: number; depth: number; height: number; kind: number };

/** One to four buildings on each block, tallest around the free square in the centre. */
function planCity() {
  const random = randomizer(2027);
  const spots: Spot[] = [];
  for (let i = 0; i < BLOCKS; i++) {
    for (let j = 0; j < BLOCKS; j++) {
      const x = (i - (BLOCKS - 1) / 2) * PITCH;
      const z = (j - (BLOCKS - 1) / 2) * PITCH;
      const away = Math.hypot(x, z);
      if (away < 1) continue;
      const rise = 1.2 + 7.6 * Math.exp(-((away - 5) ** 2) / 34) * (0.45 + random() * 0.75);
      const roll = random();
      if (roll < 0.34) {
        spots.push({ x, z, width: 2.5, depth: 2.5, height: rise * 1.25, kind: [1, 3, 4, 1][Math.floor(random() * 4)] });
      } else if (roll < 0.62) {
        const flip = random() > 0.5;
        for (const side of [-0.72, 0.72]) {
          const [dx, dz, width, depth] = flip ? [side, 0, 1.15, 2.6] : [0, side, 2.6, 1.15];
          spots.push({ x: x + dx, z: z + dz, width, depth, height: rise * (0.55 + random() * 0.6), kind: random() > 0.5 ? 2 : 0 });
        }
      } else {
        for (const dx of [-0.72, 0.72]) {
          for (const dz of [-0.72, 0.72]) {
            if (random() < 0.12) continue;
            const height = 0.5 + rise * (0.25 + random() * 0.65);
            spots.push({ x: x + dx, z: z + dz, width: 1.18, depth: 1.18, height, kind: Math.floor(random() * 5) });
          }
        }
      }
    }
  }
  return spots;
}

/** A large processor in the middle and smaller chips around it. */
function planChips() {
  const random = randomizer(77);
  const spots: Spot[] = [{ x: 0, z: 0, width: 7, depth: 7, height: 0.9, kind: 0 }];
  for (let i = -3; i <= 3; i++) {
    for (let j = -3; j <= 3; j++) {
      if (Math.max(Math.abs(i), Math.abs(j)) < 2) continue;
      const long = random() > 0.6;
      const size = 1.5 + random() * 1.5;
      spots.push({ x: i * PITCH, z: j * PITCH, width: long ? 1.1 : size, depth: long ? 3 : size, height: 0.35 + random() * 0.5, kind: 0 });
    }
  }
  return spots;
}

/** Rows of servers. */
function planServers() {
  const spots: Spot[] = [];
  for (let i = -4; i <= 4; i++) {
    for (const z of [-9.9, -3.3, 3.3, 9.9]) spots.push({ x: i * 3, z, width: 1.35, depth: 5.6, height: 2.1, kind: 0 });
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

/** What the city needs to know for one frame. */
export type CityFrame = {
  time: number;
  /** Space between the layers. */
  gap: number;
  /** Runs from 0 to 1 while the city appears. */
  grow: number;
  pointer: { x: number; z: number; strength: number };
  /** Size of a dust particle in device pixels. */
  dust: number;
};

export function createCity(small: boolean) {
  const root = new Group();
  const uniforms = createUniforms();
  const random = randomizer(313);

  const towers = buildingMaterial(uniforms, { cell: [0.2, 0.27], lit: 0.56, roof: 0.22, light: 1.6 });
  const chips = buildingMaterial(uniforms, { cell: [0.3, 0.3], lit: 0.5, roof: 1.3, light: 0.5 });
  const servers = buildingMaterial(uniforms, { cell: [0.28, 0.2], lit: 0.4, roof: 0.35, light: 1.5 });
  const streets = deckMaterial(uniforms, true);
  const circuits = deckMaterial(uniforms, false);

  const deck = plate(EDGE, 2.4, DECK, 0.1);
  const contents = [
    build(towerShapes(), towers, planCity()),
    build([slab(0.04)], chips, planChips()),
    build([slab(0.03)], servers, planServers()),
  ];
  const layers = contents.map((meshes, i) => {
    const layer = new Group();
    layer.add(new Mesh(deck, i === 0 ? streets : circuits), ...meshes);
    root.add(layer);
    return layer;
  });

  // Columns of light hold the layers together, and one beam rises to the logo.
  const flow = flowMaterial(uniforms, true);
  const columnShape = withPhase(new CylinderGeometry(0.34, 0.34, 1, 16, 1, true), 0);
  const columns = new Group();
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      const column = new Mesh(columnShape, flow);
      column.position.set(x * (HALF - 1.2), 0, z * (HALF - 1.2));
      columns.add(column);
    }
  }
  const beam = new Mesh(withPhase(new CylinderGeometry(0.75, 1.1, 1, 24, 1, true), 0), flow);
  root.add(columns, beam);

  // Data links jump from tower to tower.
  const arcs = Array.from({ length: small ? 9 : 16 }, (_, i) => {
    const from = random() * Math.PI * 2;
    const to = from + 1.4 + random() * 2.6;
    const near = 4 + random() * 9;
    const far = 4 + random() * 9;
    const start = new Vector3(Math.cos(from) * near, 3 + random() * 3, Math.sin(from) * near);
    const end = new Vector3(Math.cos(to) * far, 2 + random() * 3, Math.sin(to) * far);
    const top = start
      .clone()
      .add(end)
      .multiplyScalar(0.5)
      .setY(11 + random() * 7);
    return withPhase(new TubeGeometry(new QuadraticBezierCurve3(start, top, end), 48, 0.05, 5), (i * 0.381) % 1);
  });
  const signal = flowMaterial(uniforms, false);
  layers[0].add(new Mesh(merge(arcs), signal));

  // The logo: three plates of coated glass.
  const logo = new Group();
  const logoShape = plate(2.5, 0.35, 0.42, 0.09);
  const edges = new EdgesGeometry(logoShape, 35);
  const glass = [0, 1, 2].map((i) => {
    const material = new MeshPhysicalMaterial({
      metalness: 0.15,
      roughness: 0.06,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      iridescence: 1,
      iridescenceIOR: 1.7,
      iridescenceThicknessMinimum: 180,
      iridescenceThicknessMaximum: 520,
      transparent: true,
      opacity: 0.62,
    });
    const mesh = new Mesh(logoShape, material);
    mesh.position.y = (1 - i) * 1.35;
    mesh.renderOrder = 3 - i;
    // A bright line along the edges, so that the glass reads as glass.
    const edge = new LineBasicMaterial({ transparent: true });
    mesh.add(new LineSegments(edges, edge));
    logo.add(mesh);
    return { material, edge };
  });
  root.add(logo);

  // Fine dust in the light.
  const count = small ? 110 : 280;
  const grains = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const reach = 5 + random() * 22;
    grains.set([Math.cos(angle) * reach, random() * 26 - 6, Math.sin(angle) * reach], i * 3);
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
      [streets, look.deck],
      [circuits, look.deck],
    ];
    for (const [material, colour] of surfaces) {
      material.color.set(colour);
      material.metalness = look.metalness;
      material.roughness = look.roughness;
    }
    // The plates stay dark and matt, so that the traffic stands out.
    for (const material of [streets, circuits]) {
      material.metalness = theme === "dark" ? 0.35 : 0;
      material.roughness = 0.75;
    }
    glass.forEach(({ material, edge }, i) => {
      edge.color.set(look.edge[i]);
      material.color.set(look.glass[i]);
      material.emissive.set(look.glass[i]);
      material.emissiveIntensity = theme === "dark" ? 0.12 : 0.05;
    });
    for (const material of [flow, signal, dust]) material.blending = theme === "dark" ? AdditiveBlending : NormalBlending;
  }

  function update({ time, gap, grow, pointer, dust: size }: CityFrame) {
    uniforms.uTime.value = time;
    uniforms.uGrow.value = grow;
    uniforms.uPointer.value.set(pointer.x, pointer.z, pointer.strength);
    dust.uniforms.uSize.value = size;
    layers.forEach((layer, i) => (layer.position.y = -i * gap));
    // The lower layers show their parts once there is room for them.
    contents[1][0].visible = gap > 2.2;
    contents[2][0].visible = gap > 3;
    columns.scale.y = gap * 2;
    columns.position.y = -gap;
    const arrived = 1 - (1 - Math.max(0, grow * 2 - 1)) ** 3;
    logo.position.y = 13.4 + (1 - arrived) * 14 + Math.sin(time * 0.8) * 0.35;
    logo.rotation.y = time * 0.35;
    logo.scale.setScalar(Math.max(0.001, arrived));
    beam.scale.y = 11 + gap * 2;
    beam.position.y = 11 - beam.scale.y / 2;
  }

  function dispose() {
    root.traverse((item) => {
      if (item instanceof InstancedMesh) item.dispose();
      if (item instanceof Mesh || item instanceof Points || item instanceof LineSegments) {
        item.geometry.dispose();
        (item.material as MeshStandardMaterial).dispose();
      }
    });
  }

  return { root, setTheme, update, dispose };
}
