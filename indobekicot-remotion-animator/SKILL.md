---
name: indobekicot-remotion-animator
description: >-
  Animate photorealistic 2D cutout assets and scene-locked AI plates into 1080x1920 30FPS vertical
  videos using Remotion (React/TSX) with exact Indobekicot motion grammar: 4-frame punch zoom-outs,
  deadpan snap zooms, 4-frame binary lip-sync sprite swaps, on-2s rigid cutout physics, bob-walk,
  chuckle bounce, procedural 12-state 2D cartoon eyes, VFX overlays, and kinetic 1-word subtitles.
  Use this skill when animating assets from indobekicot-asset-forge or building a Remotion timeline
  from a script and voiceover audio.
---

# Indobekicot Remotion 30FPS Animator (Assets + Script + Audio → Remotion MP4)

Turns an `asset-manifest.json` (from `indobekicot-asset-forge`), a `brand-config.json`, a narration/dialogue script, and optional voiceover audio into a deterministic **30FPS Remotion (`1080×1920`) video project** matching the empirically measured pacing and animation language of Indobekicot.

## Core Timing Benchmarks (Measured Across 22,278 Frames @ 30FPS)

Always enforce these rhythmic invariants unless the user overrides them:
- **Frame Rate & Canvas**: Strictly **30 FPS**, `1080 × 1920` (9:16).
- **Hold-Heavy Deadpan Rhythm**: ~**50%** of frames should be static holds (`5–13f` median) punctuated by snappy short motion bursts (`2–8f`) and crisp cuts — avoid floaty continuous non-stop drift on every element.
- **Subtitle Pacing**: **1 word per beat** (ALL-CAPS bold white + heavy black stroke at `y=75.5%`), median **8 frames (0.27s)** per word (~3.75 words/sec), instant 1-frame swap or 2-frame pop (`0.93 → 1.0`). Persistent watermark right below (`y=81%`).
- **Lip-Sync Mode**: Default to **`audio_procedural`** (`<CartoonMouthOverlay />` driven by the 30FPS voiceover `audio-envelope.json` jaw openness + word vowel shapes) with a **persistent emotion-matched resting mouth line** so the mouth never blinks/vanishes on pauses. Reserve legacy `binary_4f` PNG swaps (`side_neutral ↔ side_mouth_open`) only for realistic animal beaks/jaws where anatomical jaw deformation is preferred.
- **Audio-Visual Lock & Natural Foley SFX**: Snap scene cuts (±3f), expression/prop pops (±2f), and natural physical-modeling foley SFX (`timeline.audio.sfx`) directly onto voiceover onsets and visual actions—never ship silent action scenes or robotic synth beeps.

## Reference Guides & Bundled Starter Kit

- **19 30FPS Motion Primitives Reference**: [references/motion-grammar-30fps.md](./references/motion-grammar-30fps.md)
- **Timeline JSON Schema & Example**: [references/timeline-schema.md](./references/timeline-schema.md)
- **Natural Foley SFX Guide & Synthesizer**: [references/natural-foley-sfx.md](./references/natural-foley-sfx.md) · [scripts/generate_foley_sfx.py](./scripts/generate_foley_sfx.py)
- **Ready-to-Copy Remotion TSX Library**: [resources/remotion-starter/](./resources/remotion-starter/)

---

## Step-by-Step Procedure

### Step 1 — Gather Inputs & Extract 30FPS Audio Beats

1. Locate `projects/<slug>/asset-manifest.json` and `brand-config.json` (fallback: [brand-config.example.json](../../../brand-config.example.json)).
2. Check both `projects/<slug>/audio/` and `projects/<slug>/assets/` (including user folders like `assets/voice over/`) for a voiceover file (`.mp3`, `.wav`, `.m4a`). Copy it cleanly to `projects/<slug>/audio/voiceover.mp3`, listen to it directly via `read_file` to verify exact phrase pauses/emphasis, and (whenever the raw TTS has long breath silences — i.e., `speechActivePct < 80%`) optionally trim long inter-sentence dead air while preserving natural human cadence (`75ms` crisp micro-breaths, never cramming words inside sentences) with:
   ```bash
   python3 .agents/skills/indobekicot-remotion-animator/scripts/trim_vo_silence.py \
     projects/<slug>/audio/voiceover_raw.mp3 \
     projects/<slug>/audio/voiceover.mp3 \
     projects/<slug>/audio/vo-trim-map.json \
     --threshold-db -34.5 --min-silence-ms 150 --max-pause-ms 75 --lead-ms 30 --tail-ms 48 --fade-ms 12
   ```
   Then run the zero-dependency 30FPS beat & jaw-envelope extractor:

```bash
node .agents/skills/indobekicot-remotion-animator/scripts/audio_to_beats.mjs \
  projects/<slug>/audio/voiceover.mp3 \
  projects/<slug>/audio-beats-30fps.json
```

This produces exact per-frame (`30FPS`) speech activity ranges, audio onset spikes, AND a compact `projects/<slug>/audio-envelope.json` (`openness: 0..1`) that drives `<CartoonMouthOverlay />` cleanly in Remotion.
If no audio is provided yet, allocate **8 frames per normal word**, **12–16 frames** for punchline/emphasis words, and **6–10 frames** for comedic deadpan pauses.

### Step 2 — Direct the Episode & Write `projects/<slug>/timeline.json`

Read [references/timeline-schema.md](./references/timeline-schema.md) and [references/motion-grammar-30fps.md](./references/motion-grammar-30fps.md), then author `projects/<slug>/timeline.json`:

1. **Opening Hook (Frames `0..45`)**:
   - Start immediately on frame 0 in **full color** with a `4-frame punchZoomOut` (`1.42 → 1.0`) onto the main protagonist wearing the signature **neon green or neon blue beanie (`kupluk`)**, with `eyeTimeline` initialized at `localFrame: 0` and lip-sync starting on the first spoken word.
   - **Guardrail**: Only use `silhouette_morph` (`brightness(0)`) when the script explicitly opens with a mystery/"guess who" hook before naming the subject—never on direct explainers, where a black silhouette makes Frame 0 look blank or broken.
   - **Do NOT insert any recurring hijab woman host.**
2. **Scene Framing, Camera Choreography & Physical Process Storytelling**:
   - Alternate cleanly between **2-shot side-profile debates** (left actor `facing: "right"`, right actor `facing: "left"`), **front-facing deadpan/scream close-ups** (`deadpanSnapZoom` `scale 1.65–2.25x`), **fake-3D over-the-shoulder reveals** (`rear_ots` actor blurred `7px` in foreground corner), and **scene-locked AI multi-state cuts** (`kenBurnsPush` `1.0 → 1.06` or `punchZoomOut`).
   - **Show Physical Processes, Don't Just Swap**: Whenever the narration describes an active physical transformation, animate the process instead of a 1-frame jump-cut:
     - *Interior reveals* (`"on the inside..."`): Animate a cutting/opening tool prop slicing through + shear SFX, then split mirrored 3D interior halves apart so the inside is unmistakably revealed.
     - *Gradual absorption / soaking / filling* (`"soak up slowly..."`): Use `actor.soakFill` (wavy feathered bottom-to-top capillary mask on a pixel-locked wet sprite + rising escaping bubbles + gradual sinking + minimal `💧 %` badge placed clear of moving hands and subtitles).
     - **Clean Diegetic Highlighting (No Textbook Diagram Clutter)**: Never add floating arrows, dashed target ovals, guide curves, labeled callout text pills, or unrequested top-of-frame stat/percentage HUD bars—the narration and 1-word subtitles already name the feature. Instead, highlight the referenced part directly on the subject using `actor.partHighlights` (a translucent color tint—e.g., red `#FF2626`, green `#22FF77`, amber `#FFE600` at `0.55–0.65` opacity—masked strictly to the sprite's `SourceAlpha` with soft feathered edges so it never bleeds onto the background or forms harsh boxes). Pair with `actor.spriteMorph` for smooth pixel-locked state transitions. Reserve quantitative gauges strictly for scripts whose core beat is a numeric countdown/soak/KDA gag.
   - Add an optional `ambientCameoParade` layer (low-opacity background predator/prey passing slowly across lower-midground) during long (>3s) dialogue scenes to match classic Indobekicot depth!
3. **Acting via Procedural Eyes + Audio-Reactive Talking Mouth**:
   - Drive every emotional beat with `eyeTimeline` keyframes (`neutral`, `shocked`, `angry`, `deadpan_smug`, `skeptical`, `crying_teary`, `resigned_closed`, `heart_eyes`, `hypnotized_spiral`, `zombie_starburst`, `dead_x`, `overheated_dizzy`), `brow`, and `gaze` shifts!
   - Shift a character's pupil `gaze` toward an incoming threat **4–6 frames before** switching their eye state to `shocked` or `crying_teary`.
   - Use `lipSync.mode: "audio_procedural"` (intersected cleanly with real `speechRanges` from `audio-beats-30fps.json`) so `<CartoonMouthOverlay />` maintains a persistent emotion-matched resting lip line on pauses and opens/shapes vowels naturally while talking; apply `chuckleBounce` (on-2s vertical bounce) during `"HAHAHAHA"` / `"AWOKWOKWOK"`.
4. **Props, VFX, Natural Foley SFX, Timecards & Cutaways**:
   - Pop gaming badges / red X / anger vein (`💢`) with `popBadgeOverlay` (4-frame overshoot spring `0 → 1.15 → 1.0`).
   - Use `vfx` overlays (`speedlines`, `lightning_flash`, `stink_aura`, `snow`, `embers`, `spores`, `hearts_fountain`, `film_countdown`, `minecraft_smoke`) tied directly to script punchlines.
   - **Natural Foley SFX**: Populate `timeline.audio.sfx` with action-matched organic foley (transitions, hollow wooden Red X knocks, splashes & Minnaert bubbles, fibrous cuts/crunches, warm Karplus-Strong harp plucks). Generate missing clips via `python3 .agents/skills/indobekicot-remotion-animator/scripts/generate_foley_sfx.py projects/<slug>/audio/sfx`, consult [references/natural-foley-sfx.md](./references/natural-foley-sfx.md), and **audition clips via `read_file`** to ensure zero robotic sound before mixing (`volume: 0.22–0.54` under voiceover).
   - Insert native Remotion timecard scenes (`"19 BULAN KEMUDIAN"`, SpongeBob-style card) or meme video/screenshot cutaways (`memeCutawayInsert`) while keeping the brand watermark visible on top.
5. **Subtitle Track**:
   - Break the full narration into 1-word beats (grouping short compound nouns like `KURA-KURA` or `HIU BESAR` only when spoken as one unit) aligned to audio timestamps or the 8f/word rhythm.

### Step 3 — Validate `timeline.json` Against `asset-manifest.json`

Run the timeline validator before scaffolding/rendering:

```bash
node .agents/skills/indobekicot-remotion-animator/scripts/validate_timeline.mjs \
  projects/<slug>/timeline.json \
  projects/<slug>/asset-manifest.json
```

Ensure zero broken asset references, zero overlapping/gap scenes, valid 30FPS integer frames, and healthy subtitle pacing.

### Step 4 — Scaffold & Render the Remotion Project

1. Copy the starter files from [resources/remotion-starter/](./resources/remotion-starter/) into `projects/<slug>/remotion/` (and rename `package.json.template` → `package.json`).
2. Copy `projects/<slug>/assets/` into `projects/<slug>/remotion/public/assets/` (and `projects/<slug>/audio/` including `sfx/` into `public/audio/`), and place `timeline.json`, `asset-manifest.json`, `brand-config.json`, and `audio-envelope.json` (if generated) into `projects/<slug>/remotion/src/data/`.
3. Install dependencies (`npm install`) inside `projects/<slug>/remotion/`.
4. Preview or render the final 30FPS vertical MP4 (if a preinstalled browser exists under `<workspace>/.remotion/chrome-headless-shell/`, pass `--browser-executable=<path>` to avoid redundant network downloads):

```bash
# Quick still-frame check at Frame 0 & key action moments (fast QA!)
npx remotion still IndobekicotVideo out/check_f000.png --frame=0
npx remotion still IndobekicotVideo out/check_mid.png --frame=150

# Full 1080x1920 @ 30FPS H.264 render
npx remotion render IndobekicotVideo out/<slug>.mp4 --codec=h264 --crf=18 --fps=30
```

### Step 5 — Visual & Audio QA Pass (30FPS Verification)

After rendering `out/<slug>.mp4`:
1. Generate a 4×4 contact sheet with `ffmpeg` (`fps=16/<dur>,scale=270:480,tile=4x4`) plus a Frame `0` check and inspect via `read_file` to verify:
   - Frame `0` opens crisply in full color (unless an intentional mystery hook), never a blank black cutout.
   - Eye stickers, procedural talking mouths (resting closed lip line on pauses, clear jaw/vowel variation when speaking), and configurable headwear align cleanly across flips and zooms.
   - Subtitles and gauges (e.g., `soakFill` percentage pill) never collide with faces, hands, or focal action, and cutout edges show zero chroma halos.
   - Zero unrequested diagram clutter (no floating arrows, dashed ovals, text callout pills, or extraneous top HUD meters), and high-speed `flash_speedster` bounds keep the full character inside the `1080px` width (`minX >= widthPx / 2`, `maxX <= 1080 - widthPx / 2`).
2. Verify final muxed audio levels (`ffmpeg -i out/<slug>.mp4 -af volumedetect -f null -` — confirm `max_volume < -2.0 dB`, zero clipping) and audition key SFX + voiceover segments via `read_file` to confirm natural sound quality and tight audio-visual lock.
