// main.ts — entry for make.fun news-image-20261203: "Thursday 3 December 2026 — the world's news in one image".
//
// The picture is a 1024x1024 front page of 3 December 2026 (UTC day): a date masthead, a UTC timeline of the day,
// the day in numbers, region tabs with story counts, three illustrated hero stories, twelve illustrated cards,
// a pinned world map, a numbered "also on Thursday" list and a DATE CHECK box. It is drawn by this repository's own
// canvas code (poster/: scenes.js, poster.js, land.js, data.js) and rendered once to entry.png by tools/build.mjs;
// the run has no network, so this program only proves entry.png is a whole, in-limit PNG and copies it to /output.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const GATE = { maxBytes: 1_048_576, maxWidth: 1024, maxHeight: 1024 };
const SOURCE = new URL('./entry.png', import.meta.url);
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** CRC-32 (PNG polynomial), table built once. */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

interface PngReport { width: number; height: number; chunks: number; bytes: number }

/** Walks every chunk of a PNG, checking its CRC and that it ends with IEND; throws on the first fault. */
function inspectPng(buf: Buffer): PngReport {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (buf.length < 8 || !sig.every((v, i) => buf[i] === v)) throw new Error('entry.png does not start with the PNG signature');
  let at = 8;
  let chunks = 0;
  let width = 0;
  let height = 0;
  let sawIdat = false;
  for (;;) {
    if (at + 12 > buf.length) throw new Error(`entry.png is truncated at byte ${at}`);
    const len = buf.readUInt32BE(at);
    const type = buf.toString('latin1', at + 4, at + 8);
    if (at + 12 + len > buf.length) throw new Error(`chunk ${type} runs past the end of entry.png`);
    const want = buf.readUInt32BE(at + 8 + len);
    if (crc32(buf.subarray(at + 4, at + 8 + len)) !== want) throw new Error(`chunk ${type} has a bad CRC`);
    if (chunks === 0) {
      if (type !== 'IHDR') throw new Error('first chunk is not IHDR');
      width = buf.readUInt32BE(at + 8);
      height = buf.readUInt32BE(at + 12);
    }
    if (type === 'IDAT') sawIdat = true;
    chunks++;
    at += 12 + len;
    if (type === 'IEND') break;
  }
  if (!sawIdat) throw new Error('entry.png holds no image data (IDAT)');
  return { width, height, chunks, bytes: buf.length };
}

const png = readFileSync(SOURCE);
const report = inspectPng(png);
const faults: string[] = [];
if (report.bytes > GATE.maxBytes) faults.push(`${report.bytes} bytes > ${GATE.maxBytes}`);
if (report.width > GATE.maxWidth || report.height > GATE.maxHeight) faults.push(`${report.width}x${report.height} > ${GATE.maxWidth}x${GATE.maxHeight}`);
if (report.width < 1 || report.height < 1) faults.push('empty image');

copyFileSync(SOURCE, join(OUTPUT_DIR, 'entry.png'));
if (faults.length) console.error(`main.ts: copied entry.png, but the gate will refuse it: ${faults.join('; ')}`);
else console.log(`main.ts: entry.png ok (${report.width}x${report.height}, ${report.bytes} bytes, ${report.chunks} chunks) -> ${OUTPUT_DIR}/entry.png`);
