#!/usr/bin/env node
/**
 * Clean chroma-key (#00FF00 green or #FF00FF magenta) cutout tool using ffmpeg chromakey + despill.
 * Usage: node chroma_cutout.mjs <input_img> <output_png> [color=0x00FF00] [similarity=0.22] [blend=0.06]
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [, , inPath, outPath, colorArg = '0x00FF00', simArg = '0.24', blendArg = '0.07'] = process.argv;
if (!inPath || !outPath) {
  console.error('Usage: node chroma_cutout.mjs <in_img> <out_png> [color=0x00FF00] [similarity=0.24] [blend=0.07]');
  process.exit(1);
}

fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });

// Sample corner pixel RGB automatically if colorArg === 'auto'
let keyHex = colorArg;
if (colorArg === 'auto') {
  const probe = spawnSync('ffmpeg', [
    '-v', 'error', '-i', inPath, '-vf', 'crop=8:8:4:4,scale=1:1',
    '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'
  ]);
  if (probe.status === 0 && probe.stdout.length >= 3) {
    const r = probe.stdout[0].toString(16).padStart(2, '0');
    const g = probe.stdout[1].toString(16).padStart(2, '0');
    const b = probe.stdout[2].toString(16).padStart(2, '0');
    keyHex = `0x${r}${g}${b}`;
  } else {
    keyHex = '0x00FF00';
  }
}

// Use colorkey + smart despill for green/blue chroma screens
const hexLower = keyHex.toLowerCase();
const rVal = parseInt(hexLower.slice(2, 4), 16) || 0;
const gVal = parseInt(hexLower.slice(4, 6), 16) || 0;
const bVal = parseInt(hexLower.slice(6, 8), 16) || 0;
const isGreen = gVal > 180 && rVal < 80 && bVal < 80;
const isBlue = bVal > 180 && rVal < 80 && gVal < 80;
const filters = [
  'format=rgba',
  `colorkey=${keyHex}:${simArg}:${blendArg}`,
  ...(isGreen ? ['despill=type=green:mix=0.5:expand=0'] : []),
  ...(isBlue ? ['despill=type=blue:mix=0.45:expand=0'] : []),
];

const res = spawnSync('ffmpeg', [
  '-y', '-v', 'error', '-i', inPath,
  '-vf', filters.join(','),
  outPath
], { encoding: 'utf8' });

if (res.status !== 0) {
  console.error(`chroma_cutout failed for ${inPath}:`, res.stderr);
  process.exit(1);
}
console.log(`Cutout OK (${keyHex}): ${path.basename(inPath)} -> ${outPath}`);
