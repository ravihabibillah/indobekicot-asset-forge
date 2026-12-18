#!/usr/bin/env node
/**
 * Zero-dependency validator for Indobekicot script.json (v1.0).
 * Enforces hook speed, banned AI-slop/textbook phrases, 30FPS speaking-rate budget,
 * 4-second beat density, brand compliance (no hijab woman host, neon beanie protagonist),
 * valid downstream Remotion enums, and Perfect Loop syntax.
 *
 * Usage:
 *   node .agents/skills/indobekicot-script-writer/scripts/validate_script.mjs projects/<slug>/script.json
 */

import fs from 'node:fs';
import path from 'node:path';

const ALLOWED_FORMATS = new Set([
  'second_person_roleplay',
  'in_medias_res_banter',
  'dark_natgeo_doc',
  'myth_buster_interview',
  'tutorial_or_biopic',
]);

const ALLOWED_ARCHETYPES = new Set([
  'archetype_a_2d_cutout',
  'archetype_b_scene_locked_ai',
  'archetype_c_hybrid_meme',
]);

const ALLOWED_ENDINGS = new Set([
  'perfect_loop',
  'cutoff_scream',
  'deadpan_aftermath',
  'timecard_dark_payoff',
  'delayed_reveal',
]);

const ALLOWED_HOOK_FORMULAS = new Set([
  'in_medias_res_argument',
  'second_person_brutal_rule',
  'name_vs_reality_irony',
  'shocking_concrete_action',
  'naive_myth_slam',
  'human_routine_disaster',
]);

const ALLOWED_ROLES = new Set([
  'protagonist',
  'antagonist',
  'sidekick',
  'prey',
  'human_hand',
  'ambient_cameo',
]);

const ALLOWED_SCENE_TYPES = new Set(['stage', 'timecard', 'comment_card', 'cutaway_video']);
const ALLOWED_TRANSITIONS = new Set(['punch_zoom_out', 'cut', 'slide_left', 'slide_right']);
const ALLOWED_COLOR_GRADES = new Set([
  'normal',
  'night_blue',
  'wildfire_orange',
  'crimson_horror',
  'dark_moody',
]);

const ALLOWED_EYE_STATES = new Set([
  'neutral',
  'shocked',
  'angry',
  'deadpan_smug',
  'skeptical',
  'crying_teary',
  'resigned_closed',
  'heart_eyes',
  'hypnotized_spiral',
  'zombie_starburst',
  'dead_x',
  'overheated_dizzy',
]);

const ALLOWED_MOTION_PRESETS = new Set([
  'none',
  'swim_bob',
  'chuckle_bounce',
  'bob_walk',
  'rigid_tumble',
  'hit_shake',
  'deadpan_snap_zoom',
  'silhouette_morph',
  'ambient_cameo',
  'flash_speedster',
  'capillary_soak_fill',
  'physical_slice_split',
  'part_highlight',
  'ken_burns_push',
  'foreground_dof_passby',
  'horizontal_flip_react',
]);

const ALLOWED_VFX = new Set([
  'speedlines',
  'flow_lines',
  'anger_vein',
  'stink_aura',
  'hearts_fountain',
  'dizzy_stars',
  'snow',
  'embers',
  'spores',
  'film_countdown',
  'red_x',
  'kda_badge',
  'minecraft_smoke',
  'screen_sprite',
]);

const BANNED_OPENINGS = [
  /^halo\s+guys\b/i,
  /^hai\s+semuanya\b/i,
  /^tahukah\s+(kamu|kalian)\b/i,
  /^pernahkah\s+(kamu|kalian)\b/i,
  /^di\s+video\s+kali\s+ini\b/i,
  /^selamat\s+datang\b/i,
  /^mari\s+kita\s+bahas\b/i,
  /^hey\s+guys\b/i,
  /^did\s+you\s+know\b/i,
  /^have\s+you\s+ever\s+wondered\b/i,
  /^in\s+today'?s\s+video\b/i,
  /^welcome\s+back\b/i,
  /^let'?s\s+talk\s+about\b/i,
  /^believe\s+it\s+or\s+not\b/i,
];

const BANNED_CLOSINGS = [
  /\bkesimpulannya\b/i,
  /\bjangan\s+lupa\s+(like|subscribe|komen)\b/i,
  /\bsemoga\s+bermanfaat\b/i,
  /\bin\s+conclusion\b/i,
  /\bdon'?t\s+forget\s+to\s+like\b/i,
  /\bthanks\s+for\s+watching\b/i,
  /\blet\s+me\s+know\s+in\s+the\s+comments\b/i,
];

const FORBIDDEN_HOST_REGEX = /\b(hijab|jilbab|kerudung|indobekicot_hijab_woman|pink\s+beret|baret\s+pink)\b/i;

function countWords(text) {
  if (!text || typeof text !== 'string') return 0;
  return text
    .replace(/\[[^\]]*\]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function main() {
  const inputPath = process.argv[2];
  if (!inputPath) {
    console.error('Usage: node validate_script.mjs <path/to/script.json>');
    process.exit(1);
  }

  const resolved = path.resolve(inputPath);
  if (!fs.existsSync(resolved)) {
    console.error(`ERROR: File not found: ${resolved}`);
    process.exit(1);
  }

  let data;
  try {
    data = JSON.parse(fs.readFileSync(resolved, 'utf8'));
  } catch (err) {
    console.error(`ERROR: Invalid JSON in ${resolved}: ${err.message}`);
    process.exit(1);
  }

  const errors = [];
  const warnings = [];

  // 1. Top-level fields
  if (!data.projectSlug || typeof data.projectSlug !== 'string') {
    errors.push('Missing or invalid projectSlug');
  }
  if (!data.title || typeof data.title !== 'string') {
    errors.push('Missing or invalid title');
  }
  if (!['id', 'en'].includes(data.language)) {
    errors.push(`Invalid language "${data.language}" (expected "id" or "en")`);
  }
  if (!ALLOWED_FORMATS.has(data.format)) {
    errors.push(`Invalid format "${data.format}"`);
  }
  if (!ALLOWED_ARCHETYPES.has(data.archetype)) {
    errors.push(`Invalid archetype "${data.archetype}"`);
  }
  if (!ALLOWED_ENDINGS.has(data.endingType)) {
    errors.push(`Invalid endingType "${data.endingType}"`);
  }
  if (typeof data.targetDurationSec !== 'number' || data.targetDurationSec < 10 || data.targetDurationSec > 65) {
    errors.push(`targetDurationSec (${data.targetDurationSec}) must be a number between 10 and 65 seconds`);
  }

  // 2. Hook validation
  if (!data.hook || typeof data.hook.winner !== 'string' || !data.hook.winner.trim()) {
    errors.push('Missing hook.winner');
  } else {
    if (!ALLOWED_HOOK_FORMULAS.has(data.hook.formula)) {
      errors.push(`Invalid hook.formula "${data.hook.formula}"`);
    }
    const hookWords = countWords(data.hook.winner);
    if (hookWords > 16) {
      errors.push(`Hook too long (${hookWords} words; max 14 ideal / 16 hard cap to land inside <=3.5s)`);
    } else if (hookWords > 14) {
      warnings.push(`Hook is ${hookWords} words (aim for <=14 words so it punches before 3.5s)`);
    }
    for (const rx of BANNED_OPENINGS) {
      if (rx.test(data.hook.winner.trim())) {
        errors.push(`Hook uses banned generic opening matching ${rx}: "${data.hook.winner}"`);
      }
    }
    if (!Array.isArray(data.hook.alternates) || data.hook.alternates.length < 2) {
      warnings.push('Provide at least 2 alternate hooks in hook.alternates for A/B testing');
    }
  }

  // 3. Cast & Brand Guardrails
  const castIds = new Set();
  let hasProtagonist = false;
  if (!Array.isArray(data.cast) || data.cast.length === 0) {
    errors.push('cast must be a non-empty array');
  } else {
    for (const c of data.cast) {
      if (!c.id) errors.push('Cast member missing id');
      castIds.add(c.id);
      if (!ALLOWED_ROLES.has(c.role)) {
        errors.push(`Cast "${c.id}" has invalid role "${c.role}"`);
      }
      if (c.wearsRoleMarker === 'protagonist') {
        hasProtagonist = true;
        if (!['neon_green', 'neon_blue'].includes(c.beanieColor)) {
          errors.push(`Protagonist "${c.id}" must set beanieColor to "neon_green" or "neon_blue" (brand rule)`);
        }
      }
      const castBlob = JSON.stringify(c);
      if (FORBIDDEN_HOST_REGEX.test(castBlob)) {
        errors.push(`Brand violation in cast "${c.id}": hijab woman host or pink beret is permanently disallowed`);
      }
    }
  }
  if (!hasProtagonist) {
    warnings.push('No cast member has wearsRoleMarker: "protagonist" (confirm if protagonist beanie is intentionally omitted)');
  }

  // 4. Clean VO Text & Global Banned Phrases / Brand Scan
  if (!data.cleanVoText || typeof data.cleanVoText !== 'string') {
    errors.push('Missing cleanVoText (copy-paste TTS spoken script)');
  } else {
    if (/\[(?:SFX|EYE|MOTION|VFX|SCENE)/i.test(data.cleanVoText)) {
      errors.push('cleanVoText contains stage direction brackets ([SFX]/[EYE]/[SCENE]) — must be pure spoken text');
    }
    for (const rx of BANNED_OPENINGS) {
      if (rx.test(data.cleanVoText.trim())) {
        errors.push(`cleanVoText opens with banned cliché matching ${rx}`);
      }
    }
    for (const rx of BANNED_CLOSINGS) {
      if (rx.test(data.cleanVoText)) {
        errors.push(`cleanVoText contains banned generic outro matching ${rx}`);
      }
    }
  }

  const fullTextBlob = JSON.stringify(data.scenes ?? []);
  if (FORBIDDEN_HOST_REGEX.test(fullTextBlob)) {
    errors.push('Brand violation in scenes: references prohibited hijab woman host or pink beret');
  }

  // 5. Scenes, Speaking Rate & Beat Density
  let totalSceneWords = 0;
  let totalEstSec = 0;

  if (!Array.isArray(data.scenes) || data.scenes.length < 3) {
    errors.push('scenes must contain at least 3 beats');
  }
  if (Array.isArray(data.scenes)) {
    data.scenes.forEach((sc, idx) => {
      const tag = `scene[${idx}] (${sc.id ?? 'unnamed'})`;
      if (!ALLOWED_SCENE_TYPES.has(sc.sceneType ?? 'stage')) {
        errors.push(`${tag}: invalid sceneType "${sc.sceneType}"`);
      }
      if (!ALLOWED_TRANSITIONS.has(sc.transitionIn ?? 'cut')) {
        errors.push(`${tag}: invalid transitionIn "${sc.transitionIn}"`);
      }
      if (sc.colorGrade && !ALLOWED_COLOR_GRADES.has(sc.colorGrade)) {
        errors.push(`${tag}: invalid colorGrade "${sc.colorGrade}"`);
      }
      if (typeof sc.estimatedDurationSec === 'number') {
        totalEstSec += sc.estimatedDurationSec;
      }

      let sceneWords = 0;
      if (Array.isArray(sc.lines)) {
        for (const line of sc.lines) {
          sceneWords += countWords(line.text);
          if (
            line.speaker &&
            !['narrator', 'netizen', 'meme_clip', 'announcer'].includes(line.speaker) &&
            !castIds.has(line.speaker)
          ) {
            warnings.push(`${tag}: speaker "${line.speaker}" is not listed in cast[] (or standard narrator/netizen/meme_clip/announcer)`);
          }
        }
      }
      totalSceneWords += sceneWords;

      // Check 4-second beat density (warn if > 24 words in a single scene without multiple actingCues/vfx/sfx)
      const cueCount =
        (Array.isArray(sc.actingCues) ? sc.actingCues.length : 0) +
        (Array.isArray(sc.vfx) ? sc.vfx.length : 0) +
        (Array.isArray(sc.sfx) ? sc.sfx.length : 0);
      if (sceneWords > 24 && cueCount < 2) {
        warnings.push(`${tag}: ${sceneWords} words with only ${cueCount} visual/audio cues — split or add a 4-second beat shift`);
      }

      // Validate actingCues enums
      if (Array.isArray(sc.actingCues)) {
        for (const cue of sc.actingCues) {
          if (cue.characterId && !castIds.has(cue.characterId)) {
            errors.push(`${tag}: actingCue references unknown characterId "${cue.characterId}"`);
          }
          if (cue.eyeState && !ALLOWED_EYE_STATES.has(cue.eyeState)) {
            errors.push(`${tag}: invalid eyeState "${cue.eyeState}"`);
          }
          if (cue.motionPreset && !ALLOWED_MOTION_PRESETS.has(cue.motionPreset)) {
            errors.push(`${tag}: invalid motionPreset "${cue.motionPreset}"`);
          }
        }
      }

      // Validate VFX enums
      if (Array.isArray(sc.vfx)) {
        for (const v of sc.vfx) {
          if (!ALLOWED_VFX.has(v)) {
            errors.push(`${tag}: invalid vfx type "${v}"`);
          }
        }
      }
    });
  }

  // Speaking rate check (measured across 22 Indobekicot videos: 3.2-3.9 w/s sweet spot)
  const voWords = countWords(data.cleanVoText);
  const effectiveWords = voWords || totalSceneWords;
  if (typeof data.targetDurationSec === 'number' && data.targetDurationSec > 0) {
    const wps = effectiveWords / data.targetDurationSec;
    if (wps < 2.4 || wps > 4.6) {
      errors.push(
        `Speaking rate ${wps.toFixed(2)} words/sec (${effectiveWords} words / ${data.targetDurationSec}s) is outside Indobekicot bounds (2.4–4.6 w/s; sweet spot 3.2–3.9 w/s)`
      );
    } else if (wps < 2.9 || wps > 4.2) {
      warnings.push(
        `Speaking rate ${wps.toFixed(2)} words/sec (${effectiveWords} words / ${data.targetDurationSec}s) — ideal Indobekicot sweet spot is 3.2–3.9 w/s`
      );
    }
  }

  if (totalEstSec > 0 && typeof data.targetDurationSec === 'number') {
    const drift = Math.abs(totalEstSec - data.targetDurationSec);
    if (drift > 5) {
      warnings.push(`Sum of scene estimatedDurationSec (${totalEstSec.toFixed(1)}s) drifts from targetDurationSec (${data.targetDurationSec}s) by ${drift.toFixed(1)}s`);
    }
  }

  // 6. Perfect Loop check
  if (data.endingType === 'perfect_loop') {
    if (!data.loopBridgeCheck?.closingConnector || !data.loopBridgeCheck?.seamlessReading) {
      errors.push('endingType is "perfect_loop" but loopBridgeCheck.closingConnector / seamlessReading is missing');
    } else {
      const normalizedVo = (data.cleanVoText || '').trim().replace(/[.!?…]+$/g, '').toLowerCase();
      const normalizedConn = data.loopBridgeCheck.closingConnector.trim().replace(/[.!?…]+$/g, '').toLowerCase();
      if (!normalizedVo.endsWith(normalizedConn)) {
        errors.push(
          `Perfect loop mismatch: cleanVoText must end with closingConnector ("${data.loopBridgeCheck.closingConnector}")`
        );
      }
    }
  }

  // Print report
  console.log(`\n=== Indobekicot Script Validator: ${path.basename(resolved)} ===`);
  console.log(`Format: ${data.format} | Lang: ${data.language} | Ending: ${data.endingType}`);
  console.log(`Words: ${effectiveWords} | Target: ${data.targetDurationSec}s | Rate: ${data.targetDurationSec ? (effectiveWords / data.targetDurationSec).toFixed(2) : '?'} w/s | Scenes: ${data.scenes?.length ?? 0}`);

  if (warnings.length > 0) {
    console.log(`\nWARNINGS (${warnings.length}):`);
    warnings.forEach((w) => console.log(`  [WARN] ${w}`));
  }

  if (errors.length > 0) {
    console.log(`\nERRORS (${errors.length}):`);
    errors.forEach((e) => console.log(`  [ERROR] ${e}`));
    console.log('\nRESULT: FAIL\n');
    process.exit(1);
  }

  console.log('\nRESULT: PASS (ready for TTS & indobekicot-asset-forge)\n');
}

main();
