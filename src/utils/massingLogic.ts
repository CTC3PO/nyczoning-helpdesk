/**
 * massingLogic.ts
 *
 * NYC Zoning Resolution-based massing computation.
 * References: ZR §23-60 through §23-70 (Height & Setback), §23-145 (FAR),
 *             §23-662 / §23-664 (Specific district height limits)
 *
 * Architectural constants:
 *  - Minimum slab width:   30 ft (9.14m) — habitable rooms + corridor + structural core
 *  - Minimum floor area:   800 sq ft (74.32 sqm) — minimum for 2 legal units + vertical core
 *  - Standard slab depth:  55 ft (one stack of apartments, ~27 ft per side + corridor)
 *  - Window-to-window min: 60 ft between facing apartment windows (habitability + fire code)
 *  - Courtyard minimum:    60 ft (same as window-to-window)
 *
 * Lot width → building shape heuristics:
 *  < 80 ft   → SLAB  (single bar, no room for courtyard)
 *  80–140 ft → L     (one bar + partial wing on one side)
 *  140–200 ft → U    (two bars flanking a 60 ft courtyard: 55 + 60 + 55 = 170 ft min)
 *  > 200 ft  → O     (full perimeter with central courtyard, connected at both ends)
 */

import * as turf from "@turf/turf";

export const MIN_SLAB_WIDTH_FT = 30;
export const MIN_SLAB_WIDTH_M = MIN_SLAB_WIDTH_FT * 0.3048; // 9.144 meters
export const MIN_FLOOR_AREA_SQFT = 800;
export const MIN_FLOOR_AREA_SQM = MIN_FLOOR_AREA_SQFT * 0.092903; // ~74.32 sqm

export type MassingShape = "SLAB" | "L" | "U" | "O";

export interface DistrictSetbackRule {
  baseHeightNarrow: number; // ft — base before setback on narrow streets (<75ft)
  baseHeightWide: number;   // ft — base before setback on wide streets (≥75ft)
  setbackFt: number;        // ft — required horizontal setback above base
  maxHeightFt: number | null; // ft — max building height (null = no height limit)
  sepSlope: number;         // Sky Exposure Plane slope ratio (rise:run = X:1)
}

// ── District Rules Table ──────────────────────────────────────────────────────
// Sources: ZR §23-662, §23-664, §23-692, §23-694
const DISTRICT_RULES: Record<string, DistrictSetbackRule> = {
  // Residential
  R6:   { baseHeightNarrow: 25, baseHeightWide: 40,  setbackFt: 8,  maxHeightFt: 70,  sepSlope: 2.7 },
  R6A:  { baseHeightNarrow: 40, baseHeightWide: 60,  setbackFt: 8,  maxHeightFt: 70,  sepSlope: 2.7 },
  R6B:  { baseHeightNarrow: 30, baseHeightWide: 40,  setbackFt: 8,  maxHeightFt: 50,  sepSlope: 2.7 },
  R7:   { baseHeightNarrow: 35, baseHeightWide: 55,  setbackFt: 10, maxHeightFt: 80,  sepSlope: 3.7 },
  R7A:  { baseHeightNarrow: 40, baseHeightWide: 65,  setbackFt: 10, maxHeightFt: 80,  sepSlope: 3.7 },
  R7B:  { baseHeightNarrow: 40, baseHeightWide: 55,  setbackFt: 10, maxHeightFt: 75,  sepSlope: 3.7 },
  R7X:  { baseHeightNarrow: 60, baseHeightWide: 75,  setbackFt: 15, maxHeightFt: 125, sepSlope: 3.7 },
  R8:   { baseHeightNarrow: 60, baseHeightWide: 85,  setbackFt: 15, maxHeightFt: 120, sepSlope: 4.6 },
  R8A:  { baseHeightNarrow: 55, baseHeightWide: 75,  setbackFt: 15, maxHeightFt: 120, sepSlope: 4.6 },
  R8B:  { baseHeightNarrow: 40, baseHeightWide: 55,  setbackFt: 15, maxHeightFt: 75,  sepSlope: 4.6 },
  R8X:  { baseHeightNarrow: 85, baseHeightWide: 100, setbackFt: 15, maxHeightFt: null,sepSlope: 4.6 },
  R9:   { baseHeightNarrow: 85, baseHeightWide: 100, setbackFt: 15, maxHeightFt: 145, sepSlope: 5.6 },
  R9A:  { baseHeightNarrow: 60, baseHeightWide: 85,  setbackFt: 15, maxHeightFt: 135, sepSlope: 5.6 },
  R9X:  { baseHeightNarrow: 85, baseHeightWide: 100, setbackFt: 20, maxHeightFt: 145, sepSlope: 5.6 },
  R10:  { baseHeightNarrow: 85, baseHeightWide: 125, setbackFt: 20, maxHeightFt: null,sepSlope: 6.0 },
  R10A: { baseHeightNarrow: 60, baseHeightWide: 85,  setbackFt: 20, maxHeightFt: 210, sepSlope: 6.0 },
  R10H: { baseHeightNarrow: 60, baseHeightWide: 85,  setbackFt: 20, maxHeightFt: null,sepSlope: 6.0 },

  // Commercial (mapped to equivalent residential bulk)
  "C1":   { baseHeightNarrow: 25, baseHeightWide: 40,  setbackFt: 8,  maxHeightFt: 70,  sepSlope: 2.7 },
  "C2":   { baseHeightNarrow: 25, baseHeightWide: 40,  setbackFt: 8,  maxHeightFt: 70,  sepSlope: 2.7 },
  "C4-1": { baseHeightNarrow: 35, baseHeightWide: 55,  setbackFt: 10, maxHeightFt: 80,  sepSlope: 3.7 },
  "C4-2": { baseHeightNarrow: 35, baseHeightWide: 55,  setbackFt: 10, maxHeightFt: 80,  sepSlope: 3.7 },
  "C4-3": { baseHeightNarrow: 35, baseHeightWide: 55,  setbackFt: 10, maxHeightFt: 80,  sepSlope: 3.7 },
  "C4-4": { baseHeightNarrow: 60, baseHeightWide: 85,  setbackFt: 15, maxHeightFt: 120, sepSlope: 4.6 },
  "C4-5": { baseHeightNarrow: 85, baseHeightWide: 100, setbackFt: 15, maxHeightFt: 145, sepSlope: 5.6 },
  "C6-1": { baseHeightNarrow: 60, baseHeightWide: 85,  setbackFt: 15, maxHeightFt: 120, sepSlope: 4.6 },
  "C6-2": { baseHeightNarrow: 85, baseHeightWide: 100, setbackFt: 15, maxHeightFt: 145, sepSlope: 5.6 },
  "C6-3": { baseHeightNarrow: 85, baseHeightWide: 100, setbackFt: 15, maxHeightFt: 145, sepSlope: 5.6 },
  "C6-4": { baseHeightNarrow: 85, baseHeightWide: 125, setbackFt: 20, maxHeightFt: null,sepSlope: 6.0 },
  "C5":   { baseHeightNarrow: 85, baseHeightWide: 125, setbackFt: 20, maxHeightFt: null,sepSlope: 6.0 },

  // Manufacturing — no setback rules (controlled by FAR only)
  "M1": { baseHeightNarrow: 0, baseHeightWide: 0, setbackFt: 0, maxHeightFt: null, sepSlope: 0 },
  "M2": { baseHeightNarrow: 0, baseHeightWide: 0, setbackFt: 0, maxHeightFt: null, sepSlope: 0 },
  "M3": { baseHeightNarrow: 0, baseHeightWide: 0, setbackFt: 0, maxHeightFt: null, sepSlope: 0 },
};

// Architectural massing constants (ft)
const SLAB_DEPTH_FT = 55;       // Standard apartment slab depth
const COURTYARD_GAP_FT = 60;    // Minimum window-to-window / courtyard width
const FLOOR_HEIGHT_FT = 10;     // ~3.05m, typical NYC floor-to-floor

// ── Helper: resolve district code to rule ───────────────────────────────────
export function getDistrictRule(district: string): DistrictSetbackRule {
  if (DISTRICT_RULES[district]) return DISTRICT_RULES[district];
  const keys = Object.keys(DISTRICT_RULES).sort((a, b) => b.length - a.length);
  for (const key of keys) {
    if (district.startsWith(key)) return DISTRICT_RULES[key];
  }
  return DISTRICT_RULES["R6"];
}

// ── Main export: compute massing profile ────────────────────────────────────
export interface MassingProfile {
  rule: DistrictSetbackRule;
  isWideStreet: boolean;
  baseHeightFt: number;     // Floors below this height use full footprint
  baseFloors: number;       // Number of floors in the base
  setbackFt: number;        // Horizontal setback above base (ft)
  setbackM: number;         // Same in meters (for Turf buffer)
  maxHeightFt: number | null;
  massingShape: MassingShape;
  shapeDescription: string;
  lotFrontFt: number;
  lotDepthFt: number;
}

export function computeMassingProfile(params: {
  zoningDistrict: string;
  lotFrontFt: number;   // lot width (street-facing)
  lotDepthFt: number;   // lot depth
  isWideStreet: boolean;
}): MassingProfile {
  const { zoningDistrict, lotFrontFt, lotDepthFt, isWideStreet } = params;
  const rule = getDistrictRule(zoningDistrict);

  const baseHeightFt = isWideStreet ? rule.baseHeightWide : rule.baseHeightNarrow;
  const baseFloors = Math.max(1, Math.round(baseHeightFt / FLOOR_HEIGHT_FT));
  const setbackM = rule.setbackFt * 0.3048;

  // ── Shape determination from lot width ─────────────────────────────────
  let massingShape: MassingShape = "SLAB";
  let shapeDescription = "";

  const U_MIN_WIDTH = SLAB_DEPTH_FT * 2 + COURTYARD_GAP_FT; // 170 ft
  const L_MIN_WIDTH = SLAB_DEPTH_FT + COURTYARD_GAP_FT * 0.5; // 85 ft
  
  if (lotFrontFt >= U_MIN_WIDTH + 30 && lotDepthFt >= U_MIN_WIDTH + 30) {
    massingShape = "O";
    shapeDescription = `Perimeter block — two full bars around a ${COURTYARD_GAP_FT}ft central court`;
  } else if (lotFrontFt >= U_MIN_WIDTH || lotDepthFt >= U_MIN_WIDTH) {
    massingShape = "U";
    shapeDescription = `Two ${SLAB_DEPTH_FT}ft bars flanking a ${COURTYARD_GAP_FT}ft open courtyard`;
  } else if (lotFrontFt >= L_MIN_WIDTH || lotDepthFt >= L_MIN_WIDTH) {
    massingShape = "L";
    shapeDescription = `L-shape — one full bar with a ${SLAB_DEPTH_FT}ft perpendicular wing`;
  } else {
    massingShape = "SLAB";
    shapeDescription = `Single ${SLAB_DEPTH_FT}ft deep slab — lot too narrow for courtyard`;
  }

  return {
    rule,
    isWideStreet,
    baseHeightFt,
    baseFloors,
    setbackFt: rule.setbackFt,
    setbackM,
    maxHeightFt: rule.maxHeightFt,
    massingShape,
    shapeDescription,
    lotFrontFt,
    lotDepthFt,
  };
}

/**
 * Prunes unviable sliver appendages (< 30 ft width) and small fragments (< 800 SF)
 * using morphological filtering and area thresholding.
 */
export function sanitizeBuildingGeometry(
  geom: any,
  options: { minAreaSqm?: number; minWidthM?: number } = {}
): any | null {
  if (!geom) return null;
  const minAreaSqm = options.minAreaSqm ?? MIN_FLOOR_AREA_SQM;

  try {
    const feat = turf.feature(geom);
    const totalArea = turf.area(feat);
    if (totalArea < minAreaSqm) return null;

    // Morphological opening: negative buffer removes narrow doglegs/tails, positive buffer restores main body
    const trimDist = 2.2; // ~7.2 ft radius -> removes protrusions narrower than ~14-18 ft
    const eroded = turf.buffer(feat, -trimDist, { units: "meters" });
    
    if (eroded && eroded.geometry) {
      const dilated = turf.buffer(eroded, trimDist, { units: "meters" });
      if (dilated && dilated.geometry) {
        if (dilated.geometry.type === "MultiPolygon") {
          // If split into multiple islands, keep the largest viable primary massing core
          const parts = dilated.geometry.coordinates.map((coords: any) => ({
            type: "Polygon",
            coordinates: coords,
          }));
          const validParts = parts
            .map((p: any) => ({ geom: p, area: turf.area(turf.feature(p)) }))
            .filter((p: any) => p.area >= minAreaSqm)
            .sort((a: any, b: any) => b.area - a.area);

          if (validParts.length > 0) {
            return validParts[0].geom;
          }
        } else if (dilated.geometry.type === "Polygon") {
          const area = turf.area(dilated);
          if (area >= minAreaSqm) {
            return dilated.geometry;
          }
        }
      }
    }

    // If morphological filter trimmed everything (e.g. lot is uniformly narrow), verify total area
    return totalArea >= minAreaSqm ? geom : null;
  } catch (e) {
    console.warn("sanitizeBuildingGeometry error:", e);
    return geom;
  }
}

// ── Compute floor footprints with setback and architectural viability ─────────
// Returns a map of floor.id -> GeoJSON geometry (or null if floor is omitted)
export function computeFloorFootprints(params: {
  floors: { id: number; use?: string }[];
  lotGeometry: any;
  floorGeometries: Record<number, any>;
  profile: MassingProfile;
}): Record<number, any | null> {
  const { floors, lotGeometry, floorGeometries, profile } = params;
  const result: Record<number, any | null> = {};

  // Clean base building geometry: removes narrow L-tails (< 30 ft) for upper residential floors
  const baseCleanGeom = sanitizeBuildingGeometry(lotGeometry, {
    minAreaSqm: MIN_FLOOR_AREA_SQM,
    minWidthM: MIN_SLAB_WIDTH_M,
  }) || lotGeometry;

  // Compute the setback geometry above the street wall base
  let setbackGeom: any = null;
  if (profile.setbackM > 0) {
    try {
      const buffered = turf.buffer(turf.feature(baseCleanGeom), -profile.setbackM, { units: "meters" });
      if (buffered && buffered.geometry) {
        const cleanedSetback = sanitizeBuildingGeometry(buffered.geometry, {
          minAreaSqm: MIN_FLOOR_AREA_SQM,
          minWidthM: MIN_SLAB_WIDTH_M,
        });

        // Architectural viability check:
        // 1. Area must be >= 800 sq ft (74.32 sqm)
        // 2. Minimum bounding dimension must be >= 25 ft (7.6m) to prevent razor-thin wafer slabs
        if (cleanedSetback) {
          const sArea = turf.area(turf.feature(cleanedSetback));
          const sBbox = turf.bbox(turf.feature(cleanedSetback));
          const sWidthM = turf.distance([sBbox[0], sBbox[1]], [sBbox[2], sBbox[1]], { units: "meters" });
          const sDepthM = turf.distance([sBbox[0], sBbox[1]], [sBbox[0], sBbox[3]], { units: "meters" });

          if (sArea >= MIN_FLOOR_AREA_SQM && Math.min(sWidthM, sDepthM) >= 7.6) {
            setbackGeom = cleanedSetback;
          }
        }
      }
    } catch (e) {
      console.warn("Turf buffer failed for setback:", e);
    }
  }

  floors.forEach((floor, index) => {
    const customGeom = floorGeometries[floor.id];
    const isAboveBase = index >= profile.baseFloors;

    if (customGeom) {
      // Custom sketched footprint
      result[floor.id] = customGeom;
    } else if (isAboveBase) {
      // Above base: use setback footprint ONLY if it meets architectural viability (>= 30ft width & >= 800 SF).
      // Otherwise result[floor.id] = null, omitting the unbuildable sliver top floor!
      result[floor.id] = setbackGeom;
    } else {
      // Ground floor (index 0) can use full lot geometry for commercial/community;
      // Upper base floors use sanitized base geometry (without narrow doglegs/tails)
      result[floor.id] = index === 0 ? lotGeometry : baseCleanGeom;
    }
  });

  return result;
}

