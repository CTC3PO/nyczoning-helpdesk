"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import * as turf from "@turf/turf";
import { useZoning } from "@/context/ZoningContext";
import { computeMassingProfile, computeFloorFootprints } from "@/utils/massingLogic";
import { HelpCircle } from "lucide-react";

interface MapProps {
  onOpenWizard?: () => void;
}

export default function Map({ onOpenWizard }: MapProps) {
  const { 
    selectedBBLs, setSelectedBBLs, 
    lotData,
    lotGeometry, setLotGeometry,
    floorsList, setFloorsList,
    floorGeometries,
    mapMode, setMapMode,
    showBuilding, setShowBuilding,
    showExisting, setShowExisting,
    showEnvelope, setShowEnvelope,
    showContext, setShowContext,
    isWideStreet, setIsWideStreet
  } = useZoning();
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  
  const createStripeImage = (m: maplibregl.Map) => {
    const size = 32;
    const canvas = document.createElement('canvas');
    canvas.width = size; canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const colors = ['#a855f7', '#ef4444', '#facc15'];
    const stripeWidth = size / colors.length;
    for (let i = 0; i < colors.length; i++) {
      ctx.fillStyle = colors[i];
      ctx.fillRect(i * stripeWidth, 0, stripeWidth, size);
    }
    const data = ctx.getImageData(0, 0, size, size);
    if (!m.hasImage('zoning-stripe')) m.addImage('zoning-stripe', data);
  };

  const [lng, setLng] = useState(-73.985); 
  const [lat, setLat] = useState(40.7484);
  const [zoom, setZoom] = useState(14);

  useEffect(() => {
    if (map.current || !mapContainer.current) return;

    console.log("Initializing MapLibre...");
    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: "https://tiles.openfreemap.org/styles/positron",
      center: [lng, lat],
      zoom: zoom,
    });

    map.current.on("load", () => {
      console.log("MapLibre loaded successfully");
      map.current?.resize();
      if (map.current) {
        createStripeImage(map.current);
      }

      // Suppress MapLibre tile loading errors from crashing the Next.js overlay
      map.current?.on("error", (e) => {
        // Aggressively ignore AJAX and tile-related fetch errors
        if (e && e.error && (
          (typeof e.error.message === 'string' && e.error.message.includes('AJAX')) ||
          (e.error.status === 0) ||
          (e.message && e.message.includes('tile'))
        )) {
          return; 
        }
        // Log other errors but don't re-throw
        console.warn("MapLibre non-critical error:", e.error || e);
      });

      // Add 3D Buildings context layer (Neighborhood footprints)
      map.current?.addSource('context-buildings', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] }
      });
      
      map.current?.addLayer({
        id: 'context-buildings-layer',
        type: 'fill-extrusion',
        source: 'context-buildings',
        paint: {
          'fill-extrusion-color': '#e2e8f0',
          'fill-extrusion-height': ['*', ['get', 'height'], 0.3048], // ft to m
          'fill-extrusion-base': 0,
          'fill-extrusion-opacity': 0.55
        },
        layout: {
          visibility: 'none'
        }
      });

      // Add Existing Building on Selected Lot (Isolated so it doesn't collide with new massing)
      map.current?.addSource('existing-building-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] }
      });

      map.current?.addLayer({
        id: 'existing-building-layer',
        type: 'fill-extrusion',
        source: 'existing-building-source',
        paint: {
          'fill-extrusion-color': '#94a3b8', // Slate tone
          'fill-extrusion-height': ['*', ['get', 'height'], 0.3048], // ft to m
          'fill-extrusion-base': 0,
          'fill-extrusion-opacity': 0.7
        },
        layout: {
          visibility: 'none'
        }
      });

      // Add Global Tax Lots (Vector)
      map.current?.addSource('tax-lots', {
        type: 'vector',
        tiles: ['https://tiles.arcgis.com/tiles/yG5s3afENB5iO9Jp/arcgis/rest/services/NYC_Zoning_and_Land_Use/VectorTileServer/tile/{z}/{y}/{x}.pbf']
      });

      map.current?.addLayer({
        id: 'tax-lots-hover',
        type: 'fill',
        source: 'tax-lots',
        'source-layer': 'TaxLot',
        paint: {
          'fill-color': '#2563eb',
          'fill-opacity': [
            'case',
            ['boolean', ['feature-state', 'hover'], false],
            0.1,
            0
          ]
        }
      });

      // Selected Lot Highlight
      map.current?.addSource('selected-lot', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] }
      });

      map.current?.addLayer({
        id: 'lot-highlight',
        type: 'fill',
        source: 'selected-lot',
        paint: {
          'fill-color': ['get', 'district_color'],
          'fill-opacity': [
            'case',
            ['boolean', ['get', 'is_split'], false],
            0, // Hide solid fill if split
            0.4
          ],
          'fill-outline-color': '#1e293b'
        }
      });

      // Special layer for split lots with stripes
      map.current?.addLayer({
        id: 'lot-highlight-split',
        type: 'fill',
        source: 'selected-lot',
        filter: ['==', ['get', 'is_split'], true],
        paint: {
          'fill-pattern': 'zoning-stripe',
          'fill-opacity': 0.6
        }
      });

      // PROPOSED 3D EXTRUSION LAYER
      map.current?.addSource('proposed-building-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] }
      });

      map.current?.addLayer({
        id: 'proposed-building',
        type: 'fill-extrusion',
        source: 'proposed-building-source',
        paint: {
          'fill-extrusion-color': ['get', 'color'],
          'fill-extrusion-height': ['get', 'height'],
          'fill-extrusion-base': ['get', 'base_height'],
          'fill-extrusion-opacity': 0.95
        }
      });

      // ENVELOPE LAYER (THEORETICAL MAX)
      map.current?.addSource('building-envelope-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] }
      });

      map.current?.addLayer({
        id: 'building-envelope',
        type: 'fill-extrusion',
        source: 'building-envelope-source',
        paint: {
          'fill-extrusion-color': '#06b6d4',
          'fill-extrusion-height': ['get', 'height'],
          'fill-extrusion-opacity': 0.15
        }
      });
    });

    let hoveredId: string | number | null = null;

    map.current.on('mousemove', 'tax-lots-hover', (e) => {
      if (e.features && e.features.length > 0) {
        map.current!.getCanvas().style.cursor = 'pointer';
        
        if (hoveredId !== null) {
          map.current!.setFeatureState(
            { source: 'tax-lots', sourceLayer: 'TaxLot', id: hoveredId },
            { hover: false }
          );
        }
        
        hoveredId = e.features[0].id || null;
        
        if (hoveredId !== null) {
          map.current!.setFeatureState(
            { source: 'tax-lots', sourceLayer: 'TaxLot', id: hoveredId },
            { hover: true }
          );
        }
      }
    });

    map.current.on('mouseleave', 'tax-lots-hover', () => {
      map.current!.getCanvas().style.cursor = '';
      if (hoveredId !== null) {
        map.current!.setFeatureState(
          { source: 'tax-lots', sourceLayer: 'TaxLot', id: hoveredId },
          { hover: false }
        );
      }
      hoveredId = null;
    });

    map.current.on("click", async (e) => {
      const { lng, lat } = e.lngLat;
      try {
        const query = `SELECT bbl FROM mappluto WHERE ST_Intersects(the_geom, ST_SetSRID(ST_Point(${lng}, ${lat}), 4326)) LIMIT 1`;
        const response = await fetch(`https://planninglabs.carto.com/api/v2/sql?q=${encodeURIComponent(query)}`);
        const data = await response.json();
        if (data.rows && data.rows.length > 0) {
          const bbl = String(data.rows[0].bbl);
          const isMulti = e.originalEvent.shiftKey || e.originalEvent.metaKey;
          
          if (isMulti) {
            if (selectedBBLs.includes(bbl)) {
              setSelectedBBLs(selectedBBLs.filter(id => id !== bbl));
            } else {
              setSelectedBBLs([...selectedBBLs, bbl]);
            }
          } else {
            setSelectedBBLs([bbl]);
          }
        }
      } catch (error) {
        console.error("Error finding BBL:", error);
      }
    });

    map.current.on("error", (e) => {
      if (e.error?.message?.includes("Unable to parse the tile") || e.error?.message?.includes("Unimplemented type: 3")) {
        return;
      }
      console.error("MapLibre error:", e.error);
    });

    const resizeObserver = new ResizeObserver(() => {
      map.current?.resize();
    });
    
    if (mapContainer.current) {
      resizeObserver.observe(mapContainer.current);
    }

    return () => {
      resizeObserver.disconnect();
      map.current?.remove();
    };
  }, []);

  // Compute massing profile (memoized — only changes when lot/district changes)
  const massingProfile = useMemo(() => {
    if (!lotData || !lotGeometry) return null;
    const lotFrontFt = parseFloat(lotData.metadata?.lotFront) || Math.sqrt(parseFloat(lotData.metadata?.lotArea) || 2500);
    const lotDepthFt = parseFloat(lotData.metadata?.lotDepth) || lotFrontFt;
    const district = lotData.zoningDistricts?.[0] || 'R6';
    return computeMassingProfile({
      zoningDistrict: district,
      lotFrontFt,
      lotDepthFt,
      isWideStreet: isWideStreet ?? false,
    });
  }, [lotData, lotGeometry, isWideStreet]);

  // Generate Stacked 3D Building Extrusion
  useEffect(() => {
    if (!map.current || !lotGeometry) return;

    // Compute setback-aware footprints per floor
    const effectiveFootprints = massingProfile
      ? computeFloorFootprints({
          floors: floorsList,
          lotGeometry,
          floorGeometries,
          profile: massingProfile,
        })
      : {};

    let currentBaseHeight = 0;
    const features: any[] = [];

    floorsList.forEach((floor) => {
      const footprint = effectiveFootprints[floor.id] !== undefined
        ? effectiveFootprints[floor.id]
        : (floorGeometries[floor.id] || lotGeometry);

      // Omit floor if null or under 800 sq ft (~74.32 sqm)
      if (!footprint) return;

      try {
        const areaSqm = turf.area(turf.feature(footprint));
        if (areaSqm < 74.32) return; // Omit sub-800 SF floors
      } catch {
        // Continue if area check fails
      }

      const floorHeightM = 3.048; // 10ft per floor in meters
      const baseHeight = currentBaseHeight;
      const height = baseHeight + floorHeightM;
      currentBaseHeight = height; // Increment only for rendered floors

      const colorMap: Record<string, string> = {
        residential: '#facc15',
        commercial: '#ef4444',
        community_facility: '#3b82f6'
      };
      const color = colorMap[floor.use] || colorMap.residential;

      features.push({
        type: "Feature",
        geometry: footprint,
        properties: {
          base_height: baseHeight,
          height: height,
          color: color
        }
      });
    });

    const source = map.current.getSource("proposed-building-source") as maplibregl.GeoJSONSource;
    if (source) {
      source.setData({
        type: "FeatureCollection",
        features: features as any
      });
    }

    // Generate Envelope
    const maxFAR = parseFloat(lotData?.metadata?.maxResidFAR || lotData?.metadata?.maxCommFAR || "0");
    if (maxFAR > 0) {
      // Approximate max height assuming ~60% lot coverage
      const envelopeHeight = (maxFAR / 0.6) * 3.5; 
      const envelopeFeature = {
        type: "Feature",
        geometry: lotGeometry,
        properties: { height: envelopeHeight }
      };
      
      const envSource = map.current.getSource("building-envelope-source") as maplibregl.GeoJSONSource;
      if (envSource) {
        envSource.setData({
          type: "FeatureCollection",
          features: [envelopeFeature as any]
        });
      }
    }
  }, [floorsList, lotGeometry, lotData, floorGeometries]);

  // Handle 2D/3D Mode and Layer Visibility
  useEffect(() => {
    if (!map.current) return;
    if (mapMode === '3D') {
      map.current.easeTo({ pitch: 55, bearing: -15, duration: 1000 });
      if (map.current.getLayer('proposed-building')) {
        map.current.setLayoutProperty('proposed-building', 'visibility', showBuilding ? 'visible' : 'none');
      }
      if (map.current.getLayer('existing-building-layer')) {
        map.current.setLayoutProperty('existing-building-layer', 'visibility', showExisting ? 'visible' : 'none');
      }
      if (map.current.getLayer('building-envelope')) {
        map.current.setLayoutProperty('building-envelope', 'visibility', showEnvelope ? 'visible' : 'none');
      }
      if (map.current.getLayer('context-buildings-layer')) {
        map.current.setLayoutProperty('context-buildings-layer', 'visibility', showContext ? 'visible' : 'none');
      }
    } else {
      map.current.easeTo({ pitch: 0, bearing: 0, duration: 1000 });
      if (map.current.getLayer('proposed-building')) {
        map.current.setLayoutProperty('proposed-building', 'visibility', 'none');
      }
      if (map.current.getLayer('existing-building-layer')) {
        map.current.setLayoutProperty('existing-building-layer', 'visibility', 'none');
      }
      if (map.current.getLayer('building-envelope')) {
        map.current.setLayoutProperty('building-envelope', 'visibility', 'none');
      }
      if (map.current.getLayer('context-buildings-layer')) {
        map.current.setLayoutProperty('context-buildings-layer', 'visibility', 'none');
      }
    }
  }, [mapMode, showBuilding, showExisting, showEnvelope, showContext]);

  // Fetch Context Buildings and isolate Existing Building on selected lot
  useEffect(() => {
    if (!map.current || !lotGeometry || mapMode !== '3D') {
      if (map.current) {
        const cSource = map.current.getSource("context-buildings") as maplibregl.GeoJSONSource;
        if (cSource) cSource.setData({ type: "FeatureCollection", features: [] });
        const eSource = map.current.getSource("existing-building-source") as maplibregl.GeoJSONSource;
        if (eSource) eSource.setData({ type: "FeatureCollection", features: [] });
      }
      return;
    }

    const fetchContext = async () => {
      try {
        const centroid = turf.centroid(lotGeometry);
        const [lng, lat] = centroid.geometry.coordinates;
        const lotPoly = turf.feature(lotGeometry);
        
        // Fetch building footprints within ~250m radius from NYC Open Data
        const url = `https://data.cityofnewyork.us/resource/5zhs-2jue.json?$where=within_circle(the_geom, ${lat}, ${lng}, 250)&$limit=100`;
        
        const response = await fetch(url);
        const data = await response.json();
        
        if (Array.isArray(data) && data.length > 0) {
          const contextFeatures: any[] = [];
          const existingFeatures: any[] = [];

          data.filter((f: any) => f.the_geom).forEach((f: any) => {
            const bbl = String(f.base_bbl || f.mappluto_bbl || "");
            const height = parseFloat(f.height_roof) || 30;
            const feat = {
              type: 'Feature',
              geometry: f.the_geom,
              properties: { height }
            };

            let isCurrentLot = false;
            if (bbl && selectedBBLs.includes(bbl)) {
              isCurrentLot = true;
            } else {
              try {
                const center = turf.centroid(feat as any);
                if (turf.booleanPointInPolygon(center, lotPoly as any) || turf.booleanIntersects(feat as any, lotPoly as any)) {
                  isCurrentLot = true;
                }
              } catch {
                isCurrentLot = false;
              }
            }

            if (isCurrentLot) {
              existingFeatures.push(feat);
            } else {
              contextFeatures.push(feat);
            }
          });
          
          const contextSource = map.current?.getSource("context-buildings") as maplibregl.GeoJSONSource;
          if (contextSource && map.current) {
            contextSource.setData({
              type: 'FeatureCollection',
              features: contextFeatures
            });
            map.current.setLayoutProperty(
              'context-buildings-layer',
              'visibility',
              mapMode === '3D' && showContext ? 'visible' : 'none'
            );
          }

          const existingSource = map.current?.getSource("existing-building-source") as maplibregl.GeoJSONSource;
          if (existingSource && map.current) {
            existingSource.setData({
              type: 'FeatureCollection',
              features: existingFeatures
            });
            map.current.setLayoutProperty(
              'existing-building-layer',
              'visibility',
              mapMode === '3D' && showExisting ? 'visible' : 'none'
            );
          }
        }
      } catch (err) {
        console.warn("Context fetch failed:", err);
      }
    };

    fetchContext();
  }, [lotGeometry, mapMode, selectedBBLs, showContext, showExisting]);

  // Fetch Street Width Info from DCM
  useEffect(() => {
    if (!lotGeometry) return;

    const fetchStreetWidth = async () => {
      try {
        const centroid = turf.centroid(lotGeometry);
        const [lng, lat] = centroid.geometry.coordinates;
        
        // Query DCM for nearest street features
        const buffer = 0.0005; // Tight buffer (~50m)
        const bbox = `${lng - buffer},${lat - buffer},${lng + buffer},${lat + buffer}`;
        const url = `https://services5.arcgis.com/GfwWNkhOj9bNBqoJ/arcgis/rest/services/DCM_Digital_City_Map/FeatureServer/0/query?geometry=${bbox}&geometryType=esriGeometryEnvelope&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=Record_ST,Feat_Type&returnGeometry=false&f=json`;
        
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.features && data.features.length > 0) {
          // Check if any nearby street is likely "Wide" (75ft+)
          // Avenues, Broadways, Boulevards, and many "St" in Midtown are wide.
          const wideKeywords = ['AVE', 'AVENUE', 'BROADWAY', 'BLVD', 'BOULEVARD', 'EXPWY', 'EXPRESSWAY', 'PKWY', 'PARKWAY', 'CANAL', 'CHAMBERS', '14 ST', '23 ST', '34 ST', '42 ST', '57 ST', '125 ST'];
          const isWide = data.features.some((f: any) => {
            const name = (f.attributes?.Record_ST || "").toUpperCase();
            return wideKeywords.some(kw => name.includes(kw));
          });
          
          setIsWideStreet(isWide);
          console.log(`Detected street: ${data.features[0].attributes?.Record_ST}, Wide: ${isWide}`);
        }
      } catch (err) {
        console.warn("Street width fetch failed:", err);
      }
    };

    fetchStreetWidth();
  }, [lotGeometry]);

  useEffect(() => {
    if (!map.current || selectedBBLs.length === 0) {
      if (map.current) {
        const source = map.current.getSource("selected-lot") as maplibregl.GeoJSONSource;
        if (source) source.setData({ type: "FeatureCollection", features: [] });
      }
      return;
    }

    const updateHighlight = async () => {
      try {
        const query = `
          SELECT ST_AsGeoJSON(the_geom) as geom, zonedist1, zonedist2, zonedist3 
          FROM mappluto 
          WHERE bbl IN (${selectedBBLs.map(id => `'${id}'`).join(',')})
        `;
        const response = await fetch(`https://planninglabs.carto.com/api/v2/sql?q=${encodeURIComponent(query)}`);
        const data = await response.json();

        if (data.rows && data.rows.length > 0) {
          const source = map.current?.getSource("selected-lot") as maplibregl.GeoJSONSource;
          if (source) {
            const features = data.rows.map((r: any) => {
              const geom = JSON.parse(r.geom);
              const district = r.zonedist1?.toUpperCase() || "";
              
              const districtColor = district.startsWith('M') ? '#a855f7' : // Purple
                                   district.startsWith('C') ? '#ef4444' : // Red
                                   district.startsWith('R') ? '#facc15' : // Yellow
                                   '#2563eb'; // Blue default
              
              return {
                type: "Feature",
                geometry: geom,
                properties: { 
                  district_color: districtColor,
                  is_split: !!r.zonedist2
                }
              };
            });

            source.setData({
              type: "FeatureCollection",
              features
            });
            
            const geoms = data.rows.map((r: any) => JSON.parse(r.geom));
            setLotGeometry(geoms.length > 1 ? turf.union(turf.featureCollection(geoms.map((g: any) => turf.feature(g))))?.geometry : geoms[0]);

            // Fit map to bounds of all lots
            const collection = turf.featureCollection(geoms.map((g: any) => turf.feature(g)));
            const bbox = turf.bbox(collection);
            map.current?.fitBounds([bbox[0], bbox[1], bbox[2], bbox[3]], { padding: 50, duration: 1000 });
          }
        }
      } catch (error) {
        console.error("Error updating highlight:", error);
      }
    };
    updateHighlight();
  }, [selectedBBLs, lotData]);

  return (
    <div className="h-full w-full relative bg-slate-100 overflow-hidden">
      <div ref={mapContainer} className="absolute inset-0" style={{ height: '100%', width: '100%' }} />
      
      {/* MAP CONTROLS HUD */}
      <div className="absolute bottom-6 right-6 flex flex-col items-end gap-2 z-30 no-print">
        {onOpenWizard && (
          <button
            onClick={onOpenWizard}
            title="Open Getting Started Guide"
            className="bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-2xl shadow-xl shadow-slate-900/10 border border-slate-200/90 text-[10px] font-black text-slate-700 hover:text-blue-600 hover:bg-white transition-all active:scale-95 flex items-center gap-2"
          >
            <HelpCircle size={14} className="text-blue-600" />
            <span>TOUR / GUIDE</span>
          </button>
        )}

        <div className="bg-white/95 backdrop-blur-md p-1.5 rounded-2xl shadow-xl shadow-slate-900/10 border border-slate-200/90 flex flex-col gap-1 min-w-[130px]">
          <button 
            onClick={() => setMapMode(mapMode === '2D' ? '3D' : '2D')}
            className={`px-3.5 py-2 rounded-xl text-[10px] font-black tracking-wider transition-all duration-200 flex items-center justify-between gap-2 ${
              mapMode === '3D'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${mapMode === '3D' ? 'bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]' : 'bg-slate-300'}`} />
              <span>{mapMode === '3D' ? '3D VIEW' : '2D MAP'}</span>
            </div>
          </button>

          {mapMode === '3D' && (
            <>
              <div className="h-[1px] bg-slate-100 my-0.5" />
              
              <button
                onClick={() => setShowBuilding(v => !v)}
                title="Toggle proposed new building simulation on/off"
                className={`px-2.5 py-1.5 rounded-xl text-[10px] tracking-wider transition-all duration-200 flex items-center justify-between gap-2 ${
                  showBuilding
                    ? 'bg-amber-50 text-amber-900 border border-amber-200/80 font-black'
                    : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600 font-medium'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${showBuilding ? 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]' : 'bg-slate-300'}`} />
                  <span>PROPOSED</span>
                </div>
                <span className={`text-[9px] uppercase px-1.5 py-0.5 rounded font-mono font-bold ${showBuilding ? 'bg-amber-200/60 text-amber-800' : 'bg-slate-100 text-slate-400'}`}>
                  {showBuilding ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                onClick={() => setShowExisting(v => !v)}
                title="Toggle existing real-world building on this lot on/off"
                className={`px-2.5 py-1.5 rounded-xl text-[10px] tracking-wider transition-all duration-200 flex items-center justify-between gap-2 ${
                  showExisting
                    ? 'bg-slate-200 text-slate-900 border border-slate-300 font-black'
                    : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600 font-medium'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${showExisting ? 'bg-slate-700 shadow-[0_0_8px_rgba(51,65,85,0.6)]' : 'bg-slate-300'}`} />
                  <span>EXISTING</span>
                </div>
                <span className={`text-[9px] uppercase px-1.5 py-0.5 rounded font-mono font-bold ${showExisting ? 'bg-slate-300 text-slate-800' : 'bg-slate-100 text-slate-400'}`}>
                  {showExisting ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                onClick={() => setShowEnvelope(v => !v)}
                title="Toggle zoning envelope on/off"
                className={`px-2.5 py-1.5 rounded-xl text-[10px] tracking-wider transition-all duration-200 flex items-center justify-between gap-2 ${
                  showEnvelope
                    ? 'bg-cyan-50 text-cyan-800 border border-cyan-200/80 font-black'
                    : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600 font-medium'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${showEnvelope ? 'bg-cyan-500 shadow-[0_0_8px_rgba(6,182,212,0.6)]' : 'bg-slate-300'}`} />
                  <span>ENVELOPE</span>
                </div>
                <span className={`text-[9px] uppercase px-1.5 py-0.5 rounded font-mono font-bold ${showEnvelope ? 'bg-cyan-200/60 text-cyan-800' : 'bg-slate-100 text-slate-400'}`}>
                  {showEnvelope ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                onClick={() => setShowContext(v => !v)}
                title="Toggle neighborhood context buildings on/off"
                className={`px-2.5 py-1.5 rounded-xl text-[10px] tracking-wider transition-all duration-200 flex items-center justify-between gap-2 ${
                  showContext
                    ? 'bg-slate-100 text-slate-800 border border-slate-200/90 font-black'
                    : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600 font-medium'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${showContext ? 'bg-slate-500 shadow-[0_0_8px_rgba(100,116,139,0.6)]' : 'bg-slate-300'}`} />
                  <span>CONTEXT</span>
                </div>
                <span className={`text-[9px] uppercase px-1.5 py-0.5 rounded font-mono font-bold ${showContext ? 'bg-slate-200 text-slate-700' : 'bg-slate-100 text-slate-400'}`}>
                  {showContext ? 'ON' : 'OFF'}
                </span>
              </button>
            </>
          )}
        </div>
      </div>

      <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-md px-3.5 py-1.5 rounded-full shadow-md text-[10px] font-bold text-slate-600 z-10 border border-slate-200 pointer-events-none no-print">
        📍 Click any lot to inspect
      </div>
    </div>
  );
}
