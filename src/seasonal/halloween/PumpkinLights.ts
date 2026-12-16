import {
  applyLightStrand,
  BulbShape,
  ellipsePath,
} from "../effects/LightStrand";

export const PUMPKIN_PALETTE = "pumpkin";

const FACE = "#ffe066";

/** A jack-o'-lantern: three overlapping lobes, a stem, ribs and a glowing carved face. */
export const PUMPKIN_BULB: BulbShape = {
  path: [
    ellipsePath(-3, 13, 4.6, 6.2),
    ellipsePath(3, 13, 4.6, 6.2),
    ellipsePath(0, 13, 4.2, 6.6),
  ].join(" "),
  glow: { cy: 13, r: 15 },
  highlight: { cx: -4.6, cy: 10.5, rx: 0.9, ry: 1.7 },
  details: [
    // Ribs between the lobes
    {
      d: "M-1.6 6.8 C-3 10 -3 16 -1.6 19.2 M1.6 6.8 C3 10 3 16 1.6 19.2",
      stroke: "#8a3306",
      strokeWidth: 0.6,
      opacity: 0.45,
    },
    // Stem
    { d: "M-1 4.6 L1 4.6 L1.6 7.2 L-1.1 7.2 Z", fill: "#4a6b2a" },
    // Carved face, glowing from inside: two eyes and a toothy grin
    { d: "M-4.3 11.4 L-1.5 11.4 L-2.9 8.9 Z", fill: FACE },
    { d: "M1.5 11.4 L4.3 11.4 L2.9 8.9 Z", fill: FACE },
    {
      d: "M-4.4 13.8 Q0 18.8 4.4 13.8 L2.7 14.9 L1.6 14 L0 15.2 L-1.6 14 L-2.7 14.9 Z",
      fill: FACE,
    },
  ],
};

/** [base colour, lit core colour] per bulb: mostly orange pumpkins, with a purple and a green one. */
const COLORS: [string, string][] = [
  ["#ff7a1a", "#ffd2a8"],
  ["#f26a00", "#ffc48f"],
  ["#8e44ad", "#d9b3ec"],
  ["#ff8c2e", "#ffdcb8"],
  ["#5fbf3a", "#cdf5b8"],
];

/** Jack-o'-lantern lights along the top of each thread post, and behind title bars. */
export function applyPumpkinLights(): void {
  applyLightStrand({
    name: PUMPKIN_PALETTE,
    bulb: PUMPKIN_BULB,
    colors: COLORS,
    wireColor: "#2b2b2b",
    socketColor: "#1a1a1a",
  });
}
