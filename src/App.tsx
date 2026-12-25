import React from 'react';
import { UniverseSimulation } from './components/UniverseSimulation';
import { TouchControls } from './components/TouchControls';
import { ComputerBrowser } from './components/ComputerBrowser';
import { ShopPanel } from './components/ShopPanel';

export default function App() {
  return (
    <div className="fixed inset-0 w-screen h-screen bg-[#090d16] overflow-hidden select-none touch-none text-slate-100">
      <UniverseSimulation />
      <TouchControls />
      <ComputerBrowser />
      <ShopPanel />
    </div>
  );
}
