import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import type { BrandConfig, SubtitleBeat } from '../types/timeline';

interface KineticSubtitleProps {
  subtitles: SubtitleBeat[];
  brand: BrandConfig;
}

export const KineticSubtitle: React.FC<KineticSubtitleProps> = ({ subtitles, brand }) => {
  const frame = useCurrentFrame();
  const active = subtitles.find((s) => frame >= s.startFrame && frame < s.endFrame);
  const sub = brand.subtitleStyle;
  const wm = brand.watermark;

  let popScale = 1;
  if (active && sub.popScaleOnSwap) {
    const localF = frame - active.startFrame;
    popScale = interpolate(localF, [0, 2], [0.92, 1.0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  }

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 999,
      }}
    >
      {/* Kinetic 1-word bold ALL-CAPS subtitle */}
      {active && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: `${sub.positionYPercent}%`,
            transform: `translate(-50%, -50%) scale(${popScale})`,
            width: '88%',
            textAlign: 'center',
            fontFamily: sub.fontFamily,
            fontWeight: sub.fontWeight,
            fontSize: sub.fontSizePx,
            lineHeight: 1.05,
            letterSpacing: '0.02em',
            color: active.highlight ? sub.highlightColor : sub.color,
            WebkitTextStroke: `${sub.strokeWidthPx}px ${sub.strokeColor}`,
            paintOrder: 'stroke fill',
            textShadow: '0 6px 12px rgba(0, 0, 0, 0.85)',
            textTransform: sub.uppercase ? 'uppercase' : 'none',
          }}
        >
          {active.text}
        </div>
      )}

      {/* Persistent brand watermark locked directly underneath */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: `${wm.positionYPercent}%`,
          transform: 'translate(-50%, -50%)',
          fontFamily: sub.fontFamily,
          fontWeight: 700,
          fontSize: wm.fontSizePx,
          color: wm.color,
          WebkitTextStroke: `${wm.strokeWidthPx}px ${wm.strokeColor}`,
          paintOrder: 'stroke fill',
          textShadow: '0 2px 6px rgba(0, 0, 0, 0.9)',
          opacity: 0.95,
        }}
      >
        {wm.text}
      </div>
    </div>
  );
};
