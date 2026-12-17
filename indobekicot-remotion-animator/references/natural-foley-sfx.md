# Natural Foley SFX Design Guide (Non-Robotic Audio)

Always pair visual actions (transitions, prop pops, Red X cancels, water splashes, slicing, crunches, happy reveals) with **natural, organic foley SFX** rather than leaving `audio.sfx: []` or generating harsh synthetic square/sine beeps.

---

## Core Sound Design Principles

1. **Physical Modeling Over Synthetic Beeps**:
   - **Air Whooshes (`sfx_whoosh_soft`)**: Swept resonant bandpass pink noise (`170 → 950 Hz`) + low chest thump — never sawtooth/sine sweeps.
   - **Cancel / Red X (`sfx_cancel_knock`)**: Hollow damped hardwood double-knock (`tok-tuk`, inharmonic wood partials + transient click) — never robotic buzzers.
   - **Water Splashes & Bubbles (`sfx_splash_plunge`, `sfx_underwater_bubbles`, `sfx_gentle_water_soak`)**: **Minnaert bubble resonance** (damped rising pinch-off chirps `220–1050 Hz` layered over low-passed tank turbulence and filtered spray). Keep gentle water low-passed (`≤ 2800 Hz`) to avoid sandy hiss.
   - **Warm Sparkles & Reveals (`sfx_sparkle_warm`)**: **Karplus-Strong plucked string synthesis** (low-register warm nylon harp/kalimba chords `G4–G5`, `lowpass=3200 Hz`, soft `12 ms` attack) — never high-pitched video-game arpeggios.
   - **Cuts, Crunches & Hops (`sfx_foam_slice`, `sfx_dry_crunch`, `sfx_sponge_hops`)**: Dense stochastic micro-transients modulated by resonant bandpass filters + warm wooden table resonance.
   - **Snap-Zoom & Reveal Impacts (`sfx_dramatic_hit`)**: Brief reverse-air intake into a damped acoustic floor-tom/bass-drum drop (`118 → 48 Hz`) with natural room `aecho`.
2. **Generate Quickly with the Bundled Script**:
   ```bash
   python3 .agents/skills/indobekicot-remotion-animator/scripts/generate_foley_sfx.py projects/<slug>/audio/sfx
   ```
   For script-specific physical actions not in the starter pack (e.g., sizzling, crunching leaves, glass clink), extend the same physical-modeling patterns and polish with `ffmpeg` EQ + short stereo room `aecho`.
3. **Mandatory Audio Audition Before Final Render**:
   - Concatenate new SFX clips (or listen to custom clips directly via `read_file`) to confirm zero harsh hiss, clicks, or robotic artifacts.
4. **Cinema Mix Balance Under Voiceover**:
   - Keep voiceover at `volume: 1.0`.
   - Mix normalized SFX cleanly underneath:
     - Soft transitions / harps: `0.20 – 0.28`
     - Pops / knocks / bubbles / gentle soak: `0.30 – 0.38`
     - Hero impacts / splashes / slices / crunches: `0.40 – 0.54`
   - After rendering, verify the final MP4 mix with `ffmpeg -i out/<slug>.mp4 -af volumedetect -f null -` (`max_volume < -2.0 dB`, zero clipping) and audition key action segments via `read_file`.
