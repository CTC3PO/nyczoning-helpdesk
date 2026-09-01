"use client";

import React, { createContext, useContext, useState } from "react";

export interface Floor {
  id: number;
  area: number;
  use: 'residential' | 'commercial' | 'community_facility';
}

interface ZoningContextType {
  selectedBBLs: string[];
  setSelectedBBLs: (bbls: string[]) => void;
  lotData: any | null;
  setLotData: (data: any | null) => void;
  lotGeometry: any | null;
  setLotGeometry: (data: any | null) => void;
  activeTab: "explorer" | "builder" | "chat" | "matrix";
  setActiveTab: (tab: "explorer" | "builder" | "chat" | "matrix") => void;
  floorsList: Floor[];
  setFloorsList: (floors: Floor[]) => void;
  floorGeometries: Record<number, any>;
  setFloorGeometries: (geoms: Record<number, any>) => void;
  mapMode: "2D" | "3D";
  setMapMode: (mode: "2D" | "3D") => void;
  showBuilding: boolean;
  setShowBuilding: React.Dispatch<React.SetStateAction<boolean>>;
  showExisting: boolean;
  setShowExisting: React.Dispatch<React.SetStateAction<boolean>>;
  showEnvelope: boolean;
  setShowEnvelope: React.Dispatch<React.SetStateAction<boolean>>;
  showContext: boolean;
  setShowContext: React.Dispatch<React.SetStateAction<boolean>>;
  isWideStreet: boolean;
  setIsWideStreet: (v: boolean) => void;
}

const ZoningContext = createContext<ZoningContextType | undefined>(undefined);

export function ZoningProvider({ children }: { children: React.ReactNode }) {
  const [selectedBBLs, setSelectedBBLs] = useState<string[]>([]);
  const [lotData, setLotData] = useState<any | null>(null);
  const [lotGeometry, setLotGeometry] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<"explorer" | "builder" | "chat" | "matrix">("explorer");
  const [mapMode, setMapMode] = useState<"2D" | "3D">("2D");
  const [showBuilding, setShowBuilding] = useState<boolean>(true);
  const [showExisting, setShowExisting] = useState<boolean>(false);
  const [showEnvelope, setShowEnvelope] = useState<boolean>(true);
  const [showContext, setShowContext] = useState<boolean>(true);
  const [isWideStreet, setIsWideStreet] = useState<boolean>(false);
  const [floorsList, setFloorsList] = useState<Floor[]>([
    { id: 1, area: 2000, use: 'residential' },
    { id: 2, area: 2000, use: 'residential' }
  ]);
  const [floorGeometries, setFloorGeometries] = useState<Record<number, any>>({});

  return (
    <ZoningContext.Provider value={{ 
      selectedBBLs, 
      setSelectedBBLs, 
      lotData, 
      setLotData,
      lotGeometry,
      setLotGeometry,
      activeTab, 
      setActiveTab,
      floorsList,
      setFloorsList,
      floorGeometries,
      setFloorGeometries,
      mapMode, 
      setMapMode,
      showBuilding,
      setShowBuilding,
      showExisting,
      setShowExisting,
      showEnvelope,
      setShowEnvelope,
      showContext,
      setShowContext,
      isWideStreet,
      setIsWideStreet
    }}>
      {children}
    </ZoningContext.Provider>
  );
}

export function useZoning() {
  const context = useContext(ZoningContext);
  if (context === undefined) {
    throw new Error("useZoning must be used within a ZoningProvider");
  }
  return context;
}
