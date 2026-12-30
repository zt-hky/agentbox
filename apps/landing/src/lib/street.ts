/**
 * The street: every workspace is a Vietnamese tube house, drawn as SVG strings at build time.
 *
 * Each colour goes through `paint()`, which sets `--c` on a `.p` element; the stylesheet mixes it
 * with the night colour by `--night` (0 day, 1 night), so one drawing serves every hour. A house is
 * awake or asleep through `data-awake` alone: shutter, windows and lamp follow in CSS.
 */

export const C = {
  ochre: "#EDB23C",
  mint: "#8FCDB6",
  coral: "#E88F7C",
  lime: "#F4EFE2",
  sky: "#6FA8D6",
  green: "#1F6F5C",
  tile: "#BF4B30",
  enamel: "#0F4AA8",
  ink: "#12233F",
  concrete: "#C3CBCB",
  steel: "#9FB0B8",
  wood: "#8A5A35",
  leaf: "#3E8E5A",
  leafDark: "#2C6E48",
} as const;

export interface House {
  readonly slug: string;
  readonly no: number;
  readonly x: number;
  readonly w: number;
  readonly floors: number;
  readonly wall: string;
  readonly trim: string;
  readonly sign: string;
  readonly signBg: string;
  readonly signInk: string;
  readonly window: "louvre" | "cage" | "balcony" | "glass";
  readonly roof: "tank" | "gable" | "garden" | "antenna";
  readonly awake: boolean;
}

export const GROUND = 150;
export const FLOOR = 112;

export const HOUSES: readonly House[] = [
  {
    slug: "cedar",
    no: 2,
    x: 0,
    w: 176,
    floors: 4,
    wall: C.mint,
    trim: C.lime,
    sign: "Cedar",
    signBg: C.green,
    signInk: C.lime,
    window: "louvre",
    roof: "garden",
    awake: false,
  },
  {
    slug: "tram",
    no: 4,
    x: 176,
    w: 148,
    floors: 3,
    wall: C.lime,
    trim: C.concrete,
    sign: "Tràm",
    signBg: C.tile,
    signInk: C.lime,
    window: "cage",
    roof: "tank",
    awake: true,
  },
  {
    slug: "maple",
    no: 6,
    x: 324,
    w: 190,
    floors: 2,
    wall: C.ochre,
    trim: C.lime,
    sign: "Maple",
    signBg: C.enamel,
    signInk: C.lime,
    window: "louvre",
    roof: "gable",
    awake: true,
  },
  {
    slug: "sen",
    no: 8,
    x: 514,
    w: 140,
    floors: 2,
    wall: C.sky,
    trim: C.lime,
    sign: "Sen",
    signBg: C.ochre,
    signInk: C.ink,
    window: "balcony",
    roof: "antenna",
    awake: true,
  },
  {
    slug: "birch",
    no: 10,
    x: 654,
    w: 168,
    floors: 1,
    wall: C.coral,
    trim: C.lime,
    sign: "Birch",
    signBg: C.lime,
    signInk: C.tile,
    window: "louvre",
    roof: "tank",
    awake: false,
  },
  {
    slug: "banyan",
    no: 12,
    x: 822,
    w: 200,
    floors: 1,
    wall: C.ochre,
    trim: C.lime,
    sign: "Banyan",
    signBg: C.green,
    signInk: C.lime,
    window: "balcony",
    roof: "garden",
    awake: true,
  },
  {
    slug: "lim",
    no: 14,
    x: 1022,
    w: 138,
    floors: 2,
    wall: C.concrete,
    trim: C.steel,
    sign: "Lim",
    signBg: C.enamel,
    signInk: C.lime,
    window: "glass",
    roof: "antenna",
    awake: true,
  },
  {
    slug: "willow",
    no: 16,
    x: 1160,
    w: 180,
    floors: 2,
    wall: C.mint,
    trim: C.lime,
    sign: "Willow",
    signBg: C.tile,
    signInk: C.lime,
    window: "louvre",
    roof: "gable",
    awake: true,
  },
  {
    slug: "thong",
    no: 18,
    x: 1340,
    w: 150,
    floors: 4,
    wall: C.lime,
    trim: C.concrete,
    sign: "Thông",
    signBg: C.enamel,
    signInk: C.lime,
    window: "cage",
    roof: "tank",
    awake: false,
  },
  {
    slug: "aspen",
    no: 20,
    x: 1490,
    w: 186,
    floors: 3,
    wall: C.coral,
    trim: C.lime,
    sign: "Aspen",
    signBg: C.ochre,
    signInk: C.ink,
    window: "balcony",
    roof: "garden",
    awake: true,
  },
];

export const STREET_WIDTH = 1676;

const paint = (c: string) => `class="p" style="--c:${c}"`;
const rect = (x: number, y: number, w: number, h: number, c: string, r = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}"${r ? ` rx="${r}"` : ""} ${paint(c)}/>`;
const shade = (x: number, y: number, w: number, h: number, o = 0.1) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#12233F" opacity="${o}"/>`;

/** The tenant: a box with a face. `y` is the seat. */
export function agent(x: number, y: number, c: string, extra = ""): string {
  return `<g transform="translate(${x} ${y})"><g class="agent" ${extra}>
    <rect x="-11" y="-20" width="22" height="20" rx="4" fill="${c}"/>
    <path class="arm" d="M8 -11h15" stroke="${c}" stroke-width="5" stroke-linecap="round"/>
    <path d="M0 -50v-8" stroke="#12233F" stroke-width="2.5"/><circle cx="0" cy="-60" r="3.500" fill="${C.tile}"/>
    <rect x="-18" y="-50" width="36" height="29" rx="6" fill="${c}"/>
    <rect x="-13" y="-45" width="28" height="19" rx="4" fill="#12233F"/>
    <g class="eyes" fill="#FFE9A8"><rect x="-5" y="-40" width="5" height="9" rx="2"/><rect x="6" y="-40" width="5" height="9" rx="2"/></g>
  </g></g>`;
}

function screen(x: number, y: number, w = 40, h = 28): string {
  const lines = [0.7, 0.45, 0.85, 0.55]
    .map(
      (v, i) =>
        `<rect class="code" style="--i:${i}" x="${x + 5}" y="${y + 5 + i * 5}" width="${Math.round((w - 10) * v)}" height="2.500" fill="${["#7FE0C0", "#FFE08A", "#8FC4FF", "#7FE0C0"][i]}"/>`,
    )
    .join("");
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#12233F"/>${lines}<path d="M${x + w / 2} ${y + h}v6m-9 0h18" stroke="#12233F" stroke-width="3"/>`;
}

function plant(x: number, y: number, s = 1): string {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path ${paint(C.leaf)} d="M0 0C-14-6-16-20-8-26-2-20 0-12 0 0 2-14 8-24 16-24 18-12 10-4 0 0Z"/><path ${paint(C.leafDark)} d="M0 0C-4-14-2-26 3-34 9-26 8-12 0 0Z"/><path ${paint(C.tile)} d="M-8 0H8L6 12H-6Z"/></g>`;
}

function windowAt(h: House, y: number): string {
  const cx = h.w / 2;
  const t = y - 88;
  switch (h.window) {
    case "louvre": {
      const n = h.w > 170 ? 2 : 1;
      return Array.from({ length: n }, (_, i) => {
        const x = n === 1 ? cx : h.w * (0.29 + i * 0.42);
        const slats = (sx: number) =>
          Array.from({ length: 7 }, (_, k) => shade(sx + 2, t + 9 + k * 8, 12, 2.5, 0.28)).join("");
        return `<path ${paint(h.trim)} d="M${x - 20} ${t + 68}V${t + 8}a20 14 0 0 1 40 0V${t + 68}Z"/>
          <path class="lit" d="M${x - 14} ${t + 64}V${t + 10}a14 10 0 0 1 28 0V${t + 64}Z"/>
          <path d="M${x} ${t + 2}V${t + 64}M${x - 14} ${t + 32}h28" stroke="#12233F" stroke-opacity=".35" stroke-width="2"/>
          ${rect(x - 34, t + 4, 16, 62, C.green, 1)}${rect(x + 18, t + 4, 16, 62, C.green, 1)}${slats(x - 34)}${slats(x + 18)}
          ${rect(x - 24, t + 67, 48, 6, h.trim)}`;
      }).join("");
    }
    case "cage": {
      const x = 22;
      const w = h.w - 44;
      const bars = Array.from(
        { length: Math.floor(w / 11) },
        (_, i) => `M${x + 6 + i * 11} ${t + 2}V${t + 74}`,
      ).join("");
      return `<rect class="lit" x="${x + 6}" y="${t + 6}" width="${w - 12}" height="56"/>
        <path d="M${x + w * 0.62} ${t + 62}v-40l14 6v34Z" fill="#12233F" opacity=".25"/>
        ${rect(x, t + 70, w, 6, C.steel)}<path d="${bars}M${x} ${t + 2}h${w}M${x} ${t + 38}h${w}" stroke="#5F7480" stroke-width="2.200" fill="none"/>
        ${plant(x + 18, t + 60, 0.7)}`;
    }
    case "balcony": {
      const x = 18;
      const w = h.w - 36;
      const rail = Array.from(
        { length: Math.floor(w / 9) },
        (_, i) => `M${x + 5 + i * 9} ${t + 52}V${t + 80}`,
      ).join("");
      return `<rect class="lit" x="${cx - 26}" y="${t}" width="52" height="82"/><path d="M${cx} ${t}v82" stroke="#12233F" stroke-opacity=".35" stroke-width="3"/>
        ${rect(cx - 32, t - 6, 64, 7, h.trim)}${plant(x + 14, t + 68, 0.9)}${plant(x + w - 15, t + 68, 0.75)}
        <path d="${rail}M${x} ${t + 51}h${w}" stroke="#12233F" stroke-opacity=".75" stroke-width="2.500" fill="none"/>${rect(x - 6, t + 80, w + 12, 8, h.trim)}`;
    }
    case "glass": {
      const x = 16;
      const w = h.w - 32;
      return `<rect class="lit" x="${x}" y="${t}" width="${w}" height="68"/><path d="M${x + w / 3} ${t}v68M${x + (w * 2) / 3} ${t}v68M${x} ${t + 22}h${w}" stroke="#12233F" stroke-opacity=".4" stroke-width="2.500"/>
        ${rect(x + w - 34, t + 74, 34, 18, C.lime, 2)}<circle cx="${x + w - 12}" cy="${t + 83}" r="6" fill="#12233F" opacity=".35"/>`;
    }
  }
}

function roofOf(h: House, top: number): string {
  switch (h.roof) {
    case "gable":
      return `<path ${paint(C.tile)} d="M-8 ${top}L${h.w / 2} ${top - 54}L${h.w + 8} ${top}Z"/><path d="M${h.w * 0.2} ${top - 12}H${h.w * 0.8}M${h.w * 0.32} ${top - 26}H${h.w * 0.68}" stroke="#12233F" stroke-opacity=".18" stroke-width="3"/><circle cx="${h.w / 2}" cy="${top - 20}" r="8" class="lit"/>`;
    case "tank":
      return `${rect(0, top - 12, h.w, 12, h.trim)}<path d="M${h.w - 66} ${top - 12}v-16M${h.w - 24} ${top - 12}v-16" stroke="#5F7480" stroke-width="4"/>${rect(h.w - 76, top - 58, 62, 32, C.steel, 14)}<path d="M${h.w - 62} ${top - 57}v30M${h.w - 28} ${top - 57}v30" stroke="#12233F" stroke-opacity=".2" stroke-width="2.500"/>
        <path d="M14 ${top - 12}v-34h34v34" stroke="#5F7480" stroke-width="2.500" fill="none"/>`;
    case "garden":
      return `${rect(0, top - 18, h.w, 18, h.trim)}${plant(26, top - 26, 1)}${plant(58, top - 26, 1.3)}${plant(h.w - 34, top - 26, 1.15)}`;
    case "antenna":
      return `${rect(0, top - 10, h.w, 10, h.trim)}${rect(h.w * 0.45, top - 52, h.w * 0.42, 44, h.wall)}${rect(h.w * 0.42, top - 58, h.w * 0.48, 8, C.tile)}<path d="M24 ${top - 10}v-74M8 ${top - 78}h32M12 ${top - 66}h24" stroke="#12233F" stroke-opacity=".7" stroke-width="2.500" fill="none"/>`;
  }
}

export function house(h: House, prefix: string, awake = h.awake): string {
  const top = -(GROUND + h.floors * FLOOR);
  const door = { x: 16, w: h.w - 32, h: 104 };
  const clip = `${prefix}-${h.slug}`;
  const upper = Array.from({ length: h.floors }, (_, i) => {
    const base = -GROUND - i * FLOOR;
    return `${windowAt(h, base - 10)}${rect(-3, base - 5, h.w + 6, 9, h.trim)}`;
  }).join("");
  const slats = Array.from({ length: 13 }, (_, i) => shade(0, i * 8 + 5, door.w, 2, 0.2)).join("");
  const awning = Array.from({ length: Math.ceil(h.w / 18) }, (_, i) => {
    const w = Math.min(18, h.w - i * 18);
    return `<path ${paint(i % 2 ? C.lime : h.signBg === C.lime ? C.tile : h.signBg)} d="M${i * 18} ${-door.h - 14}h${w}v14a${w / 2} 7 0 0 1-${w} 0Z"/>`;
  }).join("");
  return `<g class="house" data-house="${h.slug}" data-no="${h.no}" data-awake="${awake}" transform="translate(${h.x} 0)" style="--n:${h.x / 176}">
    ${roofOf(h, top)}
    ${rect(0, top, h.w, -top, h.wall)}${shade(h.w - 7, top, 7, -top, 0.12)}
    <path d="M10 ${top}v26M${h.w * 0.7} ${top}v18M${h.w * 0.74} ${top}v34" stroke="#12233F" stroke-opacity=".1" stroke-width="5"/>
    ${upper}
    <clipPath id="${clip}"><rect x="${door.x}" y="${-door.h}" width="${door.w}" height="${door.h}"/></clipPath>
    <g clip-path="url(#${clip})">
      <rect class="room" x="${door.x}" y="${-door.h}" width="${door.w}" height="${door.h}"/>
      <path d="M${h.w / 2} ${-door.h}v14" stroke="#12233F" stroke-width="2"/><path d="M${h.w / 2 - 12} ${-door.h + 24}a12 11 0 0 1 24 0Z" fill="#BF4B30"/>
      ${agent(h.w / 2 - 26, -14, h.wall === C.lime ? C.sky : h.wall === C.ochre ? C.mint : C.ochre)}
      <rect x="${h.w / 2 - 6}" y="-30" width="${h.w / 2 - 14}" height="5" fill="#8A5A35"/><path d="M${h.w / 2} -26v26M${h.w - 28} -26v26" stroke="#8A5A35" stroke-width="4"/>
      ${screen(h.w / 2 + 4, -64)}
      <g class="shutter"><rect x="${door.x}" y="${-door.h}" width="${door.w}" height="${door.h}" ${paint(C.steel)}/><g transform="translate(${door.x} ${-door.h})">${slats}</g><rect x="${h.w / 2 - 12}" y="-12" width="24" height="4" rx="2" fill="#12233F" opacity=".5"/></g>
    </g>
    ${awning}
    <rect x="8" y="${-GROUND + 2}" width="${h.w - 16}" height="30" rx="2" ${paint(h.signBg)}/>
    <text class="sign p" style="--c:${h.signInk}" x="${h.w / 2}" y="${-GROUND + 25}" text-anchor="middle">${h.sign}</text>
    <g transform="translate(${h.w - 15} -62)"><rect x="-1" width="15" height="13" rx="1.500" fill="#0F4AA8"/><text class="no" x="6.500" y="10" text-anchor="middle">${h.no}</text></g>
    <rect class="hit" x="0" y="${top}" width="${h.w}" height="${-top}" fill="transparent"/>
  </g>`;
}

export function motorbike(x: number, y: number, c: string, rider = "", attrs = ""): string {
  return `<g transform="translate(${x} ${y})"><g ${attrs}>
    ${rider}
    <circle cx="-30" cy="-14" r="14" fill="none" stroke="#12233F" stroke-width="5"/><circle cx="32" cy="-14" r="14" fill="none" stroke="#12233F" stroke-width="5"/>
    <path d="M-30-14 -18-32H8L20-20" stroke="#12233F" stroke-width="4" fill="none"/>
    <path ${paint(c)} d="M-40-34C-34-44-20-46-6-44L4-34 16-24 26-46h8L27-24C22-14 10-12 0-14L-20-18Z"/>
    <path d="M26-46 22-60h-8" stroke="#12233F" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M-38-46h34" stroke="#12233F" stroke-width="7" stroke-linecap="round"/><circle cx="32" cy="-46" r="4.500" fill="#FFE08A"/>
  </g></g>`;
}

const SPAN = 682;

function pole(x: number): string {
  const cables = [0, 7, 15, 20, 31, 36]
    .map(
      (d, i) =>
        `M${x} ${-292 + d}Q${x + SPAN / 2} ${-258 + d + i * 7} ${x + SPAN} ${-292 + ((d * 5) % 37)}`,
    )
    .join("");
  return `<path class="wire" d="${cables}"/><path ${paint(C.concrete)} d="M${x - 6} 14L${x - 4}-320h8l2 334Z"/>
    ${rect(x - 34, -302, 68, 6, C.ink)}${rect(x - 26, -276, 52, 6, C.ink)}
    <path class="wire" d="M${x} -262a17 20 0 1 0 1 0M${x + 3} -256a14 17 0 1 0 1 0M${x - 2} -266a20 24 0 1 0 1 0"/>${rect(x + 6, -220, 22, 34, C.steel, 2)}`;
}

/** The whole street, ground line at y=0. */
export function street(prefix: string, awake?: (h: House) => boolean): string {
  return `${HOUSES.map((h) => house(h, prefix, awake ? awake(h) : h.awake)).join("")}
    ${rect(-400, 0, 2476, 16, C.concrete)}${rect(-400, 16, 2476, 7, C.steel)}<rect x="-400" y="23" width="2476" height="90" ${paint("#53626F")}/>
    <path d="M-400 66H2076" stroke="#F4EFE2" stroke-opacity=".55" stroke-width="4" stroke-dasharray="46 40"/>
    ${[-34, -34 + SPAN, -34 + 2 * SPAN].map(pole).join("")}${motorbike(446, 12, C.tile)}${motorbike(1130, 12, C.enamel)}${plant(812, 2, 1.5)}${plant(182, 2, 1.3)}${plant(1492, 2, 1.5)}`;
}
