import { Util } from "../../core/Util";
import { applyLightStrand, BulbShape } from "../effects/LightStrand";

export const OMNI_PALETTE = "omni";

// The emote is 34x24; shown 22px wide, hanging just under the socket
const WIDTH = 22;
const HEIGHT = (24 / 34) * WIDTH;

/** Omni's head in place of a bulb, with a coloured glow twinkling behind it. */
export function omniBulb(): BulbShape {
  return {
    image: {
      href: Util.getURL("/assets/seasonal/omni.png"),
      x: -WIDTH / 2,
      y: 4.5,
      width: WIDTH,
      height: Number(HEIGHT.toFixed(1)),
    },
    glow: { cy: 12, r: 15 },
  };
}

/** Glow colours per head: gold, HF purple, pink, blue and green. */
const COLORS: [string, string][] = [
  ["#f5c542", "#fff1b8"],
  ["#9b59d0", "#e2c6f5"],
  ["#ff6fae", "#ffd6ea"],
  ["#2f7bff", "#c8dcff"],
  ["#18d455", "#c2ffd2"],
];

/** A string of Omni heads along the top of each thread post, and behind title bars. */
export function applyOmniLights(): void {
  applyLightStrand({
    name: OMNI_PALETTE,
    bulb: omniBulb(),
    colors: COLORS,
    wireColor: "#4d2f5d",
    socketColor: "#2b2b2b",
  });
}
