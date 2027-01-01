import React, { useState } from 'react';
import { Users, CalendarDays } from 'lucide-react';
import { UniverseSimulation } from './components/UniverseSimulation';
import { TouchControls } from './components/TouchControls';
import { ComputerBrowser } from './components/ComputerBrowser';
import { ShopPanel } from './components/ShopPanel';
import { WorkforceRegistry } from './components/WorkforceRegistry';
import { WarmablonCalendars } from './components/WarmablonCalendars';

export default function App() {
  const [registryOpen, setRegistryOpen] = useState(false);
  const [calendarsOpen, setCalendarsOpen] = useState(false);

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

      <div className="fixed right-4 top-[calc(env(safe-area-inset-top)+1rem)] z-50 flex items-center gap-2 sm:right-6 sm:top-6">
        <button
          type="button"
          onClick={() => setCalendarsOpen(true)}
          className="flex items-center gap-2 rounded-xl border border-cyan-300/25 bg-slate-950/85 px-3 py-2.5 text-xs font-semibold text-cyan-100 shadow-lg backdrop-blur-md hover:bg-cyan-950"
          aria-label="Open Warmablon calendars"
        >
          <CalendarDays size={16} />
          <span>Five Calendars</span>
        </button>
        <button
          type="button"
          onClick={() => setRegistryOpen(true)}
          className="flex items-center gap-2 rounded-xl border border-cyan-300/25 bg-slate-950/85 px-3 py-2.5 text-xs font-semibold text-cyan-100 shadow-lg backdrop-blur-md hover:bg-cyan-950"
          aria-label="Open Workforce Registry"
        >
          <Users size={16} />
          <span>Workforce Registry</span>
        </button>
      </div>

      <TouchControls />
      <ComputerBrowser />
      <ShopPanel />
      {calendarsOpen && <WarmablonCalendars onClose={() => setCalendarsOpen(false)} />}
      {registryOpen && <WorkforceRegistry onClose={() => setRegistryOpen(false)} />}
    </div>
  );
}
