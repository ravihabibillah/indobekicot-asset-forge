import React from 'react';
import { Img, staticFile } from 'remotion';
import {
  computeActorMotion,
  computeFlashPose,
  evalTrack,
  isInRanges,
  isMouthOpenAtFrame,
} from '../primitives/motion30fps';
import type {
  BrandConfig,
  CharacterAssetSpec,
  EyeKeyframe,
  GenericAssetSpec,
  SceneActorSpec,
  SubtitleBeat,
} from '../types/timeline';
import { CartoonEyeOverlay } from './CartoonEyeOverlay';
import { CartoonMouthOverlay } from './CartoonMouthOverlay';

interface CutoutActorProps {
  actor: SceneActorSpec;
  character: CharacterAssetSpec;
  localFrame: number;
  globalFrame: number;
  sceneDuration: number;
  brand: BrandConfig;
  eyeSystemMode: 'remotion_procedural_overlay' | 'baked_in_image';
  propAssetMap: Map<string, GenericAssetSpec>;
  audioOpenness?: number;
  subtitles?: SubtitleBeat[];
}

function getActiveEyeKeyframe(
  timeline: EyeKeyframe[] | undefined,
  localFrame: number
): EyeKeyframe | null {
  if (!timeline || timeline.length === 0) return null;
  let active: EyeKeyframe = timeline[0];
  for (const kf of timeline) {
    if (kf.localFrame <= localFrame) active = kf;
    else break;
  }
  return active;
}

function seededSigned(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

/**
 * Generates jagged superhero Speed Force lightning polyline strings connecting trail points.
 */
function buildLightningBoltPath(
  pts: Array<{ x: number; y: number }>,
  seed: number,
  jitterPx: number,
  offsetY: number
): string {
  if (pts.length < 2) return '';
  const verts: string[] = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const jx = i === 0 ? 0 : seededSigned(seed + i * 17) * jitterPx;
    const jy = i === 0 ? offsetY * 0.4 : offsetY + seededSigned(seed + i * 31) * jitterPx;
    verts.push(`${(p.x + jx).toFixed(1)},${(p.y + jy).toFixed(1)}`);
    // Add crisp midpoint lightning kink between trail samples
    if (i < pts.length - 1) {
      const next = pts[i + 1];
      const mx = (p.x + next.x) / 2 + seededSigned(seed + i * 53 + 7) * jitterPx * 1.4;
      const my = (p.y + next.y) / 2 + offsetY + seededSigned(seed + i * 71 + 3) * jitterPx * 1.4;
      verts.push(`${mx.toFixed(1)},${my.toFixed(1)}`);
    }
  }
  return verts.join(' ');
}

export const CutoutActor: React.FC<CutoutActorProps> = ({
  actor,
  character,
  localFrame,
  globalFrame,
  sceneDuration,
  brand,
  eyeSystemMode,
  propAssetMap,
  audioOpenness,
  subtitles = [],
}) => {
  if (actor.showFromLocalFrame !== undefined && localFrame < actor.showFromLocalFrame) {
    return null;
  }
  if (actor.hideAfterLocalFrame !== undefined && localFrame > actor.hideAfterLocalFrame) {
    return null;
  }

  const useOn2s = Boolean(actor.motion?.quantizeOn2s);
  const baseX = evalTrack(actor.x, localFrame, sceneDuration, 540, useOn2s);
  const baseY = evalTrack(actor.y, localFrame, sceneDuration, 960, useOn2s);
  const baseScale = evalTrack(actor.scale, localFrame, sceneDuration, 1, useOn2s);
  const baseRot = evalTrack(actor.rotation, localFrame, sceneDuration, 0, useOn2s);

  const delta = computeActorMotion(localFrame, actor.motion);

  // Resolve horizontal flip + reactive 1-frame flips
  let isFlipped = Boolean(actor.flipX);
  if (actor.flipAtLocalFrames) {
    for (const ff of actor.flipAtLocalFrames) {
      if (localFrame >= ff) isFlipped = !isFlipped;
    }
  }

  // Resolve active sprite (scream snap overrides lipSync; audio_procedural keeps clean base sprite + SVG talking mouth)
  const useProceduralMouth = actor.lipSync?.mode === 'audio_procedural';
  let spriteKey = actor.sprite;
  if (delta.isScreamSnap && actor.motion?.screamSprite && character.sprites[actor.motion.screamSprite]) {
    spriteKey = actor.motion.screamSprite;
  } else if (
    !useProceduralMouth &&
    isMouthOpenAtFrame(localFrame, actor.lipSync) &&
    actor.lipSync?.openSprite &&
    character.sprites[actor.lipSync.openSprite]
  ) {
    spriteKey = actor.lipSync.openSprite;
  }

  const spriteSpec = character.sprites[spriteKey] ?? Object.values(character.sprites)[0];
  if (!spriteSpec) return null;

  const isAudioSpeaking =
    useProceduralMouth &&
    !delta.isScreamSnap &&
    !delta.isSilhouette &&
    isInRanges(localFrame, actor.lipSync?.activeRanges);
  const fallbackSyllableOpen =
    0.46 + 0.34 * Math.sin(localFrame * 0.72) + 0.16 * Math.sin(localFrame * 1.45);
  const resolvedOpenness =
    audioOpenness !== undefined
      ? audioOpenness
      : Math.max(0.12, Math.min(0.95, fallbackSyllableOpen));
  const activeVocalOpen = isAudioSpeaking ? Math.max(0, Math.min(1, resolvedOpenness)) : 0;
  // Subtle physical vocal squash-and-stretch on stressed syllables so the character breathes while speaking
  const vocalScaleX = 1 - activeVocalOpen * 0.014;
  const vocalScaleY = 1 + activeVocalOpen * 0.024;
  const vocalDy = -activeVocalOpen * 3.5;

  const renderProceduralMouth =
    useProceduralMouth &&
    eyeSystemMode === 'remotion_procedural_overlay' &&
    character.role !== 'human_host' &&
    character.role !== 'human_hand' &&
    !delta.isSilhouette &&
    !delta.isScreamSnap &&
    Boolean(spriteSpec.mouthAnchor);

  const widthPx = actor.widthPx ?? 640;
  const totalScale = baseScale * delta.dScale;
  const totalBlur = (actor.blurPx ?? 0) + delta.extraBlurPx;
  const totalOpacity = (actor.opacity ?? 1) * delta.extraOpacity;

  // Configurable role marker hat — skipped automatically when hatBakedIn is true (native Nano Banana merged headwear!)
  const isHatBakedIn = Boolean(spriteSpec.hatBakedIn || character.hatBakedIn);
  const roleMarkerKind = isHatBakedIn
    ? null
    : (actor.wearsRoleMarker ?? character.wearsRoleMarker ?? null);
  let hatFile: string | null = null;
  let hatDefaultScale = 1;
  if (roleMarkerKind === 'protagonist' && brand.roleMarkers.protagonist.enabled) {
    hatFile = propAssetMap.get(brand.roleMarkers.protagonist.assetId)?.file ?? null;
    hatDefaultScale = brand.roleMarkers.protagonist.defaultScale;
  } else if (roleMarkerKind === 'antagonist' && brand.roleMarkers.antagonist.enabled) {
    hatFile = propAssetMap.get(brand.roleMarkers.antagonist.assetId)?.file ?? null;
    hatDefaultScale = brand.roleMarkers.antagonist.defaultScale;
  }

  const eyeKf = getActiveEyeKeyframe(actor.eyeTimeline, localFrame);
  const renderProceduralEyes =
    eyeSystemMode === 'remotion_procedural_overlay' &&
    character.role !== 'human_host' &&
    character.role !== 'human_hand' &&
    !delta.isSilhouette &&
    Boolean(spriteSpec.eyeAnchors?.length);

  // Check if superhero Flash speedster mode is active on this frame
  const isFlashActive =
    actor.motion?.preset === 'flash_speedster' &&
    isInRanges(localFrame, actor.motion.activeRanges);

  if (isFlashActive && actor.motion) {
    const defaultLeft = character.facingDefault === 'left' ? !isFlipped : isFlipped;
    const heroPose = computeFlashPose(localFrame, baseX, baseY, actor.motion, defaultLeft);
    const trailCount = actor.motion.flashTrailCount ?? 5;
    const primaryColor = actor.motion.flashColor ?? '#FFE600';
    const secondaryColor = actor.motion.flashSecondaryColor ?? '#FF6D00';
    const zBase = actor.zIndex ?? 24;

    // Collect recent trail poses (fractional 0.65f steps for dense electric trails!)
    const trailPoses = [];
    const activeStart = actor.motion.activeRanges?.find(
      ([s, e]) => localFrame >= s && localFrame < e
    )?.[0] ?? (actor.showFromLocalFrame ?? 0);

    for (let k = 1; k <= trailCount; k++) {
      const sampleF = localFrame - k * 0.65;
      if (sampleF < activeStart) break;
      trailPoses.push({
        k,
        pose: computeFlashPose(sampleF, baseX, baseY, actor.motion, defaultLeft),
      });
    }

    const boltPts = [
      { x: heroPose.x, y: heroPose.y },
      ...trailPoses.map((tp) => ({ x: tp.pose.x, y: tp.pose.y })),
    ];
    const bolt1 = buildLightningBoltPath(boltPts, localFrame * 11 + 1, 22, -26);
    const bolt2 = buildLightningBoltPath(boltPts, localFrame * 17 + 5, 28, 28);
    const bolt3 = buildLightningBoltPath(boltPts, localFrame * 23 + 9, 16, 0);

    const resolveFlipSign = (facingLeft: boolean): number => {
      const nativeLeft = character.facingDefault === 'left';
      return facingLeft === nativeLeft ? 1 : -1;
    };

    const heroFlipSign = resolveFlipSign(heroPose.facingLeft);
    const stretchX = 1 + heroPose.speedNorm * 0.16;
    const stretchY = 1 - heroPose.speedNorm * 0.08;

    return (
      <>
        {/* 1. Speed Force Electric Lightning Trail & Sparks (full canvas SVG behind hero) */}
        {boltPts.length >= 2 && (
          <svg
            width={1080}
            height={1920}
            viewBox="0 0 1080 1920"
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: zBase - 2,
              pointerEvents: 'none',
            }}
          >
            <defs>
              <filter id={`flash-glow-${actor.id}`} x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="8" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <g filter={`url(#flash-glow-${actor.id})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
              {/* Outer orange-gold Speed Force glow strokes */}
              <polyline points={bolt1} stroke={secondaryColor} strokeWidth={18} opacity={0.68} />
              <polyline points={bolt2} stroke={secondaryColor} strokeWidth={15} opacity={0.62} />
              <polyline points={bolt3} stroke={primaryColor} strokeWidth={12} opacity={0.82} />
              {/* Bright electric yellow mid-bolts */}
              <polyline points={bolt1} stroke={primaryColor} strokeWidth={8} opacity={0.95} />
              <polyline points={bolt2} stroke={primaryColor} strokeWidth={7} opacity={0.9} />
              {/* Blinding white-hot lightning cores */}
              <polyline points={bolt1} stroke="#FFFFFF" strokeWidth={3.5} opacity={0.98} />
              <polyline points={bolt3} stroke="#FFFFFF" strokeWidth={3} opacity={0.95} />
            </g>
            {/* Crackling lightning sparks scattered along trail */}
            {trailPoses.map(({ k, pose }) => {
              const sx = pose.x + seededSigned(localFrame * 31 + k * 7) * 58;
              const sy = pose.y + seededSigned(localFrame * 43 + k * 13) * 52;
              const sr = 5 + Math.abs(seededSigned(localFrame + k * 5)) * 7;
              return (
                <circle
                  key={`spark-${k}`}
                  cx={sx}
                  cy={sy}
                  r={sr}
                  fill={k % 2 === 0 ? '#FFFFFF' : primaryColor}
                  opacity={Math.max(0.25, 1 - k * 0.16)}
                />
              );
            })}
          </svg>
        )}

        {/* 2. Speedster Ghost Afterimages (fading golden/electric echoes behind the fish) */}
        {trailPoses
          .slice()
          .reverse()
          .map(({ k, pose }) => {
            const ghostOpacity = Math.max(0.1, 0.62 - k * 0.11) * totalOpacity;
            const ghostFlip = resolveFlipSign(pose.facingLeft);
            const ghostStretch = 1 + pose.speedNorm * 0.14;
            return (
              <div
                key={`ghost-${k}`}
                style={{
                  position: 'absolute',
                  left: pose.x,
                  top: pose.y,
                  width: widthPx,
                  transform: `translate(-50%, -50%) scale(${totalScale}) rotate(${pose.tiltDeg}deg) scaleX(${ghostFlip * ghostStretch}) scaleY(${1 - pose.speedNorm * 0.06})`,
                  opacity: ghostOpacity,
                  filter: `blur(${k * 1.1}px) drop-shadow(0 0 18px ${primaryColor}) saturate(1.7) brightness(1.18)`,
                  zIndex: zBase - 1,
                  pointerEvents: 'none',
                }}
              >
                <div style={{ position: 'relative', width: '100%' }}>
                  <Img
                    src={staticFile(spriteSpec.file)}
                    style={{ width: '100%', height: 'auto', display: 'block' }}
                  />
                  {hatFile && spriteSpec.hatAnchor && (
                    <Img
                      src={staticFile(hatFile)}
                      style={{
                        position: 'absolute',
                        left: `${spriteSpec.hatAnchor.x * 100}%`,
                        top: `${spriteSpec.hatAnchor.y * 100}%`,
                        width: `${(spriteSpec.hatAnchor.scale ?? 0.28) * hatDefaultScale * 100}%`,
                        height: 'auto',
                        transform: `translate(-50%, -50%) rotate(${spriteSpec.hatAnchor.rotationDeg ?? 0}deg)`,
                      }}
                    />
                  )}
                </div>
              </div>
            );
          })}

        {/* 3. Hero Speedster Character (sharp, glowing electric aura, facing flight direction) */}
        <div
          style={{
            position: 'absolute',
            left: heroPose.x,
            top: heroPose.y,
            width: widthPx,
            transform: `translate(-50%, -50%) scale(${totalScale}) rotate(${heroPose.tiltDeg}deg) scaleX(${heroFlipSign * stretchX}) scaleY(${stretchY})`,
            opacity: totalOpacity,
            filter: `drop-shadow(0 0 16px ${primaryColor}) drop-shadow(0 0 6px ${secondaryColor})`,
            zIndex: zBase,
            pointerEvents: 'none',
          }}
        >
          <div style={{ position: 'relative', width: '100%' }}>
            <Img
              src={staticFile(spriteSpec.file)}
              style={{ width: '100%', height: 'auto', display: 'block' }}
            />
            {renderProceduralEyes && spriteSpec.eyeAnchors && (
              <CartoonEyeOverlay
                anchors={spriteSpec.eyeAnchors}
                spriteWidth={widthPx}
                state={eyeKf?.state ?? 'angry'}
                brow={eyeKf?.brow ?? 'angry'}
                gaze={eyeKf?.gaze ?? 'right'}
                localFrame={localFrame}
                eyeColors={brand.eyeSystem}
              />
            )}
            {hatFile && spriteSpec.hatAnchor && (
              <Img
                src={staticFile(hatFile)}
                style={{
                  position: 'absolute',
                  left: `${spriteSpec.hatAnchor.x * 100}%`,
                  top: `${spriteSpec.hatAnchor.y * 100}%`,
                  width: `${(spriteSpec.hatAnchor.scale ?? 0.28) * hatDefaultScale * 100}%`,
                  height: 'auto',
                  transform: `translate(-50%, -50%) rotate(${spriteSpec.hatAnchor.rotationDeg ?? 0}deg)`,
                  pointerEvents: 'none',
                }}
              />
            )}
          </div>
        </div>
      </>
    );
  }

  // Standard CutoutActor render path
  const filterParts: string[] = [];
  if (delta.isSilhouette) filterParts.push('brightness(0)');
  if (totalBlur > 0) filterParts.push(`blur(${totalBlur}px)`);
  if (delta.extraFilter) filterParts.push(delta.extraFilter);

  // Optional bottom-to-top organic capillary absorption layer (soakFill)
  const soakSpec = actor.soakFill;
  const wetSpriteSpec =
    soakSpec && character.sprites[soakSpec.wetSprite]
      ? character.sprites[soakSpec.wetSprite]
      : null;

  let soakPct = 0;
  let soakWavePath = '';
  let soakFrontierPath = '';
  if (soakSpec && wetSpriteSpec) {
    const rawT = Math.max(
      0,
      Math.min(
        1,
        (localFrame - soakSpec.startLocalFrame) /
          Math.max(1, soakSpec.endLocalFrame - soakSpec.startLocalFrame)
      )
    );
    // Lucas-Washburn-inspired natural capillary wicking curve (brisk start, gentle top-off)
    const easedT = 1 - Math.pow(1 - rawT, 1.32);
    const p0 = soakSpec.startPct ?? 0.05;
    const p1 = soakSpec.endPct ?? 1.0;
    soakPct = p0 + (p1 - p0) * easedT;

    const topN = (soakSpec.brickTopNorm ?? 0.273) * 1000;
    const botN = (soakSpec.brickBottomNorm ?? 0.727) * 1000;
    // Extend slightly above topN at 100% so soft blur fully covers the very top bevel
    const lineY = botN - soakPct * (botN - (topN - 18));
    const waveAmp = soakPct > 0.96 ? ((1 - soakPct) / 0.04) * 14 : 14;
    const pts: Array<[number, number]> = [];
    const steps = 28;
    for (let s = 0; s <= steps; s++) {
      const px = (s / steps) * 1000;
      const u = s / steps;
      const wy =
        lineY +
        Math.sin(u * Math.PI * 5 + localFrame * 0.11) * waveAmp +
        Math.cos(u * Math.PI * 9 - localFrame * 0.07) * (waveAmp * 0.45);
      pts.push([px, wy]);
    }
    const lineSegs = pts.map(([px, py]) => `L ${px.toFixed(1)} ${py.toFixed(1)}`).join(' ');
    soakWavePath = `M 0 1000 L 0 ${pts[0][1].toFixed(1)} ${lineSegs} L 1000 1000 Z`;
    soakFrontierPath = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)} ${lineSegs}`;
  }

  // Optional universal pixel-locked state morph (crossfade or directional wipe between any two aligned sprites)
  const spriteMorph = actor.spriteMorph;
  const morphTargetSpec =
    spriteMorph && character.sprites[spriteMorph.targetSprite]
      ? character.sprites[spriteMorph.targetSprite]
      : null;

  let morphRawT = 0;
  let morphEasedT = 0;
  if (spriteMorph && morphTargetSpec) {
    morphRawT = Math.max(
      0,
      Math.min(
        1,
        (localFrame - spriteMorph.startLocalFrame) /
          Math.max(1, spriteMorph.endLocalFrame - spriteMorph.startLocalFrame)
      )
    );
    morphEasedT =
      morphRawT < 0.5
        ? 4 * morphRawT * morphRawT * morphRawT
        : 1 - Math.pow(-2 * morphRawT + 2, 3) / 2;
  }

  const activeHighlightFile =
    morphTargetSpec && morphRawT >= 0.5 ? morphTargetSpec.file : spriteSpec.file;

  const morphClipPath = (() => {
    if (!spriteMorph || !morphTargetSpec) return undefined;
    const pct = (morphEasedT * 100).toFixed(2);
    switch (spriteMorph.mode) {
      case 'wipe_down':
        return `inset(${pct}% 0% 0% 0%)`;
      case 'wipe_up':
        return `inset(0% 0% ${pct}% 0%)`;
      case 'wipe_left':
        return `inset(0% ${pct}% 0% 0%)`;
      case 'wipe_right':
        return `inset(0% 0% 0% ${pct}%)`;
      default:
        return undefined;
    }
  })();

  return (
    <div
      style={{
        position: 'absolute',
        left: baseX + delta.dx,
        top: baseY + delta.dy + vocalDy,
        width: widthPx,
        transform: `translate(-50%, -50%) scale(${totalScale}) rotate(${baseRot + delta.dRot}deg) scaleX(${(isFlipped ? -1 : 1) * vocalScaleX}) scaleY(${vocalScaleY})`,
        opacity: totalOpacity,
        filter: filterParts.length ? filterParts.join(' ') : undefined,
        zIndex: actor.zIndex ?? 20,
        pointerEvents: 'none',
      }}
    >
      <div style={{ position: 'relative', width: '100%' }}>
        {spriteMorph && morphTargetSpec ? (
          <>
            <Img
              src={staticFile(morphTargetSpec.file)}
              style={{
                width: '100%',
                height: 'auto',
                display: 'block',
                filter: soakSpec && wetSpriteSpec ? 'brightness(1.12) saturate(0.82)' : undefined,
              }}
            />
            {morphRawT < 0.995 && (
              <Img
                src={staticFile(spriteSpec.file)}
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: 'auto',
                  display: 'block',
                  clipPath: morphClipPath,
                  opacity: morphClipPath ? 1 : 1 - morphEasedT,
                }}
              />
            )}
          </>
        ) : (
          <Img
            src={staticFile(spriteSpec.file)}
            style={{
              width: '100%',
              height: 'auto',
              display: 'block',
              filter: soakSpec && wetSpriteSpec ? 'brightness(1.12) saturate(0.82)' : undefined,
            }}
          />
        )}

        {/* Universal Diegetic Translucent Part Highlights (SourceAlpha-masked feathered color paint on any sprite) */}
        {actor.partHighlights && actor.partHighlights.length > 0 && !delta.isSilhouette && (
          <svg
            viewBox="0 0 1000 1000"
            preserveAspectRatio="none"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
            }}
          >
            {actor.partHighlights.map((hl, idx) => {
              if (localFrame < hl.startLocalFrame || localFrame > hl.endLocalFrame) return null;
              const fadeIn = Math.min(1, (localFrame - hl.startLocalFrame) / 6);
              const fadeOut = Math.min(1, (hl.endLocalFrame - localFrame) / 8);
              const pulse = 0.85 + 0.15 * Math.sin((localFrame - hl.startLocalFrame) * 0.4);
              const alpha = (hl.opacity ?? 0.58) * fadeIn * fadeOut * pulse;
              if (alpha <= 0.01) return null;

              const cx = hl.x * 1000;
              const cy = hl.y * 1000;
              const rw = hl.w * 1000;
              const rh = hl.h * 1000;
              const rot = hl.rotationDeg ?? 0;
              const feather = hl.featherPx ?? 16;
              const tintId = `part-tint-${actor.id}-${idx}`;
              const blurId = `part-blur-${actor.id}-${idx}`;
              const maskId = `part-mask-${actor.id}-${idx}`;

              return (
                <g key={idx}>
                  <defs>
                    <filter id={tintId} colorInterpolationFilters="sRGB">
                      <feFlood floodColor={hl.color} floodOpacity={1} result="c" />
                      <feComposite in="c" in2="SourceAlpha" operator="in" />
                    </filter>
                    {feather > 0 && (
                      <filter id={blurId} x="-35%" y="-35%" width="170%" height="170%">
                        <feGaussianBlur stdDeviation={feather} />
                      </filter>
                    )}
                    <mask id={maskId}>
                      <rect x={0} y={0} width={1000} height={1000} fill="#000000" />
                      <g
                        filter={feather > 0 ? `url(#${blurId})` : undefined}
                        transform={rot ? `rotate(${rot} ${cx} ${cy})` : undefined}
                      >
                        {hl.shape === 'rect' ? (
                          <rect
                            x={cx - rw / 2}
                            y={cy - rh / 2}
                            width={rw}
                            height={rh}
                            rx={Math.min(rw, rh) * 0.25}
                            fill="#FFFFFF"
                          />
                        ) : (
                          <ellipse cx={cx} cy={cy} rx={rw / 2} ry={rh / 2} fill="#FFFFFF" />
                        )}
                      </g>
                    </mask>
                  </defs>
                  <image
                    href={staticFile(activeHighlightFile)}
                    x={0}
                    y={0}
                    width={1000}
                    height={1000}
                    preserveAspectRatio="none"
                    filter={`url(#${tintId})`}
                    mask={`url(#${maskId})`}
                    opacity={alpha}
                  />
                </g>
              );
            })}
          </svg>
        )}

        {/* Progressive Bottom-to-Top Capillary Wet Soak Layer (pixel-locked to base brick!) */}
        {soakSpec && wetSpriteSpec && (
          <svg
            viewBox="0 0 1000 1000"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              overflow: 'visible',
              pointerEvents: 'none',
            }}
          >
            <defs>
              <filter id={`soak-feather-${actor.id}`} x="-10%" y="-10%" width="120%" height="120%">
                <feGaussianBlur stdDeviation="7" />
              </filter>
              <mask id={`soak-mask-${actor.id}`}>
                <rect x={0} y={0} width={1000} height={1000} fill="#000000" />
                <path
                  d={soakWavePath}
                  fill="#FFFFFF"
                  filter={`url(#soak-feather-${actor.id})`}
                />
              </mask>
              <clipPath id={`soak-brick-clip-${actor.id}`}>
                <rect x={102} y={272} width={793} height={456} rx={12} />
              </clipPath>
            </defs>

            {/* Pixel-aligned deep wet emerald sprite revealed smoothly bottom-to-top */}
            <image
              href={staticFile(wetSpriteSpec.file)}
              x={0}
              y={0}
              width={1000}
              height={1000}
              preserveAspectRatio="none"
              mask={`url(#soak-mask-${actor.id})`}
            />

            {/* Soft dark-emerald capillary absorption frontier band along the rising wet edge */}
            {soakPct > 0.06 && soakPct < 0.97 && (
              <g clipPath={`url(#soak-brick-clip-${actor.id})`}>
                <path
                  d={soakFrontierPath}
                  fill="none"
                  stroke="#0C2A14"
                  strokeWidth={18}
                  opacity={0.38}
                  filter={`url(#soak-feather-${actor.id})`}
                />
                <path
                  d={soakFrontierPath}
                  fill="none"
                  stroke="#7CE8FF"
                  strokeWidth={5}
                  opacity={0.42}
                />
              </g>
            )}

            {/* Delicate escaping air bubbles rising gently off the top while foam absorbs water */}
            {soakSpec.showBubbles !== false && soakPct > 0.08 && soakPct < 0.97 && (
              <g>
                {Array.from({ length: 8 }).map((_, bIdx) => {
                  const cycle = 28;
                  const phase = ((localFrame + bIdx * 5) % cycle) / cycle;
                  const bx = 185 + ((bIdx * 97) % 630) + Math.sin(phase * Math.PI * 2 + bIdx) * 18;
                  const by = 278 - phase * 195;
                  const br = 7 + (bIdx % 3) * 4;
                  const bop = Math.sin(phase * Math.PI) * 0.78;
                  return (
                    <g key={bIdx} opacity={bop}>
                      <circle
                        cx={bx}
                        cy={by}
                        r={br}
                        fill="rgba(180, 245, 255, 0.35)"
                        stroke="#FFFFFF"
                        strokeWidth={2.5}
                      />
                      <circle cx={bx - br * 0.3} cy={by - br * 0.3} r={br * 0.25} fill="#FFFFFF" />
                    </g>
                  );
                })}
              </g>
            )}
          </svg>
        )}

        {/* Minimal crisp capillary soak percentage badge (0% -> 100%, clear below brick in open water) */}
        {soakSpec && wetSpriteSpec && soakSpec.showMeter !== false && (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '84%',
              transform: `translate(-50%, -50%) scale(${soakPct >= 0.995 ? 1.1 : 1.0})`,
              backgroundColor: 'rgba(12, 24, 28, 0.78)',
              border: `3px solid ${soakPct >= 0.995 ? '#39FF88' : '#4EE4FF'}`,
              borderRadius: 999,
              padding: '8px 18px',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
              zIndex: 40,
            }}
          >
            <svg width={24} height={24} viewBox="0 0 24 24">
              <path
                d="M12 2.5 C12 2.5 5 10.2 5 15 A7 7 0 0 0 19 15 C19 10.2 12 2.5 12 2.5 Z"
                fill={soakPct >= 0.995 ? '#39FF88' : '#4EE4FF'}
              />
            </svg>
            <span
              style={{
                fontFamily: brand.subtitleStyle.fontFamily,
                fontWeight: 900,
                fontSize: 30,
                color: soakPct >= 0.995 ? '#39FF88' : '#FFFFFF',
                letterSpacing: '0.02em',
              }}
            >
              {`${Math.round(soakPct * 100)}%`}
            </span>
          </div>
        )}

        {/* Dynamic 12-state SVG Cartoon Eyes + Eyebrows + Gaze */}
        {renderProceduralEyes && spriteSpec.eyeAnchors && (
          <CartoonEyeOverlay
            anchors={spriteSpec.eyeAnchors}
            spriteWidth={widthPx}
            state={eyeKf?.state ?? 'neutral'}
            brow={eyeKf?.brow ?? 'none'}
            gaze={eyeKf?.gaze ?? 'center'}
            localFrame={localFrame}
            eyeColors={brand.eyeSystem}
          />
        )}

        {/* Audio-Reactive Procedural Talking Mouth (persistent lip line + smooth vowel jaw motion) */}
        {renderProceduralMouth && spriteSpec.mouthAnchor && (
          <CartoonMouthOverlay
            anchor={spriteSpec.mouthAnchor}
            spriteWidth={widthPx}
            globalFrame={globalFrame}
            openness={activeVocalOpen}
            isSpeaking={isAudioSpeaking}
            subtitles={subtitles}
            eyeState={eyeKf?.state ?? 'neutral'}
            outlineColor={brand.eyeSystem.outlineColor}
          />
        )}

        {/* Configurable Role Marker Headwear */}
        {hatFile && spriteSpec.hatAnchor && !delta.isSilhouette && (
          <Img
            src={staticFile(hatFile)}
            style={{
              position: 'absolute',
              left: `${spriteSpec.hatAnchor.x * 100}%`,
              top: `${spriteSpec.hatAnchor.y * 100}%`,
              width: `${(spriteSpec.hatAnchor.scale ?? 0.28) * hatDefaultScale * 100}%`,
              height: 'auto',
              transform: `translate(-50%, -50%) rotate(${spriteSpec.hatAnchor.rotationDeg ?? 0}deg)`,
              pointerEvents: 'none',
            }}
          />
        )}
      </div>
    </div>
  );
};
