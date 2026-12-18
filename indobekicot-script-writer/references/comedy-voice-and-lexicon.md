# Indobekicot Comedy Architecture, ID/EN Voice & TTS Prosody Guide

## 1. The Indobekicot Voice: How It Actually Sounds

Indobekicot NEVER sounds like a schoolteacher, a motivational speaker, or a corporate AI explainer. It sounds like **your smartest, most chronically-online friend roasting nature while dropping legitimately wild science**.

### Core Tone Pillars
- **Oral, Not Essay**: Short clauses (`5–14 words`). Contractions, casual connectors (`"tapi"`, `"soalnya"`, `"masalahnya"`, `"padahal"`, `"so here's the thing"`, `"except"`, `"the catch?"`).
- **Deadpan Restraint**: The funniest lines are delivered with a straight face—let the absurdity of the biological fact + understatement carry the joke instead of explaining why it's funny.
- **High-Contrast Whiplash**: Put ultra-mundane modern life (gaming rank, job hunting, coffee, vacuum cleaners, getting disowned from KK) right next to brutal wildlife survival.
- **Fact Accuracy First**: Never fabricate fake science for a gag. The comedic punch works *because* the audience realizes *"wait—that actually happens in real life?!"*

---

## 2. Comedic Device Equivalence Matrix (Indonesian & Global English)

| Comedic Device | Authentic Indonesian (`id`) | Global English (`en`) | Visual/Audio Pairing |
|---|---|---|---|
| **Death / Extinction Euphemism** | *"langsung pindah server"*, *"log out massal"*, *"meninggoi"*, *"ke isekai"*, *"dicoret dari KK"*, *"sampai innalillahi"* | *"instant respawn to the lobby"*, *"mass-uninstalled from the ocean"*, *"deleted from the food chain"*, *"sent straight to the afterlife"* | `dead_x` eye + `minecraft_smoke` + hollow pop/thud SFX |
| **Gaming / Ego Roasts** | *"belum Immo"*, *"rank Epic"*, *"skill issue"*, *"push rank malah lose streak"*, *"bikin malu se-lobby"* | *"hardstuck Bronze"*, *"pure skill issue"*, *"zero map awareness"*, *"throwing the whole match"* | `pop_badge` / `kda_badge` + `deadpan_smug` eye |
| **Brutal Anatomy Roasts** | *"otaknya sebesar kacang Arab"*, *"gak buntung kayak kamu"*, *"badan gepeng kayak kerupuk"*, *"ikan rabun pala batu"* | *"brain the size of a chickpea"*, *"zero survival instincts"*, *"built like a flat potato chip"*, *"zero impulse control"* | `partHighlights` glow or `deadpan_snap_zoom` |
| **Absurd Modern Scale / Metaphor** | *"segede 4 mobil..."*, *"udah kayak vacuum cleaner"*, *"hewan introvert"*, *"susah nyari kerja"* | *"built like a bus with teeth"*, *"literally an underwater vacuum cleaner"*, *"an introvert with 4-inch knives"*, *"unemployed and broke"* | Side-by-side scale prop or cutaway |
| **Interruption / Catchphrase Gag** | Sudden 2-line *pantun* hijack (*"Beli beras sekilo... — Cakep — Diem lo tukang ngibul!"*), `"Hihu!"`, `"Siapa? / Ya elu! / Yang nanya!"` | Cold 1-word callback (*"Peekaboo."*, *"Surprise."*), deadpan interruption (*"Wait—did you actually just fall for that?"*) | `horizontalFlipReact` + `chuckle_bounce` |
| **Hubris → Karma Snap** | *"Gampang banget!"* / *"Mana ada!"* / *"Bisa-bisanya gue kibulin!"* → instant ambush 1.5s later | *"Easy."*, *"What's it gonna do, shoot me?"*, *"Works every single time."* → instant ambush | Gaze shifts toward threat 4–6f before `shocked` + `hit_shake` |
| **Dramatic Latin Name Drop** | Save the real Latin name for the climax reveal (V22: *"Inilah Ophiocordyceps unilateralis—si jamur zombie!"*) | Drop the real Latin/technical term right at the horror/cool peak (*"Meet Ophiocordyceps—nature's real zombie fungus."*) | `punch_zoom_out` + `dark_moody` or `crimson_horror` grade |

> **Topical / Political Reference Guardrail**: Original Indobekicot occasionally drops hyper-local Indonesian current-event memes. By default, **prefer evergreen internet, gaming, and everyday-life analogies** (so episodes stay viral for years and translate cleanly) unless the user explicitly asks for a topical/current-event reference!

---

## 3. Strictly Banned AI-Slop & Textbook Phrases

NEVER use any of these openings, fillers, or closings (also flagged automatically by `validate_script.mjs`):

### Banned Openings (`00:00–00:04`)
- **ID**: *"Halo guys"*, *"Hai semuanya"*, *"Tahukah kamu"*, *"Pernahkah kalian"*, *"Di video kali ini"*, *"Selamat datang"*, *"Mari kita bahas"*, *"Kalian pasti penasaran"*
- **EN**: *"Hey guys"*, *"Did you know"*, *"Have you ever wondered"*, *"In today's video"*, *"Welcome back"*, *"Let's talk about"*, *"Believe it or not"*, *"Get ready to be amazed"*

### Banned Mid-Script Textbook Fillers
- **ID**: *"Menariknya, secara ilmiah..."*, *"Fakta unik lainnya adalah..."*, *"Seperti yang kita ketahui..."*, *"Hal ini disebabkan oleh..."*
- **EN**: *"Interestingly enough..."*, *"Another fascinating fact is..."*, *"As we all know..."*, *"Scientists have discovered that..."* (Replace with sharp oral pivots: *"Masalahnya..."*, *"Anehnya..."*, *"Tragisnya..."*, *"Here's the catch—"*, *"Wait, it gets worse—"*, *"Turns out—"*!)

### Banned Closings
- **ID**: *"Kesimpulannya..."*, *"Jadi begitulah..."*, *"Jangan lupa like, komen, dan subscribe"*, *"Tulis di kolom komentar"*, *"Semoga bermanfaat"*
- **EN**: *"In conclusion..."*, *"So next time you see..."*, *"Don't forget to like and subscribe"*, *"Let me know in the comments"*, *"Thanks for watching"*

---

## 4. Writing Clean Voiceover Copy for TTS (ElevenLabs) & 30FPS Subtitles

Because every word becomes a **1-word ALL-CAPS beat at ~8 frames/word** in `indobekicot-remotion-animator`:
1. **Keep `cleanVoText` 100% pure spoken text**: No `[SFX: zap]`, no `(laughs)`, no stage notes inside the clean TTS copy block.
2. **Use punctuation as beat-timing controls**:
   - Em-dash `—` creates a crisp 100–200ms comedic snap-pivot (great for ElevenLabs!).
   - Ellipsis `...` creates a 300–450ms deadpan suspense beat before a punchline (*"...kisah hidupnya... gelap sekali."*).
   - Short staccato sentences drive punchy rhythm; avoid nested 3-clause academic sentences!
3. **Avoid Tongue-Twister Acronyms or Unpronounceable Symbols**: Write `"four"` or `"19"` cleanly as spoken (`"empat"`, `"19 juta"`), never `"4x"` or `"100%"` unless spoken naturally (`"100 percent"` / `"seratus persen"`).
4. **Multi-Voice Dialogue Formatting**: For `in_medias_res_banter` and `tutorial_or_biopic`, provide BOTH:
   - A **Speaker-Tagged Script** (so user can generate separate ElevenLabs voices per character — e.g., high smug voice for Char A, deep cocky voice for Char B, booming bass voice for Predator!), AND
   - A **Single-Narrator Adaptation Option** if the user prefers recording a single narrator voice!

---

## 5. Brand Identity Guardrails (Mandatory)

- **Protagonist Hat**: Whenever a script has a protagonist (`"kamu"` / main animal), note their signature **neon green (`#39FF14`) or neon blue (`#00D4FF`) knit beanie (`kupluk`)** (never pink beret).
- **No Recurring Hijab Woman Host**: NEVER script scenes with a recurring human hijab presenter. For `"Kalau Kamu Jadi..."` scripts, cut directly into the animal protagonist's world on Frame 0 (or use isolated `human_hand` only when a human hand physically manipulates an object in the story).
- **Antagonist / Boss**: Predators or smug elders (`role: "antagonist"`) receive the configurable `antagonist` role marker (`wearsRoleMarker: "antagonist"`).
- **Visual-First Writing**: Always write lines that *invite* one of our 20 Remotion motion primitives—e.g., high-speed bursts (`flash_speedster`), physical slicing/reveals (`physicalSliceAndSplit`), progressive soaking (`capillarySoakFill`), anatomical spotlights (`partHighlights`), deadpan scream snap-zooms (`deadpan_snap_zoom`), or fake-3D predator OTS reveals (`rear_ots`)!
