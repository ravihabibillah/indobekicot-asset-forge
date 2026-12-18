# Indobekicot Script Package & `script.json` Schema (v1.0)

Every run of `indobekicot-script-writer` produces two synchronized artifacts in `projects/<slug>/`:
1. **`script-package.md`** — Human-readable copy-paste VO script, 3 hook candidates, storyboard table, cast summary, and YouTube Title / Hook Cover copy options.
2. **`script.json`** — Machine-validated structured script consumed directly by `indobekicot-asset-forge` and `indobekicot-remotion-animator`.

---

## `script.json` Structure

```json
{
  "schemaVersion": "1.0",
  "projectSlug": "udang-mantis-tinju",
  "title": "Kalau Kamu Jadi Udang Mantis",
  "language": "id",
  "format": "second_person_roleplay",
  "archetype": "archetype_a_2d_cutout",
  "endingType": "perfect_loop",
  "targetDurationSec": 32,
  "hook": {
    "formula": "second_person_brutal_rule",
    "winner": "Kalau kamu jadi udang mantis, pukulanmu lebih cepat dari peluru.",
    "alternates": [
      "Udang warna-warni ini bisa bikin air laut mendidih cuma sekali tinju.",
      "Kepiting sombong ini gak tahu kalau satu pukulan bisa bikin dia pindah server."
    ]
  },
  "cast": [
    {
      "id": "char_mantis_shrimp",
      "species": "Peacock Mantis Shrimp (Odontodactylus scyllarus)",
      "role": "protagonist",
      "wearsRoleMarker": "protagonist",
      "beanieColor": "neon_green",
      "voiceProfile": "narrator_or_smug_protagonist",
      "requiredSprites": ["side_neutral", "side_mouth_open", "front_neutral", "action_punch"]
    },
    {
      "id": "char_crab",
      "species": "Armored Reef Crab",
      "role": "antagonist",
      "wearsRoleMarker": "antagonist",
      "voiceProfile": "cocky_deep",
      "requiredSprites": ["side_neutral", "side_mouth_open", "body_cracked_ko"]
    }
  ],
  "cleanVoText": "Kalau kamu jadi udang mantis, pukulanmu lebih cepat dari peluru. ... Makanya...",
  "loopBridgeCheck": {
    "closingConnector": "Makanya",
    "seamlessReading": "Makanya kalau kamu jadi udang mantis, pukulanmu lebih cepat dari peluru."
  },
  "scenes": [
    {
      "id": "scene_01_hook",
      "sceneType": "stage",
      "estimatedDurationSec": 3.2,
      "transitionIn": "punch_zoom_out",
      "backgroundIdea": "Bright coral reef seabed with turquoise ocean bokeh",
      "colorGrade": "normal",
      "beatType": "hook",
      "lines": [
        {
          "speaker": "narrator",
          "text": "Kalau kamu jadi udang mantis, pukulanmu lebih cepat dari peluru.",
          "deliveryNote": "Brisk, crisp deadpan energy; hit 'peluru' cleanly"
        }
      ],
      "actingCues": [
        {
          "characterId": "char_mantis_shrimp",
          "eyeState": "deadpan_smug",
          "brow": "smug",
          "gaze": "camera",
          "motionPreset": "swim_bob",
          "visualAction": "Protagonist mantis shrimp wearing neon green knit beanie punches forward on beat"
        }
      ],
      "vfx": ["speedlines"],
      "sfx": ["whoosh_punch_in", "sharp_water_snap"]
    }
  ],
  "hookCoverOptions": {
    "youtubeTitles": [
      "This Shrimp Punches Faster Than a Bullet",
      "Why You NEVER Fight a Mantis Shrimp",
      "The Shrimp That Boils Water With One Punch"
    ],
    "coverHeadlines": [
      {
        "line1": "THIS TINY SHRIMP",
        "line2": "PUNCHES",
        "line3": "FASTER THAN BULLETS",
        "line4": "BOILS THE OCEAN!",
        "pixelLabel": "50 mph punch"
      }
    ]
  }
}
```

---

## Allowed Enum Values (1:1 Locked With `indobekicot-asset-forge` & `indobekicot-remotion-animator`)

| Field | Allowed Values |
|---|---|
| `language` | `"id"` \| `"en"` |
| `format` | `"second_person_roleplay"` \| `"in_medias_res_banter"` \| `"dark_natgeo_doc"` \| `"myth_buster_interview"` \| `"tutorial_or_biopic"` |
| `archetype` | `"archetype_a_2d_cutout"` \| `"archetype_b_scene_locked_ai"` \| `"archetype_c_hybrid_meme"` |
| `endingType` | `"perfect_loop"` \| `"cutoff_scream"` \| `"deadpan_aftermath"` \| `"timecard_dark_payoff"` \| `"delayed_reveal"` |
| `hook.formula` | `"in_medias_res_argument"` \| `"second_person_brutal_rule"` \| `"name_vs_reality_irony"` \| `"shocking_concrete_action"` \| `"naive_myth_slam"` \| `"human_routine_disaster"` |
| `cast[].role` | `"protagonist"` \| `"antagonist"` \| `"sidekick"` \| `"prey"` \| `"human_hand"` \| `"ambient_cameo"` |
| `cast[].wearsRoleMarker` | `"protagonist"` \| `"antagonist"` \| `null` |
| `cast[].beanieColor` | `"neon_green"` \| `"neon_blue"` (required when `wearsRoleMarker === "protagonist"`) |
| `scenes[].sceneType` | `"stage"` \| `"timecard"` \| `"comment_card"` \| `"cutaway_video"` |
| `scenes[].transitionIn` | `"punch_zoom_out"` \| `"cut"` \| `"slide_left"` \| `"slide_right"` |
| `scenes[].colorGrade` | `"normal"` \| `"night_blue"` \| `"wildfire_orange"` \| `"crimson_horror"` \| `"dark_moody"` |
| `actingCues[].eyeState` | `"neutral"` \| `"shocked"` \| `"angry"` \| `"deadpan_smug"` \| `"skeptical"` \| `"crying_teary"` \| `"resigned_closed"` \| `"heart_eyes"` \| `"hypnotized_spiral"` \| `"zombie_starburst"` \| `"dead_x"` \| `"overheated_dizzy"` |
| `actingCues[].motionPreset` | `"none"` \| `"swim_bob"` \| `"chuckle_bounce"` \| `"bob_walk"` \| `"rigid_tumble"` \| `"hit_shake"` \| `"deadpan_snap_zoom"` \| `"silhouette_morph"` \| `"ambient_cameo"` \| `"flash_speedster"` \| `"capillary_soak_fill"` \| `"physical_slice_split"` \| `"part_highlight"` \| `"ken_burns_push"` \| `"foreground_dof_passby"` \| `"horizontal_flip_react"` |
| `scenes[].vfx[]` | `"speedlines"` \| `"flow_lines"` \| `"anger_vein"` \| `"stink_aura"` \| `"hearts_fountain"` \| `"dizzy_stars"` \| `"snow"` \| `"embers"` \| `"spores"` \| `"film_countdown"` \| `"red_x"` \| `"kda_badge"` \| `"minecraft_smoke"` \| `"screen_sprite"` |

---

## `script-package.md` Required Sections

1. **Episode Header**: Title, Format, Archetype, Language, Target Duration, Word Count & Estimated WPS, Ending Type.
2. **Hook Options (3 Candidates)**: Winner (highlighted) + 2 Alternates with formula tags.
3. **Clean Voiceover / TTS Script** *(Copy-Paste Ready)*: Pure spoken text with zero stage brackets (or clean speaker-labeled lines for multi-character dialogues).
4. **Scene-by-Scene Storyboard & Acting Table**: Markdown table mapping `Scene | Est. Time | Speaker & Line | Visual Action & Background | Eye / Motion / VFX / SFX`.
5. **Cast & Asset Forge Handoff**: Summary of characters, neon green/blue beanie color choice, required sprite angles, and backgrounds.
6. **YouTube Title & Hook Cover Options**: 3 YouTube title candidates + 2 short 4-row cover headline candidates.
