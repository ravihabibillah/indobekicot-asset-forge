import React from 'react';
import type {
  BrandConfig,
  BrowStyle,
  EyeState,
  GazeDirection,
  NormalizedAnchor,
} from '../types/timeline';

interface CartoonEyeOverlayProps {
  anchors: NormalizedAnchor[];
  spriteWidth: number;
  state: EyeState;
  brow?: BrowStyle;
  gaze?: GazeDirection;
  localFrame: number;
  eyeColors: BrandConfig['eyeSystem'];
}

function resolveGazeOffset(gaze: GazeDirection | undefined, r: number): { dx: number; dy: number } {
  const step = r * 0.28;
  if (!gaze || gaze === 'center') return { dx: 0, dy: 0 };
  if (typeof gaze === 'object') return { dx: gaze.dx * r, dy: gaze.dy * r };
  switch (gaze) {
    case 'left': return { dx: -step, dy: 0 };
    case 'right': return { dx: step, dy: 0 };
    case 'up': return { dx: 0, dy: -step };
    case 'down': return { dx: 0, dy: step };
    case 'up-left': return { dx: -step * 0.75, dy: -step * 0.75 };
    case 'up-right': return { dx: step * 0.75, dy: -step * 0.75 };
    case 'down-left': return { dx: -step * 0.75, dy: step * 0.75 };
    case 'down-right': return { dx: step * 0.75, dy: step * 0.75 };
  }
}

export const CartoonEyeOverlay: React.FC<CartoonEyeOverlayProps> = ({
  anchors,
  spriteWidth,
  state,
  brow = 'none',
  gaze = 'center',
  localFrame,
  eyeColors,
}) => {
  const isPair = anchors.length >= 2;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
      }}
    >
      {anchors.map((anchor, idx) => {
        const baseR = (anchor.radius ?? 0.045) * spriteWidth;
        const r = state === 'shocked' ? baseR * 1.25 : baseR;
        const box = r * 3.4;
        const cx = box / 2;
        const cy = box / 2;
        const { dx, dy } = resolveGazeOffset(gaze, r);
        const isLeftEye = isPair ? idx === 0 : true;
        const strokeW = Math.max(2, r * 0.14);
        const browW = Math.max(4, r * 0.34);

        // Compute brow rotation angle in degrees
        let browAngle = 0;
        if (brow === 'angry') browAngle = isPair ? (isLeftEye ? 24 : -24) : 22;
        else if (brow === 'worried') browAngle = isPair ? (isLeftEye ? -22 : 22) : -20;
        else if (brow === 'skeptical') browAngle = isLeftEye ? 16 : -6;
        else if (brow === 'smug') browAngle = isPair ? (isLeftEye ? 10 : -10) : 14;

        const clipId = `eye-clip-${idx}-${Math.round(anchor.x * 1000)}-${Math.round(anchor.y * 1000)}`;

        return (
          <svg
            key={idx}
            width={box}
            height={box}
            viewBox={`0 0 ${box} ${box}`}
            style={{
              position: 'absolute',
              left: `${anchor.x * 100}%`,
              top: `${anchor.y * 100}%`,
              transform: 'translate(-50%, -50%)',
              overflow: 'visible',
            }}
          >
            <defs>
              <clipPath id={clipId}>
                <circle cx={cx} cy={cy} r={r} />
              </clipPath>
            </defs>

            {/* Base eyeball by expression state */}
            {state === 'resigned_closed' ? (
              <>
                <circle
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill={eyeColors.eyelidColor}
                  stroke={eyeColors.outlineColor}
                  strokeWidth={strokeW}
                />
                <line
                  x1={cx - r * 0.65}
                  y1={cy + r * 0.05}
                  x2={cx + r * 0.65}
                  y2={cy + r * 0.05}
                  stroke={eyeColors.outlineColor}
                  strokeWidth={strokeW * 1.4}
                  strokeLinecap="round"
                />
              </>
            ) : state === 'dead_x' ? (
              <>
                <circle
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill={eyeColors.eyelidColor}
                  stroke={eyeColors.outlineColor}
                  strokeWidth={strokeW}
                />
                <line
                  x1={cx - r * 0.45}
                  y1={cy - r * 0.45}
                  x2={cx + r * 0.45}
                  y2={cy + r * 0.45}
                  stroke={eyeColors.outlineColor}
                  strokeWidth={strokeW * 1.5}
                  strokeLinecap="round"
                />
                <line
                  x1={cx + r * 0.45}
                  y1={cy - r * 0.45}
                  x2={cx - r * 0.45}
                  y2={cy + r * 0.45}
                  stroke={eyeColors.outlineColor}
                  strokeWidth={strokeW * 1.5}
                  strokeLinecap="round"
                />
              </>
            ) : state === 'zombie_starburst' ? (
              <>
                <circle
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill={eyeColors.zombieColor}
                  stroke={eyeColors.outlineColor}
                  strokeWidth={strokeW}
                />
                <g clipPath={`url(#${clipId})`}>
                  {Array.from({ length: 12 }).map((_, sIdx) => {
                    const ang = (sIdx * 30 * Math.PI) / 180;
                    return (
                      <line
                        key={sIdx}
                        x1={cx}
                        y1={cy}
                        x2={cx + Math.cos(ang) * r}
                        y2={cy + Math.sin(ang) * r}
                        stroke="#4A0024"
                        strokeWidth={Math.max(1.5, r * 0.09)}
                      />
                    );
                  })}
                  <circle cx={cx} cy={cy} r={r * 0.28} fill="#14000A" />
                </g>
              </>
            ) : state === 'hypnotized_spiral' ? (
              <>
                <circle
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill="#FFD6D6"
                  stroke={eyeColors.outlineColor}
                  strokeWidth={strokeW}
                />
                <g
                  clipPath={`url(#${clipId})`}
                  transform={`rotate(${(localFrame * 18) % 360} ${cx} ${cy})`}
                >
                  <circle cx={cx} cy={cy} r={r * 0.78} fill="none" stroke="#111" strokeWidth={strokeW * 0.9} strokeDasharray={`${r * 1.8} ${r * 0.6}`} />
                  <circle cx={cx} cy={cy} r={r * 0.46} fill="none" stroke="#111" strokeWidth={strokeW * 0.9} strokeDasharray={`${r * 1.1} ${r * 0.4}`} />
                  <circle cx={cx} cy={cy} r={r * 0.16} fill="#111" />
                </g>
              </>
            ) : (
              <>
                {/* Standard white (or overheated pale-yellow) sclera */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill={state === 'overheated_dizzy' ? '#FFF29C' : eyeColors.scleraColor}
                  stroke={eyeColors.outlineColor}
                  strokeWidth={strokeW}
                />

                <g clipPath={`url(#${clipId})`}>
                  {/* Crying cyan lower tear crescent (V07-V11, V20 signature!) */}
                  {state === 'crying_teary' && (
                    <>
                      <ellipse
                        cx={cx}
                        cy={cy + r * 0.72}
                        rx={r * 1.05}
                        ry={r * 0.52}
                        fill={eyeColors.tearColor}
                      />
                      <ellipse
                        cx={cx - r * 0.25}
                        cy={cy + r * 0.56}
                        rx={r * 0.28}
                        ry={r * 0.1}
                        fill="#FFFFFF"
                        opacity={0.75}
                      />
                    </>
                  )}

                  {/* Pupil or Heart pupil */}
                  {state === 'heart_eyes' ? (
                    <path
                      d={`M ${cx + dx} ${cy + dy + r * 0.48}
                          C ${cx + dx - r * 0.72} ${cy + dy + r * 0.05},
                            ${cx + dx - r * 0.55} ${cy + dy - r * 0.62},
                            ${cx + dx} ${cy + dy - r * 0.22}
                          C ${cx + dx + r * 0.55} ${cy + dy - r * 0.62},
                            ${cx + dx + r * 0.72} ${cy + dy + r * 0.05},
                            ${cx + dx} ${cy + dy + r * 0.48} Z`}
                      fill="#FF2E7E"
                      stroke="#9E003F"
                      strokeWidth={strokeW * 0.5}
                    />
                  ) : (
                    <circle
                      cx={cx + dx}
                      cy={cy + dy}
                      r={state === 'shocked' ? r * 0.2 : r * 0.27}
                      fill={eyeColors.pupilColor}
                    />
                  )}

                  {/* Half-lidded deadpan / skeptical flat grey lid */}
                  {(state === 'deadpan_smug' || state === 'skeptical') && (
                    <rect
                      x={cx - r * 1.2}
                      y={cy - r * 1.2}
                      width={r * 2.4}
                      height={r * 1.15}
                      fill={eyeColors.eyelidColor}
                      stroke={eyeColors.outlineColor}
                      strokeWidth={strokeW}
                      transform={
                        state === 'skeptical'
                          ? `rotate(${isLeftEye ? 14 : -14} ${cx} ${cy})`
                          : undefined
                      }
                    />
                  )}
                </g>

                {/* Re-stroke outer ring cleanly over clipped fills */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill="none"
                  stroke={eyeColors.outlineColor}
                  strokeWidth={strokeW}
                />
              </>
            )}

            {/* Animated overflow teardrop for crying_teary */}
            {state === 'crying_teary' && (
              <circle
                cx={cx + (isLeftEye ? -r * 0.35 : r * 0.35)}
                cy={cy + r * 1.05 + ((localFrame % 12) / 12) * (r * 0.9)}
                r={r * 0.22}
                fill={eyeColors.tearColor}
                opacity={1 - (localFrame % 12) / 12}
              />
            )}

            {/* Thick flat black 2D eyebrow bar */}
            {brow !== 'none' && (
              <line
                x1={cx - r * 1.12}
                y1={cy - r * 1.18}
                x2={cx + r * 1.12}
                y2={cy - r * 1.18}
                stroke={eyeColors.outlineColor}
                strokeWidth={browW}
                strokeLinecap="round"
                transform={`rotate(${browAngle} ${cx} ${cy - r * 1.18})`}
              />
            )}
          </svg>
        );
      })}
    </div>
  );
};
