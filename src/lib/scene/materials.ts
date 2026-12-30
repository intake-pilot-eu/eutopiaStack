import { Color, DoubleSide, MeshStandardMaterial, ShaderMaterial, Vector2, Vector3, BackSide } from "three";

/** Values that every part of the scene shares. */
export const createUniforms = () => ({
  uTime: { value: 0 },
  /** 0 at night, 1 in daylight. */
  uDay: { value: 0 },
  /** The lights climb the buildings when the page opens, from 0 to 1. */
  uWake: { value: 0 },
  /** Strength of the particle streams, of the rings over the streets, and of the sprint route. */
  uStream: { value: 1 },
  uOrbit: { value: 0 },
  uRoute: { value: 0 },
  /** How far the sprint route is drawn, from 0 to 1. */
  uReach: { value: 0 },
  /** Height of the part of the Palace in the spotlight, and the strength of the spotlight. */
  uFocus: { value: new Vector2(0, 0) },
  /** Everything calms down behind the quote builder. */
  uCalm: { value: 0 },
  uCity: { value: new Color() },
  uStone: { value: new Color() },
  uGlass: { value: new Color() },
  uPane: { value: new Color() },
  uGround: { value: new Color() },
  uStreet: { value: new Color() },
  uA: { value: new Color() },
  uB: { value: new Color() },
  uWarm: { value: new Color("#ffc98a") },
  uHigh: { value: new Color() },
  uLow: { value: new Color() },
  uFogSpan: { value: new Vector2(30, 120) },
  uScale: { value: 1 },
});
export type Uniforms = ReturnType<typeof createUniforms>;

const SHARED = `
uniform float uTime;uniform float uDay;uniform float uWake;uniform float uOrbit;uniform float uCalm;uniform vec3 uA;uniform vec3 uB;uniform vec3 uWarm;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
/** Three rings that travel out from the Palace over the city. */
float rings(vec2 p){float l=length(p),s=0.;for(float i=0.;i<3.;i++){float r=fract(uTime*.085+i/3.);s+=smoothstep(1.1,0.,abs(l-6.-r*62.))*(1.-r);}return s*uOrbit;}
`;
/** A line that keeps its brightness when it gets thinner than a pixel. */
const LINE = "float line(float v,float size){float w=fwidth(v)+.0001;return smoothstep(size+w,size,abs(v))*min(1.,size*2.4/w+.12);}\n";
/** Lights add up at night. In daylight they are printed like ink. */
const PRINT = `
glow *= 1. - uCalm * .55;
float ink = max(glow.r, max(glow.g, glow.b));
diffuseColor.rgb = mix(diffuseColor.rgb, glow / max(.001, ink), clamp(ink, 0., 1.) * uDay * .85);`;
const GLOW = "#include <emissivemap_fragment>\ntotalEmissiveRadiance += glow * (1. - uDay);";

/** Stone, glass and houses. Windows, edges and floodlights are drawn from the numbers in kit.ts. */
export function buildingMaterial(uniforms: Uniforms) {
  const material = new MeshStandardMaterial();
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    const varyings = "varying vec4 vFace;flat varying vec4 vStyle;flat varying vec2 vTone;varying vec3 vSpot;varying float vRoof;";
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nattribute vec4 aFace;attribute vec4 aStyle;attribute vec2 aTone;${varyings}`)
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvFace=aFace;vStyle=aStyle;vTone=aTone;vSpot=position;vRoof=step(.9,normal.y);",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        ${SHARED}${LINE}
        uniform vec3 uCity;uniform vec3 uStone;uniform vec3 uGlass;uniform vec3 uPane;uniform vec2 uFocus;${varyings}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float stone = 1. - step(.5, abs(vTone.x - 1.)), tower = step(1.5, vTone.x);
        diffuseColor.rgb = mix(mix(uCity, uStone, stone), uGlass, tower);
        vec3 glow = vec3(0.);
        float pane = 0., wall = 1. - vRoof;
        if (vStyle.x > .001) {
          vec2 q = vec2(vFace.x / vStyle.x + .5, vFace.y / vStyle.y);
          vec2 room = floor(q), f = fract(q);
          vec2 slim = stone > .5 ? vec2(.28, .14) : tower > .5 ? vec2(.05, .1) : vec2(.2, .22);
          vec2 fuzz = clamp(fwidth(q), .02, .3);
          pane = smoothstep(slim.x - fuzz.x, slim.x + fuzz.x, f.x) * smoothstep(slim.x - fuzz.x, slim.x + fuzz.x, 1. - f.x);
          pane *= smoothstep(slim.y - fuzz.y, slim.y + fuzz.y, f.y) * smoothstep(slim.y - fuzz.y, slim.y + fuzz.y, 1. - f.y);
          // Far away, single windows would flicker, so they blend into an even light.
          float far = clamp(max(fwidth(q.x), fwidth(q.y)) * 1.4 - .4, 0., 1.);
          float dice = hash(room + vTone.y * 7.1), tint = hash(room.yx + vTone.y * 3.3);
          float busy = hash(vec2(floor(room.y / 2.), vTone.y));
          float on = step(1. - vStyle.z * mix(1., .35 + busy, tower), dice) * (.3 + .7 * tint) * (.8 + .2 * sin(uTime * (.3 + tint) + dice * 50.));
          float room_ = mix(pane * on, vStyle.z * .26, far) * wall;
          vec3 lamp = mix(uWarm, mix(uA, vec3(.75, .88, 1.), .55), step(stone > .5 ? .25 : .42, tint));
          glow += lamp * room_ * (stone > .5 ? 1.1 : tower > .5 ? .5 : .7) * (1. - uDay);
          diffuseColor.rgb = mix(diffuseColor.rgb, uPane, mix(pane, .45, far) * wall * mix(.6, stone > .5 ? .62 : .8, uDay));
        }
        // Floodlights at the foot of every terrace.
        float flood = exp(-vFace.y / max(.6, vFace.w * .42)) * wall * stone;
        glow += mix(uA, uB, smoothstep(9., 20., vSpot.y) * .75) * flood * (.42 + step(1.5, vStyle.w) * .7) * (1. - uDay);
        // Lit edges.
        float low = min(vFace.y, vFace.w - vFace.y);
        float rim = line(low, .022) * wall;
        if (vFace.z > 0.) rim = max(rim, line(vFace.z * .5 - abs(vFace.x), .022) * wall);
        float spot = exp(-pow((vSpot.y - uFocus.x) / 3.1, 2.)) * uFocus.y * stone;
        float ring = rings(vSpot.xz) * exp(-vSpot.y * .16) * (1. - stone);
        glow += mix(uA, uB, spot) * rim * vStyle.w * (mix(.46, .24, uDay) + spot * 1.5);
        glow += uB * spot * wall * (.03 + pane * .22);
        glow += uA * ring * (.16 + pane * .75 + rim) * wall;
        glow *= smoothstep(0., 3., uWake * 36. - vSpot.y);
        diffuseColor.rgb *= mix(.45, 1., smoothstep(0., 2.6, vSpot.y + vRoof)) ;
        ${PRINT}`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "float roughnessFactor = mix(mix(.86, mix(.46, .8, uDay), stone), mix(.24, .12, uDay), max(tower * .9, pane * wall * .9) * mix(wall, 1., .35));",
      )
      .replace(
        "#include <metalnessmap_fragment>",
        "float metalnessFactor = mix(mix(.1, .62, stone), .78, tower) * mix(1., .06 + tower * .34, uDay);",
      )
      .replace("#include <emissivemap_fragment>", GLOW)
      // Moonlight on glass must not outshine the lamps.
      .replace(
        "#include <opaque_fragment>",
        "outgoingLight = totalEmissiveRadiance + min(outgoingLight - totalEmissiveRadiance, vec3(mix(.34, 4., uDay)));\n#include <opaque_fragment>",
      );
  };
  material.customProgramCacheKey = () => "warsaw-building";
  return material;
}

/** Parade Square, the street grid with its traffic, and the light that runs over it. */
export function groundMaterial(uniforms: Uniforms, streets: { x: number; z: number; pitch: number }) {
  const material = new MeshStandardMaterial({ roughness: 0.9 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSpot;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSpot = position;");
    const [x, z, pitch] = [streets.x, streets.z, streets.pitch].map((value) => value.toFixed(1));
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        ${SHARED}${LINE}
        uniform vec3 uGround;uniform vec3 uStreet;varying vec3 vSpot;
        // Headlights on one lane. Each lane has its own speed and spacing.
        float traffic(float along, float lane, float way){float h = hash(vec2(lane, 3.7)); return pow(fract(along * way * .11 - uTime * (.05 + h * .06) + h * 9.), 22.) + .6 * pow(fract(along * way * .083 - uTime * (.07 + h * .03) + h * 5.), 26.);}
        // Distance to the closest street, and its number.
        vec2 nearest(float v, float first){float k = floor((abs(v) - first) / ${pitch} + .5); return vec2(abs(v) - first - k * ${pitch}, k * 2. + step(0., v));}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        vec2 p = vSpot.xz;
        vec2 sx = nearest(p.x, ${x}), sz = nearest(p.y, ${z});
        float square = step(abs(p.x), 15.6) * step(abs(p.y), 16.6);
        // The avenues around the square are wider.
        float bx = mix(.95, 1.5, step(sx.y, 1.5) * step(-.5, sx.y)), bz = mix(.95, 1.5, step(sz.y, 1.5) * step(-.5, sz.y));
        float wx = fwidth(p.x) + .02, wz = fwidth(p.y) + .02;
        float road = max(smoothstep(bx + wx, bx, abs(sx.x)), smoothstep(bz + wz, bz, abs(sz.x))) * (1. - square);
        diffuseColor.rgb = mix(uGround, uStreet, road);
        float away = length(p);
        vec3 glow = vec3(0.);
        float gx = (1. - step(bz, abs(sz.x))) , gz = (1. - step(bx, abs(sx.x)));
        for (float s = -1.; s < 2.; s += 2.) {
          float lx = line(sx.x - s * bx * .42, .07) * (1. - square), lz = line(sz.x - s * bz * .42, .07) * (1. - square);
          vec3 lamp = s > 0. ? mix(uWarm, vec3(1.), .4) : mix(uA, vec3(1., .3, .25), .25);
          glow += lamp * lx * traffic(p.y, sx.y * 4. + s, s * sign(p.x)) * 1.5;
          glow += lamp * lz * traffic(p.x, sz.y * 4. + s + 40., s * sign(p.y)) * 1.5;
        }
        // Street edges and lamps.
        float kerb = max(line(abs(sx.x) - bx, .035) * (1. - gx), line(abs(sz.x) - bz, .035) * (1. - gz)) * (1. - square);
        glow += uA * kerb * .34;
        vec2 post = vec2(abs(sx.x) - bx, mod(p.y, 2.4) - 1.2), side = vec2(abs(sz.x) - bz, mod(p.x, 2.4) - 1.2);
        float lamps = max(smoothstep(.5, 0., length(post)) * (1. - gx), smoothstep(.5, 0., length(side)) * (1. - gz)) * (1. - square);
        glow += uWarm * lamps * .5 * (1. - uDay);
        // Paving of Parade Square.
        vec2 tile = abs(fract(p / 1.5 + .5) - .5) * 1.5;
        float paving = max(line(tile.x, .014), line(tile.y, .014)) * square;
        glow += uA * paving * .22;
        glow += uA * square * exp(-max(0., max(abs(p.x), abs(p.y)) - 8.6) * .5) * .16 * (1. - uDay);
        // Rings and beams that leave the Palace.
        glow += uA * rings(p) * (.16 + road * .3 + kerb * .8 + paving * .6);
        float angle = atan(p.y, p.x) / 6.28318 * 24.;
        float ray = line((fract(angle) - .5) * away * .2618, .05) * smoothstep(8.6, 10., away) * exp(-away * .028);
        float run = pow(fract(away * .035 - uTime * .32 + hash(vec2(floor(angle), 2.)) ), 6.);
        glow += mix(uA, uB, step(.5, hash(vec2(floor(angle), 8.)))) * ray * (.12 + run * 1.3) * uOrbit;
        glow *= smoothstep(0., .4, uWake);
        ${PRINT}`,
      )
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(.92, mix(.62, .85, uDay), road);")
      .replace("#include <emissivemap_fragment>", GLOW);
  };
  material.customProgramCacheKey = () => "warsaw-ground";
  return material;
}

const FINISH = "#include <tonemapping_fragment>\n#include <colorspace_fragment>";

/** The sky: a dark blue horizon with stars at night, clear morning light by day. */
export function skyMaterial(uniforms: Uniforms) {
  return new ShaderMaterial({
    uniforms,
    side: BackSide,
    depthWrite: false,
    vertexShader:
      "varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w*.99999;}",
    fragmentShader: `${SHARED}uniform vec3 uHigh;uniform vec3 uLow;varying vec3 vD;
      void main(){
        vec3 d = normalize(vD);
        vec3 c = mix(uLow, uHigh, pow(smoothstep(0., .62, d.y), .62));
        vec2 cell = floor(d.xz / (.4 + d.y) * 130.);
        vec2 spot = fract(d.xz / (.4 + d.y) * 130.) - .5;
        float dice = hash(cell);
        c += vec3(.7, .82, 1.) * step(.9925, dice) * smoothstep(.16, .02, length(spot)) * smoothstep(.12, .5, d.y) * (.4 + .3 * sin(uTime * .8 + dice * 900.)) * (1. - uDay) * (1. - uCalm);
        // A little noise keeps the dark gradient free of bands.
        gl_FragColor = vec4(c + (hash(gl_FragCoord.xy * .37) - .5) * .004, 1.);
        ${FINISH}
      }`,
  });
}

/** Fine particles that rise around the tower in slow spirals. */
export function streamMaterial(uniforms: Uniforms) {
  return new ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute vec4 aSeed;uniform float uTime;uniform float uScale;uniform float uStream;varying float vShine;varying float vTone;
      void main(){
        float t = fract(aSeed.x + uTime * (.018 + aSeed.y * .03));
        float r = mix(9.5, 2.4 + aSeed.z * 5.5, smoothstep(0., .8, t)) + aSeed.z * 3.;
        float a = aSeed.w * 6.28318 + t * (2.2 + aSeed.y * 2.);
        vec4 p = modelViewMatrix * vec4(cos(a) * r, t * 31., sin(a) * r, 1.);
        vShine = smoothstep(0., .12, t) * smoothstep(1., .6, t) * uStream * (.45 + .55 * sin(uTime * (1. + aSeed.y * 2.) + aSeed.x * 60.));
        vTone = aSeed.y;
        gl_PointSize = clamp(uScale * (.55 + aSeed.z) * 2.1 / -p.z * 26., 1., uScale * 6.);
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `uniform vec3 uA;uniform vec3 uB;uniform float uDay;varying float vShine;varying float vTone;
      void main(){float a=smoothstep(.5,.0,length(gl_PointCoord-.5))*vShine;gl_FragColor=vec4(mix(uA,uB,step(.7,vTone))*mix(1.7,.9,uDay),clamp(a,0.,1.));${"\n"}${FINISH}
      }`,
  });
}

/** Thin threads of light that climb beside the tower. */
export function threadMaterial(uniforms: Uniforms) {
  return new ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute vec2 aSeed;varying float vY;varying vec2 vSeed;void main(){vY=position.y;vSeed=aSeed;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uTime;uniform float uStream;uniform float uDay;uniform vec3 uA;uniform vec3 uB;varying float vY;varying vec2 vSeed;
      void main(){
        float d = fract(uTime * (.07 + vSeed.y * .08) + vSeed.x) * 44. - 6. - vY;
        float a = smoothstep(7., 0., d) * step(0., d) * smoothstep(0., 3., vY) * smoothstep(32., 20., vY) * uStream;
        gl_FragColor = vec4(mix(uA, uB, step(.62, vSeed.y)) * mix(1.5, 1., uDay), a * mix(.5, .32, uDay));
        ${FINISH}
      }`,
  });
}

/** Wireframe rings that open around the tower. */
export function hoopMaterial(uniforms: Uniforms) {
  return new ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute float aRing;uniform float uTime;varying float vA;
      void main(){
        float t = fract(uTime * .06 + aRing);
        float r = mix(4.5, 30., 1. - pow(1. - t, 1.6));
        float turn = uTime * .1 * (aRing > .4 ? 1. : -1.);
        vec2 p = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * position.xz * r;
        vA = smoothstep(0., .1, t) * pow(1. - t, 1.4);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x, 1.2 + aRing * 15. + position.y, p.y, 1.);
      }`,
    fragmentShader: `uniform float uOrbit;uniform float uDay;uniform vec3 uA;varying float vA;
      void main(){gl_FragColor=vec4(uA*mix(1.5,1.,uDay),vA*uOrbit*.75);${"\n"}${FINISH}
      }`,
  });
}

/** A cone of light, brightest at the bottom: the beacon's beam and the markers of the sprint route. */
export function beamMaterial(uniforms: Uniforms) {
  return new ShaderMaterial({
    uniforms: { ...uniforms, uPower: { value: 1 }, uTint: { value: 0 } },
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    vertexShader: `varying vec2 vUv;varying vec3 vN;varying vec3 vE;void main(){vUv=uv;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vE=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`,
    fragmentShader: `uniform float uPower;uniform float uTint;uniform float uDay;uniform vec3 uA;uniform vec3 uB;varying vec2 vUv;varying vec3 vN;varying vec3 vE;
      void main(){float a=pow(abs(dot(normalize(vN),normalize(vE))),2.5)*pow(1.-vUv.y,1.7);gl_FragColor=vec4(mix(uA,uB,uTint)*mix(1.4,1.,uDay),clamp(a*uPower,0.,1.));${"\n"}${FINISH}
      }`,
  });
}

/** The sprint route: a line of light over the streets that is drawn while the visitor scrolls. */
export function routeMaterial(uniforms: Uniforms) {
  return new ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `uniform float uTime;uniform float uRoute;uniform float uReach;uniform float uDay;uniform vec3 uA;uniform vec3 uB;varying vec2 vUv;
      void main(){
        float drawn = smoothstep(uReach + .002, uReach - .002, vUv.x);
        float head = smoothstep(.05, 0., uReach - vUv.x) * drawn;
        float run = pow(fract(vUv.x * 5. - uTime * .5), 5.);
        gl_FragColor = vec4(mix(uA, uB, vUv.x) * mix(1.8 + head * 2.5, 1., uDay), (drawn * (.75 + run * .25) + (1. - drawn) * .14) * uRoute);
        ${FINISH}
      }`,
  });
}

/** A clock face that shows the time in Warsaw. */
export function clockMaterial(uniforms: Uniforms) {
  return new ShaderMaterial({
    uniforms: { ...uniforms, uHands: { value: new Vector3() } },
    vertexShader: "varying vec2 vP;void main(){vP=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `uniform float uDay;uniform float uWake;uniform vec3 uHands;uniform vec3 uA;varying vec2 vP;
      float hand(vec2 p,float turn,float size,float width){float a=turn*6.28318;vec2 d=vec2(sin(a),cos(a));float along=clamp(dot(p,d),-.08,size);float r=length(p-d*along);float w=fwidth(r)+.001;return smoothstep(width+w,width-w,r);}
      void main(){
        float r=length(vP);if(r>1.)discard;
        float a=atan(vP.x,vP.y)/6.28318*12.;
        float tick=step(.76,r)*step(r,.9)*step(abs(fract(a+.5)-.5),.09);
        float mark=max(max(tick,step(.94,r)),max(hand(vP,uHands.x,.46,.07),hand(vP,uHands.y,.72,.045)));
        vec3 face=mix(vec3(.86,.93,1.)*step(.45,uWake),vec3(.95,.95,.93),uDay);
        gl_FragColor=vec4(mix(face,mix(vec3(.02,.05,.12),vec3(.08,.1,.16),uDay),mark),1.);
        ${FINISH}
      }`,
  });
}

/** The soft halo of the beacon on the needle. */
export function haloMaterial(uniforms: Uniforms) {
  return new ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader:
      "varying vec2 vP;void main(){vP=uv*2.-1.;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*(1.+max(0.,-p.z-30.)*.012);gl_Position=projectionMatrix*p;}",
    fragmentShader: `uniform float uTime;uniform float uDay;uniform float uWake;uniform vec3 uA;varying vec2 vP;
      void main(){float r=length(vP);float beat=.72+.28*sin(uTime*1.8);float a=(smoothstep(.13,.04,r)*1.4+pow(max(0.,1.-r),3.)*.75*beat)*smoothstep(.7,1.,uWake);gl_FragColor=vec4(mix(uA,vec3(1.),smoothstep(.16,.02,r))*mix(1.8,1.,uDay),clamp(a,0.,1.)*mix(1.,.8,uDay));${"\n"}${FINISH}
      }`,
  });
}
