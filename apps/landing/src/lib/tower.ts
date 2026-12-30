/** The cut-away house: five storeys, one per layer of a workspace. Storey 0 is the roof. */
import { agent, C } from "./street";

const H = 156;
const X = 60;
const W = 380;
const SHAFT = 76;
const ROOF = 150;

const text = (x: number, y: number, s: string, size: number, fill: string, anchor = "start") =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" class="tt">${s}</text>`;

const room = (i: number, bg: string, body: string) => {
  const y = ROOF + (i - 1) * H;
  return `<g class="storey" data-storey="${i}"><rect x="${X}" y="${y}" width="${W - SHAFT}" height="${H}" fill="${bg}"/>${body}<rect class="dim" x="${X}" y="${y}" width="${W - SHAFT}" height="${H}" fill="#12233F"/></g>`;
};

const at = (i: number, x: number, dy: number, body: string) =>
  `<g transform="translate(${x} ${ROOF + (i - 1) * H + dy})">${body}</g>`;

function shelves(): string {
  const box = (x: number, y: number, w: number, c: string, label: string) =>
    `<rect x="${x}" y="${y}" width="${w}" height="36" rx="2" fill="${c}"/><rect x="${x + w / 2 - 22}" y="${y + 9}" width="44" height="17" fill="#F4EFE2"/>${text(x + w / 2, y + 21.5, label, 11, "#12233F", "middle")}`;
  return at(
    1,
    X,
    0,
    `<path d="M22 22v134M282 22v134" stroke="#8A5A35" stroke-width="6"/><rect x="14" y="66" width="276" height="6" fill="#8A5A35"/><rect x="14" y="130" width="276" height="6" fill="#8A5A35"/>
     ${box(32, 30, 76, C.wood, "repos")}${box(114, 30, 70, C.tile, "notes")}${box(196, 30, 78, C.green, "caches")}
     ${box(32, 94, 96, C.enamel, "home")}${box(138, 94, 60, C.wood, "keys")}${box(206, 94, 70, C.ochre, "logs")}`,
  );
}

function pegboard(): string {
  const tag = (x: number, y: number, w: number, c: string, ink: string, s: string) =>
    `<circle cx="${x + w / 2}" cy="${y - 5}" r="2.500" fill="#12233F"/><path d="M${x + w / 2} ${y - 5}v6" stroke="#12233F" stroke-width="1.500"/><rect x="${x}" y="${y}" width="${w}" height="24" rx="3" fill="${c}"/>${text(x + w / 2, y + 16.5, s, 12.5, ink, "middle")}`;
  return at(
    2,
    X,
    0,
    `<rect x="16" y="14" width="272" height="108" rx="3" fill="#E9D3A5"/>
     ${tag(26, 28, 82, C.tile, "#fff", "Claude Code")}${tag(116, 28, 52, C.ink, "#fff", "Codex")}${tag(176, 28, 62, C.enamel, "#fff", "Oh My Pi")}${tag(246, 28, 34, C.green, "#fff", "Pi")}
     ${tag(26, 62, 52, C.green, "#fff", "Node")}${tag(86, 62, 58, C.ochre, C.ink, "Python")}${tag(152, 62, 44, C.tile, "#fff", "Rust")}${tag(204, 62, 32, C.sky, C.ink, "Go")}${tag(244, 62, 38, C.wood, "#fff", "Bun")}
     ${tag(26, 94, 70, C.sky, C.ink, "OpenCode")}${tag(104, 94, 48, C.ink, "#fff", "Grok")}${tag(160, 94, 46, C.wood, "#fff", "Java")}${tag(214, 94, 66, C.enamel, "#fff", "any tool")}
     <rect x="8" y="132" width="288" height="8" fill="#8A5A35"/><path d="M30 140v16M272 140v16" stroke="#8A5A35" stroke-width="7"/>`,
  );
}

function desk(): string {
  const win = (x: number, name: string) =>
    `<rect x="${x}" y="26" width="112" height="76" rx="5" fill="#12233F"/><rect x="${x + 5}" y="40" width="102" height="57" rx="2" fill="#1C3357"/>${text(x + 9, 36.5, name, 9, "#fff")}
     ${[0.62, 0.4, 0.78, 0.52, 0.7].map((v, i) => `<rect class="code" style="--i:${i}" x="${x + 34}" y="${47 + i * 9}" width="${66 * v}" height="4" fill="${["#7FE0C0", "#FFE08A", "#8FC4FF", "#FFE08A", "#7FE0C0"][i]}"/>`).join("")}
     <rect x="${x + 9}" y="45" width="18" height="47" fill="#294673"/><path d="M${x + 56} 102v14m-16 0h32" stroke="#12233F" stroke-width="5"/>`;
  return at(
    3,
    X,
    0,
    `${win(26, "K-code")}${win(160, "VS Code")}<rect x="12" y="116" width="276" height="8" fill="#8A5A35"/><path d="M30 124v32M270 124v32" stroke="#8A5A35" stroke-width="7"/><path d="M286 116c-6-12 2-20 6-22 4 8 2 18-6 22Z" fill="#3E8E5A"/>`,
  );
}

function hall(): string {
  const slats = Array.from(
    { length: 9 },
    (_, i) =>
      `<rect x="22" y="${30 + i * 14}" width="150" height="3" fill="#12233F" opacity=".22"/>`,
  ).join("");
  return at(
    4,
    X,
    0,
    `<rect x="22" y="22" width="150" height="134" fill="${C.steel}"/>${slats}<rect x="14" y="12" width="166" height="12" fill="${C.green}"/>
     <g transform="translate(97 118)"><path d="M-12-6v-10a12 12 0 0 1 24 0v10" fill="none" stroke="#12233F" stroke-width="6"/><rect x="-19" y="-8" width="38" height="30" rx="4" fill="${C.ochre}"/><circle cy="4" r="4" fill="#12233F"/><path d="M0 4v9" stroke="#12233F" stroke-width="3.500"/></g>
     <g transform="translate(200 30)"><rect width="78" height="92" rx="6" fill="#F4EFE2" stroke="#12233F" stroke-width="3"/><rect x="11" y="14" width="56" height="20" fill="#12233F"/>${text(39, 29, "00213", 14, "#FFE9A8", "middle")}<circle cx="39" cy="60" r="16" fill="#fff" stroke="#12233F" stroke-width="2.500"/><g transform="translate(39 60)"><path class="needle" d="M0 3V-12" stroke="${C.tile}" stroke-width="3" stroke-linecap="round"/></g><path d="M39 92v34" stroke="#12233F" stroke-width="3"/></g>`,
  );
}

export function tower(): string {
  const bottom = ROOF + 4 * H;
  const sx = X + W - SHAFT;
  return `
    <g class="storey" data-storey="0">
      <path d="M${X + 40} ${ROOF - 12}v-104M${X + 18} ${ROOF - 108}h44M${X + 24} ${ROOF - 92}h32" stroke="#12233F" stroke-width="4" fill="none"/>
      <rect x="${X + 86}" y="34" width="288" height="64" rx="7" fill="#0F4AA8"/><rect x="${X + 92}" y="40" width="276" height="52" rx="4" fill="none" stroke="#fff" stroke-width="2.500"/>
      ${text(X + 230, 73, "maple-kcode.agentbox.io.vn", 17, "#fff", "middle")}
      <path d="M${X + 130} 98v${ROOF - 98}M${X + 330} 98v${ROOF - 98}" stroke="#12233F" stroke-width="5"/>
    </g>
    <rect x="${X - 12}" y="${ROOF - 14}" width="${W + 24}" height="14" fill="#F4EFE2"/>
    ${room(1, "#F6DDA0", shelves())}${room(2, "#CFE8DC", pegboard())}${room(3, "#F3C9BD", desk())}${room(4, "#CFE1EE", hall())}
    <rect x="${sx}" y="${ROOF}" width="${SHAFT}" height="${4 * H}" fill="#2B4164"/><path d="M${sx + 12} ${ROOF}V${bottom}M${sx + SHAFT - 12} ${ROOF}V${bottom}" stroke="#12233F" stroke-width="3"/>
    <clipPath id="shaft"><rect x="${sx}" y="${ROOF}" width="${SHAFT}" height="${4 * H}"/></clipPath><g clip-path="url(#shaft)"><g id="lift"><path d="M${sx + SHAFT / 2} ${ROOF - 4 * H}V${ROOF + 34}" stroke="#9FB0B8" stroke-width="3"/><rect x="${sx + 5}" y="${ROOF + 32}" width="${SHAFT - 10}" height="${H - 40}" rx="5" fill="#FFE9A8"/><rect x="${sx + 5}" y="${ROOF + H - 16}" width="${SHAFT - 10}" height="8" fill="${C.tile}"/>${agent(sx + SHAFT / 2 - 3, ROOF + H - 16, C.ochre)}</g></g>
    ${[1, 2, 3, 4].map((i) => `<rect x="${X - 6}" y="${ROOF + i * H - 5}" width="${W - SHAFT + 6}" height="10" fill="#F4EFE2"/>`).join("")}
    <rect x="${X - 12}" y="${ROOF - 14}" width="12" height="${4 * H + 14}" fill="#EDB23C"/><rect x="${X + W}" y="${ROOF - 14}" width="12" height="${4 * H + 14}" fill="#D49A28"/>
    <rect x="0" y="${bottom}" width="500" height="14" fill="#C3CBCB"/><rect x="0" y="${bottom + 14}" width="500" height="6" fill="#9FB0B8"/>`;
}
export const TOWER_VIEW = `0 0 500 ${ROOF + 4 * H + 20}`;
