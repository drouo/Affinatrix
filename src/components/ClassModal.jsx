import React, { useState } from 'react';
import { useStore } from '../store';

function OffsetTable({ items, offsets, factions, getOffset, handleOffsetChange, handleUpdate, handleDelete, addLabel, onAdd }) {
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState('#888888');

  const handleAdd = () => {
    if (!newName.trim()) return;
    onAdd(newName.trim(), newColor);
    setNewName('');
    setNewColor('#888888');
  };

  return (
    <>
      {items.length === 0 ? (
        <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>No entries yet.</div>
      ) : (
        <div style={{ overflow: 'auto', maxHeight: '50vh' }}>
          <table className="class-table">
            <thead>
              <tr>
                <th style={{ width: 180 }}>{addLabel}</th>
                {factions.map(f => (
                  <th key={f.id} style={{ minWidth: 80 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: f.color, display: 'inline-block' }} />
                      <span>{f.name}</span>
                    </div>
                  </th>
                ))}
                <th style={{ width: 60 }} />
              </tr>
            </thead>
            <tbody>
              {items.map(item => (
                <tr key={item.id}>
                  <td>
                    <div className="class-name-cell">
                      <input
                        type="color"
                        value={item.color}
                        onChange={e => handleUpdate(item.id, { color: e.target.value })}
                        style={{ width: 20, height: 20 }}
                      />
                      <input
                        type="text"
                        value={item.name}
                        onChange={e => handleUpdate(item.id, { name: e.target.value })}
                        style={{ flex: 1, background: 'transparent', border: 'none', color: 'var(--text-primary)', fontWeight: 600, fontSize: 12, outline: 'none' }}
                      />
                    </div>
                  </td>
                  {factions.map(f => {
                    const val = getOffset(item.id, f.id);
                    return (
                      <td key={f.id}>
                        <input
                          type="number"
                          className="offset-input form-input"
                          value={val}
                          min={-100} max={100}
                          onChange={e => handleOffsetChange(item.id, f.id, e.target.value)}
                          style={{
                            color: val > 0 ? 'var(--band-passive-text)' : val < 0 ? 'var(--band-flee-text)' : 'var(--text-secondary)',
                          }}
                        />
                      </td>
                    );
                  })}
                  <td>
                    <button className="icon-btn" onClick={() => {
                      if (confirm(`Delete "${item.name}"?`)) handleDelete(item.id);
                    }}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', display: 'flex', gap: 8, alignItems: 'center' }}>
        <input
          type="text"
          placeholder={`${addLabel} name…`}
          value={newName}
          onChange={e => setNewName(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleAdd()}
          style={{ flex: 1 }}
        />
        <input type="color" value={newColor} onChange={e => setNewColor(e.target.value)} />
        <button className="btn small primary" onClick={handleAdd}>Add {addLabel}</button>
      </div>
    </>
  );
}

export default function ClassModal() {
  const factions = useStore(s => s.factions);
  const classes = useStore(s => s.classes);
  const classOffsets = useStore(s => s.classOffsets);
  const setClassOffset = useStore(s => s.setClassOffset);
  const addClass = useStore(s => s.addClass);
  const updateClass = useStore(s => s.updateClass);
  const deleteClass = useStore(s => s.deleteClass);

  const races = useStore(s => s.races);
  const raceOffsets = useStore(s => s.raceOffsets);
  const setRaceOffset = useStore(s => s.setRaceOffset);
  const addRace = useStore(s => s.addRace);
  const updateRace = useStore(s => s.updateRace);
  const deleteRace = useStore(s => s.deleteRace);

  const closeClassModal = useStore(s => s.closeClassModal);

  const [tab, setTab] = useState('classes');

  const getClassOffset = (classId, factionId) => classOffsets[`${classId}:${factionId}`] ?? 0;
  const getRaceOffset = (raceId, factionId) => raceOffsets[`${raceId}:${factionId}`] ?? 0;

  const handleClassOffsetChange = (classId, factionId, raw) => {
    const v = parseInt(raw) || 0;
    setClassOffset(classId, factionId, Math.max(-100, Math.min(100, v)));
  };

  const handleRaceOffsetChange = (raceId, factionId, raw) => {
    const v = parseInt(raw) || 0;
    setRaceOffset(raceId, factionId, Math.max(-100, Math.min(100, v)));
  };

  const TAB_STYLE = (active) => ({
    padding: '6px 16px',
    cursor: 'pointer',
    fontWeight: active ? 700 : 400,
    borderBottom: active ? '2px solid var(--accent)' : '2px solid transparent',
    color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
    background: 'none',
    border: 'none',
    fontSize: 13,
  });

  return (
    <div className="modal-overlay" onClick={closeClassModal}>
      <div className="modal" style={{ width: Math.min(1000, 280 + factions.length * 90), maxWidth: '95vw' }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title">Classes &amp; Races — Standing Offsets</span>
          <button className="icon-btn" onClick={closeClassModal}>✕</button>
        </div>

        <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', padding: '0 16px' }}>
          <button style={TAB_STYLE(tab === 'classes')} onClick={() => setTab('classes')}>Classes</button>
          <button style={TAB_STYLE(tab === 'races')} onClick={() => setTab('races')}>Races</button>
        </div>

        <div className="modal-body" style={{ padding: 0 }}>
          <div style={{ padding: '8px 16px', fontSize: 11, color: 'var(--text-secondary)', borderBottom: '1px solid var(--border)' }}>
            {tab === 'classes'
              ? 'Class offsets adjust initial standing with a faction. A Ranger starts 30 pts friendlier with Canis than the baseline.'
              : 'Race offsets adjust initial standing based on the player\'s chosen race. Dark Elves start hostile with The Church.'}
          </div>

          {tab === 'classes' ? (
            <OffsetTable
              items={classes}
              offsets={classOffsets}
              factions={factions}
              getOffset={getClassOffset}
              handleOffsetChange={handleClassOffsetChange}
              handleUpdate={updateClass}
              handleDelete={deleteClass}
              addLabel="Class"
              onAdd={(name, color) => addClass(name, color)}
            />
          ) : (
            <OffsetTable
              items={races}
              offsets={raceOffsets}
              factions={factions}
              getOffset={getRaceOffset}
              handleOffsetChange={handleRaceOffsetChange}
              handleUpdate={updateRace}
              handleDelete={deleteRace}
              addLabel="Race"
              onAdd={(name, color) => addRace({ name, color })}
            />
          )}
        </div>

        <div className="modal-footer">
          <button className="btn primary" onClick={closeClassModal}>Done</button>
        </div>
      </div>
    </div>
  );
}
