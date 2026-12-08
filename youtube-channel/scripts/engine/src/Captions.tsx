import React from 'react';
import {useCurrentFrame} from 'remotion';
import {C, FONT} from './theme';

// Split narration into short chunks and time them by character length.
export const Captions: React.FC<{text: string; len: number}> = ({text, len}) => {
  const f = useCurrentFrame();
  const words = text.replace(/\.\.\./g, '…').split(/\s+/).filter(Boolean);
  const chunks: string[] = [];
  let cur: string[] = [];
  for (const w of words) {
    cur.push(w);
    if (cur.length >= 4 || cur.join(" ").length > 16 || /[،,.؟?!…:]$/.test(w)) { chunks.push(cur.join(' ')); cur = []; }
  }
  if (cur.length) chunks.push(cur.join(' '));
  const total = chunks.reduce((a, c) => a + c.length, 0);
  let acc = 0, idx = 0;
  for (let i = 0; i < chunks.length; i++) {
    const end = ((acc + chunks[i].length) / total) * len;
    if (f < end) { idx = i; break; }
    acc += chunks[i].length; idx = i;
  }
  return (
    <div style={{position: 'absolute', bottom: 420, width: '100%', textAlign: 'center', padding: '0 60px', boxSizing: 'border-box'}}>
      <span style={{fontFamily: FONT, fontWeight: 900, fontSize: 68, lineHeight: 1.5, color: C.cream, background: 'rgba(0,0,0,0.55)', padding: '6px 28px', borderRadius: 18, boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone'}}>
        {chunks[idx]}
      </span>
    </div>
  );
};
