import React, { useCallback, useState } from 'react';
import { useStore } from '../store';
import { getBand, BAND_META } from '../utils';

const MODIFIERS = ['Bleeding', 'Emboldened', 'Frightened'];
const MODIFIER_STYLE = {
  Bleeding:   { bg: '#4a1010', text: '#ff7070', border: '#7a2020' },
  Emboldened: { bg: '#3a2800', text: '#ffaa44', border: '#7a5500' },
  Frightened: { bg: '#0e1e44', text: '#7aa8ff', border: '#2244aa' },
};

function MatrixCell({ rowFaction, colFaction, rel, band, selected, onToggle }) {
  const meta = BAND_META[band];
  const isSelf = rowFaction.id === colFaction.id;

  const handleClick = useCallback((e) => {
    if (isSelf) return;
    onToggle(`${rowFaction.id}:${colFaction.id}`, e.ctrlKey || e.metaKey || e.shiftKey);
  }, [isSelf, rowFaction.id, colFaction.id, onToggle]);

  return (
    <td
      className={`matrix-cell${selected ? ' selected' : ''}${isSelf ? ' self-cell' : ''}`}
      style={{ background: meta.bg, color: meta.text }}
      onClick={handleClick}
      title={isSelf ? rowFaction.name : `${rowFaction.name} → ${colFaction.name}: ${rel?.initial_standing ?? 0}`}
    >
      {!isSelf && (
        <>
          {rel?.attack_on_sight && <span className="cell-aos" title="Attack on sight">⚡</span>}
          <span className="cell-standing">
            {rowFaction.always_aggressive ? '—' : (rel?.initial_standing ?? 0)}
          </span>
          <span className="cell-label">{meta.label}</span>
        </>
      )}
    </td>
  );
}

export default function Matrix() {
  const factions = useStore(s => s.factions);
  const relationships = useStore(s => s.relationships);
  const selection = useStore(s => s.selection);
  const toggleCell = useStore(s => s.toggleCell);
  const selectRow = useStore(s => s.selectRow);
  const selectCol = useStore(s => s.selectCol);
  const duplicateFaction = useStore(s => s.duplicateFaction);

  const [pickerId, setPickerId] = useState(null);

  const handleToggle = useCallback((key, additive) => {
    toggleCell(key, additive);
  }, [toggleCell]);

  if (factions.length === 0) {
    return (
      <div className="matrix-scroll" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 14 }}>
        Add factions to get started.
      </div>
    );
  }

  return (
    <div className="matrix-scroll">
      <table className="matrix-table">
        <thead>
          <tr>
            <th className="corner-cell">
              <div className="corner-inner">
                ROW → COL<br />
                <span style={{ color: 'var(--text-muted)' }}>observer → target</span>
              </div>
            </th>
            {factions.map(col => (
              <th key={col.id} className="col-header">
                <div className="col-header-inner" onClick={() => selectCol(col.id)} title={`Select column: ${col.name}`}>
                  <span className="col-header-dot" style={{ background: col.color }} />
                  <span className="col-header-name">{col.name}</span>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {factions.flatMap(row => {
            const modStyle = row.modifier ? MODIFIER_STYLE[row.modifier] : null;
            const dataRow = (
              <tr key={row.id}>
                <td className="row-header">
                  <div className="row-header-wrap">
                    <div className="row-header-inner" onClick={() => selectRow(row.id)} title={`Select row: ${row.name}`}>
                      <span className="row-header-dot" style={{ background: row.color }} />
                      <span className="row-header-name">{row.name}</span>
                      {modStyle && (
                        <span style={{
                          padding: '1px 5px', borderRadius: 3, fontSize: 9, fontWeight: 700,
                          background: modStyle.bg, color: modStyle.text,
                          border: `1px solid ${modStyle.border}`, whiteSpace: 'nowrap', flexShrink: 0,
                        }}>{row.modifier}</span>
                      )}
                    </div>
                    <button
                      className="icon-btn row-dup-btn"
                      title={`Duplicate "${row.name}" with modifier`}
                      onClick={e => { e.stopPropagation(); setPickerId(pickerId === row.id ? null : row.id); }}
                    >+</button>
                  </div>
                </td>
                {factions.map(col => {
                  const isSelf = row.id === col.id;
                  const key = `${row.id}:${col.id}`;
                  const rel = relationships[key];
                  const band = getBand(rel?.initial_standing ?? 0, row, isSelf, rel?.attack_on_sight ?? false);
                  return (
                    <MatrixCell key={col.id} rowFaction={row} colFaction={col}
                      rel={rel} band={band} selected={selection.has(key)} onToggle={handleToggle} />
                  );
                })}
              </tr>
            );

            const pickerRow = pickerId === row.id ? (
              <tr key={`${row.id}__picker`}>
                <td className="row-header" style={{ background: 'var(--bg-card)' }}>
                  <div style={{ padding: '4px 10px', fontSize: 10, color: 'var(--text-muted)', fontStyle: 'italic' }}>
                    copy of {row.name}
                  </div>
                </td>
                <td colSpan={factions.length} style={{ padding: '6px 14px', background: 'var(--bg-card)' }}>
                  <span style={{ fontSize: 11, color: 'var(--text-secondary)', marginRight: 10 }}>Pick modifier:</span>
                  {MODIFIERS.map(mod => {
                    const ms = MODIFIER_STYLE[mod];
                    return (
                      <button key={mod}
                        onClick={() => { duplicateFaction(row.id, mod); setPickerId(null); }}
                        style={{
                          marginRight: 6, padding: '3px 12px', borderRadius: 4, fontSize: 11, fontWeight: 700,
                          cursor: 'pointer', border: `1px solid ${ms.border}`, background: ms.bg, color: ms.text,
                        }}
                      >{mod}</button>
                    );
                  })}
                  <button className="icon-btn" onClick={() => setPickerId(null)}
                    style={{ marginLeft: 8, fontSize: 15 }} title="Cancel">✕</button>
                </td>
              </tr>
            ) : null;

            return pickerRow ? [dataRow, pickerRow] : [dataRow];
          })}
        </tbody>
      </table>
    </div>
  );
}
