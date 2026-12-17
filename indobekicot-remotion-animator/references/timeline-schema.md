# Timeline JSON Schema (`timeline.json` v1.0)

`timeline.json` is the single source of truth consumed by `IndobekicotVideo.tsx` in Remotion. Every timing value is an **integer frame index at 30 FPS** (`frame 30 = 1.000s`).

## Top-Level Structure

```json
{
  "schemaVersion": "1.0",
  "projectSlug": "demo-belut-listrik",
  "title": "Kalo Lo Jadi Belut Listrik",
  "fps": 30,
  "width": 1080,
  "height": 1920,
  "durationInFrames": 360,
  "audio": {
    "voiceoverFile": "audio/voiceover.mp3",
    "bgmFile": null,
    "bgmVolume": 0.14,
    "sfx": [
      { "id": "sfx_zap", "file": "audio/zap.mp3", "startFrame": 68, "volume": 0.85 }
    ]
  },
  "scenes": [
    {
      "id": "scene_01_intro",
      "startFrame": 0,
      "durationInFrames": 60,
      "transitionIn": { "type": "punch_zoom_out", "durationFrames": 4, "fromScale": 1.42 },
      "background": {
        "assetId": "bg_river_split",
        "panX": [0, 0],
        "panY": [0, -180],
        "scale": [1.0, 1.05],
        "colorGrade": "normal"
      },
      "actors": [
        {
          "id": "actor_eel",
          "characterId": "char_electric_eel",
          "sprite": "side_neutral",
          "zIndex": 22,
          "x": [780, 760],
          "y": [860, 860],
          "scale": [0.75, 0.75],
          "flipX": false,
          "wearsRoleMarker": "protagonist",
          "motion": {
            "preset": "silhouette_morph",
            "silhouetteStartLocalFrame": 0,
            "silhouetteEndLocalFrame": 12
          },
          "lipSync": {
            "mode": "binary_4f",
            "openSprite": "side_mouth_open",
            "activeRanges": [[16, 56]]
          },
          "eyeTimeline": [
            { "localFrame": 13, "state": "neutral", "brow": "none", "gaze": "left" },
            { "localFrame": 44, "state": "angry", "brow": "angry", "gaze": "left" }
          ]
        }
      ],
      "props": [
        {
          "id": "badge_epic",
          "assetId": "prop_ml_epic",
          "zIndex": 35,
          "showFromLocalFrame": 35,
          "x": 760,
          "y": 540,
          "scale": 0.45,
          "motion": { "preset": "pop_badge" }
        }
      ],
      "vfx": [
        {
          "type": "lightning_bolt",
          "assetId": "vfx_lightning",
          "startLocalFrame": 45,
          "durationFrames": 10,
          "x": 520,
          "y": 840,
          "scale": 0.9
        }
      ]
    }
  ],
  "subtitles": [
    { "text": "KALAU", "startFrame": 0, "endFrame": 8 },
    { "text": "LO", "startFrame": 8, "endFrame": 15 },
    { "text": "JADI", "startFrame": 15, "endFrame": 24 },
    { "text": "BELUT", "startFrame": 24, "endFrame": 34 },
    { "text": "LISTRIK", "startFrame": 34, "endFrame": 46, "highlight": true }
  ]
}
```

## Supported Enum Values

### `scene.transitionIn.type`
- `"cut"` (instant 1-frame hard cut)
- `"punch_zoom_out"` (4–6f `1.42 → 1.0` easeOutCubic — Indobekicot signature!)
- `"slide_left"` / `"slide_right"` (4f wipe, used for meme video cutaways like V18)

### `scene.background.colorGrade`
- `"normal"` | `"night_blue"` (V22 night grade) | `"wildfire_orange"` (V10 burning forest) | `"crimson_horror"` (V18 horror beat) | `"dark_moody"` (V17 dimmed seabed)

### `scene.sceneType` (Optional, defaults to `"stage"`)
- `"stage"`: Standard layered background + cutout actors + props + VFX.
- `"timecard"`: Renders a crisp full-screen time-skip card (`timecard: { style: "spongebob" | "minimal_dark", text: "19 BULAN KEMUDIAN" }`).
- `"comment_card"`: Renders a crisp dark-mode YouTube comment card over background (`commentCard: { handle, text, likes, avatarColor }`).
- `"cutaway_video"`: Plays an external meme video clip (`cutawayVideo: { file, startFromSec, volume }`) while keeping the brand watermark locked on top!

### `actor.motion.preset`
- `"none"` (pure keyframe/hold — ideal for deadpan!)
- `"swim_bob"` (`amplitudePx`, `speed`)
- `"chuckle_bounce"` (`amplitudePx`, `quantizeOn2s: true`, `activeRanges?: [start, end][]`)
- `"bob_walk"` (`hopPx`, `stepSpeed`, `quantizeOn2s: true`)
- `"rigid_tumble"` (`rotations: -1`, `arcHeightPx: 180`, `durationFrames: 16`, `quantizeOn2s: true`)
- `"hit_shake"` (`intensityPx: 12`, `rotDeg: 4`, `activeRanges?: [start, end][]`)
- `"deadpan_snap_zoom"` (`triggerLocalFrame`, `holdFrames`, `zoomScale: 2.25`, `screamSprite?: "front_scream"`)
- `"silhouette_morph"` (`silhouetteStartLocalFrame`, `silhouetteEndLocalFrame`)
- `"ambient_cameo"` (auto-applies `opacity: 0.65`, `blur: 1.5px`, subtle water tint)
- `"flash_speedster"` (`flashPattern: "zigzag_horizontal" | "orbit_loop" | "figure8_dash"`, `flashColor: "#FFE600"`, `flashSecondaryColor: "#FF6D00"`, `flashSpeed: 1.0`, `flashTrailCount: 5`, `flashBounds: { minX, maxX, minY, maxY }` — keep `minX >= widthPx / 2` and `maxX <= 1080 - widthPx / 2` so turnarounds stay cleanly inside the 1080px canvas, `activeRanges?: [start, end][]` — superhero Flash lightning trails + glowing afterimages while staying strictly inside the frame!)

### `actor.lipSync.mode`
- `"audio_procedural"` *(Recommended default)* — Renders `<CartoonMouthOverlay />` at `sprite.mouthAnchor` with a persistent emotion-matched resting lip line on pauses, smooth 30FPS jaw openness from `audio-envelope.json`, word-aware vowel shapes (`A/E/O/M`), upper teeth/tongue, and subtle vocal squash-and-stretch (keeps clean neutral sprite rock-solid with zero show/hide blinking).
- `"binary_4f"` — Legacy 4-frame binary PNG swap (`side_neutral ↔ side_mouth_open`) for realistic animal beaks/jaws.
- `"explicit_open_ranges"` — Holds `openSprite` across explicit frame pairs.

### `actor.soakFill` *(Optional Progressive Bottom-to-Top Absorption Mask)*
Used when an actor visibly soaks up water / fills / saturates over time:
```json
"soakFill": {
  "wetSprite": "body_soaked_clean",
  "startLocalFrame": 4,
  "endLocalFrame": 82,
  "startPct": 0.06,
  "endPct": 1.0,
  "brickTopNorm": 0.273,
  "brickBottomNorm": 0.727,
  "showBubbles": true,
  "showMeter": true
}
```
Renders a pixel-locked wavy feathered SVG capillary mask rising bottom-to-top over the base dry sprite, delicate escaping air bubbles above the top edge, and a minimal `💧 0% → 100%` pill neatly centered underneath (`left: 50%, top: 84%`).

### `actor.partHighlights` & `actor.spriteMorph` *(Optional Diegetic Highlighting & Pixel-Locked State Morph)*
Highlight any referenced feature on any sprite directly in translucent color (masked cleanly to the sprite's `SourceAlpha` with soft feathered edges—replaces floating arrows, dashed ovals, and callout text pills) and smoothly morph between pixel-locked before/after sprites:
```json
"partHighlights": [
  {
    "shape": "ellipse",
    "x": 0.44,
    "y": 0.25,
    "w": 0.24,
    "h": 0.18,
    "color": "#FF2626",
    "opacity": 0.6,
    "featherPx": 16,
    "startLocalFrame": 8,
    "endLocalFrame": 68
  }
],
"spriteMorph": {
  "targetSprite": "state_after",
  "mode": "crossfade",
  "startLocalFrame": 40,
  "endLocalFrame": 54
}
```
Supported `spriteMorph.mode`: `"crossfade"` | `"wipe_down"` | `"wipe_up"` | `"wipe_left"` | `"wipe_right"`.

### `vfx[].type` (Built-In Procedural + Sprite VFX)
> **Visual Restraint Rule**: Avoid adding floating arrows, dashed target ovals, guide curves, labeled callout text pills, or unrequested top stat/percentage HUD bars; use `actor.partHighlights` directly on the subject instead.
- `"speedlines"` — Anime radial white edge speedlines (procedural SVG, animated every 2f!)
- `"flow_lines"` — Smooth laminar or choppy turbulent animated motion/wind/fluid lines (`mode: "smooth" | "turbulent"`, `direction: "horizontal" | "vertical"`, optional `color`)
- `"anger_vein"` — Red anime 4-corner anger mark `💢` with pop spring (`x`, `y`, `scale`)
- `"stink_aura"` — Pulsing neon-green toxic smoke glow behind/around target (`x`, `y`, `scale`)
- `"hearts_fountain"` — Glossy pink hearts rising upward (`x`, `y`, `count`)
- `"dizzy_stars"` — 3 yellow stars orbiting an elliptical halo (`x`, `y`, `scale`)
- `"snow"` | `"embers"` | `"spores"` — Full-frame falling particle overlay (`count`)
- `"film_countdown"` — Vintage circular film leader countdown `5→0` (`fromNumber`, `toNumber`)
- `"red_x"` — Bold white-outlined red X cancel icon with pop spring (`x`, `y`, `scale`)
- `"kda_badge"` — Gaming defeat/rank KDA overlay (`text: "0/32/2"`, `x`, `y`)
- `"minecraft_smoke"` — Expanding blocky white/grey pixel extinction cloud (`x`, `y`, `scale`)
- `"screen_sprite"` — Any custom additive VFX image on black `#000000` rendered with `mixBlendMode: "screen"` (`assetId`, `x`, `y`, `scale`)
