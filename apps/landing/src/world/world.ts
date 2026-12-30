/** The scene and its camera. It knows nothing about the page; `stage.ts` tells it where to look. */
import {
  Box3,
  type Color,
  Mesh,
  MeshLambertMaterial,
  NeutralToneMapping,
  type Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Texture,
  Timer,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { House, HOUSES, NEIGHBOURS } from "./house";
import { Inside } from "./inside";
import { C, label } from "./kit";
import { hoursTo, Sky } from "./sky";
import { Bike, furniture, type Gate, gate, LANE_BACK, LANE_FRONT, type Relight, road, skyline, UNMIRRORED } from "./street";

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
/** Where the road begins, just off the kerb. */
const KERB = 2.4;
/** Frames that decide together whether the machine keeps up. */
const SAMPLE = 45;
const corner = new Vector3();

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
  private readonly wetRoad: Relight<[haze: Color, seen: boolean]>;
  private readonly fittings: Relight<[open: number]>;
  private readonly city: Relight;
  private readonly timer = new Timer();
  private readonly leaning = new Vector2();
  private hour = 18.3;
  private opened = 0;
  /** Where the sun and the door were when the shadows were last drawn. */
  private readonly shaded = { sun: Infinity, door: 0 };
  private width = 0;
  private height = 0;
  private pixelRatio: number;
  private readonly pace = { frames: 0, time: 0, before: 0, settled: false };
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

    const paint = new MeshLambertMaterial({ vertexColors: true });
    this.sky = new Sky(this.scene, small ? 1536 : 3072);
    this.sky.sun.target.position.set(4, 0, 0);
    this.city = skyline(this.scene);
    this.camera.layers.enable(UNMIRRORED);
    this.wetRoad = road(this.scene, this.camera, small ? 0.6 : 0.5);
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
    this.inside.group.traverse((part) => part.layers.set(UNMIRRORED));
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

  /** Hands everything to the graphics chip before the scene shows, or scrolling would stop at each new sight. */
  async ready(destinations: readonly string[]) {
    this.step(0);
    await this.renderer.compileAsync(this.scene, this.camera);
    const maps = new Set<Texture>(destinations.map((d) => this.gate.name(d)));
    this.gate.name(destinations[0]!);
    const parts: { part: Object3D; visible: boolean }[] = [];
    this.scene.traverse((part) => {
      parts.push({ part, visible: part.visible });
      const map: unknown = part instanceof Mesh && part.material.map;
      if (map instanceof Texture) maps.add(map);
    });
    let n = 0;
    for (const map of maps) {
      this.renderer.initTexture(map);
      if (++n % 8 === 0) await new Promise(requestAnimationFrame);
    }
    for (const { part } of parts) {
      part.visible = true;
      part.frustumCulled = false;
    }
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);
    for (const { part, visible } of parts) {
      part.visible = visible;
      part.frustumCulled = true;
    }
    // That picture has shadows of things out of place.
    this.shaded.sun = Infinity;
  }

  get wide() {
    return this.width > this.height;
  }

  /** Fits the picture to the canvas. Changing its size is slow, so it only happens when it has to. */
  resize() {
    const { clientWidth, clientHeight } = this.canvas;
    if (clientWidth === this.width && clientHeight === this.height && this.renderer.getPixelRatio() === this.pixelRatio) return;
    this.width = clientWidth;
    this.height = clientHeight;
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(clientWidth, clientHeight, false);
    this.camera.aspect = clientWidth / clientHeight;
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
    const { width: w, height: h } = this;
    camera.setViewOffset(w, h, -this.shift.x * w, this.shift.y * h, w, h);
    camera.updateMatrixWorld();
  }

  /** Whether any of the road is in the picture; up in the house it is not. */
  private roadInView() {
    const reach = this.fit.x / 2;
    return [-reach, 0, reach].some((dx) => corner.set(this.look.x + dx, 0, KERB).project(this.camera).y > -1.05);
  }

  private step(dt: number) {
    const { want, sky } = this;
    const ease = this.calm ? 1 : Math.min(1, dt * 5);
    const ahead = hoursTo(this.hour, want.hour);
    this.hour += Math.abs(ahead) < 0.01 ? ahead : ahead * ease;
    if (this.hour > 30) this.hour -= 24;
    else if (this.hour < 6) this.hour += 24;
    this.opened += (want.open - this.opened) * ease;
    if (Math.abs(want.open - this.opened) < 0.0015) this.opened = want.open;

    sky.set(this.hour);
    sky.tick(this.seconds);
    const { night } = sky;
    for (const h of this.houses) h.update(night, this.calm ? 1 : dt);
    for (const h of this.neighbours) h.update(night, 1);
    this.aim(dt);
    this.wetRoad(night, sky.low, this.roadInView());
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
    // The moon stands still, so at night only the opening house moves a shadow.
    const { shaded } = this;
    const swing = Math.abs(this.opened - shaded.door);
    if (Math.abs(sky.sun.position.x - shaded.sun) > 0.7 || swing > 0.08 || (swing > 0 && this.opened === want.open)) {
      shaded.sun = sky.sun.position.x;
      shaded.door = this.opened;
      this.renderer.shadowMap.needsUpdate = true;
    }
  }

  /**
   * Draws one frame for the time `now`. Returns false once the machine has shown it cannot keep up.
   * `timed` frames count towards that; frames the page spaces out on purpose do not.
   */
  frame(now: number, timed = true) {
    this.timer.update(now);
    const spent = this.timer.getDelta();
    const dt = Math.min(spent, 0.05);
    this.seconds += this.calm ? 0 : dt;
    this.step(this.calm ? 0.05 : dt);
    this.renderer.render(this.scene, this.camera);
    // Long gaps are hidden tabs, not slow frames.
    return !timed || spent > 1 || this.keepUp(spent);
  }

  /** Lowers the resolution when frames come late, and takes that back if they come no sooner. */
  private keepUp(spent: number) {
    const { pace } = this;
    if (pace.settled) return true;
    pace.time += spent;
    if (++pace.frames < SAMPLE) return true;
    const mean = pace.time / pace.frames;
    pace.frames = pace.time = 0;
    const { before } = pace;
    pace.before = 0;
    if (before > 0 && mean > before * 0.9) {
      // The browser hands out fewer frames, as phones do to save power: a blurry picture would not help.
      pace.settled = true;
      this.pixelRatio /= 0.78;
      this.resize();
      return mean < 0.12;
    }
    if (mean < 0.0215) return true;
    if (this.pixelRatio < 0.9) {
      pace.settled = true;
      return mean < 0.12;
    }
    pace.before = mean;
    this.pixelRatio *= 0.78;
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
    return { x: ((p.x + 1) / 2) * this.width, y: ((1 - p.y) / 2) * this.height };
  }

  dispose() {
    this.renderer.dispose();
  }
}
