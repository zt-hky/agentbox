/** The rooms of the house that opens: storage at the top, tools, the desk, and a guarded ground floor. */
import {
  BoxGeometry,
  type BufferGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  type Texture,
  Vector3,
} from "three";
import { bakeLamp, C, canvasTexture, dice, Kit, label } from "./kit";
import { DEPTH, robot, SHOP, STOREY } from "./house";

const SHAFT = 1.05;
const DEEP = 3.6;
export const LEVELS = 4;

/** Floor height of a level, 0 being the top room. */
export const levelY = (level: number) => (level === LEVELS - 1 ? 0.05 : SHOP + (LEVELS - 2 - level) * STOREY);

function codeTexture() {
  const random = dice(99);
  return canvasTexture(640, 400, (c) => {
    c.fillStyle = "#1d2433";
    c.fillRect(0, 0, 640, 400);
    c.fillStyle = "#151b27";
    c.fillRect(0, 0, 44, 400);
    c.fillStyle = "#19202d";
    c.fillRect(44, 0, 132, 400);
    c.fillStyle = "#263047";
    c.fillRect(176, 0, 464, 30);
    const inks = ["#7fd1c0", "#ffcf7a", "#8fc1ff", "#f29e8e", "#c9d4e6"];
    for (let i = 0; i < 9; i++) {
      c.fillStyle = "#5c6b85";
      c.fillRect(60 + (i % 3) * 10, 24 + i * 26, 60 + random() * 34, 8);
    }
    for (let i = 0; i < 17; i++) {
      let x = 200 + (i % 4) * 16;
      for (let k = 0; k < 2 + random() * 3; k++) {
        const w = 26 + random() * 86;
        c.fillStyle = inks[Math.floor(random() * inks.length)]!;
        c.fillRect(x, 48 + i * 20, w, 8);
        x += w + 10;
      }
    }
  });
}

export class Inside {
  readonly group = new Group();
  private readonly rooms: MeshBasicMaterial[] = [];
  private readonly lift = new Group();
  private readonly cable = new Mesh(new BoxGeometry(0.04, 1, 0.04).translate(0, 0.5, 0), new MeshBasicMaterial({ color: C.steel }));
  private readonly prints: MeshBasicMaterial[][] = [];
  private liftY = levelY(0);

  constructor(w: number, screen: Texture) {
    const room = w - 0.3 - SHAFT;
    const left = -w / 2 + 0.15;
    const mid = left + room / 2;
    const paints = ["#F3D79C", "#BFE0D2", "#F0BFB0", "#BFD6E6"];

    for (let level = 0; level < LEVELS; level++) {
      const y = levelY(level);
      const h = (level === LEVELS - 1 ? SHOP : STOREY) - 0.14;
      const kit = new Kit();
      const o = { segments: 10, foot: 1 };
      kit.box(mid, y, -DEEP, room, h, 0.06, paints[level]!, o);
      kit.box(left, y, -DEEP / 2, 0.05, h, DEEP, paints[level]!, o);
      kit.box(left + room, y, -DEEP / 2, 0.05, h, DEEP, paints[level]!, o);
      kit.box(mid, y, -DEEP / 2, room, 0.05, DEEP, level === 3 ? "#8E9BA3" : "#A87445", o);
      kit.box(mid, y + h - 0.03, -DEEP / 2, room, 0.03, DEEP, C.lime, o);
      const print: MeshBasicMaterial[] = [];
      this.prints.push(print);
      const stick = (text: string, x: number, py: number, z: number, lw: number, lh: number, ink: string, bg: string, line?: string) => {
        const mesh = label(text, { w: lw, h: lh, ink, bg, size: 0.56, ...(line ? { line } : {}) });
        mesh.position.set(x, py, z);
        print.push(mesh.material as MeshBasicMaterial);
        this.group.add(mesh);
      };
      const lamp = new Vector3(mid, y + h - 0.42, -1.3);

      if (level === 0) {
        for (const s of [0.55, 1.42]) kit.box(mid, y + s, -DEEP + 0.42, room - 0.3, 0.07, 0.72, C.wood);
        for (const s of [-1, 1]) kit.box(mid + s * (room / 2 - 0.2), y, -DEEP + 0.42, 0.09, 2.2, 0.72, C.wood);
        const crates: [string, number, number, number, string][] = [
          ["repos", -0.92, 0.62, 0.86, C.tile], ["settings", 0.02, 0.62, 0.9, C.green], ["logins", 0.95, 0.62, 0.84, C.enamel],
          ["history", -0.7, 1.49, 1.02, C.ochre], ["caches", 0.52, 1.49, 1.1, C.sky],
          ["/workspace", 0.45, 0.05, 1.5, C.ochre],
        ];
        for (const [text, cx, cy, cw, paint] of crates) {
          kit.box(mid + cx, y + cy, -DEEP + 0.5, cw, 0.46, 0.6, paint);
          stick(text, mid + cx, y + cy + 0.24, -DEEP + 0.815, cw * 0.76, 0.21, C.ink, C.lime);
        }
        robot(kit, left + 0.62, y + 0.05, -1.7, C.mint, 0.5);
      } else if (level === 1) {
        kit.box(mid, y + 0.42, -DEEP + 0.08, room - 0.3, 1.72, 0.08, "#DDBE86");
        const tools: [string, number, number, number, string, string][] = [
          ["Claude Code", -0.98, 1.86, 0.98, C.tile, "#fff"], ["Codex", -0.08, 1.86, 0.62, C.ink, "#fff"], ["Oh My Pi", 0.78, 1.86, 0.84, C.enamel, "#fff"],
          ["OpenCode", -1.05, 1.5, 0.84, C.sky, C.ink], ["Grok", -0.28, 1.5, 0.52, C.ink, "#fff"], ["Copilot", 0.4, 1.5, 0.66, C.green, "#fff"], ["Pi", 1.02, 1.5, 0.36, C.tile, "#fff"],
          ["Node", -1.18, 1.14, 0.56, C.green, "#fff"], ["Python", -0.46, 1.14, 0.7, C.ochre, C.ink], ["Rust", 0.24, 1.14, 0.52, C.tile, "#fff"], ["Go", 0.86, 1.14, 0.5, C.sky, C.ink],
          ["Java", -1.16, 0.78, 0.56, C.wood, "#fff"], ["Bun", -0.52, 0.78, 0.52, C.lime, C.ink], ["900 more", 0.3, 0.78, 0.9, C.ink, "#fff"],
        ];
        for (const [text, tx, ty, tw, bg, ink] of tools) {
          kit.box(mid + tx, y + ty - 0.13, -DEEP + 0.17, tw, 0.27, 0.07, bg, { foot: 1 });
          kit.tube(mid + tx, y + ty + 0.13, -DEEP + 0.16, 0.022, 0.05, C.ink, { sides: 6 });
          stick(text, mid + tx, y + ty, -DEEP + 0.212, tw - 0.04, 0.22, ink, bg);
        }
        kit.box(mid, y + 0.62, -1.75, room - 0.8, 0.08, 0.7, C.wood);
        for (const s of [-1, 1]) kit.box(mid + s * (room / 2 - 0.55), y, -1.75, 0.09, 0.62, 0.6, C.wood);
        kit.box(mid - 0.7, y + 0.7, -1.7, 0.6, 0.24, 0.3, C.tile).box(mid - 0.7, y + 0.94, -1.7, 0.32, 0.05, 0.06, C.ink);
        kit.box(mid + 0.42, y + 0.7, -1.66, 0.12, 0.05, 0.5, C.steel, { turn: [0, 0.7, 0] }).box(mid + 0.72, y + 0.7, -1.66, 0.2, 0.1, 0.12, C.ink);
        robot(kit, mid + 1.12, y + 0.05, -1.05, C.coral, -0.5);
      } else if (level === 2) {
        kit.box(mid, y + 0.72, -2.25, room - 0.35, 0.08, 0.95, C.wood);
        for (const s of [-1, 1]) kit.box(mid + s * (room / 2 - 0.35), y, -2.25, 0.1, 0.72, 0.8, C.wood);
        for (const [sx, map, turn] of [[-0.72, screen, 0.13], [0.74, codeTexture(), -0.13]] as const) {
          kit.box(mid + sx, y + 0.8, -2.5, 0.12, 0.2, 0.1, C.ink).box(mid + sx, y + 0.8, -2.46, 0.44, 0.03, 0.26, C.ink);
          kit.box(mid + sx, y + 0.97, -2.52, 1.36, 0.87, 0.06, C.ink, { turn: [0, turn, 0], foot: 1 });
          const view = new Mesh(new PlaneGeometry(1.29, 0.8), new MeshBasicMaterial({ map, toneMapped: false }));
          view.position.set(mid + sx, y + 1.405, -2.483);
          view.rotation.y = turn;
          print.push(view.material as MeshBasicMaterial);
          this.group.add(view);
        }
        stick("K-code", mid - 0.72, y + 2.0, -2.5, 0.6, 0.19, "#fff", C.enamel);
        stick("VS Code", mid + 0.74, y + 2.0, -2.5, 0.66, 0.19, "#fff", C.ink);
        kit.box(mid - 0.1, y + 0.8, -2, 0.76, 0.035, 0.24, C.lime).tube(mid + 1.02, y + 0.8, -2.02, 0.07, 0.15, C.tile);
        kit.plant(left + 0.36, y + 0.05, -1.1, 1.5);
        kit.box(mid - 0.1, y + 0.4, -1.3, 0.62, 0.07, 0.56, C.enamel).tube(mid - 0.1, y + 0.05, -1.3, 0.05, 0.35, C.ink);
      } else {
        // A vault door inside the shop, and the meter that counts awake hours.
        const vx = mid - 0.42;
        kit.box(vx, y + 0.05, -DEEP + 0.2, 1.95, 2.35, 0.24, "#71818C");
        kit.tube(vx, y + 1.17, -DEEP + 0.36, 0.86, 0.16, "#A9B8C0", { turn: [Math.PI / 2, 0, 0], sides: 28, foot: 0.8 });
        kit.tube(vx, y + 1.2, -DEEP + 0.48, 0.6, 0.08, "#8697A1", { turn: [Math.PI / 2, 0, 0], sides: 28, foot: 0.8 });
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          kit.blob(vx + Math.cos(a) * 0.72, y + 1.24 + Math.sin(a) * 0.72, -DEEP + 0.5, 0.06, C.ochre, 0);
          if (k % 2) kit.box(vx + Math.cos(a) * 0.18, y + 1.24 + Math.sin(a) * 0.18 - 0.03, -DEEP + 0.6, 0.42, 0.06, 0.06, C.ochre, { turn: [0, 0, a] });
        }
        kit.blob(vx, y + 1.24, -DEEP + 0.62, 0.12, C.ochre);
        kit.box(mid + 1.12, y + 1, -DEEP + 0.14, 0.72, 1, 0.2, C.lime);
        stick("uid 1000", vx, y + 2.56, -DEEP + 0.33, 1.05, 0.24, "#fff", C.enamel, "#fff");
        stick("213.4 h", mid + 1.12, y + 1.72, -DEEP + 0.25, 0.56, 0.2, "#FFE9A8", C.ink);
        kit.tube(mid + 1.12, y + 1.27, -DEEP + 0.25, 0.2, 0.03, "#fff", { turn: [Math.PI / 2, 0, 0], sides: 20, foot: 1 });
        kit.box(mid + 1.15, y + 1.26, -DEEP + 0.28, 0.025, 0.17, 0.02, C.tile, { turn: [0, 0, -0.6], foot: 1 });
        robot(kit, mid + 0.95, y + 0.05, -1.7, C.ochre, -0.35);
        kit.plant(left + 0.4, y + 0.05, -1, 1.6);
      }
      kit.tube(mid, y + h - 0.36, -1.3, 0.26, 0.2, C.tile, { top: 0.08, sides: 14 }).tube(mid, y + h - 0.18, -1.3, 0.015, 0.16, C.ink, { sides: 4 });
      this.addRoom(bakeLamp(kit.build(), lamp, 2.5));
    }

    // The lift shaft, right of every room.
    const sx = w / 2 - 0.15 - SHAFT / 2;
    const shaft = new Kit();
    const tall = levelY(0) + STOREY - 0.14;
    shaft.box(sx, 0, -1.7, SHAFT, tall, 0.06, "#3B557E", { segments: 8, foot: 1 });
    for (const s of [-1, 1]) shaft.box(sx + s * 0.4, 0, -1.6, 0.05, tall, 0.05, C.steel);
    this.addRoom(bakeLamp(shaft.build(), new Vector3(sx, tall / 2, 1.5), 9, "#ffffff"));
    // Slabs seen on edge between the floors.
    const slabs = new Kit();
    for (let level = 0; level < LEVELS - 1; level++) slabs.box(-SHAFT / 2, levelY(level) - 0.15, -DEEP / 2, w - 0.3 - SHAFT, 0.17, DEEP, C.lime);
    slabs.box(0, 0, -DEEP - 0.6, w - 0.3, tall, 0.1, C.ink).box(0, tall, -DEPTH / 2, w - 0.3, 0.12, DEPTH - 0.3, C.lime);
    this.addRoom(bakeLamp(slabs.build(), new Vector3(0, tall / 2, 5), 9, "#ffffff"));

    const car = new Kit();
    car.box(0, 0, -0.75, 0.86, 1.72, 0.05, "#FFE3A3", { segments: 5, foot: 1 });
    car.box(0, -0.06, -0.36, 0.9, 0.08, 0.84, C.tile).box(0, 1.72, -0.36, 0.9, 0.08, 0.84, C.tile);
    for (const s of [-1, 1]) car.box(s * 0.43, 0, -0.7, 0.05, 1.72, 0.08, C.tile);
    robot(car, 0, 0.05, -0.36, C.ochre);
    const carMesh = new Mesh(bakeLamp(car.build(), new Vector3(0, 1.55, -0.1), 1.8), new MeshBasicMaterial({ vertexColors: true }));
    this.cable.position.set(0, 1.8, -0.36);
    this.lift.add(carMesh, this.cable);
    this.lift.position.set(sx, this.liftY, -0.72);
    this.group.add(this.lift);
  }

  private addRoom(geometry: BufferGeometry) {
    const material = new MeshBasicMaterial({ vertexColors: true });
    this.rooms.push(material);
    this.group.add(new Mesh(geometry, material));
  }

  /** `level` is fractional while the page scrolls between floors; the visited room is lit. */
  update(level: number, dt: number) {
    for (let i = 0; i < LEVELS; i++) {
      const near = Math.max(0, 1 - Math.abs(level - i));
      const lit = 0.42 + 0.66 * near * near * (3 - 2 * near);
      this.rooms[i]!.color.setScalar(lit);
      for (const m of this.prints[i]!) m.color.setScalar(Math.min(1, lit));
    }
    const at = Math.min(LEVELS - 1, Math.max(0, level));
    const low = Math.floor(at);
    const goal = levelY(low) + (levelY(Math.min(LEVELS - 1, low + 1)) - levelY(low)) * (at - low) + 0.06;
    this.liftY += (goal - this.liftY) * Math.min(1, dt * 5);
    this.lift.position.y = this.liftY;
    this.cable.scale.y = Math.max(0.01, levelY(0) + STOREY - 0.2 - this.liftY - 1.8);
  }
}
