/** The hour of the day: sky, sun, haze and how much of the street's own light shows. */
import {
  BackSide,
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  Mesh,
  type Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from "three";
import { NOISE, noiseTexture } from "./kit";

interface Hour {
  readonly t: number;
  readonly top: string;
  readonly mid: string;
  readonly low: string;
  readonly sun: string;
  readonly power: number;
  readonly air: string;
  readonly ground: string;
  readonly fill: number;
  readonly night: number;
}

// prettier-ignore
const HOURS: readonly Hour[] = [
  { t: 6,    top: "#6C98C4", mid: "#B7D3DE", low: "#FBDDB9", sun: "#FFD9A8", power: 1.7, air: "#D3E2EE", ground: "#B59C84", fill: 1.5, night: 0.2 },
  { t: 8.5,  top: "#3E93D0", mid: "#8FCCE8", low: "#DFF1F3", sun: "#FFF0D2", power: 2.9, air: "#D9EDF8", ground: "#BCA88E", fill: 1.55, night: 0 },
  { t: 15.5, top: "#3C8CCB", mid: "#93C9E4", low: "#EEF1E4", sun: "#FFE6BC", power: 2.9, air: "#D9EDF8", ground: "#C0A788", fill: 1.5, night: 0 },
  { t: 17.4, top: "#33649F", mid: "#8FA9BE", low: "#FFC68A", sun: "#FFB673", power: 2.4, air: "#C3CEDC", ground: "#B98F78", fill: 1.3, night: 0.3 },
  { t: 18.5, top: "#12306B", mid: "#4A7096", low: "#FF9E62", sun: "#FFA070", power: 1.7, air: "#8FAEDD", ground: "#A8705E", fill: 1.6, night: 0.78 },
  { t: 19.5, top: "#0A1C48", mid: "#1F4377", low: "#C9745A", sun: "#9DB4F0", power: 0.8, air: "#6A8DC8", ground: "#5E5060", fill: 1.35, night: 0.95 },
  { t: 21,   top: "#060F2B", mid: "#10264F", low: "#2D4F7F", sun: "#9DB8FF", power: 0.62, air: "#4C6DA8", ground: "#2F3550", fill: 1.2, night: 1 },
  { t: 24,   top: "#040A1F", mid: "#0B1C3E", low: "#1E3862", sun: "#93B0FF", power: 0.55, air: "#4263A0", ground: "#272D47", fill: 1.05, night: 1 },
];
const [DAWN, MIDNIGHT] = [HOURS[0]!, HOURS.at(-1)!];
/** Hours from `a` to `b` the short way round the clock, so a night can end in the next morning. */
export const hoursTo = (a: number, b: number) => ((b - a + 36) % 24) - 12;

const a = new Color();
const b = new Color();

export class Sky {
  readonly sun = new DirectionalLight(0xffffff, 1);
  private readonly fill = new HemisphereLight(0xffffff, 0xffffff, 1);
  private readonly fog = new Fog(0xffffff, 34, 120);
  private readonly dome: ShaderMaterial;
  night = 0;
  hour = -1;
  readonly low = new Color();

  constructor(scene: Scene, shadowSize: number) {
    this.dome = new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        top: { value: new Color() },
        mid: { value: new Color() },
        low: { value: this.low },
        night: { value: 0 },
        time: { value: 0 },
        dots: { value: noiseTexture() },
        glow: { value: new Vector3(-0.83, 0.02, -0.55).normalize() },
      },
      vertexShader: "varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: /* glsl */ `
        varying vec3 v; uniform vec3 top, mid, low, glow; uniform float night, time;
        ${NOISE}
        float hash(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float fbm(vec2 p){ return .55 * noise(p) + .3 * noise(p * 2.1 + 7.) + .15 * noise(p * 4.3 + 3.); }
        void main(){
          vec3 d = normalize(v);
          float h = max(d.y, 0.);
          vec3 c = mix(low, mid, smoothstep(0., .2, h));
          c = mix(c, top, smoothstep(.12, .62, h));
          float toward = max(dot(normalize(vec3(d.x, d.y * 1.6, d.z)), glow), 0.);
          c += low * pow(toward, 7.) * .45 * (1. - smoothstep(.75, 1., night) * .6);
          vec2 q = d.xz / (h + .22) * 1.1 + vec2(time * .006, 0.);
          float cloud = smoothstep(.5, .82, fbm(q * vec2(1., 2.2))) * smoothstep(.03, .2, h) * (1. - smoothstep(.5, .9, h));
          vec3 lit = mix(vec3(1.), low * 1.15 + .04, smoothstep(.05, .5, night));
          c = mix(c, mix(lit, mid * 1.4, smoothstep(.85, 1., night)), cloud * mix(.6, .34, night));
          vec3 cell = floor(d * 210.);
          float star = step(.9975, hash(cell)) * smoothstep(.75, 1., night) * smoothstep(.12, .4, h) * (1. - cloud);
          c += star * (.45 + .4 * sin(time * 1.4 + hash(cell + 3.) * 40.));
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }`,
    });
    const dome = new Mesh(new SphereGeometry(220, 32, 20), this.dome);
    // Last of the solid things: the houses hide most of it, and hidden pixels cost nothing.
    dome.renderOrder = 1;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(shadowSize, shadowSize);
    this.sun.shadow.normalBias = 0.05;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.radius = 5;
    Object.assign(this.sun.shadow.camera, { left: -30, right: 34, top: 18, bottom: -10, near: 5, far: 95 });
    scene.fog = this.fog;
    scene.add(dome, this.sun, this.sun.target, this.fill);
  }

  tick(seconds: number) {
    this.dome.uniforms.time!.value = seconds;
  }

  /** `hour` runs from 6 to 30: after midnight comes the next morning. */
  set(hour: number) {
    if (Math.abs(hour - this.hour) < 0.004) return;
    this.hour = hour;
    const late = hour > 24;
    const i = late ? 0 : Math.max(1, HOURS.findIndex((h) => h.t >= hour));
    const [p, n] = late ? [MIDNIGHT, DAWN] : [HOURS[i - 1]!, HOURS[i]!];
    const f = late ? (hour - 24) / 6 : (hour - p.t) / (n.t - p.t);
    const mix = (from: string, to: string, into: Color) => into.copy(a.set(from)).lerp(b.set(to), f);
    const u = this.dome.uniforms;
    mix(p.top, n.top, u.top!.value);
    mix(p.mid, n.mid, u.mid!.value);
    mix(p.low, n.low, this.low);
    mix(p.sun, n.sun, this.sun.color);
    mix(p.air, n.air, this.fill.color);
    mix(p.ground, n.ground, this.fill.groundColor);
    this.night = p.night + (n.night - p.night) * f;
    u.night!.value = this.night;
    this.sun.intensity = p.power + (n.power - p.power) * f;
    this.fill.intensity = p.fill + (n.fill - p.fill) * f;
    this.fog.color.copy(this.low).lerp(u.mid!.value, 0.45);
    // Morning sun from the right, evening from the left; the moon stands still.
    const day = late ? (30 - hour) / 6 : Math.min(1, (hour - 6) / 12.5);
    this.sun.position.set(34 - day * 62, 16 + Math.sin(day * Math.PI) * 22, 34);
  }
}
