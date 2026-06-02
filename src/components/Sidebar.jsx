import React, { useState } from 'react';
import { useStore } from '../store';

export default function Sidebar() {
  const factions = useStore(s => s.factions);
  const openFactionModal = useStore(s => s.openFactionModal);
  const addFaction = useStore(s => s.addFaction);
  const deleteFaction = useStore(s => s.deleteFaction);
  const selectRow = useStore(s => s.selectRow);

  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState('#888888');
  const [adding, setAdding] = useState(false);

  const handleAdd = () => {
    if (!newName.trim()) return;
    addFaction({ name: newName.trim(), color: newColor });
    setNewName('');
    setNewColor('#888888');
    setAdding(false);
  };

  return (
    <div className="sidebar">
      <div className="sidebar-section">
        <div className="sidebar-hdr">
          <span className="sidebar-title">Factions</span>
          <button className="btn small" onClick={() => setAdding(a => !a)}>
            {adding ? '✕' : '+ Add'}
          </button>
        </div>

        <div className="sidebar-list">
          {factions.map(f => (
            <div
              key={f.id}
              className="sidebar-item"
              onClick={() => selectRow(f.id)}
            >
              <span className="faction-dot" style={{ background: f.color }} />
              <span className="sidebar-item-name">{f.name}</span>
              {f.always_aggressive && (
                <span className="sidebar-item-badge">HOSTILE</span>
              )}
              <div className="sidebar-item-actions">
                <button className="icon-btn" title="Edit" onClick={e => { e.stopPropagation(); openFactionModal(f.id); }}>✎</button>
                <button className="icon-btn" title="Delete" onClick={e => {
                  e.stopPropagation();
                  if (confirm(`Delete faction "${f.name}"?`)) deleteFaction(f.id);
                }}>✕</button>
              </div>
            </div>
          ))}
        </div>

        {adding && (
          <div className="add-faction-form">
            <div className="add-faction-row">
              <input
                type="text"
                placeholder="Faction name…"
                value={newName}
                onChange={e => setNewName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleAdd()}
                autoFocus
              />
              <input type="color" value={newColor} onChange={e => setNewColor(e.target.value)} />
            </div>
            <button className="btn primary small" onClick={handleAdd}>Add Faction</button>
          </div>
        )}
      </div>

      <div className="sidebar-section">
        <div className="sidebar-hdr">
          <span className="sidebar-title">Legend</span>
        </div>
        <div style={{ padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: 5 }}>
          {[
            { band: 'PASSIVE',  bg: 'var(--band-passive-bg)', text: 'var(--band-passive-text)' },
            { band: 'WARY',     bg: 'var(--band-wary-bg)',    text: 'var(--band-wary-text)' },
            { band: 'AGGRO',    bg: 'var(--band-aggro-bg)',   text: 'var(--band-aggro-text)' },
            { band: 'FLEE',     bg: 'var(--band-flee-bg)',    text: 'var(--band-flee-text)' },
            { band: 'HOSTILE',  bg: 'var(--band-hostile-bg)', text: 'var(--band-hostile-text)' },
          ].map(({ band, bg, text }) => (
            <div key={band} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 28, height: 16, borderRadius: 3, background: bg, flexShrink: 0 }} />
              <span style={{ fontSize: 10, color: 'var(--text-secondary)' }}>{band}</span>
            </div>
          ))}
          <div style={{ fontSize: 9, color: 'var(--text-muted)', marginTop: 6, lineHeight: 1.6 }}>
            Click row/col header to select.<br />
            Ctrl+click to multi-select.<br />
            Ctrl+A to select all.
          </div>
        </div>
      </div>
    </div>
  );
}
