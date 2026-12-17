import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  OffthreadVideo,
  Sequence,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import {
  colorGradeFilter,
  evalTrack,
  popSpringScale,
  punchZoomOutScale,
  slideWipeOffsetX,
} from '../primitives/motion30fps';
import type {
  AssetManifest,
  BrandConfig,
  CharacterAssetSpec,
  GenericAssetSpec,
  SceneSpec,
  TimelineSpec,
} from '../types/timeline';
import { CutoutActor } from '../components/CutoutActor';
import { KineticSubtitle } from '../components/KineticSubtitle';
import { VfxOverlays } from '../components/VfxOverlays';

export type IndobekicotVideoProps = {
  timeline: TimelineSpec;
  manifest: AssetManifest;
  brand: BrandConfig;
  audioOpennessTrack?: number[];
};

const SceneRenderer: React.FC<{
  scene: SceneSpec;
  manifest: AssetManifest;
  brand: BrandConfig;
  bgMap: Map<string, GenericAssetSpec>;
  charMap: Map<string, CharacterAssetSpec>;
  propMap: Map<string, GenericAssetSpec>;
  audioOpennessTrack?: number[];
  subtitles: TimelineSpec['subtitles'];
}> = ({ scene, manifest, brand, bgMap, charMap, propMap, audioOpennessTrack, subtitles }) => {
  const localFrame = useCurrentFrame();
  const globalFrame = scene.startFrame + localFrame;
  const audioOpenness =
    audioOpennessTrack && audioOpennessTrack.length > 0
      ? (audioOpennessTrack[globalFrame] ?? 0)
      : undefined;
  const dur = scene.durationInFrames;

  // Entry transition (punch_zoom_out 4-6f or 4f slide-wipe)
  let transScale = 1;
  let transX = 0;
  if (scene.transitionIn?.type === 'punch_zoom_out') {
    transScale = punchZoomOutScale(
      localFrame,
      scene.transitionIn.durationFrames ?? 4,
      scene.transitionIn.fromScale ?? 1.42
    );
  } else if (scene.transitionIn?.type === 'slide_left') {
    transX = slideWipeOffsetX(localFrame, 'left', scene.transitionIn.durationFrames ?? 4);
  } else if (scene.transitionIn?.type === 'slide_right') {
    transX = slideWipeOffsetX(localFrame, 'right', scene.transitionIn.durationFrames ?? 4);
  }

  const sceneType = scene.sceneType ?? 'stage';

  // 1. Native Timecard Scene (e.g., "19 BULAN KEMUDIAN" or SpongeBob bamboo card)
  if (sceneType === 'timecard' && scene.timecard) {
    const isSponge = scene.timecard.style === 'spongebob';
    return (
      <AbsoluteFill
        style={{
          background: isSponge
            ? 'radial-gradient(circle, #FFE866 0%, #F2B705 100%)'
            : '#0B0D10',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 80,
          transform: `translateX(${transX}px) scale(${transScale})`,
        }}
      >
        <div
          style={{
            textAlign: 'center',
            fontFamily: brand.subtitleStyle.fontFamily,
            fontWeight: 900,
            fontSize: 84,
            lineHeight: 1.15,
            color: isSponge ? '#0B5ED7' : '#FFFFFF',
            WebkitTextStroke: isSponge ? '6px #072B66' : '8px #000000',
            paintOrder: 'stroke fill',
            textTransform: 'uppercase',
          }}
        >
          {scene.timecard.text}
        </div>
      </AbsoluteFill>
    );
  }

  // 2. External Meme Cutaway Video (e.g., V18 debate/cartoon clip)
  if (sceneType === 'cutaway_video' && scene.cutawayVideo) {
    return (
      <AbsoluteFill
        style={{
          backgroundColor: '#000000',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `translateX(${transX}px) scale(${transScale})`,
        }}
      >
        <OffthreadVideo
          src={staticFile(scene.cutawayVideo.file)}
          startFrom={Math.round((scene.cutawayVideo.startFromSec ?? 0) * 30)}
          volume={scene.cutawayVideo.volume ?? 1}
          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
        />
      </AbsoluteFill>
    );
  }

  // 3. Stage & Comment Card Scenes
  const bgSpec = scene.background ? bgMap.get(scene.background.assetId) : undefined;
  const bgScale = evalTrack(scene.background?.scale, localFrame, dur, 1);
  const bgPanX = evalTrack(scene.background?.panX, localFrame, dur, 0);
  const bgPanY = evalTrack(scene.background?.panY, localFrame, dur, 0);
  const bgGrade = colorGradeFilter(scene.background?.colorGrade);
  const bgBlur = scene.background?.blurPx ? `blur(${scene.background.blurPx}px)` : '';
  const bgFilter = [bgGrade !== 'none' ? bgGrade : '', bgBlur].filter(Boolean).join(' ') || undefined;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#000000',
        overflow: 'hidden',
        transform: `translateX(${transX}px) scale(${transScale})`,
      }}
    >
      {/* Background / Locked AI Scene Plate */}
      {bgSpec?.file && (
        <Img
          src={staticFile(bgSpec.file)}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `translate(${bgPanX}px, ${bgPanY}px) scale(${bgScale})`,
            filter: bgFilter,
          }}
        />
      )}

      {/* Optional Dark-Mode YouTube Comment Card (V04 debunking pattern) */}
      {sceneType === 'comment_card' && scene.commentCard && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '44%',
            transform: `translate(-50%, -50%) scale(${popSpringScale(localFrame)})`,
            width: '86%',
            backgroundColor: '#181818',
            borderRadius: 24,
            padding: '28px 32px',
            border: '2px solid rgba(255,255,255,0.14)',
            boxShadow: '0 20px 50px rgba(0,0,0,0.65)',
            display: 'flex',
            gap: 22,
            alignItems: 'flex-start',
            zIndex: 45,
          }}
        >
          <div
            style={{
              width: 68,
              height: 68,
              borderRadius: '50%',
              backgroundColor: scene.commentCard.avatarColor ?? '#3B82F6',
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFF',
              fontWeight: 800,
              fontSize: 30,
              fontFamily: 'sans-serif',
            }}
          >
            {scene.commentCard.handle.replace(/^@/, '').slice(0, 1).toUpperCase()}
          </div>
          <div style={{ flex: 1, fontFamily: 'sans-serif' }}>
            <div style={{ color: '#AAAAAA', fontSize: 26, fontWeight: 600, marginBottom: 8 }}>
              {scene.commentCard.handle}
            </div>
            <div style={{ color: '#FFFFFF', fontSize: 34, lineHeight: 1.35, fontWeight: 500 }}>
              {scene.commentCard.text}
            </div>
          </div>
        </div>
      )}

      {/* Cutout Actors */}
      {(scene.actors ?? []).map((act) => {
        const ch = charMap.get(act.characterId);
        if (!ch) return null;
        return (
          <CutoutActor
            key={act.id}
            actor={act}
            character={ch}
            localFrame={localFrame}
            globalFrame={globalFrame}
            sceneDuration={dur}
            brand={brand}
            eyeSystemMode={manifest.eyeSystemMode}
            propAssetMap={propMap}
            audioOpenness={audioOpenness}
            subtitles={subtitles}
          />
        );
      })}

      {/* Floating Props / Badges */}
      {(scene.props ?? []).map((pr) => {
        const startF = pr.showFromLocalFrame ?? 0;
        if (localFrame < startF) return null;
        if (pr.hideAfterLocalFrame !== undefined && localFrame > pr.hideAfterLocalFrame) return null;
        const spec = propMap.get(pr.assetId);
        if (!spec?.file) return null;

        const px = evalTrack(pr.x, localFrame, dur, 540);
        const py = evalTrack(pr.y, localFrame, dur, 540);
        const pScale = evalTrack(pr.scale, localFrame, dur, 1);
        const pRot = evalTrack(pr.rotation, localFrame, dur, 0);
        const pf = localFrame - startF;

        let extraScale = 1;
        let extraY = 0;
        if (pr.motion?.preset === 'pop_badge') {
          extraScale = popSpringScale(pf);
          extraY = Math.sin(pf * 0.18) * 5;
        } else if (pr.motion?.preset === 'float') {
          extraY = Math.sin(pf * 0.14) * 10;
        }

        return (
          <Img
            key={pr.id}
            src={staticFile(spec.file)}
            style={{
              position: 'absolute',
              left: px,
              top: py + extraY,
              width: pr.widthPx ?? 320,
              height: 'auto',
              transform: `translate(-50%, -50%) scale(${pScale * extraScale}) rotate(${pRot}deg)`,
              zIndex: pr.zIndex ?? 35,
              pointerEvents: 'none',
            }}
          />
        );
      })}

      {/* Procedural & Additive VFX Overlays */}
      {scene.vfx && scene.vfx.length > 0 && (
        <VfxOverlays vfxList={scene.vfx} localFrame={localFrame} vfxAssetMap={propMap} />
      )}
    </AbsoluteFill>
  );
};

export const IndobekicotVideo: React.FC<IndobekicotVideoProps> = ({
  timeline,
  manifest,
  brand,
  audioOpennessTrack,
}) => {
  const bgMap = new Map<string, GenericAssetSpec>([
    ...(manifest.assets.backgrounds ?? []).map((b) => [b.id, b] as const),
    ...(manifest.assets.scenePlates ?? []).map((s) => [s.id, s] as const),
  ]);
  const charMap = new Map<string, CharacterAssetSpec>(
    (manifest.assets.characters ?? []).map((c) => [c.id, c] as const)
  );
  const propMap = new Map<string, GenericAssetSpec>([
    ...(manifest.assets.props ?? []).map((p) => [p.id, p] as const),
    ...(manifest.assets.vfx ?? []).map((v) => [v.id, v] as const),
  ]);

  return (
    <AbsoluteFill style={{ backgroundColor: '#000000' }}>
      {/* Audio Tracks */}
      {timeline.audio?.voiceoverFile && (
        <Audio src={staticFile(timeline.audio.voiceoverFile)} volume={1.0} />
      )}
      {timeline.audio?.bgmFile && (
        <Audio
          src={staticFile(timeline.audio.bgmFile)}
          volume={timeline.audio.bgmVolume ?? 0.14}
          loop
        />
      )}
      {(timeline.audio?.sfx ?? []).map((s) => (
        <Sequence key={s.id} from={s.startFrame}>
          <Audio src={staticFile(s.file)} volume={s.volume ?? 0.85} />
        </Sequence>
      ))}

      {/* Visual Scenes */}
      {timeline.scenes.map((scene) => (
        <Sequence
          key={scene.id}
          from={scene.startFrame}
          durationInFrames={scene.durationInFrames}
        >
          <SceneRenderer
            scene={scene}
            manifest={manifest}
            brand={brand}
            bgMap={bgMap}
            charMap={charMap}
            propMap={propMap}
            audioOpennessTrack={audioOpennessTrack}
            subtitles={timeline.subtitles}
          />
        </Sequence>
      ))}

      {/* Global Kinetic 1-Word Subtitles + Persistent Brand Watermark */}
      <KineticSubtitle subtitles={timeline.subtitles} brand={brand} />
    </AbsoluteFill>
  );
};
