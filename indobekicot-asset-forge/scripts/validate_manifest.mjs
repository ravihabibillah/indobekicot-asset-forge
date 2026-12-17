#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const manifestPath = process.argv[2];
if (!manifestPath) {
  console.error('Usage: node validate_manifest.mjs <path/to/asset-manifest.json> [--check-files]');
  process.exit(1);
}
const checkFiles = process.argv.includes('--check-files');

let data;
try {
  data = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
} catch (err) {
  console.error(`FAIL: Cannot read/parse JSON at ${manifestPath}: ${err.message}`);
  process.exit(1);
}

const errors = [];
const warnings = [];
const baseDir = path.dirname(path.resolve(manifestPath));

function requireField(obj, key, ctx) {
  if (obj == null || obj[key] === undefined || obj[key] === null || obj[key] === '') {
    errors.push(`Missing required field "${key}" in ${ctx}`);
  }
}

requireField(data, 'schemaVersion', 'root');
requireField(data, 'projectSlug', 'root');
requireField(data, 'title', 'root');
requireField(data, 'archetype', 'root');
requireField(data, 'eyeSystemMode', 'root');

const validArchetypes = ['archetype_a_2d_cutout', 'archetype_b_scene_locked_ai', 'archetype_c_hybrid_collage'];
if (data.archetype && !validArchetypes.includes(data.archetype)) {
  errors.push(`Invalid archetype "${data.archetype}". Expected one of: ${validArchetypes.join(', ')}`);
}
const validEyeModes = ['remotion_procedural_overlay', 'baked_in_image'];
if (data.eyeSystemMode && !validEyeModes.includes(data.eyeSystemMode)) {
  errors.push(`Invalid eyeSystemMode "${data.eyeSystemMode}". Expected: ${validEyeModes.join(', ')}`);
}

const assets = data.assets || {};
const allIds = new Set();

function registerId(id, ctx) {
  if (!id) { errors.push(`Missing id in ${ctx}`); return; }
  if (allIds.has(id)) errors.push(`Duplicate asset id "${id}" in ${ctx}`);
  allIds.add(id);
}

function checkPrompts(item, ctx) {
  if (!item.promptNanoBanana || item.promptNanoBanana.trim().length < 15) {
    errors.push(`Missing/too-short promptNanoBanana in ${ctx}`);
  }
  if (!item.promptUniversal || item.promptUniversal.trim().length < 15) {
    errors.push(`Missing/too-short promptUniversal in ${ctx}`);
  }
}

function checkAnchor(anchor, ctx) {
  if (typeof anchor.x !== 'number' || anchor.x < 0 || anchor.x > 1) {
    errors.push(`Anchor x must be normalized [0..1] in ${ctx}`);
  }
  if (typeof anchor.y !== 'number' || anchor.y < 0 || anchor.y > 1) {
    errors.push(`Anchor y must be normalized [0..1] in ${ctx}`);
  }
}

function checkFileExists(relFile, ctx) {
  if (!relFile) { errors.push(`Missing file path in ${ctx}`); return; }
  if (checkFiles) {
    const abs = path.resolve(baseDir, relFile);
    if (!fs.existsSync(abs)) errors.push(`File not found on disk: ${abs} (${ctx})`);
  }
}

// 1. Backgrounds
const bgs = assets.backgrounds || [];
if (bgs.length === 0 && (assets.scenePlates || []).length === 0) {
  errors.push('Manifest must contain at least one background or scenePlate.');
}
for (const bg of bgs) {
  const ctx = `background:${bg.id || '?'}`;
  registerId(bg.id, ctx);
  checkFileExists(bg.file, ctx);
  checkPrompts(bg, ctx);
}

// 2. Scene Plates (Archetype B)
for (const sp of (assets.scenePlates || [])) {
  const ctx = `scenePlate:${sp.id || '?'}`;
  registerId(sp.id, ctx);
  checkFileExists(sp.file, ctx);
  checkPrompts(sp, ctx);
  if (Array.isArray(sp.eyeAnchors)) {
    sp.eyeAnchors.forEach((a, idx) => checkAnchor(a, `${ctx}.eyeAnchors[${idx}]`));
  }
}

// 3. Characters
const chars = assets.characters || [];
if (chars.length === 0 && (assets.scenePlates || []).length === 0) {
  warnings.push('No cutout characters defined (OK only if pure scenePlate episode).');
}
for (const ch of chars) {
  const ctx = `character:${ch.id || '?'}`;
  registerId(ch.id, ctx);
  requireField(ch, 'species', ctx);
  requireField(ch, 'role', ctx);
  const sprites = ch.sprites || {};
  const keys = Object.keys(sprites);
  if (keys.length === 0) {
    errors.push(`Character ${ch.id} has zero sprites.`);
  }
  const nonSpeakingRoles = new Set(['ambient_cameo', 'human_hand', 'human_host']);
  if (sprites.side_neutral && !sprites.side_mouth_open && !nonSpeakingRoles.has(ch.role)) {
    warnings.push(`Character ${ch.id} has side_neutral but no side_mouth_open (needed for 4-frame binary lip-sync if speaking).`);
  }
  for (const [sKey, sp] of Object.entries(sprites)) {
    const sCtx = `${ctx}.sprites.${sKey}`;
    checkFileExists(sp.file, sCtx);
    checkPrompts(sp, sCtx);
    if (data.eyeSystemMode === 'remotion_procedural_overlay' && !nonSpeakingRoles.has(ch.role)) {
      if (!Array.isArray(sp.eyeAnchors) || sp.eyeAnchors.length === 0) {
        if (!sKey.startsWith('rear')) {
          warnings.push(`${sCtx} has no eyeAnchors defined (needed for procedural 2D cartoon eyes).`);
        }
      } else {
        sp.eyeAnchors.forEach((a, idx) => checkAnchor(a, `${sCtx}.eyeAnchors[${idx}]`));
      }
    }
    if (ch.wearsRoleMarker && sp.hatAnchor) {
      checkAnchor(sp.hatAnchor, `${sCtx}.hatAnchor`);
    }
    if (sp.referenceSprite && !sprites[sp.referenceSprite]) {
      errors.push(`${sCtx} references unknown sibling sprite "${sp.referenceSprite}".`);
    }
  }
}

// 4. Props & VFX
for (const p of [...(assets.props || []), ...(assets.vfx || [])]) {
  const ctx = `prop/vfx:${p.id || '?'}`;
  registerId(p.id, ctx);
  if (!p.proceduralOnly) {
    checkFileExists(p.file, ctx);
    checkPrompts(p, ctx);
  }
}

console.log(`Manifest validation for ${manifestPath}:`);
console.log(`  Backgrounds: ${bgs.length} | ScenePlates: ${(assets.scenePlates||[]).length} | Characters: ${chars.length} | Props: ${(assets.props||[]).length} | VFX: ${(assets.vfx||[]).length}`);
if (warnings.length) {
  console.log(`\nWARNINGS (${warnings.length}):`);
  for (const w of warnings) console.log(`  - ${w}`);
}
if (errors.length) {
  console.error(`\nERRORS (${errors.length}):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log('\nPASS: asset-manifest.json is valid and ready for generation / Remotion animation.');
