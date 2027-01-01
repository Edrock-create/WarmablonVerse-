import React, { useState } from 'react';
import { Users } from 'lucide-react';
import { UniverseSimulation } from './components/UniverseSimulation';
import { TouchControls } from './components/TouchControls';
import { ComputerBrowser } from './components/ComputerBrowser';
import { ShopPanel } from './components/ShopPanel';
import { WorkforceRegistry } from './components/WorkforceRegistry';

export default function App() {
  const [registryOpen, setRegistryOpen] = useState(false);

  return (
    <div className="fixed inset-0 w-screen h-screen bg-[#090d16] overflow-hidden select-none touch-none text-slate-100">
      <UniverseSimulation />

      <header
        aria-label="WarmablonVerse identity"
        className="pointer-events-none fixed left-4 top-[calc(env(safe-area-inset-top)+1rem)] z-40 rounded-xl border border-white/10 bg-slate-950/55 px-3 py-2 shadow-lg backdrop-blur-md sm:left-6 sm:top-6"
      >
        <div className="text-[10px] font-semibold uppercase tracking-[0.28em] text-slate-300 sm:text-xs">
          WarmablonVerse
        </div>
        <div className="mt-1 text-[11px] font-bold uppercase tracking-[0.12em] text-white sm:text-sm">
          Transform. Advance. Transcend.
        </div>
      </header>

      <button
        type="button"
        onClick={() => setRegistryOpen(true)}
        className="fixed right-4 top-[calc(env(safe-area-inset-top)+1rem)] z-50 flex items-center gap-2 rounded-xl border border-cyan-300/25 bg-slate-950/85 px-3 py-2.5 text-xs font-semibold text-cyan-100 shadow-lg backdrop-blur-md hover:bg-cyan-950 sm:right-6 sm:top-6"
        aria-label="Open Workforce Registry"
      >
        <Users size={16} />
        <span>Workforce Registry</span>
      </button>

      <TouchControls />
      <ComputerBrowser />
      <ShopPanel />
      {registryOpen && <WorkforceRegistry onClose={() => setRegistryOpen(false)} />}
    </div>
  );
}
