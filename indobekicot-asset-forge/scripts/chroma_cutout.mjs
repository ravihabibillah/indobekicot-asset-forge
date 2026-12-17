#!/usr/bin/env node
/**
 * Halo-free chroma-key (#0000FF blue, #00FF00 green, or #FF00FF magenta) cutout tool
 * using ffmpeg colorkey + full despill + 1px alpha matte choke to remove JPEG chroma fringes.
 *
 * Usage:
 *   node chroma_cutout.mjs <input_img> <output_png> [color=auto] [similarity=0.28] [blend=0.09] [--no-choke]
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const rawArgs = process.argv.slice(2);
const noChoke = rawArgs.includes('--no-choke');
const args = rawArgs.filter((a) => !a.startsWith('--'));
const [inPath, outPath, colorArg = 'auto', simArg = '0.28', blendArg = '0.09'] = args;

if (!inPath || !outPath) {
  console.error('Usage: node chroma_cutout.mjs <in_img> <out_png> [color=auto] [similarity=0.28] [blend=0.09] [--no-choke]');
  process.exit(1);
}

fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });

// Sample corner pixel RGB automatically when colorArg === 'auto'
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

const hexLower = keyHex.toLowerCase();
const rVal = parseInt(hexLower.slice(2, 4), 16) || 0;
const gVal = parseInt(hexLower.slice(4, 6), 16) || 0;
const bVal = parseInt(hexLower.slice(6, 8), 16) || 0;
const isGreen = gVal > 180 && rVal < 80 && bVal < 80;
const isBlue = bVal > 180 && rVal < 80 && gVal < 80;

const baseChain = [
  'format=rgba',
  `colorkey=${keyHex}:${simArg}:${blendArg}`,
  ...(isGreen ? ['despill=type=green:mix=1.0:expand=0'] : []),
  ...(isBlue ? ['despill=type=blue:mix=1.0:expand=0'] : []),
].join(',');

const ffmpegArgs = noChoke
  ? ['-y', '-v', 'error', '-i', inPath, '-vf', baseChain, outPath]
  : [
      '-y', '-v', 'error', '-i', inPath,
      '-filter_complex',
      `${baseChain},split[rgb][a];[a]alphaextract,erosion=coordinates=0x5A,gblur=sigma=0.45[ae];[rgb][ae]alphamerge`,
      outPath,
    ];

const res = spawnSync('ffmpeg', ffmpegArgs, { encoding: 'utf8' });

if (res.status !== 0) {
  console.error(`chroma_cutout failed for ${inPath}:`, res.stderr);
  process.exit(1);
}
console.log(`Cutout OK (${keyHex}${noChoke ? '' : ', choked'}): ${path.basename(inPath)} -> ${outPath}`);
