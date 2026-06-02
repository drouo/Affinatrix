import React from 'react';

const BANDS = [
  { bg: 'var(--band-passive-bg)',  text: 'var(--band-passive-text)',  label: 'PASSIVE',  desc: 'Ignores — won\'t attack unless provoked further' },
  { bg: 'var(--band-wary-bg)',     text: 'var(--band-wary-text)',     label: 'WARY',     desc: 'Watches — won\'t attack, won\'t flee' },
  { bg: 'var(--band-aggro-bg)',    text: 'var(--band-aggro-text)',    label: 'AGGRO',    desc: 'Attacks within aggro range' },
  { bg: 'var(--band-flee-bg)',     text: 'var(--band-flee-text)',     label: 'FLEE',     desc: 'Runs on sight — no engagement' },
  { bg: 'var(--band-hostile-bg)', text: 'var(--band-hostile-text)', label: 'HOSTILE',  desc: 'Always aggressive — standing irrelevant' },
];

export default function Legend() {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 32 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {BANDS.map(b => (
          <div key={b.label} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 64, height: 26, borderRadius: 4, background: b.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontSize: 10, fontWeight: 700, color: b.text, letterSpacing: '0.06em' }}>{b.label}</span>
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{b.desc}</span>
          </div>
        ))}
      </div>
      <div style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 2, marginLeft: 'auto' }}>
        <div>Click cell → select &amp; edit</div>
        <div>Ctrl+click → multi-select</div>
        <div>Click row/col header → select row/column</div>
        <div>Ctrl+A → select all</div>
        <div>Esc → clear selection</div>
        <div>⚡ = Attack on sight override</div>
      </div>
    </div>
  );
}
