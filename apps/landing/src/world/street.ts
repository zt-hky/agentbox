/** Everything on the street that is not a house: road, wires, lamps, trees, traffic, the gate, the city behind. */
import {
  AdditiveBlending,
  type Camera,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  Points,
  PointsMaterial,
  type Scene,
  type ShaderMaterial,
  ShadowMaterial,
  type Texture,
  TubeGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { C, canvasTexture, dice, glowTexture, Kit, labelTexture, NOISE, noiseTexture } from "./kit";
import { robot } from "./house";

export const LANE_BACK = 4.6;
export const LANE_FRONT = 6.6;
export const GATE_X = 33;
const POLES = [-46, -30, -14.2, 1.1, 12.5, 24.2, 37.4];

/** Things on this layer are left out of the wet road's mirror, where nobody would miss them. */
export const UNMIRRORED = 1;
/** Redraws part of the street for an hour: `night` runs from 0 to 1. */
export type Relight<Rest extends unknown[] = []> = (night: number, ...rest: Rest) => void;
export interface Gate {
  readonly boom: Group;
  /** The red lamp of a refusal. */
  readonly halo: MeshBasicMaterial;
  /** Writes the destination on the road sign, and returns the sign's texture. */
  name(text: string): Texture;
}

const additive = (color: string, opacity: number) =>
  new MeshBasicMaterial({ map: glowTexture(), color, transparent: true, opacity, depthWrite: false, blending: AdditiveBlending, fog: false });

/** Asphalt after rain: puddles mirror the houses, the rest only shimmers. `seen` spares the mirror its work. */
export function road(scene: Scene, camera: Camera, mirror: number): Relight<[haze: Color, seen: boolean]> {
  // Reaches towards the camera far enough for a tall window, which stands well back.
  const plane = new PlaneGeometry(190, 90);
  const uniforms = {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    base: { value: new Color() },
    haze: { value: new Color() },
    wet: { value: 1 },
    dots: { value: null },
  };
  const vertexShader = /* glsl */ `
    uniform mat4 textureMatrix; varying vec4 m; varying vec3 w; varying float depth;
    void main(){ m = textureMatrix * vec4(position, 1.); vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz;
      vec4 e = viewMatrix * p; depth = -e.z; gl_Position = projectionMatrix * e; }`;
  const fragmentShader = /* glsl */ `
    uniform sampler2D tDiffuse; uniform vec3 base, haze; uniform float wet; varying vec4 m; varying vec3 w; varying float depth;
    ${NOISE}
    void main(){
      float grain = noise(w.xz * 26.) * .5 + noise(w.xz * 9.) * .5;
      float puddle = smoothstep(.46, .62, noise(w.xz * vec2(.32, .75)) * .65 + noise(w.xz * vec2(1.1, 2.) + 9.) * .35);
      vec2 uv = m.xy / m.w;
      vec2 wobble = (vec2(noise(w.xz * 5.), noise(w.xz * 5. + 31.)) - .5) * mix(.03, .004, puddle);
      vec3 r = vec3(0.);
      float blur = mix(.02, .003, puddle);
      for (int i = -2; i <= 2; i++) r += texture2D(tDiffuse, uv + wobble + vec2(0., float(i) * blur)).rgb * .2;
      vec3 c = base * (.82 + grain * .3);
      float line = step(abs(w.z - 5.6), .05) * step(fract(w.x * .16), .5) * step(w.x, 26.);
      c = mix(c, vec3(.9, .86, .74) * (base * 2.2 + .1), line * .7);
      c = mix(c, r, mix(.12, .56, puddle) * wet);
      c = mix(c, haze, smoothstep(34., 120., depth));
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`;
  const surface = new Reflector(plane, { textureWidth: innerWidth * mirror, textureHeight: innerHeight * mirror, multisample: 0, shader: { uniforms, vertexShader, fragmentShader } });

  surface.rotation.x = -Math.PI / 2;
  surface.position.set(-10, 0, 47.2);
  const shadow = new Mesh(plane, new ShadowMaterial({ opacity: 0.26 }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(-10, 0.012, 47.2);
  shadow.receiveShadow = true;
  scene.add(surface, shadow);
  const live = (surface.material as ShaderMaterial).uniforms;
  live.dots!.value = noiseTexture();
  surface.getReflectionCamera(camera).layers.disable(UNMIRRORED);
  const day = new Color("#7C848C");
  const dark = new Color("#141C2E");
  return (night: number, haze: Color, seen: boolean) => {
    surface.visible = shadow.visible = seen;
    live.base!.value.copy(day).lerp(dark, Math.sqrt(night));
    live.haze!.value.copy(haze);
    live.wet!.value = 0.42 + night * 0.58;
  };
}

export function furniture(scene: Scene, paint: MeshLambertMaterial): Relight<[open: number]> {
  const random = dice(23);
  const kit = new Kit();
  // Pavement with a kerb, laid in slabs.
  kit.box(-22, 0, 1.15, 104, 0.14, 2.3, C.paving, { foot: 1 }).box(-22, 0, 2.34, 104, 0.16, 0.16, C.concrete);
  for (let x = -72; x < 29; x += 1.7) kit.box(x, 0.141, 1.15, 0.03, 0.004, 2.3, "#7F7468", { foot: 1 });
  kit.box(45, 0, 1.15, 26, 0.14, 2.3, C.paving);

  const lamps: Vector3[] = [];
  for (const x of POLES) {
    kit.tube(x, 0, 2, 0.16, 9.4, "#8D8A82", { top: 0.11, sides: 9 });
    for (const [y, w] of [[8.8, 1.7], [8.25, 1.3]] as const) kit.box(x, y, 2, 0.12, 0.12, w, C.ink);
    kit.tube(x + 0.34, 6.6, 2, 0.24, 0.7, C.steel, { sides: 12 });
    kit.box(x, 5.7, 2.3, 0.4, 0.6, 0.24, "#7D8A90");
    kit.box(x, 7.1, 3.05, 0.07, 0.07, 2.2, C.ink).box(x, 7.02, 4.1, 0.26, 0.12, 0.62, C.ink);
    lamps.push(new Vector3(x, 6.98, 4.1));
  }
  for (const x of [-19.4, -11.6, 5.3, 16.4, 27.4]) {
    const s = 0.85 + random() * 0.35;
    kit.tube(x, 0.1, 1.55, 0.13 * s, 2.7 * s, "#6E5139", { top: 0.08 * s, sides: 7, turn: [0, 0, (random() - 0.5) * 0.12] });
    for (let k = 0; k < 9; k++)
      kit.blob(x + (random() - 0.5) * 1.5 * s, (2.8 + random() * 1.2) * s, 1.55 + (random() - 0.5) * 1.1 * s, (0.42 + random() * 0.34) * s, k % 3 ? C.leaf : C.leafDark, 1);
    kit.box(x, 0.13, 1.55, 0.95, 0.06, 0.95, C.wood);
  }
  // Life on the pavement: stools and a tea table.
  for (const x of [-9.4, 9.4]) {
    kit.box(x, 0.14, 1.5, 0.55, 0.36, 0.42, C.enamel);
    for (const [dx, dz, p] of [[-0.62, 0.1, C.tile], [0.6, -0.15, C.tile], [0.1, 0.55, C.enamel]] as const) kit.tube(x + dx, 0.14, 1.5 + dz, 0.17, 0.26, p, { top: 0.13, sides: 8 });
    kit.tube(x + 0.08, 0.5, 1.5, 0.07, 0.14, C.lime, { sides: 8 });
  }
  const mesh = new Mesh(kit.build(), paint);
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);

  const cables: BufferGeometry[] = [];
  for (let i = 0; i < POLES.length - 1; i++) {
    const [from, to] = [POLES[i]!, POLES[i + 1]!];
    for (let k = 0; k < 7; k++) {
      const z = 2 + (k - 3) * 0.26;
      const y = k % 2 ? 8.9 : 8.35;
      const sag = 0.7 + random() * 0.9;
      const curve = new CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map((f) => new Vector3(from + (to - from) * f, y - 4 * sag * f * (1 - f), z)));
      cables.push(new TubeGeometry(curve, 18, 0.022, 4));
    }
  }
  const wires = new Mesh(mergeGeometries(cables), new MeshBasicMaterial({ color: "#141d30", transparent: true }));
  wires.layers.set(UNMIRRORED);
  scene.add(wires);

  // Paper lanterns strung from the houses to the poles.
  const spots: number[] = [];
  const tints: number[] = [];
  const paper = new Kit();
  const strings: BufferGeometry[] = [];
  const hues = ["#FF7A4D", "#FFC24D", "#FF5D73", "#FFD98A", "#7FD6B0"];
  for (const [x0, x1, y0, y1] of [[-14.2, -9.2, 6.4, 7.3], [1.1, 7.2, 6.5, 6.2], [12.5, 18.4, 6.6, 7.4]] as const) {
    const curve = new CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map((f) => new Vector3(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f - 3.4 * f * (1 - f), 2 - f * 1.4)));
    strings.push(new TubeGeometry(curve, 20, 0.014, 4));
    for (let k = 1; k < 9; k++) {
      const p = curve.getPoint(k / 9);
      const hue = hues[k % hues.length]!;
      paper.blob(p.x, p.y - 0.25, p.z, 0.2, hue, 1).tube(p.x, p.y - 0.07, p.z, 0.07, 0.05, C.ink, { sides: 8 });
      spots.push(p.x, p.y - 0.25, p.z);
      const c = new Color(hue);
      tints.push(c.r, c.g, c.b);
    }
  }
  scene.add(new Mesh(mergeGeometries(strings), new MeshBasicMaterial({ color: "#141d30" })));
  const lanternPaint = new MeshBasicMaterial({ vertexColors: true });
  scene.add(new Mesh(paper.build(), lanternPaint));
  const cloud = new BufferGeometry();
  cloud.setAttribute("position", new BufferAttribute(new Float32Array(spots), 3));
  cloud.setAttribute("color", new BufferAttribute(new Float32Array(tints), 3));
  const lanternGlow = new PointsMaterial({ map: glowTexture(), size: 6.4, vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false });
  scene.add(new Points(cloud, lanternGlow));

  const bulbs = new BufferGeometry().setFromPoints(lamps);
  const bulbGlow = new PointsMaterial({ map: glowTexture(), color: "#ffe2ae", size: 12, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false });
  scene.add(new Points(bulbs, bulbGlow));
  const pool = additive("#ffcf8a", 0.3);
  for (const l of lamps) {
    const p = new Mesh(new PlaneGeometry(9, 7), pool);
    p.rotation.x = -Math.PI / 2;
    p.position.set(l.x, 0.03, l.z + 0.4);
    p.layers.set(UNMIRRORED);
    scene.add(p);
  }
  /** The wires step aside while a house stands open behind them. */
  return (night: number, open: number) => {
    wires.visible = open < 0.98;
    (wires.material as MeshBasicMaterial).opacity = 1 - open;
    lanternPaint.color.setScalar(0.8 + night * 0.45);
    lanternGlow.opacity = night * 0.62;
    bulbGlow.opacity = night * 0.8;
    pool.opacity = night * 0.3;
  };
}

/** Blocks of flats in the haze, one mesh whose windows come on at dusk. */
export function skyline(scene: Scene): Relight {
  const random = dice(5);
  const map = canvasTexture(256, 512, (c) => {
    c.fillStyle = "#000";
    c.fillRect(0, 0, 256, 512);
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 16; x++) {
        if (random() > 0.36) continue;
        c.fillStyle = ["#ffc873", "#ffe0a3", "#ffb35c", "#bcd8ff"][Math.floor(random() * 4)]!;
        c.globalAlpha = 0.35 + random() * 0.65;
        c.fillRect(x * 16 + 4, y * 16 + 4, 8, 9);
      }
  });
  const blocks: BufferGeometry[] = [];
  const paints = ["#8FA6B2", "#A9A79E", "#B79F8E", "#7F98A8", "#C0AD96"].map((p) => new Color(p));
  for (let i = 0; i < 74; i++) {
    const row = i % 3;
    const [w, h, d] = [4 + random() * 5, 7 + row * 4.5 + random() * (7 + row * 6), 5];
    const g = new BoxGeometry(w, h, d);
    const uv = g.getAttribute("uv");
    const [u, v] = [Math.floor(random() * 10) / 16, Math.floor(random() * 10) / 32];
    for (let k = 0; k < uv.count; k++) {
      const roof = k >= 8 && k < 16;
      uv.setXY(k, roof ? 0 : u + uv.getX(k) * Math.round(w / 0.9) / 16, roof ? 0 : v + (uv.getY(k) * Math.round(h / 1.25)) / 32);
    }
    const p = paints[i % paints.length]!;
    g.setAttribute("color", new BufferAttribute(new Float32Array(Array.from({ length: 24 }, () => [p.r, p.g, p.b]).flat()), 3));
    g.translate(-86 + (i / 74) * 176 + random() * 3, h / 2, -15 - row * 13 - random() * 7);
    blocks.push(g);
  }
  const paint = new MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveMap: map });
  scene.add(new Mesh(mergeGeometries(blocks), paint));
  return (night) => {
    paint.emissiveIntensity = night * 0.75;
  };
}

export class Bike {
  readonly group = new Group();
  private readonly beam = additive("#ffe6b0", 0);
  constructor(paintwork: MeshLambertMaterial, body: string, rider: string, parcel = false) {
    const kit = new Kit();
    for (const x of [-0.62, 0.62]) {
      kit.tube(x, 0.16, 0, 0.3, 0.12, "#20293A", { turn: [Math.PI / 2, 0, 0], sides: 18 });
      kit.tube(x, 0.16, 0, 0.15, 0.14, C.steel, { turn: [Math.PI / 2, 0, 0], sides: 12 });
    }
    kit.box(-0.36, 0.42, 0, 0.8, 0.3, 0.3, body).box(0.12, 0.32, 0, 0.5, 0.1, 0.32, body);
    kit.box(0.46, 0.4, 0, 0.12, 0.74, 0.34, body, { turn: [0, 0, 0.28] }).box(-0.34, 0.72, 0, 0.74, 0.1, 0.28, C.ink);
    kit.box(0.4, 1.12, 0, 0.06, 0.05, 0.66, C.ink).box(0.5, 0.98, 0, 0.14, 0.16, 0.22, "#FFF1C4");
    robot(kit, -0.2, 0.8, 0, rider, Math.PI / 2 - 0.25);
    if (parcel) kit.box(-0.72, 0.82, 0, 0.5, 0.48, 0.5, "#B98250").box(-0.72, 0.82, 0, 0.51, 0.49, 0.09, C.lime);
    const mesh = new Mesh(kit.build(), paintwork);
    mesh.castShadow = true;
    const cone = new Mesh(new PlaneGeometry(5, 2), this.beam);
    cone.rotation.x = -Math.PI / 2;
    cone.position.set(2.6, 0.05, 0);
    const lamp = new Mesh(new PlaneGeometry(1.5, 1.5), this.beam);
    lamp.position.set(0.62, 1.06, 0);
    this.group.add(mesh, cone, lamp);
  }
  light(night: number) {
    this.beam.opacity = night * 0.55;
  }
}

/** The checkpoint at the end of the street, and the sign that names where the courier wants to go. */
export function gate(scene: Scene, paint: MeshLambertMaterial): Gate {
  const kit = new Kit();
  const x = GATE_X;
  kit.box(x, 0, 2.1, 1.9, 0.18, 1.9, C.concrete);
  for (const [dx, dz] of [[-0.75, -0.75], [0.75, -0.75], [-0.75, 0.75], [0.75, 0.75]] as const) kit.box(x + dx, 0.18, 2.1 + dz, 0.14, 2.5, 0.14, C.enamel);
  kit.box(x, 0.18, 2.1, 1.6, 0.95, 1.6, C.enamel).box(x, 2.66, 2.1, 2.3, 0.16, 2.3, C.tile).box(x, 2.82, 2.1, 1.5, 0.16, 1.5, C.tile);
  kit.box(x, 0.62, 2.92, 1.62, 0.1, 0.03, C.lime);
  robot(kit, x, 1.05, 2.1, C.lime);
  // A wall that leaves only the road open.
  kit.box(x, 0, -3.6, 0.5, 3.1, 9.4, "#C9A887").box(x, 3.1, -3.6, 0.72, 0.18, 9.5, C.tile);
  for (let k = 0; k < 6; k++) kit.box(x - 0.27, 0.5, -7.6 + k * 1.6, 0.05, 2, 0.9, "#B89372", { foot: 1 });
  kit.box(x, 0, 9.4, 1, 1.1, 1, "#C9A887").box(x, 1.1, 9.4, 1.2, 0.14, 1.2, C.concrete);
  kit.tube(x, 0, 3.35, 0.13, 1.18, C.ink, { sides: 10 });
  // Sign over the road beyond.
  const s = x + 8;
  for (const z of [2.2, 9.2]) kit.tube(s, 0, z, 0.1, 5, C.steel, { sides: 8 });
  kit.box(s, 4.9, 5.7, 0.12, 0.12, 7.2, C.steel);
  const mesh = new Mesh(kit.build(), paint);
  mesh.castShadow = mesh.receiveShadow = true;

  const boom = new Group();
  const arm = new Kit();
  for (let k = 0; k < 9; k++) arm.box(0, -0.08, 0.32 + k * 0.62, 0.13, 0.16, 0.62, k % 2 ? C.tile : "#FFFFFF", { foot: 1 });
  arm.box(0, -0.16, -0.35, 0.3, 0.32, 0.6, C.ink);
  const armMesh = new Mesh(arm.build(), paint);
  armMesh.castShadow = true;
  boom.add(armMesh);
  boom.position.set(x, 1.12, 3.35);

  const style = { w: 6.4, h: 1.5, ink: "#fff", bg: C.enamel, line: "#fff", size: 0.4 };
  const written = new Map<string, Texture>();
  const board = new MeshBasicMaterial();
  const sign = new Mesh(new PlaneGeometry(style.w, style.h), board);
  sign.position.set(s - 0.1, 4.1, 5.7);
  sign.rotation.y = -Math.PI / 2 + 0.42;
  const lamp = additive("#ff5a3c", 0);
  const halo = new Mesh(new PlaneGeometry(3.4, 3.4), lamp);
  halo.position.set(x - 0.5, 3.2, 2.7);
  scene.add(mesh, boom, sign, halo);
  return {
    boom,
    halo: lamp,
    name(text) {
      const map = written.get(text) ?? labelTexture(text, style);
      written.set(text, map);
      return (board.map = map);
    },
  };
}
