# Expression, Eyebrow, Mouth & Pose Matrix

Use this matrix when breaking down a script in `indobekicot-asset-forge` (to choose which sprites to generate) and when authoring keyframes in `indobekicot-remotion-animator`.

---

## 1. The 12-State 2D Cartoon Eye & Eyebrow System

In `remotion_procedural_overlay` mode (default), ALL 12 eye states below are rendered dynamically in SVG by `<CartoonEyeOverlay />` at 30FPS without generating extra character images!

| Eye State ID | Visual Anatomy | Default Brow | Trigger Script Beats / Emotions |
|---|---|---|---|
| `neutral` | Crisp opaque white circle + thin black outline + black dot pupil | `none` | Explaining facts, calm dialogue, listening, deadpan baseline |
| `shocked` | 1.25× oversized white circle + tiny centered black dot pupil | `none` or `worried` | Sudden predator arrival, plot twist, `"HAH?!"`, `"ALAMAK"` |
| `angry` | Standard white circle + black pupil | `angry` (`\ /` front, `\` side) | Predator attack, shouting, rage, roasting, `"SIALAN"`, `"AWAS"` |
| `deadpan_smug` | Top 45% covered by flat grey/lid bar + centered/side pupil | `flat` | Sarcasm, unimpressed `"bruh"`, stoned/chill dolphin, smug teasing |
| `skeptical` | Asymmetric downward-slanted upper lid slice | `skeptical` | Doubting a friend, debating, `"NGIBUL"`, `"EMANG?"` |
| `crying_teary` | Bright cyan-blue (`#38D6FF`) glossy tear crescent pooling in bottom 35% of white sclera (+ optional animated teardrops) | `worried` (`/ \`) | Fear, bullying, crying, pleading, about to be eaten, `"NANGIS"` |
| `resigned_closed` | Solid flat grey eyelid circle (`#B8BEC4`) with horizontal black slit (`-`) | `flat` | Accepting doom, sleeping, exhausted, wincing (V17, V18, V21) |
| `heart_eyes` | Bright glossy pink-red heart (`#FF2E7E`) replacing pupil (or full sclera) | `none` | Falling in love, admiring beauty, `"BEAUTIFUL"`, romance finale |
| `hypnotized_spiral` | Pale red-tinted sclera + rotating concentric black spiral | `angry` | Brainwashed, mind-controlled, tricked |
| `zombie_starburst` | Neon hot-pink/magenta circle (`#FF2A9D`) + dark center pupil + radiating starburst spokes | `none` | Parasite/fungus mind control, zombie mode |
| `dead_x` | Flat grey circle with bold black `X` (or bare black `+` cross) | `none` | Dead, knocked out, playing dead (*thanatosis*) |
| `overheated_dizzy` | Pale sickly yellow sclera (`#FFF29C`) OR black circle with spinning white spiral/cross | `worried` | Heatstroke/sunburn, poisoned, dizzy KO after hit |

### Eyebrow Presets (`brow`)
- `none`: Goofy innocent wide-eyed stare (classic Indobekicot baseline!)
- `flat`: Horizontal thick black bar (`—`) — serious, explaining, deadpan, unimpressed
- `angry`: Inward-slanted thick black bar (`\` on left eye / `/` on right eye, or single `\` on right-facing profile)
- `worried`: Outward-slanted thick black bar (`/` on left eye / `\` on right eye)
- `skeptical`: One brow raised, one flat/angled
- `smug`: Slightly arched/tilted mocking brow during `"AWOKWOKWOK"`

### Gaze Tracking (`gaze`)
The black dot pupil can shift smoothly or snap to: `center`, `left`, `right`, `up`, `down`, `up-left`, `up-right`, `down-left`, `down-right`, or numeric `{ dx: -0.35..0.35, dy: -0.35..0.35 }`.
- **Rule of Thumb**: When two animals debate left vs right, lock left animal's pupil to `right` and right animal's pupil to `left`. When a giant predator enters from above/side, snap pupil toward the threat 4–6 frames *before* swapping to `shocked` or `crying_teary`!

---

## 2. Mouth & Sprite-Swap Requirements (What MUST Be Generated as Images)

Because mouths deform the photorealistic animal anatomy (jaw, beak, teeth, throat), mouth changes are handled via **pixel-aligned PNG swaps**:

| Mouth State | When Required | Asset Cost | Animation Rule in 30FPS |
|---|---|---|---|
| `closed` (`side_neutral` / `front_neutral`) | Always (mandatory base sprite) | 1 base image | Default hold state & silence frames |
| `open_talk` (`side_mouth_open` / `front_mouth_open`) | Every speaking character | 1 ref-edited image per speaking angle | Swaps `closed ↔ open_talk` every **4 frames (133ms)** synced to speech audio |
| `wide_scream` (`front_scream` / `side_scream`) | Only when script has loud shock, roar, bite, or huge laugh | 1 ref-edited image | Triggered on `deadpanSnapZoom` (`scale 2.2x`) or predator lunge |
| `special_lure` / `biting` | Script-specific biology (snapping turtle worm tongue, biting flesh, sucking jellyfish, anal teeth) | 1 ref-edited image | Held during biological demonstration beat |

---

## 3. Script-Beat → Required Asset Decision Table

Use this lookup when scanning a user's script so you never over-generate or miss a needed pose:

| Pattern Detected in Script | Sprites / Assets to Add to `asset-manifest.json` |
|---|---|
| `"Kalau kamu / lo jadi [Hewan/Objek]..."` | Protagonist `side_neutral` + `front_neutral` wearing the signature **neon green/blue beanie (`kupluk`)** (introduced via 4f `punchZoomOut` or black-silhouette reveal — NO hijab woman host) |
| Two characters arguing / debating | Both characters need `side_neutral` + `side_mouth_open`. Place one left facing right, one right facing left (flip via `scaleX(-1)` if needed — never generate duplicate left/right sprites!). |
| Deadpan monologue / surprising fact (`"Sebenarnya lo bukan..."`) | Protagonist `front_neutral` + `front_scream` (for 1-frame snap zoom!) |
| Giant predator reveal / ambush | Predator `side_neutral` + `side_scream` (jaw wide open) + `antagonist` role marker hat + protagonist `rear_ots` (for blurred foreground OTS reveal!) |
| `"HAHAHAHA"` / `"AWOKWOKWOK"` | No extra sprite needed! Use `side_mouth_open` or `front_mouth_open` + `chuckleBounce` primitive! |
| Electrocuted / burned / roasted | `body_charred` or `body_sunburned` sprite + `vfx_lightning` or `vfx_steam` (on pure black `#000000`) |
| Starving / dying / KO / playing dead | `body_starving` / `pose_ko` + `dead_x` or `crying_teary` eye state (+ optional Minecraft pixel smoke or dizzy stars VFX) |
| Gaming / noob / feeder joke (`"Epic"`, `"Mythic"`, `"0/32/2"`) | Smartphone prop or AI gaming pose + gaming rank emblem / KDA badge overlay |
| Myth-busting / replying to comments | Dark-mode comment card data / Google AI overview card (rendered natively as crisp UI in Remotion — no messy AI text image needed!) |
| Time skip (`"19 bulan kemudian"`, `"Berlama-lama kemudian"`) | Timecard scene (rendered natively in Remotion) + optional `swarm` clone reuse of existing cutout |
| Biological inside-view / parasite / organ | `body_cutaway` anatomical cross-section OR `xray_neon` top-down variant |
| Romantic / happy ending | `heart_eyes` + floating pink hearts / glowing heart wreath VFX |
