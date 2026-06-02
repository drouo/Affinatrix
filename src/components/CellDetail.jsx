import React from 'react';
import { useStore } from '../store';
import { getBand, BAND_META, clampStanding } from '../utils';

export default function CellDetail({ relKey }) {
  const factions = useStore(s => s.factions);
  const relationships = useStore(s => s.relationships);
  const updateRel = useStore(s => s.updateRel);

  const [rowId, colId] = relKey.split(':');
  const rowFaction = factions.find(f => f.id === rowId);
  const colFaction = factions.find(f => f.id === colId);
  const rel = relationships[relKey] || { initial_standing: 0, attack_on_sight: false, notes: '' };

  if (!rowFaction || !colFaction) return null;

  const band = getBand(rel.initial_standing, rowFaction, false, rel.attack_on_sight);
  const meta = BAND_META[band];

  const update = (field, value) => updateRel(relKey, { [field]: value });

  return (
    <div className="cell-detail">
      <div className="detail-group">
        <div className="detail-row">
          <span className="detail-label">
            <span style={{ color: rowFaction.color, fontWeight: 700 }}>{rowFaction.name}</span>
            {' → '}
            <span style={{ color: colFaction.color, fontWeight: 700 }}>{colFaction.name}</span>
          </span>
          <span
            className="band-indicator"
            style={{ background: meta.bg, color: meta.text }}
          >
            {meta.label}
          </span>
        </div>

        <div className="detail-row">
          <span className="detail-label">Initial Standing</span>
          <div className="range-wrap">
            <input
              type="range" min="-100" max="100" step="1"
              value={rel.initial_standing}
              onChange={e => update('initial_standing', clampStanding(+e.target.value))}
            />
            <span className="range-val">{rel.initial_standing}</span>
          </div>
        </div>

        <div className="detail-row">
          <span className="detail-label">Attack on Sight ⚡</span>
          <div className="toggle-row">
            <input
              type="checkbox"
              className="toggle"
              checked={rel.attack_on_sight}
              onChange={e => update('attack_on_sight', e.target.checked)}
            />
            <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
              {rel.attack_on_sight ? 'Overrides passive/wary → AGGRO' : 'Off'}
            </span>
          </div>
        </div>
      </div>

      <div className="detail-group">
        <div className="detail-row">
          <span className="detail-label">Notes</span>
        </div>
        <textarea
          value={rel.notes}
          onChange={e => update('notes', e.target.value)}
          placeholder="Designer notes about this relationship…"
          rows={4}
        />

        <div style={{ fontSize: 10, color: 'var(--text-muted)', lineHeight: 1.6, marginTop: 4 }}>
          <div>Passive threshold: {rowFaction.passive_threshold}</div>
          <div>Aggro threshold: {rowFaction.aggressive_threshold}</div>
          <div>Flee threshold: {rowFaction.flee_threshold}</div>
          <div style={{ marginTop: 4 }}>
            Edit thresholds in the faction profile (✎ in sidebar).
          </div>
        </div>
      </div>
    </div>
  );
}
