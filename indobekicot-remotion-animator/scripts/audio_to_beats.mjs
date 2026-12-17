#!/usr/bin/env node
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [, , audioPath, outJsonPath, thresholdArg] = process.argv;
if (!audioPath || !outJsonPath) {
  console.error('Usage: node audio_to_beats.mjs <input_audio.(mp3|wav|m4a|mp4)> <output_beats.json> [speechDbThreshold=-32]');
  process.exit(1);
}

const SPEECH_DB_THRESHOLD = Number(thresholdArg ?? -32);
const FPS = 30;
const SAMPLE_RATE = 15000;
const SAMPLES_PER_FRAME = SAMPLE_RATE / FPS; // exact 500 samples per 30fps frame

function decodeAudio(file) {
  return new Promise((resolve, reject) => {
    const proc = spawn('ffmpeg', [
      '-v', 'error', '-i', file,
      '-vn', '-ac', '1', '-ar', String(SAMPLE_RATE),
      '-f', 's16le', '-'
    ], { stdio: ['ignore', 'pipe', 'pipe'] });
    const chunks = [];
    let err = '';
    proc.stdout.on('data', (c) => chunks.push(c));
    proc.stderr.on('data', (c) => { err += c.toString(); });
    proc.on('close', (code) => {
      if (code !== 0) reject(new Error(`ffmpeg exited ${code}: ${err}`));
      else resolve(Buffer.concat(chunks));
    });
  });
}

async function main() {
  const pcm = await decodeAudio(audioPath);
  const totalSamples = Math.floor(pcm.length / 2);
  const totalFrames = Math.ceil(totalSamples / SAMPLES_PER_FRAME);

  const frames = [];
  let prevDb = -60;
  for (let f = 0; f < totalFrames; f++) {
    const start = f * SAMPLES_PER_FRAME;
    const end = Math.min(totalSamples, start + SAMPLES_PER_FRAME);
    let sumSq = 0;
    let peak = 0;
    const n = end - start;
    for (let i = start; i < end; i++) {
      const v = pcm.readInt16LE(i * 2) / 32768.0;
      const av = Math.abs(v);
      if (av > peak) peak = av;
      sumSq += v * v;
    }
    const rms = n > 0 ? Math.sqrt(sumSq / n) : 0;
    const db = rms > 1e-6 ? 20 * Math.log10(rms) : -60;
    const dDb = f > 0 ? db - prevDb : 0;
    prevDb = db;
    const speechActive = db > SPEECH_DB_THRESHOLD;
    const onset = dDb > 6.5 && db > SPEECH_DB_THRESHOLD + 4;
    frames.push({
      f,
      t: Number((f / FPS).toFixed(4)),
      db: Number(db.toFixed(2)),
      peak: Number(peak.toFixed(4)),
      dDb: Number(dDb.toFixed(2)),
      speechActive,
      onset
    });
  }

  // Merge contiguous speech ranges (bridging tiny 1-2 frame silence dips)
  const speechRanges = [];
  let curStart = null;
  let silentStreak = 0;
  for (const fr of frames) {
    if (fr.speechActive) {
      if (curStart === null) curStart = fr.f;
      silentStreak = 0;
    } else if (curStart !== null) {
      silentStreak++;
      if (silentStreak >= 3) {
        const end = fr.f - silentStreak + 1;
        if (end - curStart >= 3) speechRanges.push([curStart, end]);
        curStart = null;
        silentStreak = 0;
      }
    }
  }
  if (curStart !== null) speechRanges.push([curStart, totalFrames]);

  // Build 4-frame binary lip-sync open intervals inside speech ranges
  const mouthOpenRanges = [];
  for (const [rs, re] of speechRanges) {
    for (let f = rs; f < re; f += 8) {
      mouthOpenRanges.push([f, Math.min(re, f + 4)]);
    }
  }

  // Filter audio onset frames (minimum 4f spacing for snapping cuts/props)
  const onsetFrames = [];
  for (const fr of frames) {
    if (fr.onset && (!onsetFrames.length || fr.f - onsetFrames[onsetFrames.length - 1] >= 4)) {
      onsetFrames.push(fr.f);
    }
  }

  // Compute smoothed 30FPS jawOpenness (0..1) for audio_procedural CartoonMouthOverlay lip-sync
  const activeDbs = frames.filter((x) => x.speechActive).map((x) => x.db).sort((a, b) => a - b);
  const floorDb = activeDbs.length ? Math.min(SPEECH_DB_THRESHOLD + 4, activeDbs[Math.floor(activeDbs.length * 0.08)]) : -28;
  const ceilDb = activeDbs.length ? Math.max(floorDb + 10, activeDbs[Math.floor(activeDbs.length * 0.94)]) : -9.5;
  const rawOpen = frames.map((fr) => {
    if (fr.db <= SPEECH_DB_THRESHOLD + 2) return 0;
    const norm = Math.max(0, Math.min(1, (fr.db - floorDb) / Math.max(6, ceilDb - floorDb)));
    return Math.pow(norm, 1.15);
  });
  const articulated = rawOpen.map((v, i) => {
    if (v <= 0.02) return 0;
    const prev = rawOpen[Math.max(0, i - 1)];
    const next = rawOpen[Math.min(rawOpen.length - 1, i + 1)];
    if (v < prev && v < next) return Math.max(0.08, v * 0.72);
    if (v > prev && v > next) return Math.min(1, v * 1.12);
    return v;
  });
  const jawOpenness = articulated.map((v, i) => {
    if (frames[i].db <= SPEECH_DB_THRESHOLD + 0.5) return 0;
    const p = articulated[Math.max(0, i - 1)];
    const n = articulated[Math.min(articulated.length - 1, i + 1)];
    return Number(Math.max(0, Math.min(1, 0.2 * p + 0.6 * v + 0.2 * n)).toFixed(3));
  });

  const out = {
    sourceFile: path.basename(audioPath),
    fps: FPS,
    durationInFrames: totalFrames,
    durationSeconds: Number((totalFrames / FPS).toFixed(3)),
    speechDbThreshold: SPEECH_DB_THRESHOLD,
    speechActivePct: Number(((100 * frames.filter(x => x.speechActive).length) / Math.max(1, totalFrames)).toFixed(1)),
    speechRanges,
    lipSync4fOpenRanges: mouthOpenRanges,
    audioOnsetFrames: onsetFrames,
    jawOpenness,
    frames
  };

  const resolvedOut = path.resolve(outJsonPath);
  fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });
  fs.writeFileSync(resolvedOut, JSON.stringify(out, null, 2));

  // Also emit lightweight audio-envelope.json beside output for compact Remotion bundling
  const envelopePath = path.join(path.dirname(resolvedOut), 'audio-envelope.json');
  fs.writeFileSync(
    envelopePath,
    JSON.stringify({ fps: FPS, durationInFrames: totalFrames, openness: jawOpenness })
  );
  console.log(`Extracted 30FPS audio beats: ${totalFrames}f (${out.durationSeconds}s) | speech=${out.speechActivePct}% | ranges=${speechRanges.length} | onsets=${onsetFrames.length} -> ${outJsonPath}`);
  console.log(`Wrote compact jaw openness envelope -> ${envelopePath}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
