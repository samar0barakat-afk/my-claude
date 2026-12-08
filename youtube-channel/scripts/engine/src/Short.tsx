import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, interpolate, spring} from 'remotion';
import {C, FONT} from './theme';
import {SceneView} from './scenes';
import {Captions} from './Captions';

const Background: React.FC = () => {
  const f = useCurrentFrame();
  const shift = (f * 0.6) % 120;
  return (
    <AbsoluteFill style={{background: `radial-gradient(circle at 50% 35%, ${C.bg1} 0%, ${C.bg2} 75%)`}}>
      <AbsoluteFill style={{opacity: 0.07, backgroundImage: `linear-gradient(${C.gold} 1px, transparent 1px), linear-gradient(90deg, ${C.gold} 1px, transparent 1px)`, backgroundSize: '120px 120px', backgroundPosition: `0 ${shift}px`}} />
    </AbsoluteFill>
  );
};

const Brand: React.FC<{progress: number}> = ({progress}) => (
  <>
    <div style={{position: 'absolute', top: 0, left: 0, height: 10, width: `${progress * 100}%`, background: C.gold}} />
    <div style={{position: 'absolute', top: 70, width: '100%', textAlign: 'center'}}>
      <span style={{fontFamily: FONT, fontWeight: 700, fontSize: 40, color: C.bg2, background: C.gold, padding: '8px 34px', borderRadius: 40}}>فلوسك بالمصري</span>
    </div>
  </>
);

export const Short: React.FC<{scenes: any[]; timing: any[]}> = ({scenes, timing}) => {
  const f = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  let start = 0;
  const seqs = scenes.map((s, i) => {
    const len = Math.ceil(timing[i].duration * fps);
    const from = start;
    start += len;
    return {s, from, len};
  });
  return (
    <AbsoluteFill style={{direction: 'rtl'}}>
      <Background />
      {seqs.map(({s, from, len}) => (
        <Sequence key={s.id} from={from} durationInFrames={len + (s === seqs[seqs.length - 1].s ? 15 : 0)}>
          <SceneShell len={len}><SceneView scene={s} len={len} /></SceneShell>
          <Captions text={s.text} len={len} />
          <Audio src={staticFile(`audio/${s.id}.wav`)} />
        </Sequence>
      ))}
      <Brand progress={f / durationInFrames} />
    </AbsoluteFill>
  );
};

const SceneShell: React.FC<{len: number; children: React.ReactNode}> = ({len, children}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = spring({frame: f, fps, config: {damping: 200}, durationInFrames: 12});
  const zoom = interpolate(f, [0, len], [1, 1.06]);
  return (
    <AbsoluteFill style={{opacity: enter, transform: `translateY(${(1 - enter) * 80}px) scale(${zoom})`}}>
      {children}
    </AbsoluteFill>
  );
};
