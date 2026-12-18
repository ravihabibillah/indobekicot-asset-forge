---
name: indobekicot-script-writer
description: >-
  Write viral short-form edutainment scripts and storyboards in the authentic Indobekicot
  storytelling style (Indonesian or English, 12s-58s vertical 9:16), grounded in forensic
  analysis of all 22 Indobekicot episodes. Produces clean TTS-ready voiceover scripts,
  beat-by-beat director cues (characters, eye expressions, 30FPS motion primitives, SFX, VFX,
  meme beats), Perfect Loop / cut-off endings, and machine-validated script.json ready to pipe
  directly into indobekicot-asset-forge and indobekicot-remotion-animator. Use this skill
  whenever the user wants to write, rewrite, adapt, or brainstorm a script, dialogue, hook,
  or storytelling outline in the Indobekicot style from any topic, animal fact, or raw notes.
---

# Indobekicot Script & Storytelling Writer (Topic / Fact → Script Package + `script.json`)

Turns any raw fact, wildlife trivia, everyday physics/science quirk, myth, or rough idea into a razor-sharp **Indobekicot-style vertical Shorts script** (Indonesian **or** English) engineered for high retention, 30FPS visual comedy, and zero-friction handoff to `indobekicot-asset-forge` and `indobekicot-remotion-animator`.

## Core Storytelling Invariants (Measured Across All 22 Indobekicot Episodes)

Always enforce these rules unless the user explicitly overrides them:
1. **Zero Generic Intros/Outros**: **NEVER** open with *"Halo guys"*, *"Tahukah kamu?"*, *"Pernahkah kalian..."*, *"Did you know..."*, *"In today's video..."*, or end with *"Kesimpulannya..."* / *"Jangan lupa like & subscribe!"*. Hit the premise, conflict, or absurdity on **Word #1**.
2. **Hook ≤ 3.5 Seconds (`5–14 words`)**: The opening sentence must immediately establish a conflict, shocking image, 2nd-person stake, or myth-slam before `00:03.5`.
3. **4-Second Dopamine Rule**: Every **3–5 seconds (`10–18 words`)**, trigger a beat change—speaker switch, deadpan roast, unexpected biological escalation, eye-state shift, SFX hit, or visual gag. Never write more than 2 flat textbook sentences in a row.
4. **Trojan Horse Education**: Smuggle real scientific facts *inside* character banter, petty roasts, hubris-vs-karma traps, or deadpan modern analogies—never lecture like Wikipedia.
5. **Exact Speaking-Rate Word Budget**: Calibrate to **3.2–3.9 words/sec** (empirical median `3.75 w/s` = `8 frames/word` @ 30FPS):
   - Micro Mic-Drop (`12–15s`): `38–55 words`
   - Punchy Skit / Roleplay (`22–30s`): `75–110 words`
   - Flagship Episode *(Default, `32–42s`)*: `115–155 words`
   - Deep Story / Tutorial (`45–55s`): `165–205 words`
6. **Hard Brand Compliance (`brand-config.json`)**:
   - Load `brand-config.json` from workspace root if present (fallback: [brand-config.example.json](../../../brand-config.example.json)).
   - Protagonist (`wearsRoleMarker: "protagonist"`) wears the signature **neon green (`#39FF14`) or neon blue (`#00D4FF`) ribbed knit beanie (`kupluk`)** (choose neon green for blue/ocean scenes, neon blue for warm/green/desert/foam scenes), **merged naturally onto the character sprite by Nano Banana** (`hatBakedIn: true`, never manually pasted as a floating 2D PNG hat).
   - **NEVER write scenes featuring the original Indobekicot hijab woman host.** Even in `"Kalau Kamu Jadi..."` episodes, open directly on the animal/object protagonist in full color (`punch_zoom_out`)—use isolated `human_hand` only if the physical action genuinely requires a human hand.

## Reference Guides (Read on Demand)

- **5 Formats, 6 Hook Formulas & 4 Endings**: [references/story-formats-and-hooks.md](./references/story-formats-and-hooks.md)
- **Comedy Toolbox, ID/EN Voice & TTS Prosody**: [references/comedy-voice-and-lexicon.md](./references/comedy-voice-and-lexicon.md)
- **Machine-Readable `script.json` & `script-package.md` Schema**: [references/script-schema.md](./references/script-schema.md)
- **Forensic Storytelling Bible (All 22 Videos)**: [analysis/indobekicot-storytelling-bible.md](../../../analysis/indobekicot-storytelling-bible.md)

---

## Step-by-Step Procedure

### Step 1 — Fact Intake, Format Selection & Creative Lock

Extract the **1–3 strongest surprising facts** from the user's topic (if the topic has scientific nuance, verify accuracy briefly—Indobekicot comedy hits hardest when the underlying biology/science is 100% real and surprising!).

Select the best fit from the **5 empirical Indobekicot formats** (see [references/story-formats-and-hooks.md](./references/story-formats-and-hooks.md)):
1. **`second_person_roleplay`** (*"Kalau kamu jadi [X]..."* / *"If you're born a [X]..."*) — Best for survival tactics, weird anatomy, predator-prey irony, mystery open-loops, or 12s identity mic-drops.
2. **`in_medias_res_banter`** (2-Character Argument + Karma/Predator Twist, **0% narrator**) — Best for comparisons (*A vs B*), hubris/trap lessons, invasive species reversals, or animal pranks.
3. **`dark_natgeo_doc`** (Deadpan Narrator + Modern Roasts + Meme Punctuation + Perfect Loop) — Best for bizarre/tragic/parasitic biology or mind-blowing natural mechanics.
4. **`myth_buster_interview`** (Naive Myth / Netizen Comments → Slam Rejection → Proof / Interview) — Best for debunking common misconceptions or answering viral comment questions.
5. **`tutorial_or_biopic`** (Step-by-Step Shady Tutorial Dialogue *or* Rapid-Fire True Animal Story) — Best for weird multi-step animal behaviors (`Langkah 1 → 2 → 3`) or famous real-life animal biographies.

Confirm (or infer cleanly from user context):
- **Language**: `id` (casual Jakartan/Indonesian internet banter) or `en` (sharp deadpan Gen-Z / Factopedia-global voice).
- **Target Duration**: Default `30–38s` (`105–135 words`) unless the user asks for micro (`12–15s`) or deep (`45–55s`).
- **Ending Type**: `perfect_loop` (best for `dark_natgeo_doc` & `myth_buster_interview`), `cutoff_scream` or `deadpan_aftermath` (best for `in_medias_res_banter` & `second_person_roleplay`), or `delayed_reveal` (mystery open-loop).

### Step 2 — Engineer 3 Hook Candidates & Pick the Sharpest

Using the **6 empirical hook formulas** in [references/story-formats-and-hooks.md](./references/story-formats-and-hooks.md), draft **3 distinct hook angles** (each ≤ 14 words / ≤ 3.5s) and select the strongest winner for the main script (include the 2 runner-ups in `script-package.md` for A/B testing):
- Check: Does Word #1–#5 create immediate curiosity, visual shock, or conflict?
- Check: Zero banned clichés (*"Tahukah kamu"*, *"Did you know"*, *"Halo guys"*, *"In this video"*)?
- Check: If `endingType === "perfect_loop"`, verify that the closing causal bridge (e.g., `"Makanya..."`, `"Jadi..."`, `"Sampai akhirnya..."`, `"So that's why..."`, `"Which is why..."`) snaps grammatically straight into Word #1 of the winning hook!

### Step 3 — Draft Beat-by-Beat Script & Comedy Layer

Consult [references/comedy-voice-and-lexicon.md](./references/comedy-voice-and-lexicon.md) and write the script as **5–10 tight visual beats (scenes)**:
1. **Spoken Text (`voText`)**: Short, punchy oral clauses (`5–14 words` per sentence). Use punctuation for TTS / voice-actor cadence (`—` for snappy pivots, `...` for 0.3s deadpan pauses, `?` / `!` for pitch hits).
2. **Trojan Horse Fact Check**: Ensure every biological/factual claim is attached to a vivid comparison, roast, mistake, or physical visual action (e.g., *slicing*, *soaking*, *folding fins*, *inflating*, *speedster dash*).
3. **Comedy Cadence**: Include at least:
   - 1 sharp **deadpan roast / understatement** or **modern comparison**,
   - 1 **escalation beat** (Rule of 3+1, hubris trap, or scale/speed contrast),
   - 1 **memorable payoff ending** (`perfect_loop`, `cutoff_scream`, `deadpan_aftermath`, or `delayed_reveal`).
4. **Clean TTS Cut**: Assemble `cleanVoText` containing ONLY spoken words (no `[SFX]`, stage directions, or speaker tags when single-narrator; or clearly labeled per-voice lines when multi-character dialogue) so the user can paste it straight into ElevenLabs or record VO immediately.

### Step 4 — Tag Downstream Production Cues (Asset Forge + Remotion 30FPS)

Attach structured director cues to every scene so `indobekicot-asset-forge` and `indobekicot-remotion-animator` can execute with zero re-interpretation:
- **`cast`**: Each character with `id`, `species`, `role` (`protagonist` | `antagonist` | `sidekick` | `prey` | `human_hand` | `ambient_cameo`), `wearsRoleMarker` (`"protagonist"` | `"antagonist"` | `null`), `voiceProfile`, and required sprite angles (`side_neutral`, `side_mouth_open`, `front_neutral`, `front_scream`, `rear_ots`, or special `body_state`).
- **`scenes[]`**: For each scene, specify:
  - `sceneType` (`"stage"` | `"timecard"` | `"comment_card"` | `"cutaway_video"`)
  - `backgroundIdea` & `colorGrade` (`"normal"` | `"night_blue"` | `"wildfire_orange"` | `"crimson_horror"` | `"dark_moody"`)
  - `transitionIn` (`"punch_zoom_out"` | `"cut"` | `"slide_left"` | `"slide_right"`)
  - `lines[]`: `{ speaker, text, deliveryNote }`
  - `actingCues[]`: character `eyeState` (from the 12 valid procedural states), `motionPreset` (from the 10 actor presets + physical processes like `soakFill` / `partHighlights` / `physicalSliceAndSplit`), `vfx` (from valid built-in VFX types), and `sfx` (organic foley cues matching `natural-foley-sfx.md`).
- **Optional Hook Cover Copy (`hookCoverOptions`)**: Provide 3 YouTube Title candidates + 2–3 short 4-row cover headline options compatible with Issei-style hook covers if the user wants a viral cover intro.

### Step 5 — Write Outputs (`script-package.md` + `script.json`)

Unless the user asks for an inline chat draft only, write BOTH files under `projects/<slug>/` following [references/script-schema.md](./references/script-schema.md):
1. `projects/<slug>/script-package.md` — Clean human-readable pack containing:
   - Episode Metadata & Pacing Budget
   - 3 Hook Candidates (Winner + 2 A/B Alternates)
   - **Clean Copy-Paste VO / TTS Script** (ready for ElevenLabs / voice recording)
   - **Scene-by-Scene Storyboard & Acting Table** (Time, Spoken Line, Visual/Action, Eye/Motion/VFX/SFX)
   - **Cast & Required Asset Summary** (ready for `indobekicot-asset-forge`)
   - **YouTube Title & Cover Headline Options**
2. `projects/<slug>/script.json` — Machine-validated structured script JSON.

### Step 6 — Validate Script Pacing, Hook & Brand Compliance

Always run the zero-dependency validator on `projects/<slug>/script.json` before finalizing:

```bash
node .agents/skills/indobekicot-script-writer/scripts/validate_script.mjs projects/<slug>/script.json
```

Fix any `ERROR` (banned generic intros/outros, oversized hook > 14 words, prohibited hijab woman host, invalid eye/motion/VFX enum, missing cast speaker, broken perfect-loop connector) and address any `WARN` (pacing outside 2.8–4.3 words/sec or dry textbook stretches > 22 words without a visual/comedy beat) before handing off to TTS / `indobekicot-asset-forge`.
