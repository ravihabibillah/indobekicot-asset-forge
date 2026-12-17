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
- **Lip-Sync Cadence**: Binary 2-sprite mouth swap (`side_neutral ↔ side_mouth_open`) at **4 frames (133ms)** per state while the character is speaking, snapping cleanly to `closed` on pauses.
- **Audio-Visual Lock**: Snap scene cuts (±3f) and expression/prop pops (±2f) directly onto voiceover onsets or SFX spikes.

## Reference Guides & Bundled Starter Kit

- **16 30FPS Motion Primitives Reference**: [references/motion-grammar-30fps.md](./references/motion-grammar-30fps.md)
- **Timeline JSON Schema & Example**: [references/timeline-schema.md](./references/timeline-schema.md)
- **Ready-to-Copy Remotion TSX Library**: [resources/remotion-starter/](./resources/remotion-starter/)

---

## Step-by-Step Procedure

### Step 1 — Gather Inputs & Extract 30FPS Audio Beats

1. Locate `projects/<slug>/asset-manifest.json` and `brand-config.json` (fallback: [brand-config.example.json](../../../brand-config.example.json)).
2. If the user provides a voiceover audio file (`.mp3`, `.wav`, `.m4a`), run the zero-dependency 30FPS beat extractor:

```bash
node .agents/skills/indobekicot-remotion-animator/scripts/audio_to_beats.mjs \
  projects/<slug>/audio/voiceover.mp3 \
  projects/<slug>/audio-beats-30fps.json
```

This produces exact per-frame (`30FPS`) speech activity flags, 4-frame binary lip-sync intervals, and audio onset spikes for snapping cuts and sprite pops.
If no audio is provided yet, allocate **8 frames per normal word**, **12–16 frames** for punchline/emphasis words, and **6–10 frames** for comedic deadpan pauses.

### Step 2 — Direct the Episode & Write `projects/<slug>/timeline.json`

Read [references/timeline-schema.md](./references/timeline-schema.md) and [references/motion-grammar-30fps.md](./references/motion-grammar-30fps.md), then author `projects/<slug>/timeline.json`:

1. **Opening Hook (Frames `0..45`)**:
   - For `"Kalau Kamu Jadi..."` scripts: use `silhouetteMorphIntro` (human host enters/jumps/swims 12–18f → black silhouette `brightness(0)` 6–8f → 1-frame swap to protagonist animal with configured role-marker hat).
   - For direct skits/storytelling: start on frame 0 with either a `4-frame punchZoomOut` (`1.42 → 1.0`) or immediate mid-action banter.
2. **Scene Framing & Camera Choreography**:
   - Alternate cleanly between **2-shot side-profile debates** (left actor `facing: "right"`, right actor `facing: "left"`), **front-facing deadpan/scream close-ups** (`deadpanSnapZoom` `scale 2.2x`), **fake-3D over-the-shoulder reveals** (`rear_ots` actor blurred `7px` in foreground corner), and **scene-locked AI multi-state cuts** (`kenBurnsPush` `1.0 → 1.06` or `punchZoomOut`).
   - Add an optional `ambientCameoParade` layer (low-opacity background predator/prey passing slowly across lower-midground) during long (>3s) dialogue scenes to match classic Indobekicot depth!
3. **Acting via Procedural Eyes + Binary Mouth Swaps**:
   - Drive every emotional beat with `eyeTimeline` keyframes (`neutral`, `shocked`, `angry`, `deadpan_smug`, `skeptical`, `crying_teary`, `resigned_closed`, `heart_eyes`, `hypnotized_spiral`, `zombie_starburst`, `dead_x`, `overheated_dizzy`), `brow`, and `gaze` shifts!
   - Shift a character's pupil `gaze` toward an incoming threat **4–6 frames before** switching their eye state to `shocked` or `crying_teary`.
   - Use `binaryLipSync` on whichever actor speaks each word range; apply `chuckleBounce` (on-2s vertical bounce) during `"HAHAHAHA"` / `"AWOKWOKWOK"`.
4. **Props, VFX, Timecards & Cutaways**:
   - Pop gaming badges / red X / anger vein (`💢`) with `popBadgeOverlay` (4-frame overshoot spring `0 → 1.15 → 1.0`).
   - Use `vfx` overlays (`speedlines`, `lightning_flash`, `stink_aura`, `snow`, `embers`, `spores`, `hearts_fountain`, `film_countdown`, `minecraft_smoke`) tied directly to script punchlines.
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
2. Copy or symlink `projects/<slug>/assets/` into `projects/<slug>/remotion/public/assets/` (and audio into `public/audio/`), and place `timeline.json`, `asset-manifest.json`, and `brand-config.json` into `projects/<slug>/remotion/src/data/`.
3. Install dependencies (`npm install`) inside `projects/<slug>/remotion/`.
4. Preview or render the final 30FPS vertical MP4:

```bash
# Quick still-frame check at key moments (fast QA!)
npx remotion still IndobekicotVideo out/check_f000.png --frame=0
npx remotion still IndobekicotVideo out/check_mid.png --frame=150

# Full 1080x1920 @ 30FPS H.264 render
npx remotion render IndobekicotVideo out/<slug>.mp4 --codec=h264 --crf=18 --fps=30
```

### Step 5 — Visual QA Pass (30FPS Verification)

After rendering `out/<slug>.mp4`, generate a quick contact sheet with `ffmpeg` (`fps=0.5,scale=270:480,tile=4x4`) and inspect it with `read_file` to verify:
- Eye stickers & configurable headwear align cleanly over every animal's head across flips and zooms.
- Subtitles never collide awkwardly with key focal faces and stay legible over bright/dark frames.
- Transitions, mouth swaps, and VFX hit cleanly on beat with zero transparent-edge artifacts.
