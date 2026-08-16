"use client";

import { useZoning } from "@/context/ZoningContext";
import { Map as MapIcon, Plus, Bot, Grid, Building2 } from "lucide-react";

export default function Header() {
  const { activeTab, setActiveTab } = useZoning();

  const tabs = [
    { id: 'explorer', label: 'Explorer', icon: MapIcon },
    { id: 'builder', label: 'Builder', icon: Plus },
    { id: 'chat', label: 'AI Chat', icon: Bot },
    { id: 'matrix', label: 'Matrix', icon: Grid }
  ];

  return (
    <header className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] flex items-center bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl shadow-xl shadow-slate-900/5 px-2 py-1.5 gap-1 min-w-[320px] md:min-w-[420px] no-print">
      <div className="flex-1 flex items-center gap-2.5 px-3 mr-2 border-r border-slate-100">
        <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl flex items-center justify-center text-white shadow-md shadow-blue-500/20">
          <Building2 size={16} />
        </div>
        <div className="flex flex-col">
          <span className="text-[10px] font-black text-slate-900 leading-none tracking-tight">ZR-EXPLORE</span>
          <span className="text-[9px] text-blue-600 font-bold tracking-wider uppercase mt-0.5">NYC Zoning AI</span>
        </div>
      </div>

      <nav className="flex gap-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 py-2 px-3.5 rounded-xl text-xs font-bold transition-all duration-200 ${
              activeTab === tab.id 
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25 scale-[1.02]' 
                : 'text-slate-500 hover:bg-slate-100/70 hover:text-slate-800'
            }`}
          >
            <tab.icon size={14} />
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </nav>
    </header>
  );
}
