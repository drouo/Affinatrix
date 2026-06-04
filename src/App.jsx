import React, { useEffect } from 'react';
import { useStore } from './store';
import Toolbar from './components/Toolbar';
import Sidebar from './components/Sidebar';
import Matrix from './components/Matrix';
import BottomPanel from './components/BottomPanel';
import FactionModal from './components/FactionModal';
import ClassModal from './components/ClassModal';
import MonsterModal from './components/MonsterModal';

export default function App() {
  const modalFactionId = useStore(s => s.modalFactionId);
  const showClassModal = useStore(s => s.showClassModal);
  const showMonsterModal = useStore(s => s.showMonsterModal);
  const clearSelection = useStore(s => s.clearSelection);
  const selectAll = useStore(s => s.selectAll);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') clearSelection();
      if ((e.ctrlKey || e.metaKey) && e.key === 'a') {
        e.preventDefault();
        selectAll();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [clearSelection, selectAll]);

  return (
    <div className="app-root">
      <Toolbar />
      <div className="app-body">
        <Sidebar />
        <div className="matrix-area">
          <Matrix />
          <BottomPanel />
        </div>
      </div>
      {modalFactionId && <FactionModal />}
      {showClassModal && <ClassModal />}
      {showMonsterModal && <MonsterModal />}
    </div>
  );
}
