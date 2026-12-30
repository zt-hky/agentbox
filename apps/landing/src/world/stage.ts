/** Ties the page to the world: scrolling moves the camera, controls change the hour, the houses and the gate. */
import { gsap } from "gsap";
import { TextureLoader, SRGBColorSpace } from "three";
import { loadFonts } from "./kit";
import type { House } from "./house";
import { levelY } from "./inside";
import { hoursTo } from "./sky";
import { GATE_X } from "./street";
import { type Shot, World } from "./world";

interface Scene {
  readonly wide: Shot;
  readonly tall: Shot;
  readonly hour: number;
  readonly open?: number;
  /** Room the lift is in; 3 is the ground floor. */
  readonly level?: number;
}
const MAPLE = -4.5;
const room = (level: number): Scene => ({
  wide: { look: [MAPLE, levelY(level) + 1.25, -1.2], from: [0.12, 0.05, 1], fit: [10.6, 4.3], shift: [0.21, 0] },
  tall: { look: [MAPLE, levelY(level) + 1.25, -1.2], from: [0.06, 0.05, 1], fit: [4.9, 6.4], shift: [0, 0.2] },
  hour: 20,
  open: 1,
  level,
});
const SCENES: Record<string, Scene> = {
  hero: {
    wide: { look: [1.5, 5.6, 0], from: [0.72, 0.03, 0.8], fit: [27, 14.8], shift: [0.17, -0.07] },
    tall: { look: [5.2, 5.2, 0], from: [0.55, 0.03, 0.9], fit: [9, 25], shift: [0, -0.27] },
    hour: 18.45,
  },
  door: {
    wide: { look: [MAPLE, 6.6, 0], from: [0.3, 0.03, 1], fit: [21, 15.5], shift: [0.2, 0] },
    tall: { look: [MAPLE, 6.8, 0], from: [0.2, 0.03, 1], fit: [7.6, 25], shift: [0, 0.1] },
    hour: 19.2,
    level: 0,
  },
  roof: {
    wide: { look: [MAPLE, 11.7, 0], from: [0.2, -0.12, 1], fit: [13, 7.4], shift: [0.2, 0] },
    tall: { look: [MAPLE, 11.6, 0], from: [0.1, -0.1, 1], fit: [6, 9.5], shift: [0, 0.18] },
    hour: 19.6,
    open: 0.35,
    level: 0,
  },
  room0: room(0),
  room1: room(1),
  room2: room(2),
  room3: room(3),
  nights: {
    wide: { look: [4.9, 7.4, 0], from: [0.1, 0.05, 1], fit: [42, 25.5], shift: [0, 0] },
    tall: { look: [4.4, 6, 0], from: [0.2, 0.1, 1], fit: [15, 27], shift: [0, 0.12] },
    hour: 22.5,
  },
  walls: {
    wide: { look: [GATE_X + 1.6, 1.8, 4.2], from: [-0.6, 0.27, 0.9], fit: [23, 13.4], shift: [0.11, -0.02] },
    tall: { look: [GATE_X + 5.2, 2.4, 4.4], from: [-0.5, 0.24, 0.9], fit: [13, 22], shift: [0, -0.02] },
    hour: 21,
  },
};

/** An example day: the hours each house is awake. */
const DAY: Record<string, readonly (readonly [number, number])[]> = {
  cedar: [[7, 9.5], [20, 21.5]],
  tram: [[8, 12], [13.5, 18]],
  maple: [[8.5, 11.75], [13, 21]],
  sen: [[14, 24]],
  birch: [[9, 10.5]],
  banyan: [[7.5, 12.25], [14, 20.25]],
  lim: [[10, 13], [19, 23.5]],
  willow: [[8, 11], [15, 21.75]],
  thong: [[6, 7.5], [18, 20]],
  aspen: [[9.5, 12], [13, 19.5]],
};

/** The part of the day that passes by itself: from the first light until most houses sleep. */
const MORNING = 6;
const EVENING = 22.5;

const smooth = (f: number) => f * f * (3 - 2 * f);
const blend = (a: readonly number[], b: readonly number[], f: number) => a.map((v, i) => v + (b[i]! - v) * f);

export async function start(root: HTMLElement, canvas: HTMLCanvasElement) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [screen] = await Promise.all([new TextureLoader().loadAsync(canvas.dataset.screen!), loadFonts()]);
  screen.colorSpace = SRGBColorSpace;
  const world = new World(canvas, screen, calm);
  /** Phones rest between the reader's moves, to stay cool. */
  const thrifty = matchMedia("(hover: none)").matches;
  const stops = [...root.querySelectorAll<HTMLElement>("[data-scene]")].map((el) => ({ el, scene: SCENES[el.dataset.scene!]! }));
  const chosen = new Map(world.houses.map((h) => [h, h.awake]));
  const plate = document.getElementById("plate")!;
  const hour = document.getElementById("hour") as HTMLInputElement;
  let spans: { from: number; to: number }[] = [];
  const tour = root.querySelector<HTMLElement>(".inside")!;
  /** Where the tour of the house ends and the next heading comes into the window. */
  let tourEnd = 0;
  let shown = "";
  let carded = "";
  let running = false;
  let queued = 0;
  /** The scroll position the camera is at. It glides after the page's, which moves in uneven steps. */
  let glide = scrollY;
  let drawn = 0;
  let busyUntil = 0;
  let skipped = false;

  const measure = () => {
    world.resize();
    tourEnd = tour.getBoundingClientRect().bottom + scrollY - innerHeight;
    spans = stops.map(({ el }) => {
      const box = el.getBoundingClientRect();
      const middle = box.top + scrollY + box.height / 2 - innerHeight / 2;
      const hold = Math.max(innerHeight * 0.06, (box.height - innerHeight) / 2);
      return { from: middle - hold, to: middle + hold };
    });
  };

  const showHour = (t: number) => {
    let run = 0;
    let awake = 0;
    for (const h of world.houses) {
      const day = DAY[h.spec.slug]!;
      for (const [a, b] of day) run += Math.max(0, Math.min(t, b) - a);
      if (day.some(([a, b]) => t >= a && t < b)) awake++;
    }
    const minutes = Math.floor(t * 12 + 1e-6) * 5;
    const clock = `${String(Math.floor(minutes / 60) % 24).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
    const say = (id: string, text: string) => {
      const el = document.getElementById(id)!;
      if (el.textContent !== text) el.textContent = text;
    };
    say("m-time", clock);
    say("m-awake", `${awake} of 10`);
    say("m-run", String(Math.round(run)));
    say("m-always", String(Math.round((t - MORNING) * 10)));
    hour.setAttribute("aria-valuetext", `${clock}, ${awake} of 10 houses awake`);
  };

  /** Places the camera for the current scroll position. */
  const direct = () => {
    const y = glide;
    let i = spans.findIndex((s) => y < s.from) - 1;
    if (i === -2) i = spans.length - 1;
    i = Math.max(0, i);
    const j = Math.min(i + 1, spans.length - 1);
    const gap = spans[j]!.from - spans[i]!.to;
    let f = i === j || gap <= 0 ? 0 : smooth(Math.min(1, Math.max(0, (y - spans[i]!.to) / gap)));
    if (calm) f = Math.round(f);
    const [a, b] = [stops[i]!.scene, stops[j]!.scene];
    const side = world.wide ? "wide" : "tall";
    const [p, q] = [a[side], b[side]];
    world.look.fromArray(blend(p.look, q.look, f));
    world.from.fromArray(blend(p.from, q.from, f)).normalize();
    world.fit.fromArray(blend(p.fit, q.fit, f));
    world.shift.fromArray(blend(p.shift, q.shift, f));
    world.want.open = (a.open ?? 0) + ((b.open ?? 0) - (a.open ?? 0)) * f;
    world.want.level = (a.level ?? 3) + ((b.level ?? 3) - (a.level ?? 3)) * f;
    const here = stops[f < 0.5 ? i : j]!.el.dataset.scene!;
    const hourOf = (name: string, scene: Scene) => (name === "nights" ? Number(hour.value) : scene.hour);
    const names = [stops[i]!.el.dataset.scene!, stops[j]!.el.dataset.scene!] as const;
    const [ha, hb] = [hourOf(names[0], a), hourOf(names[1], b)];
    world.want.hour = ha + hoursTo(ha, hb) * f;
    // Up close, a passing bike would fill the window.
    world.want.traffic = here !== "walls" && !here.startsWith("room");
    const t = Number(hour.value);
    for (const h of world.houses) {
      const inside = h === world.open && world.want.open > 0;
      h.awake = here === "nights" ? DAY[h.spec.slug]!.some(([from, to]) => t >= from && t < to) : inside || chosen.get(h)!;
    }
    const card = scrollY < tourEnd ? here : "";
    if (card !== carded) {
      carded = card;
      for (const { el } of stops) el.classList.toggle("on", el.dataset.scene === card);
    }
    if (here !== shown) {
      shown = here;
      root.dataset.at = here;
      if (here === "walls") firstTrip();
      if (here === "nights") day?.play();
      else day?.pause();
    }
    // Out of sight, the day goes back to its morning.
    if (day && day.progress() > 0 && !names.includes("nights")) {
      day.pause(0);
      showDay();
    }
  };

  const draw = (now: number) => {
    queued = 0;
    const rest = thrifty && now > busyUntil;
    skipped = rest && !skipped;
    if (skipped) {
      queued = requestAnimationFrame(draw);
      return;
    }
    const behind = scrollY - glide;
    glide = calm || Math.abs(behind) < 0.5 ? scrollY : glide + behind * (1 - Math.exp(-Math.min(now - drawn, 50) / 80));
    drawn = now;
    direct();
    if (!world.frame(now, !rest)) return retire();
    if (pinned) pin(pinned);
    // Placing the camera may have asked for the next frame already.
    if (running && !calm) queued ||= requestAnimationFrame(draw);
  };
  const refresh = () => {
    busyUntil = performance.now() + 1500;
    if (running) queued ||= requestAnimationFrame(draw);
  };
  /** Too slow a machine gets the still pictures the page has for browsers without WebGL. */
  const retire = () => {
    running = false;
    watcher.disconnect();
    root.classList.add("flat");
    root.classList.remove("live");
    day?.kill();
    showHour(EVENING);
    world.dispose();
  };

  // The hour slider. A whole day passes by itself whenever the street comes up, until someone takes the slider.
  const clock = { t: MORNING };
  const showDay = () => {
    hour.value = String(clock.t);
    showHour(clock.t);
    refresh();
  };
  let day: gsap.core.Tween | undefined;
  if (!calm) {
    day = gsap.to(clock, { t: EVENING, duration: 10, ease: "sine.inOut", paused: true, onUpdate: showDay });
    hour.value = String(MORNING);
  }
  hour.addEventListener("input", () => {
    day?.kill();
    day = undefined;
    showHour(Number(hour.value));
    refresh();
  });
  showHour(Number(hour.value));

  // Houses wake and sleep at a click, or through the buttons that keyboards reach.
  let pinned: House | undefined;
  const pin = (house: House) => {
    const { x, y } = world.signOf(house);
    const half = plate.offsetWidth / 2 + 12;
    plate.style.setProperty("--x", `${Math.min(Math.max(x, half), innerWidth - half)}px`);
    plate.style.setProperty("--y", `${y - 16}px`);
  };
  const doors = [...document.querySelectorAll<HTMLButtonElement>("#doors button")];
  const toggle = (house: House) => {
    const awake = !chosen.get(house);
    chosen.set(house, awake);
    doors.find((d) => d.value === house.spec.slug)?.setAttribute("aria-pressed", String(awake));
    const name = document.createElement("b");
    name.textContent = `${house.spec.slug}-kcode.agentbox.io.vn`;
    plate.replaceChildren(name, awake ? "Awake. Right where you left it." : "Asleep. Files kept, meter stopped.");
    plate.classList.add("pinned");
    pinned = house;
    refresh();
  };
  for (const d of doors) d.addEventListener("click", () => toggle(world.houses.find((h) => h.spec.slug === d.value)!));
  const hero = root.querySelector<HTMLElement>(".hero")!;
  const houseAt = (e: MouseEvent) => ((e.target as HTMLElement).closest("a, button") ? undefined : world.pick(e.clientX, e.clientY));
  hero.addEventListener("click", (e) => {
    const house = houseAt(e);
    if (house) toggle(house);
  });
  if (matchMedia("(hover: hover)").matches)
    root.addEventListener("pointermove", (e) => {
      world.lean.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
      if (shown === "hero") hero.style.cursor = houseAt(e) ? "pointer" : "";
    });

  // The courier and the gate.
  const trips = [...document.querySelectorAll<HTMLButtonElement>("#trip button")];
  const say = document.getElementById("trip-say")!;
  const { group: courier } = world.courier;
  const { boom, halo } = world.gate;
  let ride: gsap.core.Timeline | undefined;
  let travelled = false;
  const send = (button: HTMLButtonElement) => {
    travelled = true;
    ride?.kill();
    for (const b of trips) b.setAttribute("aria-pressed", String(b === button));
    const ok = button.dataset.ok === "true";
    world.gate.name(button.textContent!.trim());
    const arrive = () => {
      say.textContent = button.dataset.say!;
      say.dataset.ok = String(ok);
    };
    courier.position.x = GATE_X - 10;
    courier.rotation.y = 0;
    boom.rotation.x = 0;
    halo.opacity = 0;
    if (calm) {
      courier.position.x = ok ? GATE_X + 4 : GATE_X - 2;
      boom.rotation.x = ok ? -1.35 : 0;
      halo.opacity = ok ? 0 : 0.9;
      arrive();
      refresh();
      return;
    }
    say.dataset.ok = "";
    say.textContent = "On the way…";
    ride = gsap.timeline({ onUpdate: refresh }).to(courier.position, { x: GATE_X - 2, duration: 1.3, ease: "power2.inOut" });
    if (ok)
      ride
        .to(boom.rotation, { x: -1.35, duration: 0.5, ease: "back.out(1.4)" })
        .add(arrive)
        .to(courier.position, { x: GATE_X + 26, duration: 2.6, ease: "power2.in" }, "<0.15")
        .to(boom.rotation, { x: 0, duration: 0.6, ease: "power2.inOut" }, "-=1");
    else
      ride
        .to(courier.rotation, { z: -0.06, duration: 0.09, yoyo: true, repeat: 1 })
        .add(arrive)
        .to(halo, { opacity: 0.95, duration: 0.16, yoyo: true, repeat: 5 }, "<")
        .to(courier.rotation, { y: Math.PI, duration: 0.55, ease: "power2.inOut" }, "<0.5")
        .to(courier.position, { x: GATE_X - 9, duration: 1.6, ease: "power2.inOut" }, "<0.25");
  };
  const firstTrip = () => {
    if (!travelled) send(trips[0]!);
  };
  for (const b of trips) b.addEventListener("click", () => send(b));

  const watcher = new IntersectionObserver(([entry]) => {
    if (!running) glide = scrollY;
    running = entry!.isIntersecting;
    refresh();
  });
  new ResizeObserver(() => {
    measure();
    refresh();
  }).observe(root);
  addEventListener("scroll", refresh, { passive: true });
  measure();
  direct();
  await world.ready(trips.map((b) => b.textContent!.trim()));
  world.frame(performance.now(), false);
  watcher.observe(root);
  root.classList.add("live");
}
