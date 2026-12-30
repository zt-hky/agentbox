/** Builds painted low-poly models: many simple solids merged into one mesh with colours per vertex. */
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DataTexture,
  Euler,
  IcosahedronGeometry,
  LinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  RedFormat,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const C = {
  ochre: "#EDB23C",
  mint: "#7FC4AC",
  coral: "#E58570",
  lime: "#F4EBD8",
  sky: "#5F9DD0",
  green: "#1F6F5C",
  tile: "#BF4B30",
  enamel: "#0F4AA8",
  ink: "#12233F",
  concrete: "#BFC4C2",
  steel: "#9FB0B8",
  wood: "#8A5A35",
  leaf: "#3E8E5A",
  leafDark: "#2C6E48",
  bloom: "#E0457B",
  paving: "#A79A8C",
} as const;

type Turn = readonly [number, number, number];
interface Options {
  /** Euler angles in radians. */
  readonly turn?: Turn;
  /** Brightness at the foot of the solid; 1 at the top. Fakes the occlusion near the ground. */
  readonly foot?: number;
  readonly segments?: number;
}

const color = new Color();
const at = new Vector3();
const normal = new Vector3();
const UNIT = new Vector3(1, 1, 1);

/** The same sequence on every visit, so the street always looks as it was composed. */
export function dice(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export class Kit {
  private readonly parts: BufferGeometry[] = [];
  private readonly random = dice(7);

  add(source: BufferGeometry, paint: string, x: number, y: number, z: number, { turn, foot = 0.86 }: Options = {}) {
    const geometry = source.index ? source.toNonIndexed() : source;
    geometry.deleteAttribute("uv");
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox!;
    const position = geometry.getAttribute("position");
    const colors = new Float32Array(position.count * 3);
    color.set(paint).multiplyScalar(0.97 + this.random() * 0.06);
    for (let i = 0; i < position.count; i++) {
      const lift = foot + ((1 - foot) * (position.getY(i) - min.y)) / (max.y - min.y || 1);
      colors[i * 3] = color.r * lift;
      colors[i * 3 + 1] = color.g * lift;
      colors[i * 3 + 2] = color.b * lift;
    }
    geometry.setAttribute("color", new BufferAttribute(colors, 3));
    const q = turn ? new Quaternion().setFromEuler(new Euler(...turn)) : new Quaternion();
    geometry.applyMatrix4(new Matrix4().compose(new Vector3(x, y, z), q, UNIT));
    this.parts.push(geometry);
    return this;
  }

  /** A box standing on `y`, centred on `x` and `z`. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, paint: string, o: Options = {}) {
    const s = o.segments ?? 1;
    return this.add(new BoxGeometry(w, h, d, s, s, s), paint, x, y + h / 2, z, o);
  }

  tube(x: number, y: number, z: number, r: number, h: number, paint: string, o: Options & { top?: number; sides?: number } = {}) {
    return this.add(new CylinderGeometry(o.top ?? r, r, h, o.sides ?? 10), paint, x, y + h / 2, z, o);
  }

  blob(x: number, y: number, z: number, r: number, paint: string, detail = 1) {
    return this.add(new IcosahedronGeometry(r, detail), paint, x, y, z, { foot: 0.62 });
  }

  /** A roof with its ridge along the depth of the house. */
  gable(x: number, y: number, z: number, w: number, h: number, d: number, paint: string) {
    const [l, r, f, b] = [-w / 2, w / 2, d / 2, -d / 2];
    // prettier-ignore
    const v = [
      l,0,f, r,0,f, 0,h,f,   r,0,b, l,0,b, 0,h,b,
      r,0,f, r,0,b, 0,h,b,   r,0,f, 0,h,b, 0,h,f,
      l,0,b, l,0,f, 0,h,f,   l,0,b, 0,h,f, 0,h,b,
    ];
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(v), 3));
    g.computeVertexNormals();
    return this.add(g, paint, x, y, z, { foot: 0.92 });
  }

  plant(x: number, y: number, z: number, size = 1, flower = false) {
    this.tube(x, y, z, 0.13 * size, 0.24 * size, C.tile, { top: 0.17 * size, sides: 8 });
    this.blob(x, y + 0.4 * size, z, 0.25 * size, C.leaf, 0);
    this.blob(x - 0.14 * size, y + 0.55 * size, z + 0.05, 0.17 * size, C.leafDark, 0);
    this.blob(x + 0.13 * size, y + 0.58 * size, z, 0.18 * size, flower ? C.bloom : C.leaf, 0);
    return this;
  }

  build() {
    const merged = mergeGeometries(this.parts);
    for (const p of this.parts) p.dispose();
    this.parts.length = 0;
    return merged;
  }
}

/** Paints a lamp's light into the vertex colours: warm near `lamp`, dark away from it. */
export function bakeLamp(geometry: BufferGeometry, lamp: Vector3, reach: number, warm = "#FFD9A0") {
  const position = geometry.getAttribute("position");
  const normals = geometry.getAttribute("normal");
  const colors = geometry.getAttribute("color");
  const tint = new Color(warm);
  for (let i = 0; i < position.count; i++) {
    at.fromBufferAttribute(position, i);
    normal.fromBufferAttribute(normals, i);
    const away = lamp.distanceTo(at);
    const facing = Math.max(0, normal.dot(at.subVectors(lamp, at).normalize()));
    const light = 0.3 + (1.35 * (0.3 + 0.7 * facing)) / (1 + (away / reach) ** 2);
    colors.setXYZ(
      i,
      colors.getX(i) * light * tint.r,
      colors.getY(i) * light * tint.g,
      colors.getZ(i) * light * tint.b,
    );
  }
  return geometry;
}

let signFont = "sans-serif";
let textFont = "sans-serif";
/** Canvas text needs the page's fonts loaded first. */
export async function loadFonts() {
  const css = getComputedStyle(document.documentElement);
  signFont = css.getPropertyValue("--font-sign") || signFont;
  textFont = css.getPropertyValue("--font-text") || textFont;
  await Promise.allSettled([
    document.fonts.load(`750 64px ${signFont}`, "Trâm Thông"),
    document.fonts.load(`600 32px ${textFont}`),
  ]);
}

export function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export interface LabelStyle {
  readonly w: number;
  readonly h: number;
  readonly ink: string;
  readonly bg: string;
  readonly line?: string;
  readonly sign?: boolean;
  /** Text height as a share of the plate. */
  readonly size?: number;
}

export function labelTexture(text: string, { w, h, ink, bg, line, sign, size = 0.6 }: LabelStyle) {
  const px = Math.round(Math.min(192 / h, 1024 / w));
  return canvasTexture(Math.round(w * px), Math.round(h * px), (c) => {
    const [cw, ch] = [c.canvas.width, c.canvas.height];
    c.fillStyle = bg;
    c.fillRect(0, 0, cw, ch);
    if (line) {
      c.strokeStyle = line;
      c.lineWidth = ch * 0.035;
      c.strokeRect(ch * 0.07, ch * 0.07, cw - ch * 0.14, ch - ch * 0.14);
    }
    c.fillStyle = ink;
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    const shown = sign ? text.toLocaleUpperCase("vi") : text;
    let font = ch * size;
    const set = () => (c.font = `${sign ? 750 : 600} ${font}px ${sign ? signFont : textFont}`);
    set();
    const room = cw * 0.88;
    const wide = c.measureText(shown).width;
    if (wide > room) font *= room / wide;
    set();
    const box = c.measureText("H");
    c.fillText(shown, cw / 2, ch / 2 + box.actualBoundingBoxAscent / 2);
  });
}

export function label(text: string, style: LabelStyle) {
  const mesh = new Mesh(
    new PlaneGeometry(style.w, style.h),
    new MeshBasicMaterial({ map: labelTexture(text, style), toneMapped: false }),
  );
  return mesh;
}

/** Random dots for `NOISE`: reading them costs a phone far less than computing them for every pixel. */
let dots: DataTexture | undefined;
export function noiseTexture() {
  if (dots) return dots;
  const random = dice(61);
  dots = new DataTexture(Uint8Array.from({ length: 256 * 256 }, () => random() * 256), 256, 256, RedFormat);
  dots.wrapS = dots.wrapT = RepeatWrapping;
  dots.minFilter = dots.magFilter = LinearFilter;
  dots.needsUpdate = true;
  return dots;
}
/** Smooth noise from 0 to 1, for shaders that have `noiseTexture` as `dots`. */
export const NOISE = /* glsl */ `
  uniform sampler2D dots;
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); return texture2D(dots, (i + f * f * (3. - 2. * f) + .5) / 256.).r; }`;

/** A soft round light, drawn additively over what it lights. */
let glow: CanvasTexture | undefined;
export const glowTexture = () =>
  (glow ??= canvasTexture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.22, "rgba(255,255,255,.5)");
    g.addColorStop(0.5, "rgba(255,255,255,.14)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  }));
