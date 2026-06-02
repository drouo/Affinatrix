import React, { useRef } from 'react';
import { useStore } from '../store';

export default function Toolbar() {
  const exportJson = useStore(s => s.exportJson);
  const importJson = useStore(s => s.importJson);
  const openClassModal = useStore(s => s.openClassModal);
  const selection = useStore(s => s.selection);
  const clearSelection = useStore(s => s.clearSelection);
  const fileRef = useRef();

  const handleImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try { importJson(JSON.parse(ev.target.result)); }
      catch { alert('Invalid JSON file.'); }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="toolbar">
      <span className="toolbar-brand">
        AFFINATRIX
        <span>Faction Relationship Editor</span>
      </span>

      {selection.size > 0 && (
        <span className="sel-count">{selection.size} cell{selection.size !== 1 ? 's' : ''} selected</span>
      )}

      <div className="toolbar-sep" />

      <button className="btn small" onClick={openClassModal}>Classes</button>
      <button className="btn small" onClick={() => fileRef.current.click()}>Import JSON</button>
      <button className="btn small primary" onClick={exportJson}>Export JSON</button>

      <input ref={fileRef} type="file" accept=".json" style={{ display: 'none' }} onChange={handleImport} />
    </div>
  );
}
