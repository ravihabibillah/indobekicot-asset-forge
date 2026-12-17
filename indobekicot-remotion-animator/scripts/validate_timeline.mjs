#!/usr/bin/env node
import fs from 'node:fs';

const [, , timelinePath, manifestPath] = process.argv;
if (!timelinePath || !manifestPath) {
  console.error('Usage: node validate_timeline.mjs <timeline.json> <asset-manifest.json>');
  process.exit(1);
}

const timeline = JSON.parse(fs.readFileSync(timelinePath, 'utf8'));
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

const errors = [];
const warnings = [];

if (timeline.fps !== 30) errors.push(`Timeline fps must be 30 (got ${timeline.fps}).`);
if (timeline.width !== 1080 || timeline.height !== 1920) {
  warnings.push(`Canvas is ${timeline.width}x${timeline.height}; Indobekicot standard is 1080x1920.`);
}
if (!Number.isInteger(timeline.durationInFrames) || timeline.durationInFrames <= 0) {
  errors.push(`Invalid durationInFrames: ${timeline.durationInFrames}`);
}

// Index manifest assets
const bgIds = new Set([
  ...(manifest.assets?.backgrounds || []).map(x => x.id),
  ...(manifest.assets?.scenePlates || []).map(x => x.id)
]);
const charMap = new Map((manifest.assets?.characters || []).map(c => [c.id, c]));
const propIds = new Set([
  ...(manifest.assets?.props || []).map(x => x.id),
  ...(manifest.assets?.vfx || []).map(x => x.id)
]);

const validEyeStates = new Set([
  'neutral', 'shocked', 'angry', 'deadpan_smug', 'skeptical', 'crying_teary',
  'resigned_closed', 'heart_eyes', 'hypnotized_spiral', 'zombie_starburst', 'dead_x', 'overheated_dizzy'
]);
const validBrows = new Set(['none', 'flat', 'angry', 'worried', 'skeptical', 'smug']);

// Check scenes continuity
const scenes = timeline.scenes || [];
if (scenes.length === 0) errors.push('Timeline has zero scenes.');
let cursor = 0;
for (let i = 0; i < scenes.length; i++) {
  const sc = scenes[i];
  const ctx = `scene[${i}]:${sc.id || '?'}`;
  if (!Number.isInteger(sc.startFrame) || !Number.isInteger(sc.durationInFrames) || sc.durationInFrames <= 0) {
    errors.push(`Invalid startFrame/durationInFrames in ${ctx}`);
  }
  if (sc.startFrame !== cursor) {
    warnings.push(`${ctx} starts at f${sc.startFrame}, expected contiguous f${cursor} (gap or overlap).`);
  }
  cursor = sc.startFrame + sc.durationInFrames;

  const stype = sc.sceneType || 'stage';
  if (stype === 'stage' && sc.background?.assetId && !bgIds.has(sc.background.assetId)) {
    errors.push(`Unknown background assetId "${sc.background.assetId}" in ${ctx}`);
  }

  for (const act of (sc.actors || [])) {
    const actx = `${ctx}.actor:${act.id || '?'}`;
    const ch = charMap.get(act.characterId);
    if (!ch) {
      errors.push(`Unknown characterId "${act.characterId}" in ${actx}`);
      continue;
    }
    if (!ch.sprites?.[act.sprite]) {
      errors.push(`Character "${act.characterId}" has no sprite "${act.sprite}" in ${actx}`);
    }
    if (act.lipSync?.openSprite && !ch.sprites?.[act.lipSync.openSprite]) {
      errors.push(`lipSync.openSprite "${act.lipSync.openSprite}" missing on "${act.characterId}" in ${actx}`);
    }
    if (act.motion?.screamSprite && !ch.sprites?.[act.motion.screamSprite]) {
      errors.push(`motion.screamSprite "${act.motion.screamSprite}" missing on "${act.characterId}" in ${actx}`);
    }
    for (const ek of (act.eyeTimeline || [])) {
      if (!validEyeStates.has(ek.state)) errors.push(`Invalid eye state "${ek.state}" in ${actx}`);
      if (ek.brow && !validBrows.has(ek.brow)) errors.push(`Invalid brow "${ek.brow}" in ${actx}`);
    }
  }

  for (const pr of (sc.props || [])) {
    if (pr.assetId && !propIds.has(pr.assetId)) {
      errors.push(`Unknown prop assetId "${pr.assetId}" in ${ctx}`);
    }
  }
  for (const vx of (sc.vfx || [])) {
    if (vx.type === 'screen_sprite' && (!vx.assetId || !propIds.has(vx.assetId))) {
      errors.push(`screen_sprite VFX missing valid assetId "${vx.assetId}" in ${ctx}`);
    }
  }
}

if (cursor !== timeline.durationInFrames) {
  warnings.push(`Scenes end at f${cursor}, but durationInFrames is ${timeline.durationInFrames}.`);
}

// Check subtitles pacing
const subs = timeline.subtitles || [];
let subDurSum = 0;
let prevEnd = 0;
for (let i = 0; i < subs.length; i++) {
  const s = subs[i];
  if (s.endFrame <= s.startFrame) errors.push(`Subtitle[${i}] "${s.text}" has endFrame <= startFrame.`);
  if (s.startFrame < prevEnd) warnings.push(`Subtitle[${i}] "${s.text}" overlaps previous subtitle.`);
  if (s.text.trim().split(/\s+/).length > 3) {
    warnings.push(`Subtitle[${i}] "${s.text}" has >3 words; Indobekicot standard is 1-word beats.`);
  }
  subDurSum += (s.endFrame - s.startFrame);
  prevEnd = s.endFrame;
}
const avgSubF = subs.length ? (subDurSum / subs.length).toFixed(1) : '0';

console.log(`Timeline validation for ${timelinePath}:`);
console.log(`  Duration: ${timeline.durationInFrames}f (${(timeline.durationInFrames / 30).toFixed(2)}s @30fps) | Scenes: ${scenes.length} | Subtitles: ${subs.length} (avg ${avgSubF}f/beat)`);
if (warnings.length) {
  console.log(`\nWARNINGS (${warnings.length}):`);
  for (const w of warnings) console.log(`  - ${w}`);
}
if (errors.length) {
  console.error(`\nERRORS (${errors.length}):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log('\nPASS: timeline.json is valid and ready for Remotion rendering.');
