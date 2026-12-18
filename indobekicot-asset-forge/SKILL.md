---
name: indobekicot-asset-forge
description: >-
  Generate complete visual asset plans, asset-manifest.json, Nano Banana (Gemini image-generator)
  briefs, and universal AI image prompts (Midjourney/Flux/GPT Image) tailored to a user's video
  script in the Indobekicot 9:16 edutainment cutout/hybrid style. Use this skill whenever the user
  provides a content script or topic and wants to create characters, facial expressions, mouth
  states, action poses, host poses, props, meme overlays, or habitat backgrounds ready for animation.
---

# Indobekicot Asset Forge (Script → Asset Manifest + Prompts + Image Generation)

Converts any vertical short-form script (Indonesian or English edutainment, wildlife comedy, "Kalau Kamu Jadi...", debunking, or animal dialogues) into a production-ready **Asset Manifest** and **AI Image Prompt Pack** engineered specifically for the 30FPS Indobekicot visual grammar, while honoring configurable brand identity (`brand-config.json`).

## Inputs Expected

1. **User Script / Storyboard**: Narration text, dialogue lines, or topic outline.
2. **Brand Config**: Load `brand-config.json` from the project root if present; otherwise load [brand-config.example.json](../../../brand-config.example.json) and confirm any custom brand markers (protagonist headwear — default **neon green or neon blue ribbed knit beanie / kupluk hijau atau biru neon**, antagonist headwear, watermark handle, and `eyeSystem.mode`).
   - **Hard Brand Rules**:
     - The main character (`protagonist`) ALWAYS wears a **neon green (`#39FF14`) or neon blue (`#00D4FF`) ribbed knit beanie (`kupluk`)** — choose `neon_blue` when the character/background is predominantly warm/green, or `neon_green` when predominantly blue/ocean.
     - **Native Prop Merging Rule (MANDATORY — No Floating Manual Hat Stickers)**: Always ask **Nano Banana** to naturally merge wearable props (neon green/blue knit beanie, antagonist red-white turban, glasses, held items, bowties, mic, etc.) **directly onto the character** (passing the reference prop image from `global-assets/` when available) so the item contours naturally to the head/horns/ears/hands with real contact shadows and matched scene lighting. Mark `"hatBakedIn": true` on the character/sprites and omit `hatAnchor` so Remotion never double-overlays a floating 2D hat! Choose a non-conflicting chroma background (`#FF00FF` magenta whenever a character wears a neon blue or neon green beanie; `#00FF00` bright green for characters wearing red-white turbans).
     - **NEVER generate or include the original Indobekicot hijab woman host character.** If a script requires human interaction (e.g., pushing, holding, placing an object), generate isolated photorealistic **human hands/arms only** (`role: "human_hand"`) unless the user explicitly describes a specific custom human character in their script.
3. **Output Mode** (ask if ambiguous):
   - **Prompt Pack Only**: Outputs `asset-manifest.json` + `prompts.md` (both Nano Banana and Universal formats).
   - **Auto-Generate via Nano Banana**: Also invokes the `image-generator` subagent to generate the actual image files into `projects/<slug>/assets/` using reference-chaining for character and scene consistency.

## Reference Guides (Read on Demand)

- **Prompt Formulas & Consistency Chaining**: [references/prompt-templates.md](./references/prompt-templates.md)
- **Expression, Eyebrow, Mouth & Pose Matrix**: [references/expression-and-pose-matrix.md](./references/expression-and-pose-matrix.md)
- **30FPS Forensic Style Bible**: [analysis/indobekicot-30fps-bible.md](../../../analysis/indobekicot-30fps-bible.md)

---

## Step-by-Step Procedure

### Step 1 — Script Breakdown & Production Archetype Selection

Read the user's script line by line and classify the episode into one of three archetypes:

1. **Archetype A — Pure 2D Cutout Theatre** *(Default, fastest, 77% of Indobekicot episodes)*:
   - Use for dialogues, debates, predator reveals, "Kalau Kamu Jadi..." skits, and scale-contrast gags.
   - Needs: 1–3 static/split-waterline habitat backgrounds + isolated PNG character rigs (`side_neutral`, `side_mouth_open`, optional `front_neutral`, `front_scream`, `rear_ots`) + separate 2D props/VFX.
2. **Archetype B — Scene-Locked AI Multi-State + 2D Stickers** *(Cinematic macro or interior storytelling)*:
   - Use when animals perform complex integrated physical actions in rooms/forests (gaming on a beanbag, climbing bark, fungus erupting, dining table, biological cutaway).
   - Needs: Locked base-scene plates + **image-edited state variants** keeping identical camera/lighting + flat 2D sticker eyes/hats/memes overlaid in post.
3. **Archetype C — Hybrid Meme / Screen-Capture Collage**:
   - Use for myth-busting or political/internet satire combining Archetype A/B with YouTube comment cards, Google AI screenshots, or meme cutaway clips.

Identify every beat in the script and tag:
- **Characters & Role**: `protagonist` (gets the signature **neon green / neon blue knit beanie** headwear), `antagonist` (gets configurable predator headwear), `sidekick`, `prey`, `human_hand` (isolated hand/arm prop when script needs human action — never a recurring hijab woman host), `ambient_cameo`.
- **Required Camera Angles**: Only request angles justified by the script (`side` is mandatory; add `front` for deadpan/scream beats; add `rear_ots` for dramatic over-the-shoulder reveals).
- **Required Mouth & Body States**: Map emotional beats using [references/expression-and-pose-matrix.md](./references/expression-and-pose-matrix.md).
- **Eye Strategy**:
  - If `brandConfig.eyeSystem.mode === "remotion_procedural_overlay"` *(Recommended)*: Generate animals with **clean realistic natural eyes** (so Remotion pastes flat 2D SVG cartoon eyes/brows/tears dynamically over `eyeAnchors` at 30FPS without regenerating sprites for every expression!).
  - If `brandConfig.eyeSystem.mode === "baked_in_image"`: Include the explicit flat 2D white-circle cartoon eye specification directly inside each prompt.

### Step 2 — Build the Asset Plan & Write `asset-manifest.json`

Create `projects/<slug>/asset-manifest.json` following this exact structure (required by `indobekicot-remotion-animator`):

```json
{
  "schemaVersion": "1.0",
  "projectSlug": "<slug>",
  "title": "<Episode Title>",
  "archetype": "archetype_a_2d_cutout",
  "brandConfigPath": "../../brand-config.json",
  "eyeSystemMode": "remotion_procedural_overlay",
  "assets": {
    "backgrounds": [
      {
        "id": "bg_river_murky",
        "kind": "background",
        "aspectRatio": "9:16",
        "resolution": "1080x1920",
        "file": "assets/backgrounds/bg_river_murky.png",
        "lightingTone": "murky_teal_underwater",
        "notes": "Static master plate for dialogue shots",
        "promptNanoBanana": "...",
        "promptUniversal": "..."
      }
    ],
    "characters": [
      {
        "id": "char_catfish",
        "species": "Walking Catfish (Clarias)",
        "role": "protagonist",
        "facingDefault": "left",
        "wearsRoleMarker": "protagonist",
        "hatBakedIn": true,
        "sprites": {
          "side_neutral": {
            "file": "assets/characters/char_catfish_side_neutral.png",
            "transparentBg": true,
            "hatBakedIn": true,
            "generationMethod": "base_cutout_with_merged_prop",
            "eyeAnchors": [{ "x": 0.24, "y": 0.36, "radius": 0.045 }],
            "mouthAnchor": { "x": 0.22, "y": 0.56, "width": 0.20 },
            "promptNanoBanana": "...",
            "promptUniversal": "..."
          },
          "side_mouth_open": {
            "file": "assets/characters/char_catfish_side_mouth_open.png",
            "transparentBg": true,
            "hatBakedIn": true,
            "generationMethod": "reference_edit_from_side_neutral",
            "referenceSprite": "side_neutral",
            "eyeAnchors": [{ "x": 0.24, "y": 0.36, "radius": 0.045 }],
            "promptNanoBanana": "...",
            "promptUniversal": "..."
          }
        }
      }
    ],
    "props": [
      {
        "id": "prop_protagonist_hat",
        "kind": "role_marker",
        "file": "assets/props/prop_protagonist_hat.png",
        "transparentBg": true,
        "promptNanoBanana": "...",
        "promptUniversal": "..."
      }
    ],
    "scenePlates": [],
    "vfx": []
  }
}
```

> **Coordinate Convention**: `eyeAnchors` and `mouthAnchor` (optional — enables smooth audio-reactive `<CartoonMouthOverlay />` on clean neutral faces without show/hide blinking) use normalized `[0..1]` coordinates relative to each sprite's own image width and height (`x=0` left edge, `y=0` top edge). Omit `mouthAnchor` on sprites with baked-in special mouths (`front_scream`, `body_cutaway`, `body_soaked_happy`). Because hats and wearable props are merged directly by Nano Banana (`hatBakedIn: true`), omit `hatAnchor` unless a scene specifically requires a separate flying/falling hat prop. Adjust anchors after visual inspection once images are generated!

### Step 3 — Craft Precision Prompts (Nano Banana + Universal)

Consult [references/prompt-templates.md](./references/prompt-templates.md) and write BOTH prompt variants for every single asset:

1. **`promptNanoBanana` (Gemini / Nano Banana Optimized)**:
   - Natural, art-directed descriptive English prose (no `--ar` or Midjourney weights).
   - Explicitly specify exact camera angle (`strict orthographic flat side profile facing left`), clean background isolation (`isolated on a solid uniform bright chroma-key green #00FF00 background` or `solid pure white #FFFFFF background with zero drop shadow`), lighting match (`soft diffused overcast top-down underwater ambient light matching a murky teal river`), and **reference edit instructions** for paired sprites (`Using the provided reference image, keep the exact same fish body, scale pattern, silhouette, camera angle, and framing pixel-for-pixel; ONLY open the mouth wide to show the pinkish inner mouth cavity...`).
2. **`promptUniversal` (Midjourney v6 / Flux / GPT Image)**:
   - Structured comma-separated photography/production prompt + explicit aspect ratio (`--ar 9:16` for vertical BGs, `--ar 16:9` for horizontal fish cutouts, `--ar 1:1` for front-facing heads/props) + negative constraints (`--no cartoon illustration, anime lineart, drop shadow, text, watermark, cropped fins`).

Also export a clean human-readable `projects/<slug>/prompts.md` grouped by **Backgrounds → Role Markers & Host → Character Rigs → Scene-Locked Variants → Props & VFX** so the user can copy-paste any prompt directly into external tools.

### Step 4 — Generate Images via Nano Banana (When Requested)

If the user wants automated asset generation right away:

1. Invoke the `image-generator` subagent in **dependency order** (sequentially per batch to avoid 503 capacity bursts, and never generate dependent variants before their dressed base sprite!):
   - **Wave 1 (Base Assets + Natively Merged Hats/Props)**: Master Backgrounds (`9:16`), standalone scene props, and Character Base Sprites (`side_neutral`, `front_neutral`) **already wearing their required headwear/props merged naturally by Nano Banana** (attach `global-assets/prop_protagonist_hat.png` or `global-assets/prop_antagonist_hat.png` as visual references so fit, texture, lighting, and contact shadows look 100% natural! Use `#FF00FF` magenta chroma when wearing neon blue/green beanies; `#00FF00` green chroma when wearing red-white turbans).
   - **Wave 2 (Reference-Chained Variants)**: Pass the **already-dressed** Wave 1 base sprite path as reference to `image-generator` for:
     - `side_mouth_open` / `front_scream` / `front_mouth_open` (pixel-locked jaw/beak open edits — the merged beanie/turban automatically stays 100% pixel-locked!)
     - `body_state` variants (inflated, charred, sunburned, emaciated, crying, anatomical cutaway — preserving the exact worn hat/prop!)
     - Archetype B **scene-locked multi-state plates** (edit the locked base plate to change pose/prop/time-of-day without moving the camera!)
2. **Halo-Free Background Removal & Anchor Calibration**: Run `.agents/skills/indobekicot-asset-forge/scripts/chroma_cutout.mjs` (`auto` corner sampling + full despill + 1px alpha matte choke) on every isolated chroma cutout to eliminate JPEG edge fringes, composite a quick neutral-grey QA sheet overlaid with a subtle 10% coordinate grid (`drawgrid=w=iw/10:h=ih/10`) to confirm clean alpha edges, and visually inspect generated sprites with `read_file` to read exact `[0..1]` `eyeAnchors`, `mouthAnchor`, and `hatAnchor` coordinates on Pass 1 (ensuring clear breathing room between headwear, brows, and top-down eyes) in `asset-manifest.json`.
   - For scripts involving physical transformations (*slicing open*, *soaking over time*), also generate the action tool prop (e.g., knife on `#00FF00`), mirrored 3D sliced interior halves, or a pixel-locked clean wet/altered state sprite (`body_soaked_clean`) for progressive masking.

### Step 5 — Validate Manifest Readiness

Run the manifest validation script before handing off to `indobekicot-remotion-animator`:

```bash
node .agents/skills/indobekicot-asset-forge/scripts/validate_manifest.mjs projects/<slug>/asset-manifest.json
```

Confirm zero schema errors, all required `side_neutral` + `side_mouth_open` pairs exist for speaking characters, and every asset has both `promptNanoBanana` and `promptUniversal` populated.
