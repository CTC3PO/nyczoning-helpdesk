"use client";

import { useZoning } from "@/context/ZoningContext";
import { Map as MapIcon, Plus, Bot, Grid, Building2, Sparkles } from "lucide-react";

interface HeaderProps {
  onOpenWizard?: () => void;
}

export default function Header({ onOpenWizard }: HeaderProps) {
  const { activeTab, setActiveTab } = useZoning();

  const tabs = [
    { id: 'explorer', label: 'Explorer', icon: MapIcon },
    { id: 'builder', label: 'Builder', icon: Plus },
    { id: 'chat', label: 'AI Chat', icon: Bot },
    { id: 'matrix', label: 'Matrix', icon: Grid }
  ];

  return (
    <header className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] flex items-center bg-white/92 backdrop-blur-md border border-slate-200/90 rounded-2xl shadow-xl shadow-slate-900/5 px-2 py-1.5 gap-1 min-w-[320px] md:min-w-[480px] no-print transition-all">
      <div className="flex items-center gap-2.5 px-3 mr-1 border-r border-slate-100">
        <div className="w-8 h-8 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-700 rounded-xl flex items-center justify-center text-white shadow-md shadow-blue-500/25">
          <Building2 size={16} />
        </div>
        <div className="flex flex-col">
          <span className="text-[11px] font-black text-slate-900 leading-none tracking-tight">ZR-EXPLORE</span>
          <span className="text-[9px] text-blue-600 font-extrabold tracking-wider uppercase mt-0.5">NYC Zoning AI</span>
        </div>
      </div>

      <nav className="flex gap-1 flex-1 justify-center">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`relative flex items-center gap-2 py-2 px-3.5 rounded-xl text-xs font-bold transition-all duration-200 ${
                isActive 
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25 scale-[1.02]' 
                  : 'text-slate-500 hover:bg-slate-100/80 hover:text-slate-800'
              }`}
            >
              <tab.icon size={14} className={isActive ? "text-white" : "text-slate-400"} />
              <span className="hidden sm:inline">{tab.label}</span>
              {isActive && (
                <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-4 h-0.5 bg-blue-400 rounded-full blur-[0.5px]" />
              )}
            </button>
          );
        })}
      </nav>

      {onOpenWizard && (
        <button
          onClick={onOpenWizard}
          title="Open Getting Started Tour"
          className="flex items-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold text-slate-500 hover:text-blue-600 hover:bg-blue-50/80 transition-all ml-1 border-l border-slate-100"
        >
          <Sparkles size={13} className="text-amber-500" />
          <span className="hidden md:inline text-[11px]">Tour</span>
        </button>
      )}
    </header>
  );
}


