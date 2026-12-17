import React from 'react';
import { Composition } from 'remotion';
import { IndobekicotVideo } from './compositions/IndobekicotVideo';
import timelineData from './data/timeline.json';
import manifestData from './data/asset-manifest.json';
import brandData from './data/brand-config.json';
import type { AssetManifest, BrandConfig, TimelineSpec } from './types/timeline';

const timeline = timelineData as unknown as TimelineSpec;
const manifest = manifestData as unknown as AssetManifest;
const brand = brandData as unknown as BrandConfig;

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="IndobekicotVideo"
      component={IndobekicotVideo}
      durationInFrames={timeline.durationInFrames}
      fps={timeline.fps}
      width={timeline.width}
      height={timeline.height}
      defaultProps={{
        timeline,
        manifest,
        brand,
      }}
    />
  );
};
