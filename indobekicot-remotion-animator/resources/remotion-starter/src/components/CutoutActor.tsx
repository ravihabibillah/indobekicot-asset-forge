import React from 'react';
import { Img, staticFile } from 'remotion';
import {
  computeActorMotion,
  evalTrack,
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

  const filterParts: string[] = [];
  if (delta.isSilhouette) filterParts.push('brightness(0)');
  if (totalBlur > 0) filterParts.push(`blur(${totalBlur}px)`);
  if (delta.extraFilter) filterParts.push(delta.extraFilter);

  // Configurable role marker hat (protagonist beret / antagonist turban)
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
    !delta.isSilhouette &&
    Boolean(spriteSpec.eyeAnchors?.length);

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
