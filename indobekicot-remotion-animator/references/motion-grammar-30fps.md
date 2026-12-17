# Indobekicot 30FPS Motion Grammar (20 Measured & Production Primitives)

Every timing constant below is derived directly from inspecting **22,278 frames @ 30FPS** and **14 consecutive frame-by-frame strips** across all 22 unique Indobekicot videos.

---

## Quantization Rule: `on-1s` (30FPS) vs `on-2s` (15FPS)

Indobekicot intentionally mixes two temporal feels inside a single 30FPS timeline:
- **`on-1s` (every 1 frame = 33.3ms)**: Camera punch zoom-outs, Ken Burns drifts, parallax giant creatures, foreground DoF pass-by sweeps, hit-shake jitter, subtitle hard-swaps.
- **`on-2s` (quantized via `Math.floor(f / 2) * 2` = 66.7ms)**: Comedic rigid cutout physics (baby bear tumbling 360° off mother's back), rapid laugh bounce (`chuckleBounce`), and goofy bob-walk steps. This subtle 15FPS choppiness is key to the hilarious handmade cutout comedy feel!

---

## The 16 Primitives & Exact 30FPS Parameters

| # | Primitive Name | Target Layer | Exact 30FPS Formula / Parameters | Signature Reference |
|---|---|---|---|---|
| 1 | `punchZoomOut` | Scene / Camera | `scale: 1.42 → 1.0` over **4–6 frames** (`easeOutCubic`), then hard hold `1.0`. | V03 cave scene (`f275..f278`), V22 transitions |
| 2 | `deadpanSnapZoom` | Actor or Camera | **1-frame instant cut** to `scale: 2.15–2.4x` (often swapping sprite to `front_scream`), hold **10–20 frames**, then **1-frame instant cut** back to `1.0x`. Zero easing! | V15 Electric Eel scream (`f160..f170`) |
| 3 | `audioProceduralLipSync` / `binaryLipSync` | Actor Mouth / Sprite | **Default (`audio_procedural`)**: Persistent emotion-matched resting lip line on silence + smooth 30FPS jaw openness from `audio-envelope.json` + word vowel morphing (`A/E/O/M`, teeth/tongue) + subtle `2%` vocal squash-and-stretch (no show/hide blinking!). **Legacy (`binary_4f`)**: Alternate `side_neutral ↔ side_mouth_open` every **4 frames** for realistic animal beaks/jaws. | Floral Foam talking mouth & V04 Baleen Whale |
| 4 | `chuckleBounce` | Actor Y | Quantize `q = Math.floor(f / 2)`; offset `translateY = (q % 2 === 0 ? -12 : 0)` px (15Hz rapid chuckle bounce) during `"HAHAHAHA"` / `"AWOKWOKWOK"`. | V20 Dolphin laugh (`f1657..f1680`) |
| 5 | `bobWalkCutout` | Actor X + Y | Single static mid-stride PNG slides linearly `x0 → x1` while `translateY = -Math.abs(Math.sin(q * 0.65)) * 16` px (South Park / Monty Python cutout hop). | Cutout walking cadence (`f630..f653` measured) |
| 6 | `rigidTumblePhysics` | Actor X + Y + Rot | Quantized `on-2s` over **14–18 frames**: `rotation: 0° → -360°` linear, `x: linear`, `y: parabolic gravity arc (4 * h * t * (1 - t))`, instant settle at `0°` on landing! | V03 Baby Bear falling off mother (`f0..f17`) |
| 7 | `parallaxSwimDrift` | Multi-plane Actors | `on-1s`: background giant moves `-5px/frame`, midground hero bobs `translateY = Math.sin(f * 0.14) * 9` px & `rotation = Math.sin(f * 0.10) * 2.5°`. | V12 Megalodon + Livyatan (`f135..f158`) |
| 8 | `foregroundDofPassby` | Foreground Actor | Apply `filter: blur(7px)` + `scale: 1.5–2.2x`; either sweep horizontally `40–55px/frame` across bottom 35% (`V15` catfish) or park statically at bottom corner for **fake-3D OTS** (`V20`/`V21`). | V15 (`f175..f183`), V20 (`f520`), V21 (`f720`) |
| 9 | `silhouetteMorphIntro` | Mystery → Protagonist | **Use ONLY for explicit mystery/"guess who" hooks** (NEVER on direct explainers where Frame 0 would look blank black!). Phase 1 (`0..14f`): Silhouette slides/drops into center (`filter: brightness(0)`). Phase 2 (`15..22f`): Dramatic silhouette hold (`6–8f`). Phase 3 (`23f`): 1-frame hard reveal into full-color protagonist wearing the neon green/blue beanie! *(No recurring hijab host.)* | V11–V15 mystery silhouette reveals |
| 10 | `hitShakeAndFlash` | Victim Actor + VFX | Over **6–12 frames**: deterministic pseudo-random `dx ∈ [-14, +14]`, `dy ∈ [-10, +10]`, `rot ∈ [-5°, +5°]` every 1–2f + additive `mixBlendMode: 'screen'` lightning/flash overlay → optional swap to `body_charred` or `pose_ko`. | V15 Piranha zapped (`f71..f74`) |
| 11 | `kenBurnsPush` | Scene Plate (Arch B) | Smooth `on-1s` linear `scale: 1.0 → 1.07` (or pan `±35px`) across **45–120 frames** so macro AI plates feel subtly alive without distracting from subtitles. | V22 Gaming Ant opening (`f0..f23`) |
| 12 | `horizontalFlipReact` | Actor ScaleX | **1-frame instant flip** `scaleX: 1 → -1` (hold 8–15f, optionally flip back) to express double-take, looking behind for a shark, or dramatically rejecting someone. | V19 Black Swan, V21 Clownfish (`f98`) |
| 13 | `popBadgeOverlay` | Prop / Meme Icon | Spring pop-in `scale: 0 → 1.18 → 1.0` over **4–5 frames** (`damping: 11, stiffness: 320`), followed by gentle hover `Math.sin(f * 0.18) * 5` px. | V15 MLBB Epic/Legend badges, V03 `0/32/2`, V16 `💢` |
| 14 | `ambientCameoParade` | Background Cameo | Low-contrast water-tinted layer (`opacity: 0.65`, `filter: blur(1.5px) saturate(0.75)`) drifting horizontally at `2.5–4.5px/frame` across `y=55%–68%` behind main actors. | V02, V05, V08, V11 Crocodile/Axolotl/Arapaima |
| 15 | `kineticOneWordSubtitle` | UI Subtitle | Locked `y=75.5%`. On new word frame `localF === 0..1`, optional micro-pop `scale: 0.92 → 1.0` (2 frames), otherwise crisp static `1.0`. Never fade opacity! | All 22 videos (1,999 transitions, median 8f) |
| 16 | `memeCutawayInsert` | Scene Transition | Instant hard cut OR **4-frame horizontal slide-wipe** (`translateX: 1080 → 0`, `easeOutQuart`) into meme video/screenshot/timecard; brand watermark remains pinned on top! | V04 Google AI, V08 SpongeBob, V18 Gibran/Patrick |
| 17 | `flash_speedster` | High-Speed Actor | Superhero ("The Flash") in-frame speedster effect: rapid `zigzag_horizontal` (left↔right ~11f/dash), `orbit_loop`, or `figure8_dash` bounded strictly inside frame (`flashBounds`, keeping `minX >= widthPx / 2` and `maxX <= 1080 - widthPx / 2` so turnarounds never clip off-screen), auto-flipping facing direction with velocity tilt, **5 fading glowing ghost afterimages**, and **3 crackling Speed Force SVG lightning trails + sparks** updated at 30FPS! | High-speed swimming / chasing / super-speed beats |
| 18 | `capillarySoakFill` (`actor.soakFill`) | Progressive Actor Mask | Feathered wavy SVG capillary mask rising bottom-to-top (`0% → 100%`, Lucas-Washburn easing `1 - (1 - t)^1.32`) revealing a pixel-locked wet/saturated sprite over the dry base sprite, paired with gradual vertical sinking, escaping top air bubbles, and a clean unobstructed `💧 %` pill centered below the subject. | Floral Foam natural soaking (`0:30–0:33`) |
| 19 | `physicalSliceAndSplit` | Tool Prop + Split Halves | Multi-beat interior reveal instead of a static cutaway jump-cut: (1) tool prop (knife) enters & slices cleanly down the center (`15–18f` + `hit_shake` + `speedlines` + fibrous shear SFX), (2) tool lifts off-screen while mirrored 3D sliced interior halves separate & tilt open (`±7–10°`), (3) reveal hold with interior VFX (`minecraft_smoke` dry dust / crunch SFX). | Floral Foam dry-core reveal (`0:23–0:26`) |
| 20 | `diegeticPartHighlight` (`actor.partHighlights` + `actor.spriteMorph`) | Any Referenced Part / Region | Paints any referenced feature directly on the subject in translucent highlight color (`opacity 0.55–0.65`) masked to sprite `SourceAlpha` with soft feathered SVG edges (`[0..1]` normalized `x, y, w, h`), optionally paired with pixel-locked `spriteMorph` state transitions. Replaces floating arrows, dashed ovals, guide curves, and callout text pills across any animal, plant, or object topic. | Any anatomical or mechanical focus beat |

---

## Pacing Blueprint for a Typical 30-Second (900-Frame) Episode

| Section | Frame Range | Duration | Recommended Visual Strategy |
|---|---:|---:|---|
| **Hook / Intro** | `0 – 75` | 2.5s | `silhouetteMorphIntro` OR high-contrast `punchZoomOut` + instant premise visual |
| **Setup / Banter** | `75 – 360` | 9.5s | Side-profile 2-shot debate (`binaryLipSync` + eye gaze tracking + 1–2 punch-in crops + optional `ambientCameoParade`) |
| **Escalation / Twist** | `360 – 660` | 10.0s | `deadpanSnapZoom` scream, `popBadgeOverlay` gaming joke, environmental color-shift, or `memeCutawayInsert` |
| **Climax / Reveal** | `660 – 810` | 5.0s | `foregroundDofPassby` / fake-3D OTS reveal of predator (`antagonist` headwear) or `hitShakeAndFlash` attack |
| **Deadpan Punchline / Loop** | `810 – 900` | 3.0s | Front-facing `resigned_closed` / `crying_teary` / `chuckleBounce` reaction hold (15–25f) OR seamless circular loop back to Frame 0 |
