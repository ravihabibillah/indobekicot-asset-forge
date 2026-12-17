import React from 'react';
import { Img, staticFile } from 'remotion';
import { popSpringScale } from '../primitives/motion30fps';
import type { GenericAssetSpec, VfxLayerSpec } from '../types/timeline';

interface VfxOverlaysProps {
  vfxList: VfxLayerSpec[];
  localFrame: number;
  vfxAssetMap: Map<string, GenericAssetSpec>;
}

function seeded01(seed: number): number {
  const x = Math.sin(seed * 91.345 + 17.13) * 47453.5453;
  return x - Math.floor(x);
}

export const VfxOverlays: React.FC<VfxOverlaysProps> = ({
  vfxList,
  localFrame,
  vfxAssetMap,
}) => {
  return (
    <>
      {vfxList.map((vfx, i) => {
        const f = localFrame - vfx.startLocalFrame;
        if (f < 0 || f >= vfx.durationFrames) return null;
        const zIndex = vfx.zIndex ?? 60;
        const x = vfx.x ?? 540;
        const y = vfx.y ?? 960;
        const scale = vfx.scale ?? 1;

        switch (vfx.type) {
          case 'speedlines': {
            // Animated every 2 frames (on-2s) radial white anime rage lines around screen perimeter (V03, V22)
            const seedShift = Math.floor(f / 2) * 13;
            return (
              <svg
                key={i}
                width={1080}
                height={1920}
                viewBox="0 0 1080 1920"
                style={{ position: 'absolute', inset: 0, zIndex, pointerEvents: 'none' }}
              >
                {Array.from({ length: 48 }).map((_, k) => {
                  const angle = ((k / 48) * 360 + seeded01(k + seedShift) * 5) * (Math.PI / 180);
                  const innerR = 460 + seeded01(k * 3 + seedShift) * 240;
                  const outerR = 1280;
                  return (
                    <line
                      key={k}
                      x1={540 + Math.cos(angle) * innerR}
                      y1={960 + Math.sin(angle) * innerR}
                      x2={540 + Math.cos(angle) * outerR}
                      y2={960 + Math.sin(angle) * outerR}
                      stroke="#FFFFFF"
                      strokeWidth={2 + seeded01(k * 7 + seedShift) * 6}
                      opacity={0.78}
                    />
                  );
                })}
              </svg>
            );
          }

          case 'anger_vein': {
            // Red anime 4-corner anger mark (V16 Archerfish)
            const s = popSpringScale(f) * scale;
            const pulse = 1 + Math.sin(f * 0.7) * 0.08;
            return (
              <svg
                key={i}
                width={120}
                height={120}
                viewBox="0 0 100 100"
                style={{
                  position: 'absolute',
                  left: x,
                  top: y,
                  transform: `translate(-50%, -50%) scale(${s * pulse})`,
                  zIndex,
                  pointerEvents: 'none',
                }}
              >
                <g fill="none" stroke="#FF1E2D" strokeWidth={11} strokeLinecap="round">
                  <path d="M 38 14 Q 38 38 14 38" />
                  <path d="M 62 14 Q 62 38 86 38" />
                  <path d="M 38 86 Q 38 62 14 62" />
                  <path d="M 62 86 Q 62 62 86 62" />
                </g>
              </svg>
            );
          }

          case 'red_x': {
            // White-outlined bold Red X cancel mark (V03, V18)
            const s = popSpringScale(f) * scale;
            return (
              <svg
                key={i}
                width={260}
                height={260}
                viewBox="0 0 100 100"
                style={{
                  position: 'absolute',
                  left: x,
                  top: y,
                  transform: `translate(-50%, -50%) scale(${s})`,
                  zIndex,
                  pointerEvents: 'none',
                }}
              >
                <path
                  d="M 20 20 L 80 80 M 80 20 L 20 80"
                  stroke="#FFFFFF"
                  strokeWidth={24}
                  strokeLinecap="round"
                />
                <path
                  d="M 20 20 L 80 80 M 80 20 L 20 80"
                  stroke="#E61919"
                  strokeWidth={14}
                  strokeLinecap="round"
                />
              </svg>
            );
          }

          case 'stink_aura': {
            // Pulsing neon-green toxic stink cloud (V14 Opossum)
            const pulse = 0.85 + Math.sin(f * 0.25) * 0.15;
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: x,
                  top: y,
                  width: 360 * scale,
                  height: 360 * scale,
                  transform: `translate(-50%, -50%) scale(${pulse})`,
                  borderRadius: '50%',
                  background:
                    'radial-gradient(circle, rgba(132,255,46,0.68) 0%, rgba(74,210,20,0.32) 48%, rgba(74,210,20,0) 75%)',
                  filter: 'blur(18px)',
                  zIndex,
                  pointerEvents: 'none',
                }}
              />
            );
          }

          case 'hearts_fountain': {
            const count = vfx.count ?? 10;
            return (
              <div key={i} style={{ position: 'absolute', inset: 0, zIndex, pointerEvents: 'none' }}>
                {Array.from({ length: count }).map((_, k) => {
                  const prog = ((f + k * 4) % Math.max(12, vfx.durationFrames)) / Math.max(12, vfx.durationFrames);
                  const spreadX = (seeded01(k * 11 + 3) - 0.5) * 380 * prog;
                  const riseY = -prog * 440;
                  const hs = (0.6 + seeded01(k * 5) * 0.6) * scale;
                  return (
                    <svg
                      key={k}
                      width={52 * hs}
                      height={52 * hs}
                      viewBox="0 0 32 32"
                      style={{
                        position: 'absolute',
                        left: x + spreadX,
                        top: y + riseY,
                        transform: 'translate(-50%, -50%)',
                        opacity: 1 - prog,
                      }}
                    >
                      <path
                        d="M16 28 C6 20 2 14 2 9 C2 5 5 2 9 2 C12 2 14.5 3.8 16 6.2 C17.5 3.8 20 2 23 2 C27 2 30 5 30 9 C30 14 26 20 16 28 Z"
                        fill="#FF3B8D"
                        stroke="#FFFFFF"
                        strokeWidth={1.6}
                      />
                    </svg>
                  );
                })}
              </div>
            );
          }

          case 'dizzy_stars': {
            // 3 orbiting yellow stars above KO character (V13 Lyrebird)
            return (
              <svg
                key={i}
                width={260 * scale}
                height={110 * scale}
                viewBox="0 0 260 110"
                style={{
                  position: 'absolute',
                  left: x,
                  top: y,
                  transform: 'translate(-50%, -50%)',
                  zIndex,
                  pointerEvents: 'none',
                }}
              >
                <ellipse
                  cx={130}
                  cy={55}
                  rx={100}
                  ry={28}
                  fill="none"
                  stroke="#FFE44D"
                  strokeWidth={3}
                  strokeDasharray="10 8"
                  opacity={0.75}
                />
                {[0, 1, 2].map((sIdx) => {
                  const a = f * 0.22 + (sIdx * Math.PI * 2) / 3;
                  const sx = 130 + Math.cos(a) * 100;
                  const sy = 55 + Math.sin(a) * 28;
                  return (
                    <polygon
                      key={sIdx}
                      points="0,-16 4.5,-5 16,-5 7,2 10,14 0,7 -10,14 -7,2 -16,-5 -4.5,-5"
                      fill="#FFEA00"
                      stroke="#7A5200"
                      strokeWidth={2}
                      transform={`translate(${sx}, ${sy})`}
                    />
                  );
                })}
              </svg>
            );
          }

          case 'snow':
          case 'embers':
          case 'spores': {
            const count = vfx.count ?? 36;
            const color =
              vfx.type === 'snow' ? '#FFFFFF' : vfx.type === 'embers' ? '#FF7A1A' : '#9B5B2E';
            return (
              <div key={i} style={{ position: 'absolute', inset: 0, zIndex, pointerEvents: 'none' }}>
                {Array.from({ length: count }).map((_, k) => {
                  const speedY = 4 + seeded01(k * 3) * 7;
                  const px = (seeded01(k * 17) * 1080 + Math.sin(f * 0.08 + k) * 24 + 1080) % 1080;
                  const py = (seeded01(k * 23) * 1920 + f * speedY) % 1920;
                  const sz = (vfx.type === 'snow' ? 6 : 5) + seeded01(k * 7) * 8;
                  return (
                    <div
                      key={k}
                      style={{
                        position: 'absolute',
                        left: px,
                        top: py,
                        width: sz,
                        height: sz,
                        borderRadius: '50%',
                        backgroundColor: color,
                        opacity: 0.72,
                        filter: vfx.type === 'snow' ? 'blur(1.5px)' : 'none',
                      }}
                    />
                  );
                })}
              </div>
            );
          }

          case 'film_countdown': {
            const fromN = vfx.fromNumber ?? 5;
            const toN = vfx.toNumber ?? 0;
            const steps = Math.max(1, fromN - toN + 1);
            const cur = Math.max(toN, fromN - Math.floor((f / vfx.durationFrames) * steps));
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: x,
                  top: y,
                  width: 240 * scale,
                  height: 240 * scale,
                  transform: 'translate(-50%, -50%)',
                  borderRadius: '50%',
                  background: 'rgba(15, 18, 22, 0.72)',
                  border: '6px solid #FFFFFF',
                  boxShadow: 'inset 0 0 0 12px rgba(255,255,255,0.25)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFFFFF',
                  fontSize: 124 * scale,
                  fontWeight: 900,
                  fontFamily: 'Montserrat, sans-serif',
                  zIndex,
                  pointerEvents: 'none',
                }}
              >
                {cur}
              </div>
            );
          }

          case 'kda_badge': {
            // Gaming feeder KDA text badge like "0/32/2" (V03 Bear, V22 Ant)
            const s = popSpringScale(f) * scale;
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: x,
                  top: y,
                  transform: `translate(-50%, -50%) scale(${s})`,
                  fontFamily: 'Montserrat, Arial Black, sans-serif',
                  fontWeight: 900,
                  fontSize: 54,
                  color: '#FFFFFF',
                  WebkitTextStroke: '7px #000000',
                  paintOrder: 'stroke fill',
                  textShadow: '0 4px 10px rgba(0,0,0,0.85)',
                  zIndex,
                  pointerEvents: 'none',
                }}
              >
                {vfx.text ?? '0/32/2'}
              </div>
            );
          }

          case 'minecraft_smoke': {
            // Blocky white/grey extinction pixel smoke (V12 Megalodon)
            const prog = f / Math.max(1, vfx.durationFrames);
            return (
              <div key={i} style={{ position: 'absolute', inset: 0, zIndex, pointerEvents: 'none' }}>
                {Array.from({ length: 14 }).map((_, k) => {
                  const ang = seeded01(k * 9) * Math.PI * 2;
                  const dist = (20 + seeded01(k * 13) * 140) * prog * scale;
                  const sz = (36 + seeded01(k * 5) * 32) * (1 - prog * 0.4) * scale;
                  return (
                    <div
                      key={k}
                      style={{
                        position: 'absolute',
                        left: x + Math.cos(ang) * dist,
                        top: y + Math.sin(ang) * dist - prog * 40,
                        width: sz,
                        height: sz,
                        transform: 'translate(-50%, -50%)',
                        backgroundColor: k % 2 === 0 ? '#EAEAEA' : '#BFBFBF',
                        opacity: Math.max(0, 1 - prog),
                      }}
                    />
                  );
                })}
              </div>
            );
          }

          case 'screen_sprite': {
            const spec = vfx.assetId ? vfxAssetMap.get(vfx.assetId) : undefined;
            if (!spec?.file) return null;
            return (
              <Img
                key={i}
                src={staticFile(spec.file)}
                style={{
                  position: 'absolute',
                  left: x,
                  top: y,
                  width: 680 * scale,
                  transform: 'translate(-50%, -50%)',
                  mixBlendMode: 'screen',
                  zIndex,
                  pointerEvents: 'none',
                }}
              />
            );
          }

          case 'flow_lines': {
            // Universal smooth laminar or choppy turbulent motion/wind/fluid flow lines
            const isTurbulent = vfx.mode === 'turbulent';
            const isVertical = vfx.direction === 'vertical';
            const mainCol = vfx.color ?? (isTurbulent ? '#FF5E3A' : '#00F0FF');
            const fadeIn = Math.min(1, f / 6);
            const fadeOut = Math.min(1, (vfx.durationFrames - f) / 6);
            const op = Math.max(0, Math.min(1, fadeIn * fadeOut));
            const dashOffset = -f * (isTurbulent ? 14 : 34);

            if (isVertical) {
              const lanes = [-310, -205, -110, 110, 205, 310];
              return (
                <svg
                  key={i}
                  width={1080}
                  height={1920}
                  viewBox="0 0 1080 1920"
                  style={{ position: 'absolute', inset: 0, zIndex, opacity: op, pointerEvents: 'none' }}
                >
                  <defs>
                    <filter id={`flow-glow-v-${i}`} x="-20%" y="-20%" width="140%" height="140%">
                      <feGaussianBlur stdDeviation="5" result="b" />
                      <feMerge>
                        <feMergeNode in="b" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  <g filter={`url(#flow-glow-v-${i})`} fill="none" strokeLinecap="round">
                    {lanes.map((dx, lIdx) => {
                      const sx = x + dx * scale;
                      const bulge = (dx < 0 ? -1 : 1) * (Math.abs(dx) < 160 ? 78 : 42) * scale;
                      const d = `M ${sx} ${y - 680} C ${sx} ${y - 340}, ${sx + bulge} ${y - 120}, ${sx + bulge} ${y + 40} C ${sx + bulge} ${y + 240}, ${sx} ${y + 420}, ${sx} ${y + 680}`;
                      return (
                        <g key={lIdx}>
                          <path
                            d={d}
                            stroke={mainCol}
                            strokeWidth={6}
                            strokeDasharray="170 95"
                            strokeDashoffset={dashOffset - lIdx * 48}
                            opacity={0.78}
                          />
                          {!isTurbulent && (
                            <path
                              d={d}
                              stroke="#FFFFFF"
                              strokeWidth={2.5}
                              strokeDasharray="90 175"
                              strokeDashoffset={dashOffset - lIdx * 48}
                              opacity={0.9}
                            />
                          )}
                        </g>
                      );
                    })}
                  </g>
                </svg>
              );
            }

            const yOffsets = [-215, -145, -75, 75, 145, 215];
            return (
              <svg
                key={i}
                width={1080}
                height={1920}
                viewBox="0 0 1080 1920"
                style={{ position: 'absolute', inset: 0, zIndex, opacity: op, pointerEvents: 'none' }}
              >
                <defs>
                  <filter id={`flow-glow-${i}`} x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="5" result="b" />
                    <feMerge>
                      <feMergeNode in="b" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                <g filter={`url(#flow-glow-${i})`} fill="none" strokeLinecap="round">
                  {yOffsets.map((dy, lIdx) => {
                    const sy = y + dy * scale;
                    const arch = (dy < 0 ? -1 : 1) * (Math.abs(dy) < 110 ? 92 : 54) * scale;
                    const d = isTurbulent
                      ? `M ${x - 520} ${sy} Q ${x - 220} ${sy + arch * 0.6}, ${x - 40} ${sy + arch} Q ${x + 120} ${sy + arch * 1.4 + Math.sin(f * 0.45 + lIdx) * 28}, ${x + 280} ${sy + arch * 0.5 - Math.cos(f * 0.5 + lIdx) * 32} T ${x + 520} ${sy + Math.sin(f * 0.6 + lIdx) * 36}`
                      : `M ${x - 540} ${sy} C ${x - 320} ${sy}, ${x - 160} ${sy + arch}, ${x} ${sy + arch} C ${x + 180} ${sy + arch}, ${x + 320} ${sy}, ${x + 540} ${sy}`;
                    return (
                      <g key={lIdx}>
                        <path
                          d={d}
                          stroke={mainCol}
                          strokeWidth={isTurbulent ? 5 : 6.5}
                          strokeDasharray={isTurbulent ? '65 55' : '200 105'}
                          strokeDashoffset={dashOffset - lIdx * 42}
                          opacity={isTurbulent ? 0.72 : 0.85}
                        />
                        {!isTurbulent && (
                          <path
                            d={d}
                            stroke="#FFFFFF"
                            strokeWidth={2.5}
                            strokeDasharray="95 210"
                            strokeDashoffset={dashOffset - lIdx * 42}
                            opacity={0.92}
                          />
                        )}
                      </g>
                    );
                  })}
                </g>
              </svg>
            );
          }
        }
      })}
    </>
  );
};
