import React, { useRef } from 'react';
import { useStore } from '../store';

export default function Toolbar() {
  const exportJson = useStore(s => s.exportJson);
  const importJson = useStore(s => s.importJson);
  const mergeTFData = useStore(s => s.mergeTFData);
  const openClassModal = useStore(s => s.openClassModal);
  const openMonsterModal = useStore(s => s.openMonsterModal);
  const selection = useStore(s => s.selection);
  const clearSelection = useStore(s => s.clearSelection);
  const fileRef = useRef();
  const mergeFileRef = useRef();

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

  const handleMerge = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try { mergeTFData(JSON.parse(ev.target.result)); }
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

      <button className="btn small" onClick={openClassModal}>Classes &amp; Races</button>
      <button className="btn small" onClick={openMonsterModal}>Monsters</button>
      <button className="btn small" onClick={() => mergeFileRef.current.click()} title="Import and merge — preserves your existing relationship edits">Merge TF Data</button>
      <button className="btn small" onClick={() => fileRef.current.click()}>Import JSON</button>
      <button className="btn small primary" onClick={exportJson}>Export JSON</button>

      <input ref={fileRef} type="file" accept=".json" style={{ display: 'none' }} onChange={handleImport} />
      <input ref={mergeFileRef} type="file" accept=".json" style={{ display: 'none' }} onChange={handleMerge} />
    </div>
  );
}
