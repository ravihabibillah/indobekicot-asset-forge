#!/usr/bin/env python3
"""
Reusable Natural Physical-Modeling Foley SFX Generator for Indobekicot episodes.
Synthesizes organic, non-robotic foley sounds (Minnaert water bubbles, Karplus-Strong
acoustic plucks, swept pink/brown air whooshes, hollow hardwood double-knocks,
fibrous slicing/crunch, soft wood hops, damped drum hits) using Python stdlib + ffmpeg.

Usage:
  python3 generate_foley_sfx.py <output_sfx_dir>
"""
import math
import os
import random
import struct
import subprocess
import sys
import tempfile
import wave

SR = 48000


def make_rng(seed=42):
    return random.Random(seed)


def write_wav(path, samples):
    peak = max((abs(s) for s in samples), default=0.0)
    scale = (0.88 / peak) if peak > 1e-6 else 1.0
    data = bytearray()
    for s in samples:
        x = math.tanh(s * scale * 1.15) / math.tanh(1.15)
        v = max(-32767, min(32767, int(x * 32767)))
        data += struct.pack("<h", v)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(data)


def polish_with_ffmpeg(raw_wav, final_mp3, af_chain):
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-i", raw_wav,
            "-af", af_chain,
            "-ar", "48000", "-ac", "2", "-b:a", "192k",
            final_mp3,
        ],
        check=True,
    )


class PinkNoise:
    """Paul Kellet 7-stage organic pink noise generator."""
    def __init__(self, rng):
        self.rng = rng
        self.b = [0.0] * 7

    def next(self):
        w = self.rng.uniform(-1.0, 1.0)
        self.b[0] = 0.99886 * self.b[0] + w * 0.0555179
        self.b[1] = 0.99332 * self.b[1] + w * 0.0750759
        self.b[2] = 0.96900 * self.b[2] + w * 0.1538520
        self.b[3] = 0.86650 * self.b[3] + w * 0.3104856
        self.b[4] = 0.55000 * self.b[4] + w * 0.5329522
        self.b[5] = -0.7616 * self.b[5] - w * 0.0168980
        out = sum(self.b[:6]) + self.b[6] + w * 0.5362
        self.b[6] = w * 0.115926
        return out * 0.16


class OnePoleLP:
    def __init__(self, cutoff_hz):
        self.y = 0.0
        self.set_cutoff(cutoff_hz)

    def set_cutoff(self, cutoff_hz):
        c = max(20.0, min(SR * 0.45, cutoff_hz))
        self.a = 1.0 - math.exp(-2.0 * math.pi * c / SR)

    def process(self, x):
        self.y += self.a * (x - self.y)
        return self.y


class BiquadBP:
    def __init__(self, freq, q):
        self.x1 = self.x2 = self.y1 = self.y2 = 0.0
        self.set_params(freq, q)

    def set_params(self, freq, q):
        f = max(30.0, min(SR * 0.45, freq))
        w0 = 2.0 * math.pi * f / SR
        alpha = math.sin(w0) / (2.0 * max(0.2, q))
        cos_w0 = math.cos(w0)
        a0 = 1.0 + alpha
        self.b0 = alpha / a0
        self.b1 = 0.0
        self.b2 = -alpha / a0
        self.a1 = (-2.0 * cos_w0) / a0
        self.a2 = (1.0 - alpha) / a0

    def process(self, x):
        y = self.b0 * x + self.b1 * self.x1 + self.b2 * self.x2 - self.a1 * self.y1 - self.a2 * self.y2
        self.x2, self.x1 = self.x1, x
        self.y2, self.y1 = self.y1, y
        return y


def add_minnaert_bubble(buf, start_idx, f0_hz, dur_s, amp, rise_ratio=1.55):
    """Physical Minnaert water bubble resonance (rising damped pinch-off chirp)."""
    n = int(dur_s * SR)
    phase = 0.0
    for i in range(n):
        idx = start_idx + i
        if idx >= len(buf):
            break
        t = i / SR
        u = i / max(1, n - 1)
        attack = min(1.0, t / 0.0028)
        decay = math.exp(-u * 4.8)
        freq = f0_hz * (1.0 + (rise_ratio - 1.0) * (u ** 1.35))
        phase += 2.0 * math.pi * freq / SR
        buf[idx] += (math.sin(phase) + 0.12 * math.sin(2.0 * phase)) * attack * decay * amp


def karplus_strong_pluck(rng, freq_hz, dur_s, brightness=0.30, amp=0.5):
    """Acoustic nylon-harp / kalimba plucked-string physical model."""
    period = max(4, int(round(SR / freq_hz)))
    lp = OnePoleLP(1800 + brightness * 3800)
    ring = [lp.process(rng.uniform(-1.0, 1.0)) for _ in range(period)]
    mean = sum(ring) / period
    ring = [x - mean for x in ring]

    n = int(dur_s * SR)
    out = [0.0] * n
    prev = ring[-1]
    damp = 0.9965 if freq_hz < 900 else 0.9945
    pos = 0
    for i in range(n):
        cur = ring[pos]
        ring[pos] = damp * (brightness * cur + (1.0 - brightness) * prev)
        prev = cur
        pos = (pos + 1) % period
        out[i] = cur * min(1.0, i / (0.012 * SR)) * amp
    return out


def generate_pack(out_dir):
    os.makedirs(out_dir, exist_ok=True)
    rng = make_rng(42)

    with tempfile.TemporaryDirectory() as raw_dir:
        def emit(name, samples, af_chain):
            raw = os.path.join(raw_dir, f"{name}.wav")
            write_wav(raw, samples)
            polish_with_ffmpeg(raw, os.path.join(out_dir, f"{name}.mp3"), af_chain)

        # 1. Soft cinematic air whoosh (scene transitions)
        n = int(0.34 * SR)
        buf = [0.0] * n
        pn, bp1, bp2, lp = PinkNoise(rng), BiquadBP(260, 1.2), BiquadBP(800, 1.8), OnePoleLP(180)
        for i in range(n):
            u = i / (n - 1)
            env = math.sin(math.pi * (u ** 0.72)) ** 1.7
            f_sw = 170 + 780 * (math.sin(math.pi * (u ** 0.8)) ** 1.4)
            bp1.set_params(f_sw, 1.15)
            bp2.set_params(f_sw * 2.1, 1.6)
            x = pn.next()
            buf[i] = (bp1.process(x) * 1.4 + bp2.process(x) * 0.45 + lp.process(x) * 1.2 * (math.sin(math.pi * min(1.0, u * 1.3)) ** 2)) * env
        emit("sfx_whoosh_soft", buf, "highpass=f=55,lowpass=f=4500,aecho=0.8:0.7:28|52:0.18|0.10,afade=t=out:st=0.26:d=0.08")

        # 2. Hollow hardwood double-knock cancel (Red X — zero robotic buzzer)
        n = int(0.32 * SR)
        buf = [0.0] * n
        pn = PinkNoise(rng)
        for t0, f0, gain in [(0.005, 295.0, 0.85), (0.095, 215.0, 1.0)]:
            s0 = int(t0 * SR)
            bp_c = BiquadBP(f0 * 4.2, 1.8)
            for i in range(int(0.14 * SR)):
                idx = s0 + i
                if idx >= n:
                    break
                t = i / SR
                body = (
                    math.sin(2 * math.pi * f0 * t) * math.exp(-t * 34.0)
                    + 0.42 * math.sin(2 * math.pi * (f0 * 1.54) * t) * math.exp(-t * 58.0)
                    + 0.22 * math.sin(2 * math.pi * (f0 * 2.41) * t) * math.exp(-t * 82.0)
                )
                buf[idx] += (body + bp_c.process(pn.next()) * math.exp(-t * 160.0) * 1.6) * min(1.0, t / 0.0018) * gain
        emit("sfx_cancel_knock", buf, "highpass=f=65,lowpass=f=3200,aecho=0.85:0.75:22|44:0.22|0.10")

        # 3. Soft foam/object hops on wooden table
        n = int(0.88 * SR)
        buf = [0.0] * n
        pn = PinkNoise(rng)
        for t0, f_wood, gain in [(0.02, 175.0, 0.65), (0.24, 190.0, 0.80), (0.47, 182.0, 0.92), (0.68, 155.0, 1.0)]:
            s0 = int(t0 * SR)
            bp_f = BiquadBP(680 + rng.uniform(-80, 90), 1.4)
            for i in range(int(0.11 * SR)):
                idx = s0 + i
                if idx >= n:
                    break
                t = i / SR
                wood = math.sin(2 * math.pi * f_wood * t) * math.exp(-t * 42.0) * 0.7 + math.sin(2 * math.pi * (f_wood * 0.68) * t) * math.exp(-t * 30.0) * 0.45
                buf[idx] += (wood + bp_f.process(pn.next()) * math.exp(-t * 95.0) * 1.3) * min(1.0, t / 0.003) * gain
        emit("sfx_sponge_hops", buf, "highpass=f=60,lowpass=f=2800,aecho=0.85:0.75:19|38:0.16|0.08")

        # 4. Natural cork / cheek pop (prop & badge entrances)
        n = int(0.16 * SR)
        buf = [0.0] * n
        pn, bp = PinkNoise(rng), BiquadBP(1100, 2.2)
        phase = 0.0
        for i in range(n):
            t = i / SR
            if t < 0.045:
                u = t / 0.045
                phase += 2.0 * math.pi * (240.0 + 440.0 * (u ** 0.7)) / SR
                buf[i] = math.sin(phase) * (math.sin(math.pi * u) ** 1.3) * math.exp(-u * 1.8) + bp.process(pn.next()) * math.exp(-t * 240.0) * 0.9
        emit("sfx_pop_organic", buf, "highpass=f=90,lowpass=f=4200,aecho=0.85:0.8:24:0.20")

        # 5. Water plunge splash + Minnaert bubbles
        dur = 1.45
        n = int(dur * SR)
        buf = [0.0] * n
        pn, bp_slap, bp_spray, lp_u = PinkNoise(rng), BiquadBP(950, 0.8), BiquadBP(3200, 0.9), OnePoleLP(340)
        for i in range(n):
            t = i / SR
            x = pn.next()
            slap = bp_slap.process(x) * math.exp(-t * 16.0) * min(1.0, t / 0.008) * 1.8
            thump = math.sin(2 * math.pi * (108.0 - 38.0 * min(1.0, t * 5.0)) * t) * math.exp(-t * 18.0) * 0.55
            spray = bp_spray.process(rng.uniform(-1.0, 1.0)) * math.exp(-max(0.0, t - 0.03) * 4.2) * min(1.0, t / 0.025) * (0.7 + 0.3 * math.sin(2 * math.pi * 19.0 * t + math.sin(t * 47.0))) * 0.85
            sub = lp_u.process(x) * min(1.0, max(0.0, (t - 0.06) / 0.12)) * math.exp(-max(0.0, t - 0.25) * 2.2) * 1.4
            buf[i] = slap + thump + spray + sub
        for k in range(38):
            t0 = max(0.03, min(dur - 0.08, 0.04 + (k / 38.0) ** 1.25 * 0.95 + rng.uniform(-0.02, 0.02)))
            add_minnaert_bubble(buf, int(t0 * SR), rng.uniform(260.0, 1050.0), rng.uniform(0.022, 0.058), rng.uniform(0.14, 0.42) * math.exp(-t0 * 1.1), rng.uniform(1.38, 1.85))
        emit("sfx_splash_plunge", buf, "highpass=f=50,lowpass=f=7800,aecho=0.85:0.75:31|64:0.22|0.12,afade=t=out:st=1.25:d=0.20")

        # 6. Underwater rising bubbles & turbulence
        dur = 2.15
        n = int(dur * SR)
        buf = [0.0] * n
        pn, lp, bp_m = PinkNoise(rng), OnePoleLP(300), BiquadBP(520, 1.5)
        for i in range(n):
            t = i / SR
            fade = min(1.0, t / 0.12) * min(1.0, max(0.0, (dur - t) / 0.25))
            x = pn.next()
            buf[i] = (lp.process(x) * 1.3 + bp_m.process(x) * 0.35) * (0.65 + 0.35 * math.sin(2 * math.pi * 2.3 * t)) * fade * 0.55
        for _ in range(46):
            add_minnaert_bubble(buf, int((0.05 + rng.uniform(0.0, dur - 0.16)) * SR), rng.uniform(220.0, 820.0), rng.uniform(0.026, 0.062), rng.uniform(0.16, 0.42), rng.uniform(1.42, 1.95))
        emit("sfx_underwater_bubbles", buf, "highpass=f=45,lowpass=f=2400,aecho=0.85:0.78:36|72:0.24|0.14")

        # 7. Organic damped drum punch-in (deadpan snap-zoom / reveal impact)
        n = int(0.65 * SR)
        buf = [0.0] * n
        pn, bp_a = PinkNoise(rng), BiquadBP(500, 1.2)
        phase = 0.0
        for i in range(n):
            t = i / SR
            if t < 0.06:
                u = t / 0.06
                bp_a.set_params(280 + 750 * u, 1.3)
                buf[i] = bp_a.process(pn.next()) * (u ** 2.2) * 0.55
            else:
                dt = t - 0.06
                phase += 2.0 * math.pi * (48.0 + 70.0 * math.exp(-dt * 18.0)) / SR
                skin = math.sin(phase) * math.exp(-dt * 6.8) + 0.30 * math.sin(phase * 1.58) * math.exp(-dt * 15.0)
                buf[i] = (skin + bp_a.process(pn.next()) * math.exp(-dt * 55.0) * 1.25) * min(1.0, dt / 0.004)
        emit("sfx_dramatic_hit", buf, "highpass=f=35,lowpass=f=3600,aecho=0.82:0.75:38|78:0.26|0.14,afade=t=out:st=0.52:d=0.13")

        # 8. Dry cellular foam crunch & dust puff
        n = int(0.72 * SR)
        buf = [0.0] * n
        pn, bp_d, bp_c = PinkNoise(rng), BiquadBP(1650, 1.1), BiquadBP(4400, 1.4)
        for i in range(n):
            t = i / SR
            buf[i] = bp_d.process(pn.next()) * min(1.0, t / 0.04) * math.exp(-max(0.0, t - 0.05) * 4.8) * 0.9
        for _ in range(65):
            s0 = int(rng.uniform(0.01, 0.46) * SR)
            cdur = int(rng.uniform(0.002, 0.008) * SR)
            amp = rng.uniform(0.3, 1.1) * math.exp(-(s0 / SR) * 3.0)
            for j in range(cdur):
                if s0 + j < n:
                    buf[s0 + j] += bp_c.process(rng.uniform(-1.0, 1.0)) * math.exp(-j / max(1, cdur * 0.35)) * amp
        emit("sfx_dry_crunch", buf, "highpass=f=350,lowpass=f=8500,aecho=0.85:0.75:18:0.14,afade=t=out:st=0.58:d=0.14")

        # 9. Fibrous knife-slicing-through-foam shear + wooden board tap
        n = int(0.62 * SR)
        buf = [0.0] * n
        pn, bp_sw, bp_sh, bp_cr, bp_wt = PinkNoise(rng), BiquadBP(1800, 1.5), BiquadBP(2600, 0.9), BiquadBP(5200, 1.3), BiquadBP(900, 1.4)
        for i in range(n):
            t = i / SR
            x = pn.next()
            if t < 0.11:
                u = t / 0.11
                bp_sw.set_params(1100 + 2100 * math.sin(math.pi * u), 1.6)
                buf[i] += bp_sw.process(x) * (math.sin(math.pi * u) ** 1.4) * 0.55
            if 0.05 <= t <= 0.45:
                u = (t - 0.05) / 0.40
                bp_sh.set_params(2200 + 1350 * math.sin(math.pi * u) + rng.uniform(-120, 120), 0.95)
                tex = 0.65 + 0.35 * math.sin(2 * math.pi * 62.0 * t + math.sin(t * 140.0))
                buf[i] += (bp_sh.process(rng.uniform(-1.0, 1.0)) * tex * 0.85 + bp_wt.process(x) * 0.75) * (math.sin(math.pi * (u ** 0.75)) ** 1.15)
            if t >= 0.43:
                dt = t - 0.43
                tap = math.sin(2 * math.pi * 240.0 * dt) * math.exp(-dt * 45.0) * 0.65 + math.sin(2 * math.pi * 380.0 * dt) * math.exp(-dt * 75.0) * 0.30 + bp_wt.process(x) * math.exp(-dt * 120.0) * 0.9
                buf[i] += tap * min(1.0, dt / 0.002) * 0.75
        for _ in range(95):
            s0 = int(rng.uniform(0.08, 0.41) * SR)
            cdur = int(rng.uniform(0.0015, 0.0055) * SR)
            amp = rng.uniform(0.22, 0.78)
            for j in range(cdur):
                if s0 + j < n:
                    buf[s0 + j] += bp_cr.process(rng.uniform(-1.0, 1.0)) * math.exp(-j / max(1, cdur * 0.35)) * amp
        emit("sfx_foam_slice", buf, "highpass=f=85,lowpass=f=8500,aecho=0.85:0.75:20|42:0.16|0.08,afade=t=out:st=0.52:d=0.10")

        # 10. Calm warm water touch & gentle soaking droplets
        dur = 2.40
        n = int(dur * SR)
        buf = [0.0] * n
        pn, lp_l, bp_s = PinkNoise(rng), OnePoleLP(340), BiquadBP(900, 0.9)
        for i in range(n):
            t = i / SR
            fade = min(1.0, t / 0.30) * min(1.0, max(0.0, (dur - t) / 0.55))
            x = pn.next()
            lap = lp_l.process(x) * (0.55 + 0.45 * math.sin(2 * math.pi * 0.9 * t)) * math.exp(-t * 0.35) * 0.95
            warm = bp_s.process(x) * (0.5 + 0.5 * math.sin(2 * math.pi * 2.1 * t)) * 0.14
            buf[i] = (lap + warm) * fade
        for k in range(9):
            t0 = max(0.08, min(dur - 0.16, 0.14 + (k / 9.0) * 1.85 + rng.uniform(-0.06, 0.06)))
            add_minnaert_bubble(buf, int(t0 * SR), rng.uniform(360.0, 760.0), rng.uniform(0.036, 0.068), rng.uniform(0.18, 0.34), rng.uniform(1.32, 1.58))
        emit("sfx_gentle_water_soak", buf, "highpass=f=55,lowpass=f=2800,aecho=0.80:0.78:48|96:0.28|0.16")

        # 11. Warm acoustic nylon-harp / kalimba chord roll (Karplus-Strong)
        dur = 1.50
        n = int(dur * SR)
        buf = [0.0] * n
        for t0, freq, amp in [(0.00, 392.00, 0.72), (0.095, 493.88, 0.80), (0.190, 587.33, 0.88), (0.290, 783.99, 0.76)]:
            pluck = karplus_strong_pluck(rng, freq, dur - t0, brightness=0.30, amp=amp)
            s0 = int(t0 * SR)
            for i, val in enumerate(pluck):
                if s0 + i < n:
                    buf[s0 + i] += val
        emit("sfx_sparkle_warm", buf, "highpass=f=110,lowpass=f=3200,aecho=0.78:0.84:60|125:0.34|0.18,afade=t=out:st=1.05:d=0.45")

    print(f"Generated 11 natural foley SFX MP3s in {out_dir}")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python3 generate_foley_sfx.py <output_sfx_dir>", file=sys.stderr)
        sys.exit(1)
    generate_pack(sys.argv[1])
