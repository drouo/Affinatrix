import React, { useState, useEffect } from 'react';
import { useStore } from '../store';

function SliderRow({ label, value, min, max, step = 1, hint, onChange }) {
  return (
    <div className="slider-row">
      <label>{label}</label>
      <input
        type="range" min={min} max={max} step={step}
        value={value}
        onChange={e => onChange(step < 1 ? parseFloat(e.target.value) : parseInt(e.target.value))}
        style={{ flex: 1 }}
      />
      <span className="range-val">{value}</span>
      {hint && <span className="form-hint" style={{ marginLeft: 4 }}>{hint}</span>}
    </div>
  );
}

export default function FactionModal() {
  const modalFactionId = useStore(s => s.modalFactionId);
  const factions = useStore(s => s.factions);
  const updateFaction = useStore(s => s.updateFaction);
  const deleteFaction = useStore(s => s.deleteFaction);
  const closeFactionModal = useStore(s => s.closeFactionModal);
  const clearSelection = useStore(s => s.clearSelection);

  const faction = factions.find(f => f.id === modalFactionId);
  const [draft, setDraft] = useState(null);

  useEffect(() => {
    if (faction) setDraft({ ...faction });
  }, [modalFactionId]);

  if (!faction || !draft) return null;

  const set = (field, value) => setDraft(d => ({ ...d, [field]: value }));

  const handleSave = () => {
    updateFaction(faction.id, draft);
    closeFactionModal();
  };

  const handleDelete = () => {
    if (confirm(`Delete faction "${faction.name}"? This removes all its relationships.`)) {
      deleteFaction(faction.id);
      clearSelection();
      closeFactionModal();
    }
  };

  return (
    <div className="modal-overlay" onClick={closeFactionModal}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <span className="faction-dot" style={{ background: draft.color, width: 14, height: 14 }} />
          <span className="modal-title">Edit Faction: {draft.name}</span>
          <button className="icon-btn" onClick={closeFactionModal}>✕</button>
        </div>

        <div className="modal-body">
          {/* Identity */}
          <div className="section-title">Identity</div>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Name</label>
              <input type="text" className="form-input" value={draft.name} onChange={e => set('name', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Color</label>
              <div className="form-row">
                <input type="color" value={draft.color} onChange={e => set('color', e.target.value)} />
                <input type="text" value={draft.color} onChange={e => set('color', e.target.value)} style={{ flex: 1 }} />
              </div>
            </div>
          </div>

          <div className="form-group">
            <div className="toggle-row">
              <input type="checkbox" className="toggle" checked={draft.always_aggressive} onChange={e => set('always_aggressive', e.target.checked)} />
              <label className="form-label" style={{ textTransform: 'none', letterSpacing: 0 }}>
                Always Aggressive — ignores standing entirely, attacks everything
              </label>
            </div>
          </div>

          {/* Behavior Thresholds */}
          <div className="section-title">Behavior Thresholds (standing value)</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, opacity: draft.always_aggressive ? 0.4 : 1 }}>
            <SliderRow label="Passive above" value={draft.passive_threshold} min={-100} max={100}
              hint="Standing > this → PASSIVE"
              onChange={v => set('passive_threshold', v)} />
            <SliderRow label="Aggressive below" value={draft.aggressive_threshold} min={-100} max={100}
              hint="Standing ≤ this → AGGRO"
              onChange={v => set('aggressive_threshold', v)} />
            <SliderRow label="Flee below" value={draft.flee_threshold} min={-100} max={100}
              hint="Standing ≤ this → FLEE (-999 = never flee)"
              onChange={v => set('flee_threshold', v)} />
          </div>

          {/* Combat Behavior */}
          <div className="section-title">Combat Behavior</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <SliderRow label="Cowardice (0–100)" value={draft.cowardice} min={0} max={100}
              hint="Flee pressure when outmatched"
              onChange={v => set('cowardice', v)} />
            <SliderRow label="Level flee multiplier" value={draft.level_flee_multiplier} min={0} max={5} step={0.1}
              hint="Per level above self: flee pressure"
              onChange={v => set('level_flee_multiplier', v)} />
            <SliderRow label="Numbers boldness ratio" value={draft.numbers_boldness_ratio} min={1} max={10} step={0.5}
              hint="Self÷enemy ratio to gain aggression bonus"
              onChange={v => set('numbers_boldness_ratio', v)} />
            <SliderRow label="Numbers aggression bonus" value={draft.aggression_bonus} min={0} max={100}
              hint="Standing delta when outnumbering enemy"
              onChange={v => set('aggression_bonus', v)} />
            <SliderRow label="Enrage after N hits" value={draft.enrage_hits} min={0} max={20}
              hint="Locks into AGGRO regardless of standing (0 = never)"
              onChange={v => set('enrage_hits', v)} />
          </div>

          {/* Standing Events */}
          <div className="section-title">Standing Change Events</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <SliderRow label="On hit (per attack received)" value={draft.standing_change_on_hit} min={-50} max={0}
              hint="Applied to attacker's standing"
              onChange={v => set('standing_change_on_hit', v)} />
            <SliderRow label="On kill (member killed)" value={draft.standing_change_on_kill} min={-100} max={0}
              hint="Applied to killer's standing"
              onChange={v => set('standing_change_on_kill', v)} />
            <SliderRow label="Grudge decay (turns)" value={draft.grudge_decay_turns} min={0} max={100}
              hint="Turns until standing drifts back to baseline"
              onChange={v => set('grudge_decay_turns', v)} />
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn danger" onClick={handleDelete}>Delete Faction</button>
          <div style={{ flex: 1 }} />
          <button className="btn" onClick={closeFactionModal}>Cancel</button>
          <button className="btn primary" onClick={handleSave}>Save Changes</button>
        </div>
      </div>
    </div>
  );
}
