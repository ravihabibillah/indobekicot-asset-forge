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
} from '../types/timeline';
import { CartoonEyeOverlay } from './CartoonEyeOverlay';

interface CutoutActorProps {
  actor: SceneActorSpec;
  character: CharacterAssetSpec;
  localFrame: number;
  sceneDuration: number;
  brand: BrandConfig;
  eyeSystemMode: 'remotion_procedural_overlay' | 'baked_in_image';
  propAssetMap: Map<string, GenericAssetSpec>;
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
  sceneDuration,
  brand,
  eyeSystemMode,
  propAssetMap,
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

  // Resolve active sprite (scream snap overrides lipSync, lipSync overrides base)
  let spriteKey = actor.sprite;
  if (delta.isScreamSnap && actor.motion?.screamSprite && character.sprites[actor.motion.screamSprite]) {
    spriteKey = actor.motion.screamSprite;
  } else if (isMouthOpenAtFrame(localFrame, actor.lipSync) && actor.lipSync?.openSprite && character.sprites[actor.lipSync.openSprite]) {
    spriteKey = actor.lipSync.openSprite;
  }

  const spriteSpec = character.sprites[spriteKey] ?? Object.values(character.sprites)[0];
  if (!spriteSpec) return null;

  const widthPx = actor.widthPx ?? 640;
  const totalScale = baseScale * delta.dScale;
  const totalBlur = (actor.blurPx ?? 0) + delta.extraBlurPx;
  const totalOpacity = (actor.opacity ?? 1) * delta.extraOpacity;

  // Configurable role marker hat (protagonist neon green/blue beanie / antagonist headwear)
  const roleMarkerKind = actor.wearsRoleMarker ?? character.wearsRoleMarker ?? null;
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

  return (
    <div
      style={{
        position: 'absolute',
        left: baseX + delta.dx,
        top: baseY + delta.dy,
        width: widthPx,
        transform: `translate(-50%, -50%) scale(${totalScale}) rotate(${baseRot + delta.dRot}deg) scaleX(${isFlipped ? -1 : 1})`,
        opacity: totalOpacity,
        filter: filterParts.length ? filterParts.join(' ') : undefined,
        zIndex: actor.zIndex ?? 20,
        pointerEvents: 'none',
      }}
    >
      <div style={{ position: 'relative', width: '100%' }}>
        <Img
          src={staticFile(spriteSpec.file)}
          style={{ width: '100%', height: 'auto', display: 'block' }}
        />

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
