import React, { useCallback } from 'react';
import { useStore } from '../store';
import { getBand, BAND_META } from '../utils';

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
          {factions.map(row => (
            <tr key={row.id}>
              <td className="row-header">
                <div className="row-header-inner" onClick={() => selectRow(row.id)} title={`Select row: ${row.name}`}>
                  <span className="row-header-dot" style={{ background: row.color }} />
                  <span className="row-header-name">{row.name}</span>
                </div>
              </td>
              {factions.map(col => {
                const isSelf = row.id === col.id;
                const key = `${row.id}:${col.id}`;
                const rel = relationships[key];
                const band = getBand(
                  rel?.initial_standing ?? 0,
                  row,
                  isSelf,
                  rel?.attack_on_sight ?? false,
                );
                return (
                  <MatrixCell
                    key={col.id}
                    rowFaction={row}
                    colFaction={col}
                    rel={rel}
                    band={band}
                    selected={selection.has(key)}
                    onToggle={handleToggle}
                  />
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
