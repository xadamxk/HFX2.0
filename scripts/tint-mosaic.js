/**
 * Generates tinted copies of an indexed-color mosaic PNG by rewriting its
 * palette. Each palette entry keeps its brightness relative to the base
 * mosaic's brightest entry and takes the hue of the target color.
 *
 * Usage:
 *   node scripts/tint-mosaic.js <base.png> <outDir> <name>=<#hex>[@peak] ...
 *
 * The target color is scaled so the brightest tile's strongest channel equals
 * `peak` (0-255, default 72), keeping every theme as dark as the original
 * HFMC mosaics. Use "white" as the color to write a neutral mosaic whose
 * brightest tile is white, for runtime tinting with
 * background-blend-mode: multiply.
 */
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
// Chunks needed to render the image as before; metadata (tEXt, pHYs) is dropped
const KEEP = new Set(["IHDR", "gAMA", "sRGB", "PLTE", "tRNS", "IDAT", "IEND"]);

const readChunks = (buffer) => {
  if (!buffer.subarray(0, 8).equals(SIGNATURE)) throw new Error("Not a PNG");
  const chunks = [];
  let offset = 8;
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString("ascii", offset + 4, offset + 8);
    chunks.push({
      type,
      data: buffer.subarray(offset + 8, offset + 8 + length),
    });
    offset += 12 + length;
  }
  return chunks;
};

const writeChunk = ({ type, data }) => {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlib.crc32(Buffer.concat([head.subarray(4), data])) >>> 0);
  return Buffer.concat([head, data, crc]);
};

const parseHex = (hex) => {
  const value = hex.replace(/^#/, "");
  if (!/^[0-9a-f]{6}$/i.test(value)) throw new Error(`Invalid color: ${hex}`);
  return [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16));
};

const [basePath, outDir, ...targets] = process.argv.slice(2);
if (!basePath || !outDir || targets.length === 0) {
  console.error(
    "Usage: node scripts/tint-mosaic.js <base.png> <outDir> <name>=<#hex>[@peak] ..."
  );
  process.exit(1);
}

const chunks = readChunks(fs.readFileSync(basePath));
const ihdr = chunks.find((chunk) => chunk.type === "IHDR").data;
if (ihdr[9] !== 3) throw new Error("Base mosaic must be an indexed-color PNG");
const palette = chunks.find((chunk) => chunk.type === "PLTE").data;

const brightness = [];
for (let i = 0; i < palette.length; i += 3) {
  brightness.push(Math.max(palette[i], palette[i + 1], palette[i + 2]));
}
const peak = Math.max(...brightness);

fs.mkdirSync(outDir, { recursive: true });
for (const target of targets) {
  const match = target.match(/^([\w-]+)=(#?[0-9a-f]{6}|white)(?:@(\d+))?$/i);
  if (!match) throw new Error(`Invalid target: ${target}`);
  const [, name, color, peakText] = match;
  const rgb = color === "white" ? [255, 255, 255] : parseHex(color);
  const targetPeak = color === "white" ? 255 : peakText ? Number(peakText) : 72;
  const scale = targetPeak / Math.max(...rgb);

  const tinted = Buffer.alloc(palette.length);
  brightness.forEach((value, index) => {
    rgb.forEach((channel, c) => {
      tinted[index * 3 + c] = Math.round(channel * scale * (value / peak));
    });
  });

  const output = Buffer.concat([
    SIGNATURE,
    ...chunks
      .filter((chunk) => KEEP.has(chunk.type))
      .map((chunk) =>
        writeChunk(
          chunk.type === "PLTE" ? { type: "PLTE", data: tinted } : chunk
        )
      ),
  ]);
  const outPath = path.join(outDir, `mosaic_${name}.png`);
  fs.writeFileSync(outPath, output);
  console.log(`Wrote ${outPath}`);
}
