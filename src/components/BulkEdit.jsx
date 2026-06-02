import React, { useState } from 'react';
import { useStore } from '../store';
import { clampStanding } from '../utils';

const PRESETS = [
  { label: 'Neutral (0)',    value: 0 },
  { label: 'Wary (−20)',     value: -20 },
  { label: 'Hostile (−60)', value: -60 },
  { label: 'Vendetta (−100)',value: -100 },
  { label: 'Friendly (+60)',value: 60 },
  { label: 'Allied (+100)', value: 100 },
];

const DELTAS = [-20, -10, -5, +5, +10, +20];

export default function BulkEdit({ selKeys }) {
  const relationships = useStore(s => s.relationships);
  const bulkSetStanding = useStore(s => s.bulkSetStanding);
  const bulkDelta = useStore(s => s.bulkDelta);
  const bulkSetAoS = useStore(s => s.bulkSetAoS);
  const mirrorSelected = useStore(s => s.mirrorSelected);
  const clearSelection = useStore(s => s.clearSelection);

  const [setVal, setSetVal] = useState(0);

  const avgStanding = Math.round(
    selKeys.reduce((sum, k) => sum + (relationships[k]?.initial_standing ?? 0), 0) / selKeys.length
  );

  const aosCount = selKeys.filter(k => relationships[k]?.attack_on_sight).length;

  return (
    <div className="bulk-edit">
      <div className="bulk-row">
        <span className="bulk-label">Quick Presets</span>
        <div className="preset-btns">
          {PRESETS.map(p => (
            <button key={p.value} className="preset-btn" onClick={() => bulkSetStanding(selKeys, p.value)}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bulk-row">
        <span className="bulk-label">Set Standing (avg: {avgStanding})</span>
        <div className="range-wrap" style={{ flex: 1 }}>
          <input
            type="range" min="-100" max="100" step="1"
            value={setVal}
            onChange={e => setSetVal(+e.target.value)}
          />
          <span className="range-val">{setVal}</span>
        </div>
        <button className="btn small" onClick={() => bulkSetStanding(selKeys, setVal)}>Apply</button>
      </div>

      <div className="bulk-row">
        <span className="bulk-label">Apply Delta</span>
        <div className="delta-group">
          {DELTAS.map(d => (
            <button
              key={d}
              className="delta-btn"
              style={{ color: d < 0 ? 'var(--band-flee-text)' : 'var(--band-passive-text)' }}
              onClick={() => bulkDelta(selKeys, d)}
              title={`${d > 0 ? '+' : ''}${d} to all selected`}
            >
              {d > 0 ? `+${d}` : d}
            </button>
          ))}
        </div>
      </div>

      <div className="bulk-row">
        <span className="bulk-label">Attack on Sight ⚡</span>
        <div className="preset-btns">
          <button className="preset-btn" onClick={() => bulkSetAoS(selKeys, true)}>
            Enable ({aosCount}/{selKeys.length} active)
          </button>
          <button className="preset-btn" onClick={() => bulkSetAoS(selKeys, false)}>
            Disable
          </button>
        </div>
        <div style={{ flex: 1 }} />
        <button
          className="btn small"
          onClick={() => mirrorSelected(selKeys)}
          title="Copy each A→B to B→A"
        >
          Mirror ↔
        </button>
      </div>
    </div>
  );
}
