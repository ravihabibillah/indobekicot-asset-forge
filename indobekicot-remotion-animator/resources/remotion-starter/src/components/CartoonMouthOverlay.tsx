import React from 'react';
import type { EyeState, MouthAnchor, SubtitleBeat } from '../types/timeline';

interface CartoonMouthOverlayProps {
  anchor: MouthAnchor;
  spriteWidth: number;
  globalFrame: number;
  openness: number; // 0..1 continuous jaw openness from 30fps audio envelope
  isSpeaking: boolean;
  subtitles: SubtitleBeat[];
  eyeState: EyeState;
  outlineColor?: string;
}

type VowelProfile = {
  widthMult: number;
  heightMult: number;
  cornerLift: number;
  showTeeth: boolean;
};

/**
 * Extracts coarse vowel shape profile from the active spoken word & progress through that word
 * so multi-syllable words ("UNDERWATER", "FLORAL", "NATURALLY") visibly morph lip width & roundness.
 */
function sampleWordVowelProfile(
  subtitles: SubtitleBeat[],
  frame: number
): VowelProfile {
  const beat = subtitles.find((s) => frame >= s.startFrame && frame < s.endFrame);
  if (!beat) {
    return { widthMult: 0.9, heightMult: 0.85, cornerLift: 0, showTeeth: true };
  }

  const word = beat.text.toUpperCase().replace(/[^A-Z]/g, '');
  const dur = Math.max(1, beat.endFrame - beat.startFrame);
  const progress = Math.max(0, Math.min(0.999, (frame - beat.startFrame) / dur));

  // Extract ordered vowel clusters & bilabial stops from the word
  const tokens: Array<'O' | 'E' | 'A' | 'M'> = [];
  let i = 0;
  while (i < word.length) {
    const ch = word[i];
    const two = word.slice(i, i + 2);
    if (two === 'OO' || two === 'OU' || two === 'OA' || two === 'OW') {
      tokens.push('O');
      i += 2;
      continue;
    }
    if (two === 'EE' || two === 'EA' || two === 'AI' || two === 'AY') {
      tokens.push('E');
      i += 2;
      continue;
    }
    if (ch === 'O' || ch === 'U' || ch === 'W') {
      tokens.push('O');
    } else if (ch === 'E' || ch === 'I' || ch === 'Y') {
      tokens.push('E');
    } else if (ch === 'A') {
      tokens.push('A');
    } else if ((ch === 'M' || ch === 'B' || ch === 'P') && i > 0 && i < word.length - 1) {
      tokens.push('M');
    }
    i++;
  }

  if (tokens.length === 0) {
    return { widthMult: 0.92, heightMult: 0.8, cornerLift: 0, showTeeth: true };
  }

  const slot = Math.min(tokens.length - 1, Math.floor(progress * tokens.length));
  const tok = tokens[slot];

  switch (tok) {
    case 'O':
      // Rounded compact O/U shape ("FOAM", "SOAK", "KNOW", "PUSH", "OWN", "WHOLE", "HOLD")
      return { widthMult: 0.56, heightMult: 0.96, cornerLift: -0.04, showTeeth: false };
    case 'E':
      // Wide horizontal expressive shape ("NEVER", "PRESS", "WET", "NEED", "INSIDE", "FEEL")
      return { widthMult: 1.16, heightMult: 0.68, cornerLift: 0.08, showTeeth: true };
    case 'A':
      // Tall energetic open jaw ("WATER", "VASE", "HARDER", "FASTER", "NATURALLY")
      return { widthMult: 0.98, heightMult: 1.06, cornerLift: 0.02, showTeeth: true };
    case 'M':
      // Narrow bilabial pinch mid-word
      return { widthMult: 0.84, heightMult: 0.34, cornerLift: 0, showTeeth: false };
  }
}

/**
 * Smoothly averages vowel profile across neighboring frames so lip shape glides organically
 * instead of hard-snapping between vowel slots.
 */
function getSmoothedVowelProfile(subtitles: SubtitleBeat[], frame: number): VowelProfile {
  const prev = sampleWordVowelProfile(subtitles, Math.max(0, frame - 1));
  const cur = sampleWordVowelProfile(subtitles, frame);
  const next = sampleWordVowelProfile(subtitles, frame + 1);
  return {
    widthMult: 0.25 * prev.widthMult + 0.5 * cur.widthMult + 0.25 * next.widthMult,
    heightMult: 0.25 * prev.heightMult + 0.5 * cur.heightMult + 0.25 * next.heightMult,
    cornerLift: 0.25 * prev.cornerLift + 0.5 * cur.cornerLift + 0.25 * next.cornerLift,
    showTeeth: cur.showTeeth || (prev.showTeeth && next.showTeeth),
  };
}

function getMoodRestingCurve(eyeState: EyeState, frame: number): {
  restSmile: number; // positive = smile, negative = frown
  restWidthMult: number;
  skewY: number;
} {
  switch (eyeState) {
    case 'angry':
      return { restSmile: -0.22, restWidthMult: 0.92, skewY: 0 };
    case 'crying_teary':
    case 'overheated_dizzy':
      return {
        restSmile: -0.26 + Math.sin(frame * 0.9) * 0.05,
        restWidthMult: 0.84,
        skewY: 0,
      };
    case 'shocked':
      return { restSmile: -0.15, restWidthMult: 0.72, skewY: 0 };
    case 'deadpan_smug':
      return { restSmile: 0.06, restWidthMult: 0.94, skewY: -0.08 };
    case 'skeptical':
      return { restSmile: -0.05, restWidthMult: 0.88, skewY: 0.09 };
    case 'heart_eyes':
    case 'resigned_closed':
      return { restSmile: 0.32, restWidthMult: 0.96, skewY: 0 };
    default:
      return { restSmile: 0.11, restWidthMult: 0.88, skewY: 0 };
  }
}

export const CartoonMouthOverlay: React.FC<CartoonMouthOverlayProps> = ({
  anchor,
  spriteWidth,
  globalFrame,
  openness,
  isSpeaking,
  subtitles,
  eyeState,
  outlineColor = '#111111',
}) => {
  const baseW = (anchor.width ?? 0.2) * spriteWidth;
  const boxW = baseW * 1.9;
  const boxH = baseW * 1.5;
  const cx = boxW / 2;
  const cy = boxH / 2;
  const strokeW = Math.max(3, baseW * 0.052);

  const effectiveOpen = isSpeaking ? Math.max(0, Math.min(1, openness)) : 0;
  const mood = getMoodRestingCurve(eyeState, globalFrame);
  const vowel = getSmoothedVowelProfile(subtitles, globalFrame);

  // Blend smoothly from resting width -> active vowel width based on jaw openness
  const blend = Math.min(1, effectiveOpen * 2.2);
  const wMult = mood.restWidthMult * (1 - blend) + vowel.widthMult * blend;
  const halfW = (baseW * wMult) / 2;

  const isClosed = effectiveOpen < 0.07;
  const clipId = `mouth-clip-${Math.round(anchor.x * 1000)}-${Math.round(anchor.y * 1000)}`;

  // 1. Resting / closed mouth line (ALWAYS VISIBLE — never blinks/vanishes!)
  if (isClosed) {
    const curveY = mood.restSmile * baseW * 0.34;
    const leftY = cy - mood.skewY * baseW * 0.12;
    const rightY = cy + mood.skewY * baseW * 0.12;
    const pathClosed = `M ${cx - halfW} ${leftY} Q ${cx} ${cy + curveY} ${cx + halfW} ${rightY}`;

    return (
      <svg
        width={boxW}
        height={boxH}
        viewBox={`0 0 ${boxW} ${boxH}`}
        style={{
          position: 'absolute',
          left: `${anchor.x * 100}%`,
          top: `${anchor.y * 100}%`,
          transform: 'translate(-50%, -50%)',
          overflow: 'visible',
          pointerEvents: 'none',
        }}
      >
        <path
          d={pathClosed}
          fill="none"
          stroke={outlineColor}
          strokeWidth={strokeW * 1.12}
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // 2. Smoothly parted talking mouth (continuous Bezier jaw + vowel rounding + teeth + tongue)
  const maxOpenH = baseW * 0.64 * vowel.heightMult;
  const openH = Math.max(strokeW * 1.2, effectiveOpen * maxOpenH);

  // Determine how rounded vs D-shaped the mouth is (O-shapes round both top & bottom symmetrically)
  const isRoundO = vowel.widthMult < 0.72;
  const topArch = isRoundO
    ? -openH * 0.48
    : eyeState === 'angry' || eyeState === 'crying_teary'
      ? -openH * 0.32
      : -openH * 0.14;
  const bottomDrop = isRoundO ? openH * 0.56 : openH * 0.78;
  const cornerY = cy - openH * 0.12 - vowel.cornerLift * baseW * 0.16;

  // Shift center slightly down as jaw opens so the UPPER lip stays anchored naturally while LOWER jaw drops!
  const upperLipAnchorY = cornerY;
  const leftX = cx - halfW;
  const rightX = cx + halfW;

  // Smooth closed Bezier mouth loop (upper lip curve + rounded corners + lower jaw curve)
  const cXOffset = halfW * (isRoundO ? 0.55 : 0.78);
  const mouthPath = [
    `M ${leftX} ${upperLipAnchorY}`,
    `C ${leftX + halfW * 0.32} ${upperLipAnchorY + topArch}, ${rightX - halfW * 0.32} ${upperLipAnchorY + topArch}, ${rightX} ${upperLipAnchorY}`,
    `C ${rightX + (isRoundO ? halfW * 0.08 : 0)} ${upperLipAnchorY + bottomDrop * 0.62}, ${cx + cXOffset} ${upperLipAnchorY + bottomDrop}, ${cx} ${upperLipAnchorY + bottomDrop}`,
    `C ${cx - cXOffset} ${upperLipAnchorY + bottomDrop}, ${leftX - (isRoundO ? halfW * 0.08 : 0)} ${upperLipAnchorY + bottomDrop * 0.62}, ${leftX} ${upperLipAnchorY}`,
    'Z',
  ].join(' ');

  const showTeethRow = vowel.showTeeth && effectiveOpen > 0.2 && halfW > baseW * 0.3;
  const teethHeight = Math.min(openH * 0.32, baseW * 0.14);
  const showTongue = effectiveOpen > 0.26;
  const tongueRy = Math.max(4, openH * 0.38);

  return (
    <svg
      width={boxW}
      height={boxH}
      viewBox={`0 0 ${boxW} ${boxH}`}
      style={{
        position: 'absolute',
        left: `${anchor.x * 100}%`,
        top: `${anchor.y * 100}%`,
        transform: 'translate(-50%, -50%)',
        overflow: 'visible',
        pointerEvents: 'none',
      }}
    >
      <defs>
        <clipPath id={clipId}>
          <path d={mouthPath} />
        </clipPath>
      </defs>

      {/* Deep shaded mouth interior */}
      <path d={mouthPath} fill="#461118" />

      <g clipPath={`url(#${clipId})`}>
        {/* Soft inner throat shadow */}
        <ellipse
          cx={cx}
          cy={upperLipAnchorY + bottomDrop * 0.35}
          rx={halfW * 0.75}
          ry={openH * 0.35}
          fill="#2B090E"
          opacity={0.55}
        />

        {/* Rounded pink tongue rising gently from lower jaw */}
        {showTongue && (
          <>
            <ellipse
              cx={cx}
              cy={upperLipAnchorY + bottomDrop * 0.94}
              rx={halfW * 0.72}
              ry={tongueRy}
              fill="#E85A71"
              stroke="#9C2A3E"
              strokeWidth={Math.max(1.5, strokeW * 0.38)}
            />
            <ellipse
              cx={cx}
              cy={upperLipAnchorY + bottomDrop * 0.85}
              rx={halfW * 0.36}
              ry={tongueRy * 0.28}
              fill="#F5899B"
              opacity={0.55}
            />
          </>
        )}

        {/* Crisp upper white teeth strip pinned neatly under upper lip */}
        {showTeethRow && (
          <rect
            x={leftX + halfW * 0.12}
            y={upperLipAnchorY + topArch * 0.75 - 2}
            width={halfW * 1.76}
            height={teethHeight + 2}
            rx={teethHeight * 0.42}
            fill="#FFFFFF"
            stroke="#D6D6D6"
            strokeWidth={Math.max(1, strokeW * 0.25)}
          />
        )}
      </g>

      {/* Clean bold outer lip outline matching CartoonEyeOverlay */}
      <path
        d={mouthPath}
        fill="none"
        stroke={outlineColor}
        strokeWidth={strokeW}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
};
