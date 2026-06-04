import React, { useState } from 'react';
import { useStore } from '../store';

const AI_TIERS = ['Wanderer', 'Hunter', 'Sentinel', 'Boss'];
const SIZES = ['Small', 'Medium', 'Large'];

export default function MonsterModal() {
  const monsters = useStore(s => s.monsters);
  const factions = useStore(s => s.factions);
  const addMonster = useStore(s => s.addMonster);
  const updateMonster = useStore(s => s.updateMonster);
  const deleteMonster = useStore(s => s.deleteMonster);
  const closeMonsterModal = useStore(s => s.closeMonsterModal);

  const [filter, setFilter] = useState('');
  const [groupBy, setGroupBy] = useState('faction'); // 'faction' | 'zone' | 'none'
  const [editingId, setEditingId] = useState(null);
  const [newForm, setNewForm] = useState({ name: '', faction_id: '', color: '#888888', zone: '', xp: 0, hp: 10, damage: '1d6', ai_tier: 'Wanderer', size: 'Medium', notes: '' });

  const factionMap = Object.fromEntries(factions.map(f => [f.id, f]));

  const filtered = monsters.filter(m =>
    !filter || m.name.toLowerCase().includes(filter.toLowerCase()) ||
    (factionMap[m.faction_id]?.name || '').toLowerCase().includes(filter.toLowerCase()) ||
    m.zone.toLowerCase().includes(filter.toLowerCase())
  );

  // Group monsters
  let groups = [];
  if (groupBy === 'faction') {
    const byFaction = {};
    for (const m of filtered) {
      const key = m.faction_id || '__none__';
      if (!byFaction[key]) byFaction[key] = [];
      byFaction[key].push(m);
    }
    // Order by faction list order, unknowns last
    for (const f of factions) {
      if (byFaction[f.id]) groups.push({ label: f.name, color: f.color, monsters: byFaction[f.id] });
    }
    if (byFaction['__none__']) groups.push({ label: 'No Faction', color: '#666', monsters: byFaction['__none__'] });
  } else if (groupBy === 'zone') {
    const byZone = {};
    for (const m of filtered) {
      const key = m.zone || 'Unknown';
      if (!byZone[key]) byZone[key] = [];
      byZone[key].push(m);
    }
    groups = Object.entries(byZone).map(([label, mons]) => ({ label, color: '#888', monsters: mons }));
  } else {
    groups = [{ label: 'All Monsters', color: '#888', monsters: filtered }];
  }

  const handleAdd = () => {
    if (!newForm.name.trim()) return;
    addMonster({ ...newForm, xp: Number(newForm.xp), hp: Number(newForm.hp) });
    setNewForm({ name: '', faction_id: '', color: '#888888', zone: '', xp: 0, hp: 10, damage: '1d6', ai_tier: 'Wanderer', size: 'Medium', notes: '' });
  };

  const MonsterRow = ({ m }) => {
    const isEditing = editingId === m.id;
    const faction = factionMap[m.faction_id];

    if (isEditing) {
      return (
        <tr style={{ background: 'var(--bg-secondary)' }}>
          <td><input type="color" value={m.color} onChange={e => updateMonster(m.id, { color: e.target.value })} style={{ width: 22, height: 22 }} /></td>
          <td><input className="form-input" value={m.name} onChange={e => updateMonster(m.id, { name: e.target.value })} style={{ width: 120 }} /></td>
          <td>
            <select className="form-input" value={m.faction_id} onChange={e => updateMonster(m.id, { faction_id: e.target.value })} style={{ width: 130 }}>
              <option value="">— none —</option>
              {factions.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </td>
          <td><input className="form-input" value={m.zone} onChange={e => updateMonster(m.id, { zone: e.target.value })} style={{ width: 120 }} /></td>
          <td><input className="form-input" type="number" value={m.xp} onChange={e => updateMonster(m.id, { xp: Number(e.target.value) })} style={{ width: 50 }} /></td>
          <td><input className="form-input" type="number" value={m.hp} onChange={e => updateMonster(m.id, { hp: Number(e.target.value) })} style={{ width: 50 }} /></td>
          <td><input className="form-input" value={m.damage} onChange={e => updateMonster(m.id, { damage: e.target.value })} style={{ width: 55 }} /></td>
          <td>
            <select className="form-input" value={m.ai_tier} onChange={e => updateMonster(m.id, { ai_tier: e.target.value })} style={{ width: 90 }}>
              {AI_TIERS.map(t => <option key={t}>{t}</option>)}
            </select>
          </td>
          <td>
            <select className="form-input" value={m.size} onChange={e => updateMonster(m.id, { size: e.target.value })} style={{ width: 75 }}>
              {SIZES.map(s => <option key={s}>{s}</option>)}
            </select>
          </td>
          <td>
            <div style={{ display: 'flex', gap: 4 }}>
              <button className="btn small primary" onClick={() => setEditingId(null)}>Done</button>
              <button className="icon-btn" onClick={() => { if (confirm(`Delete "${m.name}"?`)) { deleteMonster(m.id); setEditingId(null); } }}>✕</button>
            </div>
          </td>
        </tr>
      );
    }

    return (
      <tr onClick={() => setEditingId(m.id)} style={{ cursor: 'pointer' }}>
        <td><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: m.color }} /></td>
        <td style={{ fontWeight: 600 }}>{m.name}</td>
        <td>
          {faction ? (
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: faction.color, display: 'inline-block', flexShrink: 0 }} />
              {faction.name}
            </span>
          ) : <span style={{ color: 'var(--text-muted)' }}>—</span>}
        </td>
        <td style={{ color: 'var(--text-secondary)' }}>{m.zone || '—'}</td>
        <td style={{ color: 'var(--text-secondary)', textAlign: 'right' }}>{m.xp}</td>
        <td style={{ color: 'var(--text-secondary)', textAlign: 'right' }}>{m.hp}</td>
        <td style={{ color: 'var(--text-secondary)' }}>{m.damage}</td>
        <td style={{ color: 'var(--text-secondary)' }}>{m.ai_tier}</td>
        <td style={{ color: 'var(--text-secondary)' }}>{m.size}</td>
        <td />
      </tr>
    );
  };

  return (
    <div className="modal-overlay" onClick={closeMonsterModal}>
      <div className="modal" style={{ width: 860, maxWidth: '95vw' }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title">Monsters</span>
          <button className="icon-btn" onClick={closeMonsterModal}>✕</button>
        </div>

        <div style={{ padding: '8px 16px', borderBottom: '1px solid var(--border)', display: 'flex', gap: 12, alignItems: 'center' }}>
          <input
            className="form-input"
            placeholder="Filter by name, faction, zone…"
            value={filter}
            onChange={e => setFilter(e.target.value)}
            style={{ flex: 1 }}
          />
          <span style={{ fontSize: 12, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>Group by:</span>
          {['faction', 'zone', 'none'].map(g => (
            <button
              key={g}
              className={`btn small${groupBy === g ? ' primary' : ''}`}
              onClick={() => setGroupBy(g)}
              style={{ textTransform: 'capitalize' }}
            >{g}</button>
          ))}
        </div>

        <div className="modal-body" style={{ padding: 0 }}>
          <div style={{ overflow: 'auto', maxHeight: '55vh' }}>
            {groups.map(group => (
              <div key={group.label}>
                {groupBy !== 'none' && (
                  <div style={{ padding: '6px 16px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', borderTop: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: group.color, display: 'inline-block' }} />
                    <span style={{ fontWeight: 700, fontSize: 12 }}>{group.label}</span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>({group.monsters.length})</span>
                  </div>
                )}
                <table className="class-table" style={{ width: '100%' }}>
                  <thead>
                    <tr>
                      <th style={{ width: 20 }} />
                      <th style={{ width: 130 }}>Name</th>
                      <th style={{ width: 140 }}>Faction</th>
                      <th style={{ width: 130 }}>Zone</th>
                      <th style={{ width: 55, textAlign: 'right' }}>XP</th>
                      <th style={{ width: 50, textAlign: 'right' }}>HP</th>
                      <th style={{ width: 60 }}>Dmg</th>
                      <th style={{ width: 85 }}>AI</th>
                      <th style={{ width: 70 }}>Size</th>
                      <th style={{ width: 90 }} />
                    </tr>
                  </thead>
                  <tbody>
                    {group.monsters.map(m => <MonsterRow key={m.id} m={m} />)}
                  </tbody>
                </table>
              </div>
            ))}
          </div>

          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <input type="color" value={newForm.color} onChange={e => setNewForm(f => ({ ...f, color: e.target.value }))} style={{ width: 28, height: 28 }} />
            <input className="form-input" placeholder="Name…" value={newForm.name} onChange={e => setNewForm(f => ({ ...f, name: e.target.value }))} style={{ width: 120 }} onKeyDown={e => e.key === 'Enter' && handleAdd()} />
            <select className="form-input" value={newForm.faction_id} onChange={e => setNewForm(f => ({ ...f, faction_id: e.target.value }))} style={{ width: 130 }}>
              <option value="">— faction —</option>
              {factions.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
            <input className="form-input" placeholder="Zone…" value={newForm.zone} onChange={e => setNewForm(f => ({ ...f, zone: e.target.value }))} style={{ width: 120 }} />
            <input className="form-input" type="number" placeholder="XP" value={newForm.xp} onChange={e => setNewForm(f => ({ ...f, xp: e.target.value }))} style={{ width: 55 }} />
            <input className="form-input" type="number" placeholder="HP" value={newForm.hp} onChange={e => setNewForm(f => ({ ...f, hp: e.target.value }))} style={{ width: 50 }} />
            <input className="form-input" placeholder="Dmg" value={newForm.damage} onChange={e => setNewForm(f => ({ ...f, damage: e.target.value }))} style={{ width: 55 }} />
            <select className="form-input" value={newForm.ai_tier} onChange={e => setNewForm(f => ({ ...f, ai_tier: e.target.value }))} style={{ width: 90 }}>
              {AI_TIERS.map(t => <option key={t}>{t}</option>)}
            </select>
            <select className="form-input" value={newForm.size} onChange={e => setNewForm(f => ({ ...f, size: e.target.value }))} style={{ width: 75 }}>
              {SIZES.map(s => <option key={s}>{s}</option>)}
            </select>
            <button className="btn small primary" onClick={handleAdd}>Add Monster</button>
          </div>
        </div>

        <div className="modal-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{monsters.length} monsters · click a row to edit</span>
          <button className="btn primary" onClick={closeMonsterModal}>Done</button>
        </div>
      </div>
    </div>
  );
}
