import React, { useState } from 'react';
import { useStore } from '../store';

export default function Sidebar() {
  const factions = useStore(s => s.factions);
  const monsters = useStore(s => s.monsters);
  const classes = useStore(s => s.classes);
  const races = useStore(s => s.races);
  const openFactionModal = useStore(s => s.openFactionModal);
  const openMonsterModal = useStore(s => s.openMonsterModal);
  const openClassModal = useStore(s => s.openClassModal);
  const addFaction = useStore(s => s.addFaction);
  const deleteFaction = useStore(s => s.deleteFaction);
  const selectRow = useStore(s => s.selectRow);

  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState('#888888');
  const [adding, setAdding] = useState(false);
  const [expandedFaction, setExpandedFaction] = useState(null);

  // Monster counts per faction
  const monstersByFaction = {};
  for (const m of monsters) {
    if (!monstersByFaction[m.faction_id]) monstersByFaction[m.faction_id] = [];
    monstersByFaction[m.faction_id].push(m);
  }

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
          {factions.map(f => {
            const fMonsters = monstersByFaction[f.id] || [];
            const isExpanded = expandedFaction === f.id;
            return (
              <div key={f.id}>
                <div
                  className="sidebar-item"
                  onClick={() => selectRow(f.id)}
                >
                  <span className="faction-dot" style={{ background: f.color }} />
                  <span className="sidebar-item-name">{f.name}</span>
                  {f.always_aggressive && (
                    <span className="sidebar-item-badge">HOSTILE</span>
                  )}
                  {fMonsters.length > 0 && (
                    <button
                      className="icon-btn"
                      title={`${fMonsters.length} monster${fMonsters.length !== 1 ? 's' : ''}`}
                      style={{ fontSize: 10, color: 'var(--text-muted)', padding: '0 4px' }}
                      onClick={e => { e.stopPropagation(); setExpandedFaction(isExpanded ? null : f.id); }}
                    >
                      {isExpanded ? '▲' : `▼ ${fMonsters.length}`}
                    </button>
                  )}
                  <div className="sidebar-item-actions">
                    <button className="icon-btn" title="Edit" onClick={e => { e.stopPropagation(); openFactionModal(f.id); }}>✎</button>
                    <button className="icon-btn" title="Delete" onClick={e => {
                      e.stopPropagation();
                      if (confirm(`Delete faction "${f.name}"?`)) deleteFaction(f.id);
                    }}>✕</button>
                  </div>
                </div>
                {isExpanded && fMonsters.length > 0 && (
                  <div style={{ paddingLeft: 24, paddingBottom: 4 }}>
                    {fMonsters.map(m => (
                      <div
                        key={m.id}
                        style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '2px 8px', fontSize: 11, color: 'var(--text-secondary)', cursor: 'pointer' }}
                        onClick={() => openMonsterModal()}
                        title={`${m.zone} · ${m.hp}HP · ${m.damage} · ${m.ai_tier}`}
                      >
                        <span style={{ width: 7, height: 7, borderRadius: '50%', background: m.color, display: 'inline-block', flexShrink: 0 }} />
                        <span>{m.name}</span>
                        <span style={{ color: 'var(--text-muted)', fontSize: 10 }}>{m.zone}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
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
          <span className="sidebar-title">Summary</span>
        </div>
        <div style={{ padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, color: 'var(--text-secondary)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Factions</span><span style={{ fontWeight: 600 }}>{factions.length}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', cursor: 'pointer' }} onClick={openClassModal}>
            <span>Classes</span><span style={{ fontWeight: 600 }}>{classes.length}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', cursor: 'pointer' }} onClick={openClassModal}>
            <span>Races</span><span style={{ fontWeight: 600 }}>{races.length}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', cursor: 'pointer' }} onClick={openMonsterModal}>
            <span>Monsters</span><span style={{ fontWeight: 600 }}>{monsters.length}</span>
          </div>
        </div>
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
          ].map(({ band, bg }) => (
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
