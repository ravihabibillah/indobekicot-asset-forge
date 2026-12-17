import { Easing, interpolate, spring } from 'remotion';
import type {
  ActorMotionSpec,
  ColorGradePreset,
  LipSyncSpec,
  NumberOrRange,
} from '../types/timeline';

export function quantizeOn2s(frame: number): number {
  return Math.floor(frame / 2) * 2;
}

export function evalTrack(
  val: NumberOrRange | undefined,
  localFrame: number,
  durationInFrames: number,
  fallback = 0,
  useOn2s = false
): number {
  if (val === undefined) return fallback;
  if (typeof val === 'number') return val;
  const f = useOn2s ? quantizeOn2s(localFrame) : localFrame;
  const maxF = Math.max(1, durationInFrames - 1);
  return interpolate(f, [0, maxF], [val[0], val[1]], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
}

export function isInRanges(frame: number, ranges?: [number, number][]): boolean {
  if (!ranges || ranges.length === 0) return true;
  return ranges.some(([s, e]) => frame >= s && frame < e);
}

/**
 * Indobekicot signature 4-6f punch zoom-out transition on new scene entry (measured in V03, V22)
 */
export function punchZoomOutScale(
  localFrame: number,
  durationFrames = 4,
  fromScale = 1.42
): number {
  if (localFrame >= durationFrames) return 1.0;
  return interpolate(localFrame, [0, durationFrames], [fromScale, 1.0], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
}

/**
 * 4-frame horizontal slide-wipe transition (used for meme cutaways like V18)
 */
export function slideWipeOffsetX(
  localFrame: number,
  direction: 'left' | 'right',
  durationFrames = 4,
  width = 1080
): number {
  if (localFrame >= durationFrames) return 0;
  const start = direction === 'left' ? width : -width;
  return interpolate(localFrame, [0, durationFrames], [start, 0], {
    easing: Easing.out(Easing.quad),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
}

/**
 * 4-frame binary mouth-flap lip-sync (measured in V04 whale: 4f open / 4f closed @30fps)
 */
export function isMouthOpenAtFrame(localFrame: number, lipSync?: LipSyncSpec): boolean {
  if (!lipSync || !lipSync.activeRanges.length) return false;
  if (lipSync.mode === 'explicit_open_ranges') {
    return isInRanges(localFrame, lipSync.activeRanges);
  }
  const cadence = lipSync.cadenceFrames ?? 4;
  for (const [start, end] of lipSync.activeRanges) {
    if (localFrame >= start && localFrame < end) {
      const elapsed = localFrame - start;
      return Math.floor(elapsed / cadence) % 2 === 0;
    }
  }
  return false;
}

/**
 * Pop-in badge spring (MLBB rank icons, Red X, Anger Vein)
 */
export function popSpringScale(localFrame: number, fps = 30): number {
  if (localFrame < 0) return 0;
  return spring({
    frame: localFrame,
    fps,
    config: { damping: 11, stiffness: 320, mass: 0.7 },
  });
}

/**
 * Deterministic hash-based jitter for hit-shake (lightning / slap impact)
 */
function seededSigned(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

export interface MotionDelta {
  dx: number;
  dy: number;
  dScale: number;
  dRot: number;
  isSilhouette: boolean;
  isScreamSnap: boolean;
  extraOpacity: number;
  extraBlurPx: number;
  extraFilter: string;
}

export function computeActorMotion(
  localFrame: number,
  motion?: ActorMotionSpec
): MotionDelta {
  const out: MotionDelta = {
    dx: 0,
    dy: 0,
    dScale: 1,
    dRot: 0,
    isSilhouette: false,
    isScreamSnap: false,
    extraOpacity: 1,
    extraBlurPx: 0,
    extraFilter: '',
  };
  if (!motion || motion.preset === 'none') return out;

  const qf = motion.quantizeOn2s ? quantizeOn2s(localFrame) : localFrame;

  switch (motion.preset) {
    case 'swim_bob': {
      const amp = motion.amplitudePx ?? 8;
      const spd = motion.speed ?? 0.14;
      out.dy = Math.sin(qf * spd) * amp;
      out.dRot = Math.sin(qf * (spd * 0.7)) * 2.2;
      break;
    }
    case 'chuckle_bounce': {
      // Measured in V20 Dolphin: rapid vertical oscillation on-2s (15Hz)
      if (isInRanges(localFrame, motion.activeRanges)) {
        const amp = motion.amplitudePx ?? 12;
        const step = Math.floor(localFrame / 2);
        out.dy = step % 2 === 0 ? -amp : 0;
      }
      break;
    }
    case 'bob_walk': {
      // Measured in V03 Host: 1-PNG sliding horizontally with comical vertical bounce
      const hop = motion.hopPx ?? 15;
      const spd = motion.stepSpeed ?? 0.55;
      const f = motion.quantizeOn2s !== false ? quantizeOn2s(localFrame) : localFrame;
      out.dy = -Math.abs(Math.sin(f * spd)) * hop;
      break;
    }
    case 'rigid_tumble': {
      // Measured in V03 Baby Bear: 1-PNG 360deg tumble + parabolic arc on-2s over ~16f
      const dur = motion.durationFrames ?? 16;
      const f = motion.quantizeOn2s !== false ? quantizeOn2s(localFrame) : localFrame;
      if (f <= dur) {
        const t = Math.min(1, Math.max(0, f / dur));
        out.dRot = (motion.rotations ?? -1) * 360 * t;
        out.dy = -4 * (motion.arcHeightPx ?? 140) * t * (1 - t);
      }
      break;
    }
    case 'hit_shake': {
      if (isInRanges(localFrame, motion.activeRanges)) {
        const intensity = motion.intensityPx ?? 13;
        const rot = motion.rotDeg ?? 4.5;
        out.dx = seededSigned(localFrame * 3 + 1) * intensity;
        out.dy = seededSigned(localFrame * 5 + 7) * (intensity * 0.7);
        out.dRot = seededSigned(localFrame * 7 + 13) * rot;
      }
      break;
    }
    case 'deadpan_snap_zoom': {
      // Measured in V15 Electric Eel: 1-frame instant scale cut, hold, 1-frame snap back
      const start = motion.triggerLocalFrame ?? 0;
      const hold = motion.holdFrames ?? 14;
      if (localFrame >= start && localFrame < start + hold) {
        out.dScale = motion.zoomScale ?? 2.25;
        out.isScreamSnap = true;
      }
      break;
    }
    case 'silhouette_morph': {
      const s0 = motion.silhouetteStartLocalFrame ?? 14;
      const s1 = motion.silhouetteEndLocalFrame ?? 22;
      if (localFrame >= s0 && localFrame <= s1) {
        out.isSilhouette = true;
      }
      break;
    }
    case 'ambient_cameo': {
      out.extraOpacity = 0.65;
      out.extraBlurPx = 1.5;
      out.extraFilter = 'saturate(0.75) brightness(0.88)';
      break;
    }
  }
  return out;
}

export function colorGradeFilter(grade?: ColorGradePreset): string {
  switch (grade) {
    case 'night_blue':
      return 'brightness(0.45) contrast(1.15) saturate(0.85) hue-rotate(190deg)';
    case 'wildfire_orange':
      return 'sepia(0.65) saturate(2.1) hue-rotate(-20deg) brightness(0.82) contrast(1.12)';
    case 'crimson_horror':
      return 'sepia(0.8) saturate(3.2) hue-rotate(-45deg) brightness(0.72) contrast(1.25)';
    case 'dark_moody':
      return 'brightness(0.52) contrast(1.15)';
    default:
      return 'none';
  }
}
