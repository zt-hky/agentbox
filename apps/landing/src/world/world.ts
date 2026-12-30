/** The scene and its camera. It knows nothing about the page; `stage.ts` tells it where to look. */
import {
  Box3,
  type Color,
  MeshStandardMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  Raycaster,
  Scene,
  type Texture,
  Timer,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { House, HOUSES, NEIGHBOURS } from "./house";
import { Inside } from "./inside";
import { C, label } from "./kit";
import { Sky } from "./sky";
import { Bike, furniture, type Gate, gate, LANE_BACK, LANE_FRONT, type Relight, road, skyline } from "./street";

/** A framing: what to look at, from where, and how much of it must fit. */
export interface Shot {
  readonly look: readonly [number, number, number];
  readonly from: readonly [number, number, number];
  /** World width and height that have to be in view around `look`. */
  readonly fit: readonly [number, number];
  /** Moves the subject off centre, as a share of the window: right and up are positive. */
  readonly shift: readonly [number, number];
}

const FOV = 30;
const HOLLOW = "maple";

export class World {
  readonly houses: House[] = [];
  readonly open: House;
  readonly courier: Bike;
  readonly gate: Gate;
  /** What the page asks for; the world eases towards it. */
  readonly want = { hour: 18.3, open: 0, level: 3, traffic: true };
  readonly look = new Vector3();
  readonly from = new Vector3(0, 0, 1);
  readonly fit = new Vector2(30, 12);
  readonly shift = new Vector2();
  readonly lean = new Vector2();
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(FOV, 1, 0.5, 420);
  private readonly neighbours: House[];
  private readonly sky: Sky;
  private readonly inside: Inside;
  private readonly bikes: { bike: Bike; speed: number }[] = [];
  private readonly wetRoad: Relight<[haze: Color]>;
  private readonly fittings: Relight<[open: number]>;
  private readonly city: Relight;
  private readonly timer = new Timer();
  private readonly leaning = new Vector2();
  private hour = 18.3;
  private opened = 0;
  private shadowHour = -9;
  private pixelRatio: number;
  private slow = 0;
  private seconds = 0;

  constructor(
    readonly canvas: HTMLCanvasElement,
    screen: Texture,
    private readonly calm: boolean,
  ) {
    const small = Math.min(innerWidth, innerHeight) < 600;
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.pixelRatio = Math.min(devicePixelRatio, small ? 1.6 : 1.75);

    const paint = new MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
    this.sky = new Sky(this.scene, small ? 1536 : 3072);
    this.sky.sun.target.position.set(4, 0, 0);
    this.city = skyline(this.scene);
    this.wetRoad = road(this.scene, small ? 0.6 : 0.5);
    this.fittings = furniture(this.scene, paint);
    this.gate = gate(this.scene, paint);

    let x = -14.2;
    for (const spec of HOUSES) {
      const house = new House(spec, x + spec.w / 2, paint, { hollow: spec.slug === HOLLOW });
      this.houses.push(house);
      this.scene.add(house.group);
      x += spec.w;
    }
    this.neighbours = NEIGHBOURS.map((spec) => new House(spec, spec.x, paint));
    for (const n of this.neighbours) this.scene.add(n.group);
    this.open = this.houses.find((h) => h.spec.slug === HOLLOW)!;
    this.inside = new Inside(this.open.spec.w, screen);
    this.open.group.add(this.inside.group);

    const address = label("maple-kcode.agentbox.io.vn", { w: 5.4, h: 0.86, ink: "#fff", bg: C.enamel, line: "#fff", size: 0.42 });
    address.position.set(0, this.open.height + 2.35, 0.3);
    this.open.group.add(address);

    this.courier = new Bike(paint, C.green, C.sky, true);
    this.courier.group.position.set(20, 0, LANE_BACK);
    this.scene.add(this.courier.group);
    for (const [at, speed, body, rider] of [
      [-8, 2.6, C.tile, C.lime],
      [9, -3.1, C.enamel, C.ochre],
      [-34, 2.1, C.ochre, C.mint],
      [24, -2.4, C.sky, C.coral],
    ] as const) {
      const bike = new Bike(paint, body, rider);
      bike.group.position.set(at, 0, speed > 0 ? LANE_BACK : LANE_FRONT);
      if (speed < 0) bike.group.rotation.y = Math.PI;
      this.bikes.push({ bike, speed });
      this.scene.add(bike.group);
    }
  }

  /** Uploads textures and compiles the shaders without blocking the page. */
  async ready() {
    this.resize();
    this.step(0);
    await this.renderer.compileAsync(this.scene, this.camera);
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
  }

  shoot(shot: Shot) {
    this.look.set(...shot.look);
    this.from.set(...shot.from).normalize();
    this.fit.set(...shot.fit);
    this.shift.set(...shot.shift);
  }

  private aim(dt: number) {
    const { camera } = this;
    const half = Math.tan((FOV * Math.PI) / 360);
    const far = Math.max(this.fit.y / 2 / half, this.fit.x / 2 / (half * camera.aspect));
    if (!this.calm) this.leaning.lerp(this.lean, Math.min(1, dt * 3));
    camera.position.copy(this.look).addScaledVector(this.from, far);
    camera.position.x += this.leaning.x * far * 0.035;
    camera.position.y = Math.max(0.9, camera.position.y - this.leaning.y * far * 0.018);
    camera.lookAt(this.look);
    const { clientWidth: w, clientHeight: h } = this.canvas;
    camera.setViewOffset(w, h, -this.shift.x * w, this.shift.y * h, w, h);
  }

  private step(dt: number) {
    const { want, sky } = this;
    const ease = this.calm ? 1 : Math.min(1, dt * 5);
    this.hour += (want.hour - this.hour) * ease;
    if (Math.abs(want.hour - this.hour) < 0.01) this.hour = want.hour;
    this.opened += (want.open - this.opened) * ease;
    if (Math.abs(want.open - this.opened) < 0.0015) this.opened = want.open;

    sky.set(this.hour);
    sky.tick(this.seconds);
    const { night } = sky;
    for (const h of this.houses) h.update(night, this.calm ? 1 : dt);
    for (const h of this.neighbours) h.update(night, 1);
    this.wetRoad(night, sky.low);
    this.fittings(night, this.opened);
    this.city(night);
    this.inside.update(want.level, this.calm ? 1 : dt);
    this.open.front.rotation.y = -this.opened * 1.95;
    this.courier.light(night);
    for (const { bike, speed } of this.bikes) {
      const { position } = bike.group;
      position.x += speed * dt;
      if (position.x > 30) position.x = -58;
      if (position.x < -58) position.x = 30;
      bike.group.visible = want.traffic;
      position.y = Math.abs(Math.sin(position.x * 2.3)) * 0.018;
      bike.light(night);
    }
    if (Math.abs(this.hour - this.shadowHour) > 0.12 || (this.opened !== want.open && this.opened > 0)) {
      this.shadowHour = this.hour;
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.aim(dt);
  }

  /** Draws one frame. Returns false once the machine has shown it cannot keep up. */
  frame() {
    this.timer.update();
    const spent = this.timer.getDelta();
    const dt = Math.min(spent, 0.05);
    this.seconds += this.calm ? 0 : dt;
    this.step(this.calm ? 0.05 : dt);
    this.renderer.render(this.scene, this.camera);
    // Long gaps are hidden tabs, not slow frames.
    if (spent > 0.022 && spent < 1) this.slow += 1;
    else this.slow = Math.max(0, this.slow - 1.5);
    if (this.slow < 40) return true;
    this.slow = 0;
    if (this.pixelRatio <= 0.8) return spent < 0.12;
    this.pixelRatio = Math.max(0.8, this.pixelRatio * 0.78);
    this.resize();
    return true;
  }

  /** The house under a point of the window, if any. */
  pick(clientX: number, clientY: number) {
    const box = this.canvas.getBoundingClientRect();
    const ray = new Raycaster();
    ray.setFromCamera(
      new Vector2(((clientX - box.left) / box.width) * 2 - 1, 1 - ((clientY - box.top) / box.height) * 2),
      this.camera,
    );
    const bounds = new Box3();
    const hit = new Vector3();
    let best: House | undefined;
    let near = Infinity;
    for (const house of this.houses) {
      const half = house.spec.w / 2;
      bounds.min.set(house.x - half, 0, -7);
      bounds.max.set(house.x + half, house.height + 1, 0.5);
      if (!ray.ray.intersectBox(bounds, hit)) continue;
      const away = hit.distanceToSquared(ray.ray.origin);
      if (away < near) [best, near] = [house, away];
    }
    return best;
  }

  /** Where a house's sign is, in canvas pixels. */
  signOf(house: House) {
    const p = new Vector3(house.x, 3.5, 0.5).project(this.camera);
    return { x: ((p.x + 1) / 2) * this.canvas.clientWidth, y: ((1 - p.y) / 2) * this.canvas.clientHeight };
  }

  dispose() {
    this.renderer.dispose();
  }
}
