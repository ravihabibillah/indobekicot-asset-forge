#!/usr/bin/env python3
"""
Precision zero-click VO silence/pause remover for Indobekicot 30FPS pacing.
Removes long breath pauses from ElevenLabs/recorded voiceovers while preserving
natural consonant attacks/decays via lead/tail padding and raised-cosine crossfades,
and emits an exact input-time -> output-time mapping JSON so existing timeline.json
scenes, subtitles, cues, and SFX can be remapped with frame-level accuracy.

Usage:
  python3 trim_vo_silence.py <input_audio> <output_mp3> [map_json]
      [--threshold-db -34] [--max-pause-ms 45] [--lead-ms 28] [--tail-ms 45]
"""

import argparse
import json
import math
import os
import struct
import subprocess
import sys
import wave


def decode_pcm_mono(in_path: str, sr: int = 44100):
    proc = subprocess.run(
        [
            "ffmpeg", "-v", "error", "-i", in_path,
            "-ac", "1", "-ar", str(sr), "-f", "s16le", "-"
        ],
        stdout=subprocess.PIPE,
        check=True,
    )
    raw = proc.stdout
    n = len(raw) // 2
    samples = struct.unpack(f"<{n}h", raw)
    return [s / 32768.0 for s in samples], sr


def trim_silences(
    samples,
    sr: int,
    threshold_db: float = -34.0,
    min_silence_ms: float = 95.0,
    max_pause_ms: float = 40.0,
    lead_ms: float = 28.0,
    tail_ms: float = 45.0,
    fade_ms: float = 10.0,
):
    win = int(sr * 0.010)  # 10ms RMS analysis window
    n_wins = len(samples) // win
    thresh_lin = 10 ** (threshold_db / 20.0)

    # 1. Compute 10ms RMS voice activity
    active = []
    for i in range(n_wins):
        chunk = samples[i * win : (i + 1) * win]
        rms = math.sqrt(sum(x * x for x in chunk) / len(chunk))
        active.append(rms >= thresh_lin)

    # 2. Extract raw speech islands
    islands = []
    in_seg = False
    seg_s = 0
    for i, a in enumerate(active):
        if a and not in_seg:
            in_seg = True
            seg_s = i * win
        elif not a and in_seg:
            in_seg = False
            islands.append([seg_s, i * win])
    if in_seg:
        islands.append([seg_s, len(samples)])

    if not islands:
        return samples, [{"inStart": 0.0, "inEnd": len(samples) / sr, "outStart": 0.0, "outEnd": len(samples) / sr}]

    # 3. Pad each speech island to protect consonant attacks/releases & merge small gaps (< min_silence_ms)
    lead_s = int(sr * lead_ms / 1000.0)
    tail_s = int(sr * tail_ms / 1000.0)
    min_gap_s = int(sr * min_silence_ms / 1000.0)

    merged = []
    for s, e in islands:
        ps = max(0, s - lead_s)
        pe = min(len(samples), e + tail_s)
        if merged and ps - merged[-1][1] <= min_gap_s:
            merged[-1][1] = max(merged[-1][1], pe)
        else:
            merged.append([ps, pe])

    # 4. Assemble tight output with ultra-short micro-gap (max_pause_ms) + smooth raised-cosine crossfade
    fade_s = max(1, int(sr * fade_ms / 1000.0))
    gap_s = max(0, int(sr * max_pause_ms / 1000.0))

    out = []
    mapping = []
    # Small 25ms clean start pad so Frame 0 never clips hard
    start_pad = int(sr * 0.025)
    out.extend([0.0] * start_pad)

    for idx, (s, e) in enumerate(merged):
        seg = list(samples[s:e])
        # Smooth fade-in and fade-out at segment boundaries to guarantee zero clicks
        fi = min(fade_s, len(seg) // 4)
        for k in range(fi):
            w = 0.5 * (1.0 - math.cos(math.pi * k / fi))
            seg[k] *= w
            seg[-(k + 1)] *= w

        if idx > 0 and gap_s > 0:
            # Take quiet room tone / silence of exact max_pause_ms
            out.extend([0.0] * gap_s)
        elif idx > 0 and gap_s == 0:
            # Overlap-add crossfade directly for zero-pause relentless flow!
            ov = min(fade_s, len(out), len(seg))
            out_start_idx = len(out) - ov
            for k in range(ov):
                out[out_start_idx + k] += seg[k]
            mapping.append({
                "inStart": round(s / sr, 5),
                "inEnd": round(e / sr, 5),
                "outStart": round(out_start_idx / sr, 5),
                "outEnd": round((out_start_idx + len(seg)) / sr, 5),
            })
            out.extend(seg[ov:])
            continue

        out_start_idx = len(out)
        out.extend(seg)
        mapping.append({
            "inStart": round(s / sr, 5),
            "inEnd": round(e / sr, 5),
            "outStart": round(out_start_idx / sr, 5),
            "outEnd": round((out_start_idx + len(seg)) / sr, 5),
        })

    # Clean 120ms ending tail so final syllable breathes smoothly
    out.extend([0.0] * int(sr * 0.12))
    return out, mapping


def write_mp3(samples, sr: int, out_mp3: str):
    os.makedirs(os.path.dirname(os.path.abspath(out_mp3)), exist_ok=True)
    tmp_wav = out_mp3 + ".tmp.wav"
    with wave.open(tmp_wav, "w") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        raw = b"".join(
            struct.pack("<h", max(-32767, min(32767, int(x * 32767)))) for x in samples
        )
        w.writeframes(raw)
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", tmp_wav, "-b:a", "192k", out_mp3],
        check=True,
    )
    os.remove(tmp_wav)


def main():
    parser = argparse.ArgumentParser(description="Zero-click VO silence/pause remover for 30FPS Indobekicot pacing.")
    parser.add_argument("input_audio")
    parser.add_argument("output_mp3")
    parser.add_argument("map_json", nargs="?", default=None)
    parser.add_argument("--threshold-db", type=float, default=-34.5)
    parser.add_argument("--min-silence-ms", type=float, default=150.0)
    parser.add_argument("--max-pause-ms", type=float, default=75.0)
    parser.add_argument("--lead-ms", type=float, default=30.0)
    parser.add_argument("--tail-ms", type=float, default=48.0)
    parser.add_argument("--fade-ms", type=float, default=12.0)
    args = parser.parse_args()

    samples, sr = decode_pcm_mono(args.input_audio)
    orig_dur = len(samples) / sr
    out_samples, mapping = trim_silences(
        samples,
        sr,
        threshold_db=args.threshold_db,
        min_silence_ms=args.min_silence_ms,
        max_pause_ms=args.max_pause_ms,
        lead_ms=args.lead_ms,
        tail_ms=args.tail_ms,
        fade_ms=args.fade_ms,
    )
    new_dur = len(out_samples) / sr
    write_mp3(out_samples, sr, args.output_mp3)

    report = {
        "inputFile": os.path.basename(args.input_audio),
        "outputFile": os.path.basename(args.output_mp3),
        "origDurationSec": round(orig_dur, 4),
        "newDurationSec": round(new_dur, 4),
        "savedSec": round(orig_dur - new_dur, 4),
        "segmentsKept": len(mapping),
        "segments": mapping,
    }
    if args.map_json:
        with open(args.map_json, "w") as f:
            json.dump(report, f, indent=2)

    print(
        f"Trimmed VO: {orig_dur:.2f}s -> {new_dur:.2f}s "
        f"(removed {orig_dur - new_dur:.2f}s of silence across {len(mapping)} speech chunks) -> {args.output_mp3}"
    )


if __name__ == "__main__":
    main()
