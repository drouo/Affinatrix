import React from 'react';
import { useStore } from '../store';
import CellDetail from './CellDetail';
import BulkEdit from './BulkEdit';
import Legend from './Legend';

export default function BottomPanel() {
  const selection = useStore(s => s.selection);
  const clearSelection = useStore(s => s.clearSelection);

  const count = selection.size;
  const selKeys = [...selection];

  let title, content;

  if (count === 0) {
    title = 'Info';
    content = <Legend />;
  } else if (count === 1) {
    title = `Relationship: ${selKeys[0].replace(':', ' → ')}`;
    content = <CellDetail relKey={selKeys[0]} />;
  } else {
    title = `Bulk Edit`;
    content = <BulkEdit selKeys={selKeys} />;
  }

  return (
    <div className="bottom-panel">
      <div className="panel-header">
        <span className="panel-title">{title}</span>
        {count > 0 && (
          <>
            <span className="sel-count">{count} cell{count !== 1 ? 's' : ''} selected</span>
            <div style={{ flex: 1 }} />
            <button className="btn small" onClick={clearSelection}>Clear Selection</button>
          </>
        )}
      </div>
      <div className="panel-body">{content}</div>
    </div>
  );
}
