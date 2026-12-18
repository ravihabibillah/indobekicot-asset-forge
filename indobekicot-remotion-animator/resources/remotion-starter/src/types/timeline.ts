export type EyeState =
  | 'neutral'
  | 'shocked'
  | 'angry'
  | 'deadpan_smug'
  | 'skeptical'
  | 'crying_teary'
  | 'resigned_closed'
  | 'heart_eyes'
  | 'hypnotized_spiral'
  | 'zombie_starburst'
  | 'dead_x'
  | 'overheated_dizzy';

export type BrowStyle = 'none' | 'flat' | 'angry' | 'worried' | 'skeptical' | 'smug';

export type GazeDirection =
  | 'center'
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'up-left'
  | 'up-right'
  | 'down-left'
  | 'down-right'
  | { dx: number; dy: number };

export interface NormalizedAnchor {
  x: number; // 0..1 relative to sprite width
  y: number; // 0..1 relative to sprite height
  radius?: number; // 0..1 relative to sprite width (for eyes)
  scale?: number; // for hats
  rotationDeg?: number;
}

export interface MouthAnchor {
  x: number; // 0..1 relative to sprite width
  y: number; // 0..1 relative to sprite height
  width?: number; // 0..1 relative to sprite width (default 0.2)
}

export interface SpriteAssetSpec {
  file: string;
  transparentBg?: boolean;
  hatBakedIn?: boolean;
  eyeAnchors?: NormalizedAnchor[];
  mouthAnchor?: MouthAnchor;
  hatAnchor?: NormalizedAnchor;
}

export interface CharacterAssetSpec {
  id: string;
  species: string;
  role: string;
  facingDefault?: 'left' | 'right' | 'front';
  wearsRoleMarker?: 'protagonist' | 'antagonist' | null;
  hatBakedIn?: boolean;
  sprites: Record<string, SpriteAssetSpec>;
}

export interface GenericAssetSpec {
  id: string;
  file?: string;
  proceduralOnly?: boolean;
  eyeAnchors?: NormalizedAnchor[];
}

export interface AssetManifest {
  schemaVersion: string;
  projectSlug: string;
  title: string;
  archetype: string;
  eyeSystemMode: 'remotion_procedural_overlay' | 'baked_in_image';
  assets: {
    backgrounds: GenericAssetSpec[];
    scenePlates?: GenericAssetSpec[];
    characters: CharacterAssetSpec[];
    props?: GenericAssetSpec[];
    vfx?: GenericAssetSpec[];
  };
}

export interface BrandConfig {
  brandName: string;
  watermark: {
    text: string;
    positionYPercent: number;
    fontSizePx: number;
    color: string;
    strokeColor: string;
    strokeWidthPx: number;
    persistOnCutaways: boolean;
  };
  canvas: { width: number; height: number; fps: number };
  roleMarkers: {
    protagonist: { enabled: boolean; assetId: string; defaultScale: number };
    antagonist: { enabled: boolean; assetId: string; defaultScale: number };
  };
  eyeSystem: {
    mode: 'remotion_procedural_overlay' | 'baked_in_image';
    scleraColor: string;
    outlineColor: string;
    pupilColor: string;
    tearColor: string;
    eyelidColor: string;
    zombieColor: string;
  };
  subtitleStyle: {
    fontFamily: string;
    fontWeight: number;
    fontSizePx: number;
    uppercase: boolean;
    color: string;
    highlightColor: string;
    strokeColor: string;
    strokeWidthPx: number;
    positionYPercent: number;
    popScaleOnSwap: boolean;
  };
}

export type NumberOrRange = number | [number, number];

export interface EyeKeyframe {
  localFrame: number;
  state: EyeState;
  brow?: BrowStyle;
  gaze?: GazeDirection;
}

export interface ActorMotionSpec {
  preset:
    | 'none'
    | 'swim_bob'
    | 'chuckle_bounce'
    | 'bob_walk'
    | 'rigid_tumble'
    | 'hit_shake'
    | 'deadpan_snap_zoom'
    | 'silhouette_morph'
    | 'ambient_cameo'
    | 'flash_speedster';
  amplitudePx?: number;
  speed?: number;
  hopPx?: number;
  stepSpeed?: number;
  rotations?: number;
  arcHeightPx?: number;
  durationFrames?: number;
  intensityPx?: number;
  rotDeg?: number;
  quantizeOn2s?: boolean;
  activeRanges?: [number, number][];
  triggerLocalFrame?: number;
  holdFrames?: number;
  zoomScale?: number;
  screamSprite?: string;
  silhouetteStartLocalFrame?: number;
  silhouetteEndLocalFrame?: number;
  // Flash superhero speedster options (fast in-frame zig-zag / orbit + afterimages + lightning trail)
  flashPattern?: 'zigzag_horizontal' | 'orbit_loop' | 'figure8_dash';
  flashColor?: string;
  flashSecondaryColor?: string;
  flashSpeed?: number;
  flashTrailCount?: number;
  flashBounds?: { minX: number; maxX: number; minY: number; maxY: number };
}

export interface LipSyncSpec {
  mode: 'binary_4f' | 'explicit_open_ranges' | 'audio_procedural';
  openSprite: string;
  activeRanges: [number, number][];
  cadenceFrames?: number; // default 4
}

export interface SoakFillSpec {
  wetSprite: string;
  startLocalFrame: number;
  endLocalFrame: number;
  startPct?: number; // 0..1 default 0.05
  endPct?: number; // 0..1 default 1.0
  brickTopNorm?: number; // default 0.273
  brickBottomNorm?: number; // default 0.727
  showBubbles?: boolean;
  showMeter?: boolean;
}

export interface PartHighlightSpec {
  shape?: 'ellipse' | 'rect';
  x: number; // 0..1 relative to sprite width
  y: number; // 0..1 relative to sprite height
  w: number; // 0..1 relative to sprite width
  h: number; // 0..1 relative to sprite height
  rotationDeg?: number;
  color: string; // e.g., '#FF2626', '#22FF77', '#FFE600'
  opacity?: number; // default 0.58
  featherPx?: number; // SVG blur radius in 0..1000 space (default 16)
  startLocalFrame: number;
  endLocalFrame: number;
}

export interface SpriteMorphSpec {
  targetSprite: string;
  mode?: 'crossfade' | 'wipe_down' | 'wipe_up' | 'wipe_left' | 'wipe_right';
  startLocalFrame: number;
  endLocalFrame: number;
}

export interface SceneActorSpec {
  id: string;
  characterId: string;
  sprite: string;
  zIndex?: number;
  showFromLocalFrame?: number;
  hideAfterLocalFrame?: number;
  x: NumberOrRange;
  y: NumberOrRange;
  widthPx?: number; // base render width before scale, default 640
  scale?: NumberOrRange;
  rotation?: NumberOrRange;
  flipX?: boolean;
  flipAtLocalFrames?: number[]; // toggle horizontalFlipReact on exact frames
  blurPx?: number;
  opacity?: number;
  wearsRoleMarker?: 'protagonist' | 'antagonist' | null;
  motion?: ActorMotionSpec;
  lipSync?: LipSyncSpec;
  eyeTimeline?: EyeKeyframe[];
  soakFill?: SoakFillSpec;
  spriteMorph?: SpriteMorphSpec;
  partHighlights?: PartHighlightSpec[];
}

export interface ScenePropSpec {
  id: string;
  assetId: string;
  zIndex?: number;
  showFromLocalFrame?: number;
  hideAfterLocalFrame?: number;
  x: NumberOrRange;
  y: NumberOrRange;
  widthPx?: number;
  scale?: NumberOrRange;
  rotation?: NumberOrRange;
  motion?: { preset: 'none' | 'pop_badge' | 'float' };
}

export interface VfxLayerSpec {
  type:
    | 'speedlines'
    | 'anger_vein'
    | 'stink_aura'
    | 'hearts_fountain'
    | 'dizzy_stars'
    | 'snow'
    | 'embers'
    | 'spores'
    | 'film_countdown'
    | 'red_x'
    | 'kda_badge'
    | 'minecraft_smoke'
    | 'screen_sprite'
    | 'flow_lines';
  startLocalFrame: number;
  durationFrames: number;
  assetId?: string;
  x?: number;
  y?: number;
  scale?: number;
  count?: number;
  text?: string;
  mode?: 'smooth' | 'turbulent';
  direction?: 'horizontal' | 'vertical';
  color?: string;
  fromNumber?: number;
  toNumber?: number;
  zIndex?: number;
}

export type ColorGradePreset =
  | 'normal'
  | 'night_blue'
  | 'wildfire_orange'
  | 'crimson_horror'
  | 'dark_moody';

export interface SceneSpec {
  id: string;
  sceneType?: 'stage' | 'timecard' | 'comment_card' | 'cutaway_video';
  startFrame: number;
  durationInFrames: number;
  transitionIn?: {
    type: 'cut' | 'punch_zoom_out' | 'slide_left' | 'slide_right';
    durationFrames?: number;
    fromScale?: number;
  };
  background?: {
    assetId: string;
    panX?: NumberOrRange;
    panY?: NumberOrRange;
    scale?: NumberOrRange;
    colorGrade?: ColorGradePreset;
    blurPx?: number;
  };
  actors?: SceneActorSpec[];
  props?: ScenePropSpec[];
  vfx?: VfxLayerSpec[];
  timecard?: {
    style: 'spongebob' | 'minimal_dark';
    text: string;
  };
  commentCard?: {
    handle: string;
    text: string;
    likes?: string;
    avatarColor?: string;
  };
  cutawayVideo?: {
    file: string;
    startFromSec?: number;
    volume?: number;
  };
}

export interface SubtitleBeat {
  text: string;
  startFrame: number;
  endFrame: number;
  highlight?: boolean;
}

export interface TimelineSpec {
  schemaVersion: string;
  projectSlug: string;
  title: string;
  fps: 30;
  width: number;
  height: number;
  durationInFrames: number;
  audio?: {
    voiceoverFile?: string | null;
    bgmFile?: string | null;
    bgmVolume?: number;
    sfx?: Array<{ id: string; file: string; startFrame: number; volume?: number }>;
  };
  scenes: SceneSpec[];
  subtitles: SubtitleBeat[];
}
