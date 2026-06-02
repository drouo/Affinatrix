import React, { useState } from 'react';
import { useStore } from '../store';

export default function ClassModal() {
  const factions = useStore(s => s.factions);
  const classes = useStore(s => s.classes);
  const classOffsets = useStore(s => s.classOffsets);
  const setClassOffset = useStore(s => s.setClassOffset);
  const addClass = useStore(s => s.addClass);
  const updateClass = useStore(s => s.updateClass);
  const deleteClass = useStore(s => s.deleteClass);
  const closeClassModal = useStore(s => s.closeClassModal);

  const [newClassName, setNewClassName] = useState('');
  const [newClassColor, setNewClassColor] = useState('#888888');

  const handleAddClass = () => {
    if (!newClassName.trim()) return;
    addClass(newClassName.trim(), newClassColor);
    setNewClassName('');
    setNewClassColor('#888888');
  };

  const getOffset = (classId, factionId) => classOffsets[`${classId}:${factionId}`] ?? 0;

  const handleOffsetChange = (classId, factionId, raw) => {
    const v = parseInt(raw) || 0;
    setClassOffset(classId, factionId, Math.max(-100, Math.min(100, v)));
  };

  return (
    <div className="modal-overlay" onClick={closeClassModal}>
      <div className="modal" style={{ width: Math.min(900, 280 + factions.length * 90), maxWidth: '95vw' }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title">Class Standing Offsets</span>
          <button className="icon-btn" onClick={closeClassModal}>✕</button>
        </div>

        <div className="modal-body" style={{ padding: 0 }}>
          <div style={{ padding: '10px 16px', fontSize: 11, color: 'var(--text-secondary)', borderBottom: '1px solid var(--border)' }}>
            Offsets adjust a class's <em>initial standing</em> with a faction relative to the global baseline.
            +20 means a Ranger starts 20 points more friendly with Rats than the default player→rats value.
          </div>

          {classes.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>No classes yet.</div>
          ) : (
            <div style={{ overflow: 'auto', maxHeight: '50vh' }}>
              <table className="class-table">
                <thead>
                  <tr>
                    <th style={{ width: 180 }}>Class</th>
                    {factions.map(f => (
                      <th key={f.id} style={{ minWidth: 80 }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                          <span style={{ width: 8, height: 8, borderRadius: '50%', background: f.color, display: 'inline-block' }} />
                          <span>{f.name}</span>
                        </div>
                      </th>
                    ))}
                    <th style={{ width: 60 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {classes.map(cls => (
                    <tr key={cls.id}>
                      <td>
                        <div className="class-name-cell">
                          <input
                            type="color"
                            value={cls.color}
                            onChange={e => updateClass(cls.id, { color: e.target.value })}
                            style={{ width: 20, height: 20 }}
                          />
                          <input
                            type="text"
                            value={cls.name}
                            onChange={e => updateClass(cls.id, { name: e.target.value })}
                            style={{ flex: 1, background: 'transparent', border: 'none', color: 'var(--text-primary)', fontWeight: 600, fontSize: 12, outline: 'none' }}
                          />
                        </div>
                      </td>
                      {factions.map(f => {
                        const val = getOffset(cls.id, f.id);
                        return (
                          <td key={f.id}>
                            <input
                              type="number"
                              className="offset-input form-input"
                              value={val}
                              min={-100} max={100}
                              onChange={e => handleOffsetChange(cls.id, f.id, e.target.value)}
                              style={{
                                color: val > 0 ? 'var(--band-passive-text)' : val < 0 ? 'var(--band-flee-text)' : 'var(--text-secondary)',
                              }}
                            />
                          </td>
                        );
                      })}
                      <td>
                        <button className="icon-btn" onClick={() => {
                          if (confirm(`Delete class "${cls.name}"?`)) deleteClass(cls.id);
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
              placeholder="Class name…"
              value={newClassName}
              onChange={e => setNewClassName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAddClass()}
              style={{ flex: 1 }}
            />
            <input type="color" value={newClassColor} onChange={e => setNewClassColor(e.target.value)} />
            <button className="btn small primary" onClick={handleAddClass}>Add Class</button>
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn primary" onClick={closeClassModal}>Done</button>
        </div>
      </div>
    </div>
  );
}
