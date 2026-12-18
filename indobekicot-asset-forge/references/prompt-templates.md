# Indobekicot Prompt Templates (Nano Banana + Universal)

All templates are reverse-engineered from 22 Indobekicot videos (22,278 frames @30FPS) so generated assets blend seamlessly into the channel's signature contrast: **National-Geographic photorealistic animals & environments paired with absurd 2D cartoon expression stickers and pop-culture props**.

---

## Global Isolation & Consistency Rules

1. **Background Isolation for 2D Cutouts (Characters & Props)** — always choose a chroma color completely absent from BOTH the subject AND any natively merged headwear/props, then run `scripts/chroma_cutout.mjs` (`auto` + despill + 1px matte choke):
   - **`#FF00FF` solid uniform chroma-key magenta** *(MANDATORY default for protagonists wearing Neon Blue `#00D4FF` or Neon Green `#39FF14` beanies, and white/silvery animals)*: Preserves electric neon blue/green knit beanies at 100% saturation while keeping warm flesh/pink mouths and sandy/brown scales completely clean!
   - **`#00FF00` solid uniform bright chroma green** *(Recommended default for antagonists wearing red-and-white checkered turbans, warm/brown/tan animals without green beanies, crimson liquid VFX, and metallic silver props)*: Zero green conflict with red-white fabric, tawny fur, brown/gold feathers, pink mouths, or steel blades!
   - **`#0000FF` solid pure cobalt blue**: Use for green objects/plants/floral foam without blue hats, yellow sponges, warm ceramic vases, flowers, and bare human hands (`human_hand`).
   - **`#FFFFFF` solid pure white studio background**: Fallback for dark multi-color animals with zero white edges when matting cleanly.
   - **`#000000` solid pure pitch-black background**: Use for **additive glow VFX sprites** (lightning bolts, glowing stink aura, steam wisps) rendered with `mixBlendMode: "screen"`.
2. **Native Prop Merging & Reference-Chaining Rule (Mandatory for Hats, Props & Lip-Sync)**:
   - **Merge Hats/Wearable Props in Nano Banana (NEVER Manual 2D Sticker Hats)**: Always generate/edit base character sprites WITH their required headwear or held props naturally worn on their body (passing `global-assets/prop_protagonist_hat.png` or `global-assets/prop_antagonist_hat.png` as reference so the knit cuff/turban wraps naturally around horns, ears, or feathers with realistic contact shadow and matched lighting). Set `hatBakedIn: true` and omit `hatAnchor`.
   - **Reference-Chain All Variants From the Dressed Base**: NEVER generate `side_mouth_open` from text alone! Generate the dressed `side_neutral` first, then run a **reference-guided image edit** instructing Nano Banana to keep 100% of body geometry, **the worn beanie/turban**, scale texture, lighting, and chroma background identical while ONLY opening the jaw/mouth. This guarantees zero body OR hat jitter during 4-frame binary lip-sync swaps!
3. **Eye Mode Rule**:
   - **Procedural Overlay Mode (`remotion_procedural_overlay` — Recommended)**: End character prompts with `"natural realistic animal eye, no cartoon eyes, keep forehead clear below the beanie/turban cuff for eye overlays"`. Remotion overlays crisp flat 2D eyes, eyebrows, and tears dynamically at 30FPS!
   - **Baked-In Mode (`baked_in_image`)**: Append `"wearing a flat 2D opaque white circular cartoon sticker eye with thin black outline and small black dot pupil pasted over its real eye"`.

---

## 1. Character Cutout Rig Templates (Archetype A)

### 1A. Side Profile — Neutral (`side_neutral`)
- **Nano Banana Prompt**:
  > Ultra-detailed wildlife photography studio cutout of a single `[SPECIES, e.g., giant dark mottled freshwater catfish Clarias with long whiskers]`, shown in a **strict flat orthographic side profile facing left**, full body completely visible from snout to tail tip with zero cropping, mouth tightly closed in a neutral expression. Crisp realistic skin/scale/feather texture, soft diffused neutral overcast top-down lighting (`[MATCH HABITAT: e.g., subtle cool teal-green water ambience / natural woodland daylight]`). Isolated cleanly on a `solid pure white #FFFFFF background` (or `#FF00FF` for white/silver subjects) with zero cast shadow, zero reflection, zero water/ground elements, natural realistic eye, no hats, no text.
- **Universal Prompt**:
  > `wildlife photography cutout of a single [SPECIES], strict orthographic flat side profile facing left, full body uncropped from nose to tail, mouth closed, hyper-realistic skin/scale/feather detail, soft diffused top-down [AMBIENT_LIGHTING], isolated on solid pure white #FFFFFF background, studio alpha cutout asset, razor sharp edges --ar 16:9 --no drop shadow, floor, water background, cartoon style, 3D render, text, cropped tail`

### 1B. Side Profile — Mouth Open (`side_mouth_open` — Reference Edit!)
- **Nano Banana Prompt** *(Attach `side_neutral` image as reference)*:
  > Using the exact reference image of the `[SPECIES]`, keep the entire body silhouette, pose, exact pixel position, texture, fins/limbs, lighting, and solid `#FFFFFF` background 100% unchanged. **ONLY animate the mouth**: open the jaw wide in a natural talking/shouting pose exposing the fleshy pinkish-red interior of the mouth (`[and teeth/beak interior if applicable]`). Keep every other pixel of the head and body identical so it can swap seamlessly with the reference frame.
- **Universal Prompt** *(Img2Img / Inpaint / Kontext with low-change lock)*:
  > `same [SPECIES] in exact same side profile pose and pixel alignment as reference, ONLY lower jaw hinged open talking exposing pink inner mouth cavity, identical scales/feathers, identical solid white #FFFFFF background --ar 16:9 --no pose change, camera shift, shadow`

### 1C. Front-Facing Symmetrical Deadpan (`front_neutral`)
- **Nano Banana Prompt**:
  > Extreme deadpan front-facing symmetrical wildlife photography cutout of a `[SPECIES]` staring straight directly into the camera lens head-on, body centered horizontally (`[fins/wings/ears symmetrically spread out]`), mouth tightly closed in a blank stoic expression. Hyper-realistic macro detail on snout/beak/skin texture, even diffused front-top lighting, isolated cleanly on a solid pure white `#FFFFFF` background, zero shadow, natural realistic eyes, no hats, no text.
- **Universal Prompt**:
  > `symmetrical deadpan front-facing portrait cutout of a [SPECIES] staring straight at camera lens, centered head-on, mouth closed, [pectoral fins/ears] evenly balanced, hyper-realistic wildlife photography, diffused neutral lighting, isolated on solid pure white #FFFFFF background --ar 1:1 --no shadow, cartoon, side angle, background scenery`

### 1D. Front-Facing Extreme Scream / Shock (`front_scream` — Reference Edit!)
- **Nano Banana Prompt** *(Attach `front_neutral` image as reference)*:
  > Using the exact symmetrical front-facing reference image of the `[SPECIES]`, keep the exact head shape, symmetry, body framing, lighting, and solid `#FFFFFF` background identical. **ONLY open the mouth as wide as physically possible** into a cavernous shocked screaming O-shape showing the dark throat, lips/beak interior (`[and rows of sharp teeth if predator]`).

### 1E. Rear / Over-the-Shoulder View (`rear_ots` — for Fake-3D Shot–Reverse-Shot!)
- **Nano Banana Prompt**:
  > Wildlife photography cutout of the `[SPECIES]` viewed strictly from behind (rear 3/4 back view facing away from the camera into the distance), showing the back of its head, dorsal ridge, and tail/backside cleanly. Soft diffused ambient lighting matching the main scene, isolated on a solid pure white `#FFFFFF` background, zero shadow, crisp silhouette. *(Remotion applies `blur(7px)` and positions it at the bottom-left/bottom-right foreground corner!)*

### 1F. Special Action & Body-State Cutouts
Adapt base prompt or reference-edit from `side_neutral`:
- **Charred / Electrocuted (`body_charred`)**: Reference-edit `side_neutral` → `"Keep the exact silhouette and pose, transform the entire skin/scales into crispy blackened charred charcoal texture with faint grey ash highlights and open dazed jaws, solid white #FFFFFF background."`
- **Sunburned / Overheated (`body_sunburned`)**: Reference-edit → `"Tint skin intensely flushed roasted reddish-orange, dry glistening surface, exhausted sagging posture."`
- **Emaciated / Starving (`body_starving`)**: Reference-edit → `"Keep species identity and left-facing side profile, make body dramatically gaunt, sunken, wrinkled ribs showing, hollow cheeks, ragged drooping posture."`
- **Playing Dead / Upside-Down KO (`pose_ko`)**: `"Photorealistic wildlife cutout of [SPECIES] lying flat upside-down on its back with feet/claws sticking stiffly straight up in the air (or curled tightly on its side playing dead), mouth open with pale pink tongue lolling out, isolated on solid white #FFFFFF background, zero shadow."`
- **Dynamic Attack / Drop-Kick / Holding Prop (`pose_action`)**: `"Photorealistic wildlife cutout of [SPECIES] in a hilarious dynamic action pose: [e.g., mid-air flying drop-kick with wings flared wide and both claws thrust forward / sitting upright holding a dark maroon smartphone horizontally with both paws], realistic fur/feathers, isolated on solid white #FFFFFF background, zero shadow."`
- **Anatomical Cutaway / Cross-Section (`body_cutaway`)**: `"National Geographic hyper-detailed photorealistic macro anatomical cutaway of [SPECIES] in strict side profile, cleanly slicing open the [abdomen/stomach/thorax] to reveal [e.g., dense creamy-white fungal mycelium and brown hyphae packed inside the hollow chitin shell], crisp scientific clarity, natural macro lighting, isolated or scene-integrated on [BACKGROUND]."`

---

## 2. Scene-Locked AI Multi-State Templates (Archetype B — e.g., Bear V03, Ant V22)

Use when the character physically interacts with furniture, leaves, moss, or lighting (contact shadows matter!).

### 2A. Master Locked Scene Plate (`scene_base`)
- **Nano Banana Prompt**:
  > Vertical 9:16 `[National Geographic macro wildlife photograph / realistic candid interior photograph]` of `[SUBJECT]` `[ACTION/POSE]` in `[EXACT ENVIRONMENT WITH SPECIFIC LANDMARKS]`. Include deliberate foreground depth framing (`[e.g., out-of-focus mossy twigs / blurred wooden coffee table / silhouetted heads at bottom 15%]`), rich natural shallow depth-of-field bokeh behind the subject, physically accurate soft contact shadows and `[LIGHTING: golden dappled forest light / warm living-room window daylight]`. Leave clean breathing room in the lower third (`y=72%–86%`) for subtitles. Keep natural animal eyes (cartoon eyes added in post) unless baked-in mode is selected. No text, no watermark.
- **Universal Prompt**:
  > `vertical 9:16 photorealistic [macro nature / candid interior] photography, [SUBJECT] [ACTION] in [ENVIRONMENT], blurred foreground depth element at bottom edge, cinematic shallow depth of field bokeh, natural soft contact shadows, [LIGHTING], clean lower-third negative space --ar 9:16 --no text, watermark, cartoon style, CGI plastic look`

### 2B. Scene-Locked State Variant (`scene_variant` — Reference Edit!)
- **Nano Banana Prompt** *(Attach `scene_base` as reference!)*:
  > Using the provided vertical 9:16 photograph as a **strictly locked camera tripod shot**, keep every single background object, furniture piece, tree root, moss patch, camera angle, lens focal length, and framing 100% identical. **ONLY change**: `[STATE DELTA, e.g., (1) the black ant drops the maroon smartphone and throws both front legs high into the air in sudden rage / (2) relight the entire scene into deep cold blue moonlight night with a faint eerie pale glow on the ant's head / (3) replace the empty white plate with a towering mountain of raw pink salmon fillets while keeping the bear in the exact same seat]`. Preserve realistic shadows and lighting consistency.

---

## 3. Configurable Brand Assets (Neon Beanie Role Marker & Optional Human Hands)

### 3A. Protagonist & Antagonist Role Markers (Merged Natively via Nano Banana — `hatBakedIn: true`)
- **Rule**: NEVER composite hats as stiff floating 2D PNG overlays in Remotion! Use `global-assets/prop_protagonist_hat.png` (neon blue/green beanie) and `global-assets/prop_antagonist_hat.png` (red-white checkered turban) strictly as **Nano Banana visual style references** merged naturally onto the character's head with real contour fit, ear/horn interaction, contact shadow, and matched scene lighting.
- **Chroma Selection When Wearing Headwear**:
  - Character wearing **Neon Blue (`#00D4FF`) or Neon Green (`#39FF14`) Beanie** → ALWAYS isolate on **SOLID CHROMA-KEY MAGENTA `#FF00FF`**.
  - Character wearing **Red-White Checkered Turban** → ALWAYS isolate on **SOLID BRIGHT CHROMA-KEY GREEN `#00FF00`**.
- **Nano Banana Merge-Edit Prompt (Dress Existing Character in Neon Beanie)**:
  > Using both provided reference images (the `[SPECIES]` character and the vibrant electric neon `[blue #00D4FF / green #39FF14]` ribbed knit beanie), naturally dress the `[SPECIES]` so it is wearing that exact cuffed ribbed knit beanie snugly on top of its head. Keep the character's exact body pose, scale/fur texture, facial expression, and natural realistic eye completely intact (leave a clear gap below the beanie cuff so the eyes remain fully uncovered!). Add natural wool-knit contour wrapping around the head/horns, realistic soft contact shadow under the beanie cuff, and matched scene lighting. Isolate cleanly on a SOLID UNIFORM BRIGHT CHROMA-KEY MAGENTA `#FF00FF` background with ZERO drop shadow.
- **Nano Banana Merge-Edit Prompt (Dress Existing Predator in Red-White Turban)**:
  > Using both provided reference images (the `[PREDATOR SPECIES]` and the neatly folded red-and-white checkered Arab keffiyeh turban), naturally dress the `[PREDATOR SPECIES]` so it is wearing that exact folded red-and-white checkered turban snugly on top of its head (fitting naturally around/between its ears or feathered crown, leaving the eyes completely uncovered below). Keep the character's exact pose, fur/feather texture, and matched scene lighting with realistic cloth folds and soft contact shadow under the turban. Isolate cleanly on a SOLID UNIFORM BRIGHT CHROMA-KEY GREEN `#00FF00` background with ZERO drop shadow.

### 3B. Optional Human Interaction Props (Hands-Only — NO Recurring Hijab Host)
> **Brand Policy**: Do NOT generate any recurring hijab woman host character. When a script calls for human interaction (pushing, pouring, holding, gently placing), use isolated photorealistic **human hands/forearms only** (`role: "human_hand"`), isolated on `#0000FF` cobalt blue (or `#00FF00` green) with the upper arm extending cleanly off the screen edge so it never floats mid-air.
- **`hand_push_down`**: `"Photorealistic studio cutout of a single bare human forearm and flat palm descending vertically from the top edge pressing forcefully downward, clean natural skin lighting, isolated on solid pure cobalt blue #0000FF background, zero shadow."`
- **`hand_gentle_place`**: `"Photorealistic studio cutout of two gentle human hands reaching down from the top edge with open palms delicately releasing/placing an object onto water, natural daylight, isolated on solid pure cobalt blue #0000FF background, zero shadow."`

---

## 4. Habitat Background Templates (9:16 Vertical — `1080×1920`)

### 4A. Murky Freshwater Pond / Riverbed *(Classic Indobekicot Signature Plate)*
- **Nano Banana Prompt**:
  > Vertical 9:16 photorealistic underwater nature photograph of an empty murky freshwater river/pond with **NO fish and NO animals**. Upper 65% is hazy murky teal-green water with soft diffused vertical sunlight shafts entering from a faint rippling water surface at the very top edge; lower 35% slopes smoothly into a flat olive-green silty/sandy algae-covered riverbed floor with gentle dappled light caustics. Calm empty central staging zone for 2D character compositing, soft depth haze, no text, no watermark.
- **Universal Prompt**:
  > `vertical 9:16 empty murky teal-green freshwater river underwater backdrop, soft vertical top-down light rays, rippling water surface hint at top edge, smooth olive-green sandy algae riverbed floor occupying bottom 35%, clean open middle composition, natural documentary underwater photography --ar 9:16 --no fish, animals, divers, text, bubbles clutter`

### 4B. Deep Pelagic Ocean / Coral Reef
- **Nano Banana Prompt**:
  > Vertical 9:16 empty underwater ocean background with NO animals. `[Choose: (A) Deep open pelagic ocean: bright sunlit turquoise rippling surface at top 25% transitioning smoothly into rich cerulean mid-water and deep midnight navy abyss at bottom with faint suspended plankton dust motes / (B) Shallow tropical coral reef seabed: murky teal-green water with diagonal top-left god-rays over a sandy seabed dotted with soft-focus olive brain corals and dark blurred foreground coral silhouettes in bottom corners]`. Clean central staging space, no text.

### 4C. 3-Tier Split-Waterline Master Plate *(Intro & Above/Below Action — V09, V12, V15, V16)*
- **Nano Banana Prompt**:
  > Vertical 9:16 photorealistic **split-level over/under waterline** documentary photograph with NO animals. Crisp horizontal waterline slicing across `[y=42% or y=50%]`: **Top half (above water)** shows `[e.g., overcast pale misty grey sky, foggy tropical riverbank jungle/palm silhouettes, and a gnarled mossy horizontal tree branch extending over calm glassy water / misty grey ocean waves]`; **Bottom half (underwater)** shows `[e.g., murky olive-green river water with tangled submerged roots, pebbles, and dappled riverbed light / deep dark teal ocean gradient]`. Clean open staging zones both above and below the waterline, even overcast lighting, no text.

### 4D. Forest Floor / Misty Rainforest / Panoramic Lake
- **Nano Banana Prompt**:
  > Vertical 9:16 *(or panoramic 16:9 if horizontal camera pan is planned!)* empty photorealistic nature backdrop with NO animals: `[e.g., damp misty temperate rainforest floor with earthy mossy dirt path, scattered fallen green/oak leaves and twigs in lower 30%, dark fern fronds along sides, and tall vertical dark tree trunks receding into cool silvery-grey fog]`. Eye-level ground camera height so cutout animals stand naturally on the path, soft diffused overcast light, shallow background bokeh, no text.

---

## 5. Props, VFX & Meme Sprite Templates

- **Additive VFX Sprite (Lightning, Glowing Stink Cloud, Steam, Magic Wreath)**:
  > High-contrast isolated VFX sprite of `[e.g., crackling electric cyan-blue and white jagged lightning bolt arcing horizontally with branching sparks / glowing neon lime-green toxic stink smoke wisps rising upward / glowing pink heart-shaped floral sparkle wreath]`, rendered cleanly on a **solid pure pitch-black `#000000` background** for screen/additive compositing, zero edges cropped, vibrant core glow.
- **Physical Prop Cutout (Hook & Worm, Smartphone, Mic, Bib, Nurse Cap, Boat Bow)**:
  > Photorealistic 2D cutout prop of `[e.g., a glossy bright red segmented earthworm impaled on a dark metallic fishing J-hook / a white cloth nurse cap with a crisp red cross emblem / wooden sheep-headed pirate ship bow]`, crisp studio lighting, isolated cleanly on a solid `#FFFFFF` (or `#FF00FF` if white) background, zero shadow.
- **Environmental Color-Shift Variant** *(e.g., Forest → Kalimantan Wildfire)*:
  > Reference-edit from base forest BG → `"Keep the exact tree trunks, foliage silhouettes, and camera angle 100% identical; transform the pale cool mist into thick smoky amber-orange wildfire haze with soft blurred glowing orange-red flames burning behind the distant right-side trees."`
