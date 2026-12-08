import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, spring, interpolate, Easing} from 'remotion';
import {C, FONT} from './theme';

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
const Center: React.FC<{children: React.ReactNode; top?: number}> = ({children, top = 380}) => (
  <AbsoluteFill style={{alignItems: 'center', justifyContent: 'flex-start', paddingTop: top, fontFamily: FONT}}>{children}</AbsoluteFill>
);
const useSpring = (delay = 0, damping = 12) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: f - delay, fps, config: {damping}});
};

const Note: React.FC<{scale: number; label?: string}> = ({scale, label = '100'}) => (
  <div style={{transform: `scale(${scale})`, width: 760, height: 380, borderRadius: 28, background: 'linear-gradient(135deg,#D9B26A,#A8803A)', border: `8px solid ${C.cream}`, boxShadow: '0 30px 80px rgba(0,0,0,.5)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 60px', boxSizing: 'border-box'}}>
    <div style={{fontSize: 150, fontWeight: 900, color: '#3B2A0B'}}>{label}</div>
    <div style={{width: 190, height: 190, borderRadius: '50%', border: '6px solid #3B2A0B', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 52, fontWeight: 700, color: '#3B2A0B'}}>جنيه</div>
  </div>
);

const ShrinkNote: React.FC<{len: number}> = ({len}) => {
  const f = useCurrentFrame();
  const pop = useSpring(0, 10);
  const shrink = interpolate(f, [len * 0.35, len * 0.9], [1, 0.45], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  const wobble = Math.sin(f / 3) * interpolate(f, [len * 0.35, len * 0.9], [0, 3], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <Center top={440}>
      <div style={{transform: `rotate(${wobble}deg)`}}><Note scale={pop * shrink} /></div>
      <div style={{marginTop: 60, fontSize: 64, fontWeight: 900, color: C.red, opacity: interpolate(f, [len * 0.5, len * 0.65], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>▼ قيمتها بتقل</div>
    </Center>
  );
};

const BigWord: React.FC<{word: string; len: number}> = ({word}) => {
  const f = useCurrentFrame();
  const s = useSpring(6, 8);
  const shake = f > 6 && f < 18 ? Math.sin(f * 3) * 10 : 0;
  return (
    <Center top={600}>
      <div style={{transform: `scale(${0.3 + s * 0.7}) translateX(${shake}px)`, fontSize: word.length > 10 ? 120 : 190, fontWeight: 900, color: C.gold, textAlign: 'center', lineHeight: 1.25, padding: '0 60px', textShadow: '0 12px 40px rgba(245,196,81,.35)'}}>{word}</div>
    </Center>
  );
};

const Basket: React.FC<{len: number}> = ({len}) => {
  const f = useCurrentFrame();
  const items = ['🥩', '🍞', '🥚', '🧀', '🍅', '🥛'];
  const price = interpolate(f, [len * 0.15, len * 0.85], [100, 100], {extrapolateRight: 'clamp'});
  const arrow = useSpring(10, 12);
  return (
    <Center top={360}>
      <div style={{display: 'flex', alignItems: 'center', gap: 40, marginBottom: 60}}>
        <Note scale={0.55} label={fmt(price)} />
        <div style={{fontSize: 120, color: C.red, transform: `scale(${arrow})`}}>←</div>
      </div>
      <div style={{display: 'flex', flexWrap: 'wrap', width: 760, justifyContent: 'center', gap: 30}}>
        {items.map((it, i) => {
          const gone = interpolate(f, [len * (0.3 + i * 0.09), len * (0.36 + i * 0.09)], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
          const keep = i < 3 ? 1 : gone;
          return <div key={i} style={{fontSize: 120, opacity: 0.15 + keep * 0.85, transform: `scale(${0.6 + keep * 0.4})`, filter: keep < 0.5 ? 'grayscale(1)' : 'none'}}>{it}</div>;
        })}
      </div>
    </Center>
  );
};

const PriceCounter: React.FC<{from: number; to: number; label: string; len: number}> = ({from, to, label, len}) => {
  const f = useCurrentFrame();
  const v = interpolate(f, [len * 0.45, len * 0.85], [from, to], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const badge = useSpring(len * 0.45, 9);
  return (
    <Center top={300}>
      <div style={{fontSize: 130}}>🥩</div>
      <div style={{fontSize: 64, fontWeight: 700, color: C.cream, marginTop: 10}}>{label}</div>
      <div style={{fontSize: 190, fontWeight: 900, color: v > from + 1 ? C.red : C.gold, marginTop: 10, direction: 'ltr'}}>{fmt(v)}<span style={{fontSize: 80}}> ج</span></div>
      <div style={{transform: `scale(${badge})`, fontSize: 72, fontWeight: 900, color: C.bg2, background: C.red, borderRadius: 24, padding: '6px 36px', direction: 'ltr'}}>+25%</div>
      <div style={{marginTop: 30, fontSize: 38, color: C.muted}}>* أرقام افتراضية للتوضيح</div>
    </Center>
  );
};

const BarShrink: React.FC<{from: number; to: number; len: number}> = ({from, to, len}) => {
  const f = useCurrentFrame();
  const grow = useSpring(0, 200);
  const p = interpolate(f, [len * 0.4, len * 0.8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  const H = 620;
  const bar = (h: number, color: string, top: string, bottom: string) => (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: H + 200, width: 330}}>
      <div style={{fontSize: 76, fontWeight: 900, color, direction: 'ltr'}}>{top}</div>
      <div style={{width: 230, height: h, background: color, borderRadius: '22px 22px 0 0', marginTop: 16}} />
      <div style={{fontSize: 48, fontWeight: 700, color: C.cream, marginTop: 20}}>{bottom}</div>
    </div>
  );
  const after = from - (from - to) * p;
  return (
    <Center top={220}>
      <div style={{display: 'flex', gap: 80, alignItems: 'flex-end'}}>
        {bar(H * grow, C.gold, fmt(from), 'النهارده')}
        {bar(H * grow * (after / from), C.red, fmt(after), 'بعد سنة')}
      </div>
      <div style={{marginTop: 30, fontSize: 38, color: C.muted}}>القيمة الحقيقية لو الأسعار زادت 25%</div>
    </Center>
  );
};

const Versus: React.FC<{len: number}> = ({len}) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [5, len * 0.85], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const W = 860, H = 560;
  const line = (slope: number, curve: number) => {
    const pts: string[] = [];
    for (let i = 0; i <= 40 * p; i++) {
      const x = (i / 40) * W;
      const y = H - 40 - (slope * (i / 40) + curve * Math.pow(i / 40, 2)) * (H - 120);
      pts.push(`${x},${y}`);
    }
    return pts.join(' ');
  };
  return (
    <Center top={420}>
      <svg width={W} height={H} style={{overflow: 'visible', direction: 'ltr'}}>
        <line x1={0} y1={H - 40} x2={W} y2={H - 40} stroke={C.muted} strokeWidth={4} />
        <polyline points={line(0.55, 0)} fill="none" stroke={C.red} strokeWidth={14} strokeLinecap="round" />
        <polyline points={line(0.2, 0.8)} fill="none" stroke={C.green} strokeWidth={14} strokeLinecap="round" />
      </svg>
      <div style={{display: 'flex', gap: 60, marginTop: 30, fontSize: 54, fontWeight: 900}}>
        <span style={{color: C.green}}>● فلوسك</span>
        <span style={{color: C.red}}>● التضخم</span>
      </div>
    </Center>
  );
};

const Cta: React.FC<{len: number}> = ({len}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const opts = ['شهادة؟', 'دهب؟', 'دولار؟'];
  const pulse = 1 + Math.sin(f / 5) * 0.04;
  const sub = spring({frame: f - len * 0.6, fps, config: {damping: 10}});
  return (
    <Center top={330}>
      <div style={{display: 'flex', flexDirection: 'column', gap: 30, alignItems: 'center'}}>
        {opts.map((o, i) => {
          const s = spring({frame: f - 8 - i * Math.round(len * 0.12), fps, config: {damping: 11}});
          return <div key={o} style={{transform: `scale(${s})`, width: 620, textAlign: 'center', fontSize: 96, fontWeight: 900, color: C.bg2, background: C.gold, borderRadius: 30, padding: '10px 0'}}>{o}</div>;
        })}
      </div>
      <div style={{marginTop: 70, transform: `scale(${sub * pulse})`, fontSize: 64, fontWeight: 900, color: '#fff', background: '#E62117', borderRadius: 20, padding: '14px 60px'}}>اشترك 🔔</div>
      <div style={{marginTop: 34, fontSize: 34, color: C.muted}}>محتوى توعوي، مش نصيحة استثمارية</div>
    </Center>
  );
};

export const SceneView: React.FC<{scene: any; len: number}> = ({scene, len}) => {
  switch (scene.type) {
    case 'shrinkNote': return <ShrinkNote len={len} />;
    case 'bigWord': return <BigWord word={scene.word} len={len} />;
    case 'basket': return <Basket len={len} />;
    case 'priceCounter': return <PriceCounter from={scene.from} to={scene.to} label={scene.label} len={len} />;
    case 'barShrink': return <BarShrink from={scene.from} to={scene.to} len={len} />;
    case 'versus': return <Versus len={len} />;
    case 'cta': return <Cta len={len} />;
    default: return null;
  }
};
