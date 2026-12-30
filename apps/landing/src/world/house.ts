/** One workspace: a tube house whose windows, lamp and shutter say whether it is awake. */
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Vector3,
} from "three";
import { bakeLamp, C, canvasTexture, dice, glowTexture, Kit, labelTexture } from "./kit";

export interface HouseSpec {
  readonly slug: string;
  readonly sign: string;
  readonly no: number;
  readonly w: number;
  /** Storeys above the shop. */
  readonly floors: number;
  readonly wall: string;
  readonly trim: string;
  readonly signBg: string;
  readonly signInk: string;
  readonly window: "louvre" | "cage" | "balcony" | "glass";
  readonly roof: "tank" | "gable" | "garden" | "antenna";
  readonly awake: boolean;
}

export const SHOP = 3.1;
export const STOREY = 2.6;
export const DEPTH = 7.4;

// prettier-ignore
export const HOUSES: readonly HouseSpec[] = [
  { slug: "cedar", no: 2, w: 4, floors: 3, wall: C.mint, trim: C.lime, sign: "Cedar", signBg: C.green, signInk: C.lime, window: "louvre", roof: "garden", awake: false },
  { slug: "tram", no: 4, w: 3.4, floors: 2, wall: C.lime, trim: C.concrete, sign: "Tràm", signBg: C.tile, signInk: C.lime, window: "cage", roof: "tank", awake: true },
  { slug: "maple", no: 6, w: 4.6, floors: 3, wall: C.ochre, trim: C.lime, sign: "Maple", signBg: C.enamel, signInk: C.lime, window: "louvre", roof: "gable", awake: true },
  { slug: "sen", no: 8, w: 3.3, floors: 2, wall: C.sky, trim: C.lime, sign: "Sen", signBg: C.ochre, signInk: C.ink, window: "balcony", roof: "antenna", awake: true },
  { slug: "birch", no: 10, w: 3.8, floors: 1, wall: C.coral, trim: C.lime, sign: "Birch", signBg: C.lime, signInk: C.tile, window: "louvre", roof: "tank", awake: false },
  { slug: "banyan", no: 12, w: 4.4, floors: 2, wall: C.ochre, trim: C.lime, sign: "Banyan", signBg: C.green, signInk: C.lime, window: "balcony", roof: "garden", awake: true },
  { slug: "lim", no: 14, w: 3.2, floors: 3, wall: C.concrete, trim: C.steel, sign: "Lim", signBg: C.enamel, signInk: C.lime, window: "glass", roof: "antenna", awake: true },
  { slug: "willow", no: 16, w: 4.1, floors: 2, wall: C.mint, trim: C.lime, sign: "Willow", signBg: C.tile, signInk: C.lime, window: "louvre", roof: "gable", awake: true },
  { slug: "thong", no: 18, w: 3.4, floors: 4, wall: C.lime, trim: C.concrete, sign: "Thông", signBg: C.enamel, signInk: C.lime, window: "cage", roof: "tank", awake: false },
  { slug: "aspen", no: 20, w: 4.2, floors: 3, wall: C.coral, trim: C.lime, sign: "Aspen", signBg: C.ochre, signInk: C.ink, window: "balcony", roof: "garden", awake: true },
];

/** Neighbours that only fill the street: not clickable, not counted. */
// prettier-ignore
export const NEIGHBOURS: readonly (HouseSpec & { readonly x: number })[] = [
  { slug: "oak", no: 1, x: -16.2, w: 4, floors: 2, wall: C.coral, trim: C.lime, sign: "Oak", signBg: C.enamel, signInk: C.lime, window: "balcony", roof: "tank", awake: true },
  { slug: "elm", no: 3, x: -20, w: 3.6, floors: 3, wall: C.ochre, trim: C.lime, sign: "Elm", signBg: C.green, signInk: C.lime, window: "louvre", roof: "antenna", awake: true },
  { slug: "bang", no: 5, x: -23.9, w: 4.2, floors: 2, wall: C.mint, trim: C.lime, sign: "Bàng", signBg: C.tile, signInk: C.lime, window: "cage", roof: "gable", awake: false },
  { slug: "rowan", no: 7, x: -27.7, w: 3.4, floors: 4, wall: C.concrete, trim: C.steel, sign: "Rowan", signBg: C.enamel, signInk: C.lime, window: "glass", roof: "garden", awake: true },
  { slug: "mai", no: 9, x: -31.4, w: 4, floors: 2, wall: C.sky, trim: C.lime, sign: "Mai", signBg: C.ochre, signInk: C.ink, window: "louvre", roof: "tank", awake: true },
  { slug: "cau", no: 11, x: -35.5, w: 4.2, floors: 3, wall: C.coral, trim: C.lime, sign: "Cau", signBg: C.green, signInk: C.lime, window: "balcony", roof: "garden", awake: true },
  { slug: "pine", no: 13, x: -39.4, w: 3.6, floors: 2, wall: C.lime, trim: C.concrete, sign: "Pine", signBg: C.tile, signInk: C.lime, window: "cage", roof: "gable", awake: false },
  { slug: "dao", no: 15, x: -43.3, w: 4.2, floors: 3, wall: C.ochre, trim: C.lime, sign: "Đào", signBg: C.enamel, signInk: C.lime, window: "louvre", roof: "antenna", awake: true },
  { slug: "palm", no: 22, x: 26.1, w: 3.8, floors: 2, wall: C.lime, trim: C.concrete, sign: "Palm", signBg: C.green, signInk: C.lime, window: "cage", roof: "gable", awake: true },
  { slug: "ash", no: 24, x: 30, w: 4, floors: 1, wall: C.sky, trim: C.lime, sign: "Ash", signBg: C.tile, signInk: C.lime, window: "louvre", roof: "garden", awake: true },
];

const TILES = 4;
/** Eight rooms seen through a window: curtains, lamps, shelves, a cat. */
function roomsTexture() {
  const s = 128;
  const random = dice(41);
  return canvasTexture(s * TILES, s * 2, (c) => {
    for (let i = 0; i < 8; i++) {
      c.save();
      c.translate((i % TILES) * s, Math.floor(i / TILES) * s);
      c.beginPath();
      c.rect(0, 0, s, s);
      c.clip();
      const g = c.createRadialGradient(s * (0.3 + random() * 0.4), s * 0.25, 4, s / 2, s / 2, s * 0.95);
      g.addColorStop(0, "#fff3cf");
      g.addColorStop(0.45, i % 3 === 1 ? "#ffc46a" : "#ffd58c");
      g.addColorStop(1, "#c87a34");
      c.fillStyle = g;
      c.fillRect(0, 0, s, s);
      c.fillStyle = "rgba(120,58,20,.55)";
      if (i % 2 === 0) {
        c.fillRect(0, 0, s * 0.2, s);
        c.fillRect(s * 0.82, 0, s * 0.2, s);
      }
      if (i % 4 === 1) for (let k = 0; k < 4; k++) c.fillRect(s * 0.12 + k * 22, s * 0.62 - (k % 2) * 8, 15, 60);
      if (i % 4 === 2) {
        c.beginPath();
        c.arc(s * 0.6, s * 0.82, 17, 0, 7);
        c.arc(s * 0.6, s * 0.62, 11, 0, 7);
        c.fill();
      }
      if (i === 3 || i === 7) c.fillRect(0, s * 0.7, s, s * 0.3);
      c.restore();
    }
  });
}
let rooms: CanvasTexture | undefined;

/** Window panes: quads that each show one of the rooms. */
class Panes {
  private readonly position: number[] = [];
  private readonly uv: number[] = [];
  constructor(private readonly random: () => number) {}
  add(x: number, y: number, z: number, w: number, h: number) {
    const [l, r, b, t] = [x - w / 2, x + w / 2, y, y + h];
    this.position.push(l, b, z, r, b, z, r, t, z, l, b, z, r, t, z, l, t, z);
    const i = Math.floor(this.random() * 8);
    const [u, v] = [(i % TILES) / TILES, Math.floor(i / TILES) / 2];
    const [u1, v1] = [u + 1 / TILES, v + 0.5];
    this.uv.push(u, v, u1, v, u1, v1, u, v, u1, v1, u, v1);
  }
  build() {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(this.position), 3));
    g.setAttribute("uv", new BufferAttribute(new Float32Array(this.uv), 2));
    g.computeVertexNormals();
    return g;
  }
}

/** The tenant: a box with a face, sitting at a desk. */
export function robot(kit: Kit, x: number, y: number, z: number, paint: string, facing = 0) {
  const s = Math.sin(facing);
  const c = Math.cos(facing);
  const p = (dx: number, dz: number): [number, number] => [x + dx * c + dz * s, z - dx * s + dz * c];
  const turn = [0, facing, 0] as const;
  kit.box(x, y, z, 0.42, 0.42, 0.32, paint, { turn });
  kit.box(x, y + 0.48, z, 0.62, 0.48, 0.44, paint, { turn });
  const [fx, fz] = p(0, 0.23);
  kit.box(fx, y + 0.55, fz, 0.48, 0.3, 0.02, C.ink, { turn });
  for (const e of [-0.11, 0.11]) {
    const [ex, ez] = p(e, 0.25);
    kit.box(ex, y + 0.63, ez, 0.07, 0.13, 0.02, "#FFF1C4", { turn, foot: 1 });
  }
  kit.tube(x, y + 0.96, z, 0.018, 0.16, C.ink, { sides: 5 });
  kit.blob(x, y + 1.15, z, 0.055, C.tile, 0);
}

const louvre = (kit: Kit, panes: Panes, spec: HouseSpec, y: number) => {
  const n = spec.w > 3.9 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * (spec.w * 0.46);
    kit.box(x, y + 0.5, 0.05, 0.86, 1.62, 0.12, spec.trim);
    panes.add(x, y + 0.58, 0.12, 0.66, 1.4);
    kit.box(x, y + 0.58, 0.13, 0.045, 1.4, 0.03, spec.trim).box(x, y + 1.42, 0.13, 0.66, 0.045, 0.03, spec.trim);
    for (const side of [-1, 1]) {
      const sx = x + side * 0.6;
      kit.box(sx, y + 0.54, 0.16, 0.36, 1.5, 0.05, C.green, { turn: [0, side * -0.35, 0] });
      for (let k = 0; k < 7; k++)
        kit.box(sx, y + 0.64 + k * 0.19, 0.19, 0.27, 0.05, 0.05, "#2C8A73", { turn: [0, side * -0.35, 0] });
    }
    kit.box(x, y + 0.4, 0.16, 1.06, 0.09, 0.3, spec.trim);
  }
};

const cage = (kit: Kit, panes: Panes, spec: HouseSpec, y: number, random: () => number) => {
  const w = spec.w * 0.66;
  kit.box(0, y + 0.4, 0.04, w + 0.24, 1.7, 0.1, spec.trim);
  for (const s of [-1, 1]) panes.add((s * w) / 4, y + 0.5, 0.1, w / 2 - 0.08, 1.5);
  const d = 0.62;
  for (let k = 0; k <= 9; k++) kit.box(-w / 2 + (k * w) / 9, y + 0.35, d, 0.03, 1.72, 0.03, C.steel);
  for (const h of [0.35, 0.95, 1.5, 2.05]) kit.box(0, y + h, d, w, 0.035, 0.035, C.steel);
  for (const s of [-1, 1])
    for (const h of [0.35, 0.95, 1.5, 2.05]) kit.box((s * w) / 2, y + h, d / 2, 0.035, 0.035, d, C.steel);
  kit.box(0, y + 0.3, d / 2, w, 0.05, d, C.steel);
  for (let k = 0; k < 3; k++) kit.plant(-w / 2 + 0.35 + k * (w / 2 - 0.35), y + 0.35, 0.38, 0.8 + random() * 0.3, random() > 0.5);
};

const balcony = (kit: Kit, panes: Panes, spec: HouseSpec, y: number, random: () => number) => {
  const w = spec.w * 0.86;
  kit.box(0, y + 0.02, 0.05, 1.56, 2.14, 0.1, spec.trim);
  for (const s of [-1, 1]) panes.add(s * 0.36, y + 0.1, 0.11, 0.64, 1.96);
  kit.box(0, y - 0.1, 0.45, w, 0.14, 0.9, spec.trim);
  kit.box(0, y + 0.82, 0.86, w, 0.06, 0.07, C.ink).box(0, y + 0.12, 0.86, w, 0.04, 0.05, C.ink);
  for (let k = 0; k <= 14; k++) kit.box(-w / 2 + (k * w) / 14, y + 0.1, 0.86, 0.035, 0.74, 0.035, C.ink);
  for (const s of [-1, 1]) {
    kit.box((s * w) / 2, y + 0.82, 0.45, 0.06, 0.06, 0.85, C.ink);
    kit.plant(s * (w / 2 - 0.3), y + 0.04, 0.55, 1.05 + random() * 0.4, random() > 0.35);
  }
  if (random() > 0.45)
    for (let k = 0; k < 7; k++)
      kit.blob(-w / 2 + random() * w * 0.6, y + 0.45 - random() * 0.75, 0.95 + random() * 0.1, 0.13 + random() * 0.12, k % 3 ? C.bloom : C.leaf, 0);
};

const glass = (kit: Kit, panes: Panes, spec: HouseSpec, y: number) => {
  const w = spec.w * 0.84;
  kit.box(0, y + 0.18, 0.05, w + 0.14, 2.1, 0.1, C.ink);
  for (let k = 0; k < 3; k++) panes.add((k - 1) * (w / 3), y + 0.26, 0.11, w / 3 - 0.07, 1.94);
  kit.box(0, y + 1.5, 0.12, w, 0.05, 0.03, C.ink);
};
const WINDOWS = { louvre, cage, balcony, glass };

function roof(kit: Kit, spec: HouseSpec, top: number, random: () => number) {
  const { w } = spec;
  if (spec.roof === "gable") {
    kit.gable(0, top, -DEPTH / 2 + 0.1, w + 0.5, 1.5, DEPTH + 0.7, C.tile);
    for (let k = 1; k < 9; k++)
      for (const s of [-1, 1]) {
        const slope = Math.atan2(1.5, w / 2 + 0.25);
        const run = Math.hypot(1.5, w / 2 + 0.25);
        const f = k / 9;
        kit.box((s * (w / 2 + 0.25) * f), top + 1.5 * (1 - f) + 0.02, -DEPTH / 2 + 0.1, run / 10, 0.05, DEPTH + 0.72, k % 2 ? "#A84029" : "#CC5A3C", { turn: [0, 0, -s * slope] });
      }
    kit.tube(0, top + 0.62, 0.42, 0.24, 0.06, C.lime, { turn: [Math.PI / 2, 0, 0], sides: 16 });
    return;
  }
  for (const s of [-1, 1]) kit.box((s * (w - 0.16)) / 2, top, -DEPTH / 2, 0.16, 0.62, DEPTH, spec.wall);
  kit.box(0, top, -0.08, w, 0.62, 0.16, spec.wall).box(0, top + 0.6, -0.08, w + 0.14, 0.1, 0.3, spec.trim);
  if (spec.roof === "tank") {
    for (const s of [-1, 1]) kit.box(0.2 + s * 0.6, top, -2.2, 0.07, 1, 0.8, C.steel);
    kit.tube(0.2, top + 0.52, -2.2, 0.5, 1.7, "#D5DEE2", { turn: [0, 0, Math.PI / 2], sides: 18, foot: 0.7 });
    kit.box(-w / 2 + 0.7, top, -3.8, 1.2, 1.7, 1.6, spec.trim);
  } else if (spec.roof === "garden") {
    for (let k = 0; k < 5; k++) kit.plant(-w / 2 + 0.45 + (k * (w - 0.9)) / 4, top + 0.02, -0.55 - random() * 0.5, 1.4 + random() * 0.8, random() > 0.6);
    for (const s of [-1, 1]) for (const z of [-1.7, -4]) kit.box(s * (w / 2 - 0.4), top, z, 0.09, 2, 0.09, C.wood);
    for (let k = 0; k < 7; k++) kit.box(0, top + 2, -1.6 - k * 0.42, w - 0.5, 0.07, 0.1, C.wood);
    for (let k = 0; k < 9; k++) kit.blob((random() - 0.5) * (w - 0.8), top + 2.12, -1.6 - random() * 2.4, 0.22 + random() * 0.2, k % 3 ? C.leaf : C.bloom, 0);
  } else {
    kit.box(w / 2 - 0.9, top, -3, 1.3, 2, 1.8, spec.wall).box(w / 2 - 0.9, top + 2, -3, 1.5, 0.12, 2, C.tile);
    kit.tube(-w / 2 + 0.7, top, -1.6, 0.03, 2.9, C.ink, { sides: 5 });
    for (let k = 0; k < 4; k++) kit.box(-w / 2 + 0.7, top + 1.9 + k * 0.28, -1.6, 1 - k * 0.18, 0.03, 0.03, C.ink);
  }
}

const shutterTexture = () =>
  canvasTexture(8, 128, (c) => {
    for (let y = 0; y < 128; y += 8) {
      c.fillStyle = "#a9b5ba";
      c.fillRect(0, y, 8, 8);
      c.fillStyle = "#7f8d94";
      c.fillRect(0, y + 6, 8, 2);
    }
  });
let shutterMap: CanvasTexture | undefined;

const UNLIT = new Color("#24384f");
const WARM = new Color("#ffffff");

export class House {
  readonly group = new Group();
  /** Everything that swings away when the house opens like a doll's house. */
  readonly front = new Group();
  readonly height: number;
  /** 0 asleep, 1 awake; eased towards `awake`. */
  light: number;
  awake: boolean;
  private readonly panes: MeshStandardMaterial;
  private readonly shop: MeshBasicMaterial;
  private readonly signs: MeshBasicMaterial;
  private readonly shutter: Mesh;
  private readonly halos: MeshBasicMaterial;

  constructor(
    readonly spec: HouseSpec,
    readonly x: number,
    paint: MeshStandardMaterial,
    { hollow = false } = {},
  ) {
    const { w, floors, wall, trim } = spec;
    const random = dice(spec.no * 131 + 17);
    const top = SHOP + floors * STOREY;
    this.height = top;
    this.awake = spec.awake;
    this.light = spec.awake ? 1 : 0;
    this.group.position.x = x;

    const body = new Kit();
    const face = new Kit();
    const panes = new Panes(random);

    if (hollow) {
      for (const s of [-1, 1]) body.box((s * (w - 0.14)) / 2, 0, -DEPTH / 2 - 0.1, 0.14, top, DEPTH - 0.2, wall);
      body.box(0, 0, -DEPTH + 0.07, w, top, 0.14, wall);
      face.box(0, SHOP, -0.08, w, top - SHOP, 0.16, wall, { foot: 0.94 });
    } else {
      body.box(0, SHOP, -DEPTH / 2, w, top - SHOP, DEPTH, wall, { foot: 0.92 });
      body.box(0, 0, -DEPTH / 2 - 1.2, w, SHOP, DEPTH - 2.4, wall);
    }
    // Shop front: two piers and a lintel around the opening.
    for (const s of [-1, 1]) (hollow ? face : body).box((s * (w - 0.34)) / 2, 0, hollow ? -0.1 : -1.2, 0.34, SHOP, hollow ? 0.2 : 2.4, wall);
    (hollow ? face : body).box(0, 2.42, hollow ? -0.1 : -1.2, w, SHOP - 2.42, hollow ? 0.2 : 2.4, wall);

    for (let f = 0; f <= floors; f++) face.box(0, SHOP + f * STOREY - 0.12, 0.04, w + 0.16, 0.16, 0.34, trim);
    for (let f = 0; f < floors; f++) {
      const y = SHOP + f * STOREY;
      WINDOWS[spec.window](face, panes, spec, y, random);
      if (random() > 0.5 && spec.window !== "balcony") {
        const ax = (w / 2 - 0.42) * (random() > 0.5 ? 1 : -1);
        face.box(ax, y + 0.12, 0.3, 0.62, 0.42, 0.34, "#E9ECEA");
        face.tube(ax, y + 0.33, 0.48, 0.14, 0.02, C.steel, { turn: [Math.PI / 2, 0, 0], sides: 12 });
      }
    }
    if (hollow) for (let f = 0; f < floors; f++) face.box(0, SHOP + f * STOREY, -0.17, w - 0.3, STOREY, 0.02, C.lime);

    // Awning in stripes, with a scalloped edge.
    const stripes = Math.round(w / 0.42);
    const sw = (w - 0.1) / stripes;
    for (let k = 0; k < stripes; k++) {
      const sx = -w / 2 + 0.05 + sw * (k + 0.5);
      const cloth = k % 2 ? C.lime : spec.signBg === C.lime ? C.tile : spec.signBg;
      face.box(sx, 2.12, 0.66, sw, 0.05, 1.3, cloth, { turn: [0.36, 0, 0], foot: 1 });
      face.tube(sx, 1.7, 1.27, sw / 2, 0.04, cloth, { turn: [Math.PI / 2, 0, 0], sides: 12, foot: 1 });
    }
    face.box(0, 2.42, 0.17, w - 0.24, 0.64, 0.3, C.ink);
    roof(body, spec, top, random);
    if (hollow) for (const s of [-1, 1]) body.tube(s * 1.9, top + 0.1, 0.22, 0.05, 2, C.ink, { sides: 6 });
    // Rain pipe and a few stains of age down the side.
    body.tube(w / 2 + 0.05, 0, -1.6, 0.05, top, C.steel, { sides: 6 });
    if (!hollow)
      for (let k = 0; k < 3; k++)
        body.box(w / 2 + 0.005, SHOP + random() * (top - SHOP - 1.2), -2.4 - random() * 3.6, 0.02, 0.9, 0.7, C.ink, { foot: 1 });

    const bodyMesh = new Mesh(body.build(), paint);
    const faceMesh = new Mesh(face.build(), paint);
    for (const m of [bodyMesh, faceMesh]) m.castShadow = m.receiveShadow = true;

    rooms ??= roomsTexture();
    this.panes = new MeshStandardMaterial({ map: rooms, emissiveMap: rooms, emissive: 0xffffff, roughness: 0.25 });
    const paneMesh = new Mesh(panes.build(), this.panes);

    const signMap = labelTexture(spec.sign, { w: w - 0.34, h: 0.56, ink: spec.signInk, bg: spec.signBg, sign: true, size: 0.72 });
    this.signs = new MeshBasicMaterial({ map: signMap });
    const sign = new Mesh(new PlaneGeometry(w - 0.34, 0.56), this.signs);
    sign.position.set(0, 2.74, 0.335);

    const room = new Kit();
    const deep = 2.3;
    const o = { segments: 6, foot: 1 };
    room.box(0, 0, -deep, w - 0.68, 2.42, 0.05, "#F7DDA8", o);
    for (const s of [-1, 1]) room.box((s * (w - 0.7)) / 2, 0, -deep / 2, 0.04, 2.42, deep, "#EBC98C", o);
    room.box(0, 0, -deep / 2, w - 0.68, 0.04, deep, "#B98A5C", o).box(0, 2.4, -deep / 2, w - 0.68, 0.03, deep, "#E9CFA0", o);
    for (let k = 0; k < 3; k++) room.box(-w / 2 + 0.75, 0.9 + k * 0.5, -deep + 0.2, 0.7, 0.05, 0.3, C.wood).box(-w / 2 + 0.62 + k * 0.1, 0.95 + k * 0.5, -deep + 0.2, 0.22, 0.26, 0.2, [C.tile, C.green, C.enamel][k]!);
    room.box(0.35, 0.72, -1.05, 1.5, 0.07, 0.62, C.wood);
    for (const s of [-1, 1]) room.box(0.35 + s * 0.66, 0, -1.05, 0.07, 0.72, 0.5, C.wood);
    room.box(0.62, 0.79, -1.08, 0.08, 0.16, 0.08, C.ink).box(0.62, 0.92, -1.08, 0.74, 0.5, 0.05, C.ink);
    robot(room, -0.12, 0.42, -1.5, [C.sky, C.mint, C.ochre, C.coral][spec.no % 4]!, 0.5);
    room.tube(0, 2.05, -1.1, 0.24, 0.16, C.tile, { top: 0.07, sides: 12 });
    const roomGeometry = bakeLamp(room.build(), new Vector3(0, 1.95, -1), 2.3);
    this.shop = new MeshBasicMaterial({ vertexColors: true });
    const roomMesh = new Mesh(roomGeometry, this.shop);

    shutterMap ??= shutterTexture();
    const cover = new PlaneGeometry(w - 0.68, 2.42);
    cover.translate(0, -1.21, 0);
    this.shutter = new Mesh(cover, new MeshStandardMaterial({ map: shutterMap, roughness: 0.6 }));
    this.shutter.position.set(0, 2.42, -0.16);

    // Light that falls out of the open shop, on the pavement and in the air before it.
    this.halos = new MeshBasicMaterial({ map: glowTexture(), color: "#ffa64d", transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false });
    const spill = new Mesh(new PlaneGeometry(w * 1.5, 5.4), this.halos);
    spill.rotation.x = -Math.PI / 2;
    spill.position.set(0, 0.17, 1.5);
    const air = new Mesh(new PlaneGeometry(w * 1.5, 4.6), this.halos);
    air.position.set(0, 1.5, 0.4);

    const hinge = this.front;
    hinge.position.set(-w / 2, 0, 0);
    const hung = new Group();
    hung.position.x = w / 2;
    hung.add(faceMesh, paneMesh, sign, this.shutter, air);
    hinge.add(hung);
    this.group.add(bodyMesh, hinge, spill);
    if (!hollow) this.group.add(roomMesh);
  }

  /** `night` 0..1. Returns true while the house is still changing. */
  update(night: number, dt: number) {
    const goal = this.awake ? 1 : 0;
    const moving = Math.abs(goal - this.light) > 0.002;
    this.light = moving ? this.light + (goal - this.light) * Math.min(1, dt * 4.5) : goal;
    const l = this.light;
    this.panes.color.copy(UNLIT).lerp(WARM, l * 0.35);
    this.panes.emissiveIntensity = l * (0.28 + night * 0.95);
    this.shop.color.setScalar(0.12 + l * (0.72 + night * 0.35));
    this.signs.color.setScalar((0.95 - night * 0.62) * (1 - l) + l * (0.95 + night * 0.1));
    this.shutter.scale.y = 1 - l * 0.94;
    this.halos.opacity = l * night * 0.6;
    return moving;
  }
}
