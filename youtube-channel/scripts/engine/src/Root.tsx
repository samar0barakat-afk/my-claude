import React from 'react';
import {Composition} from 'remotion';
import {Short} from './Short';
import '@fontsource/cairo/400.css';
import '@fontsource/cairo/700.css';
import '@fontsource/cairo/900.css';

const FPS = 30;
export const Root: React.FC = () => (
  <Composition
    id="Short"
    component={Short as any}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={300}
    defaultProps={{scenes: [], timing: []} as any}
    calculateMetadata={({props}: any) => {
      const total = props.timing.reduce((a: number, t: any) => a + Math.ceil(t.duration * FPS), 0);
      return {durationInFrames: Math.max(total + 15, 30)};
    }}
  />
);
