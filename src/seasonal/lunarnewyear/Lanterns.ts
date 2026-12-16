import { applyLightStrand, BulbShape } from "../effects/LightStrand";
import { SEASONAL_SETTINGS } from "../settings";

export const LANTERN_PALETTE = "lantern";

const GOLD = "#e8b23a";

/** A round red paper lantern with gold caps, ribs and a tassel. */
export const LANTERN_BULB: BulbShape = {
  path: "M0 5.5 C5.2 5.5 7.2 8.4 7.2 12.5 C7.2 16.6 5.2 19.5 0 19.5 C-5.2 19.5 -7.2 16.6 -7.2 12.5 C-7.2 8.4 -5.2 5.5 0 5.5 Z",
  glow: { cy: 12.5, r: 15 },
  highlight: { cx: -3.4, cy: 9.6, rx: 1.3, ry: 2.4 },
  details: [
    // Ribs of the paper
    {
      d: "M-3.6 6 C-5.6 9 -5.6 16 -3.6 19 M3.6 6 C5.6 9 5.6 16 3.6 19 M0 5.6 L0 19.4",
      stroke: "#7a0f12",
      strokeWidth: 0.6,
      opacity: 0.45,
    },
    // Gold caps top and bottom, and the tassel
    { d: "M-4 4.2 H4 V6.4 H-4 Z", fill: GOLD },
    { d: "M-4 18.6 H4 V20.8 H-4 Z", fill: GOLD },
    { d: "M-0.7 20.8 H0.7 L1.4 26 H-1.4 Z", fill: GOLD, opacity: 0.9 },
  ],
};

/** [base colour, lit core colour] per lantern: mostly reds, with the odd gold one. */
const COLORS: [string, string][] = [
  ["#e8202a", "#ffb3a0"],
  ["#d61f26", "#ffa898"],
  ["#f0302a", "#ffc0a8"],
  ["#f2a900", "#fff1b8"],
  ["#e01b24", "#ffad9e"],
];

type Settings = Record<string, any>;

/** Red paper lanterns hanging along the top of each thread post. */
export function applyLanterns(settings: Settings): void {
  applyLightStrand({
    name: LANTERN_PALETTE,
    bulb: LANTERN_BULB,
    colors: COLORS,
    wireColor: "#5a1a14",
    socketColor: "#b8862b",
    // The Twinkle setting applies to every holiday's lights; unset means on
    twinkle: settings[SEASONAL_SETTINGS.TWINKLE] !== false,
  });
}
