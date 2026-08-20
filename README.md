# ZR-Explore | NYC Zoning Navigator & 3D Massing Engine

> **An interactive spatial tool that translates NYC's 4,000-page Zoning Resolution into real-time 3D building envelopes, lot yield feasibility metrics, multi-scenario comparisons, and plain-English zoning guidance for 850,000+ tax lots.**

[![Next.js 16](https://img.shields.io/badge/Next.js-16.2-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![React 19](https://img.shields.io/badge/React-19.2-61dafb?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.0-38bdf8?style=flat-square&logo=tailwindcss)](https://tailwindcss.com/)
[![MapLibre GL JS](https://img.shields.io/badge/MapLibre%20GL-5.24-3bb2d0?style=flat-square&logo=mapbox)](https://maplibre.org/)
[![Turf.js](https://img.shields.io/badge/Spatial-Turf.js-2ecc71?style=flat-square)](https://turfjs.org/)
[![Gemini API](https://img.shields.io/badge/AI-Gemini%20Flash-8e75ff?style=flat-square&logo=google)](https://ai.google.dev/)
[![NYC MapPLUTO](https://img.shields.io/badge/Data-NYC%20Planning%20MapPLUTO-orange?style=flat-square)](https://www.nyc.gov/site/planning/data-maps/open-data/dwn-pluto-mappluto.page)

**Live Demo**: [zr-explore.vercel.app](https://zr-explore.vercel.app)

---

## 1. Why I Built This

Most municipal zoning tools (such as ZoLa or OASIS) stop at showing flat 2D district boundaries on a map. But for architects, urban planners, real estate developers, and everyday residents, the real question is always: **"What can I actually build on this lot, and what are the trade-offs?"**

Finding the answer traditionally requires:
* Flipping through 4,000+ pages of dense legal code across 8 Articles of the NYC Zoning Resolution.
* Calculating complex geometric setbacks (street-wall heights, sky exposure planes, and rear yard minimums).
* Evaluating incentive programs like **Mandatory Inclusionary Housing (MIH)** and **FRESH supermarket bonuses**.
* Cross-referencing property data with the Department of Buildings (DOB).

**ZR-Explore** automates this entire feasibility process into an interactive 3D simulation running instantly in the browser at 60 FPS across all 850,000+ NYC tax lots.

---

## 2. Tri-Persona Guidance

Zoning decisions affect different stakeholders in distinct ways. ZR-Explore adapts its analysis for three key perspectives:

```mermaid
flowchart TD
    subgraph Personas [ZR-Explore Tri-Persona System]
        Dev[💼 1. Developer & Investor]
        Arch[📐 2. Architect & Planner]
        Cit[🏡 3. Resident & Community Advocate]
    end

    subgraph Solutions [Tailored Deliverables]
        Dev --> D1[Max Buildable FAR + MIH Bonus Yields + Parking Rules + Pro-Forma ROI Estimates]
        Arch --> A1[Straight-Edge Setback Offsets + Sky Exposure Planes ZR §23-65 + Quality Housing Bulk]
        Cit --> C1[Plain-English Building Heights + Sunlight Impact + Required Affordable Units + DOB Permits]
    end
```

### 💼 1. Developer View
* **Yield & Bulk Optimization**: Instant calculation of maximum buildable square footage, allowable Floor Area Ratio (FAR), and unused development rights.
* **Pro-Forma Lite**: Side-by-side scenario modeling (As-of-Right vs. MIH vs. FRESH bonuses) with live estimated development cost and project value calculations.
* **Multi-Lot Assemblage**: Group adjacent parcels to compute merged lot area, combined FAR, and unified zoning envelopes.

### 📐 2. Architect View
* **Parametric 3D Massing**: Dynamic setbacks, street-wall heights, and floor stacking tailored to NYC Zoning Resolution articles (ZR §23-662 / §23-664).
* **Sky Exposure Plane (SEP) Solver**: Computes angular setback slopes for narrow (<75 ft) vs. wide (≥75 ft) streets.
* **Use Group Matrix**: Interactive compliance directory for NYC Use Groups 1 through 18.

### 🏡 3. Resident & Community View
* **Plain-English Translations**: Converts abstract zoning codes (e.g. *"R7A with C2-4 overlay, FAR 4.0"*) into understandable scale: 8 stories, ~80 ft height, ground-floor retail.
* **Neighborhood Context**: Highlights required affordable housing units under MIH, shadow considerations, and permitted retail uses.
* **Direct DOB Linkage**: One-click lookup in NYC DOB BIS / DOB NOW for active permits, filings, and violations.

---

## 3. Architecture & Data Flow

```mermaid
flowchart TD
    User([User: Selects Tax Lot / Address Search / Multi-Lot Assemblage]) --> Geosearch[NYC Planning Geosearch API & Carto SQL API]
    
    subgraph Data_Pipeline [Spatial Ingestion & PLUTO Normalization]
        Geosearch --> MapPLUTO[(NYC MapPLUTO Database)]
        MapPLUTO --> Extractor[Extract Lot Geometry, BBL, FAR Limits, Overlays, Dimensions]
    end

    subgraph Spatial_Engine [Client-Side Geometry & Massing Engine]
        Extractor --> Sanitize[Turf.js: Geometry Sanitization & Appendage Pruning]
        Sanitize --> Offset[Straight-Edge Mitered Polygon Offsetting: straightPolygonOffset]
        Offset --> Viability[Viability Filter: Min 30ft Slab Width & 800 SF Floor Minimum]
        Viability --> Extrude[MapLibre GL JS: 60 FPS 3D Parametric Extrusions]
        Extrude --> Context[0.5-Mile 3D Surrounding Building Context Mesh]
    end

    subgraph AI_Advisor [ZR-Scout Grounded Advisor]
        Extractor --> LotMetadata[Structured Parcel Snapshot: BBL, Zoning, FAR, Year Built]
        UserQuery[User Question + Active Persona] --> RAGRouter{Vector RAG Router}
        RAGRouter -->|Primary| Supabase[(Supabase pgvector: match_zoning_documents)]
        RAGRouter -->|Fallback| HNSW[(Local HNSWLib Store)]
        Supabase & HNSW --> ContextMerge[Merge Zoning Text + Lot Metadata + History]
        ContextMerge --> GeminiChain[Gemini Flash Fallback Chain]
        GeminiChain --> GroundedAnswer[Plain-English Advice + Exact ZR §Citations + Dynamic Follow-Up Chips]
    end

    Spatial_Engine & AI_Advisor --> Workbench[Interactive Workbench: 3D HUD, ScratchPad, Scenario Matrix & Print PDF Dossier]
```

---

## 4. Key Features

1. **Interactive 3D Massing Builder**: Stack residential, commercial, and community facility floors in real time. The engine dynamically computes street-wall heights, required setbacks, and overall FAR utilization.
2. **Scenario Comparison Grid**: Test As-of-Right massing side-by-side with MIH affordable housing options, FRESH supermarket bonuses, and maximum performance blueprints.
3. **Multi-Lot Assemblage**: Select multiple adjacent tax lots (Shift+Click) to calculate merged site boundaries, combined transferable floor area, and revised corner lot rules.
4. **Grounded AI Consultant (ZR-Scout)**: Delivers clear answers grounded in the specific parcel's metadata (lot dimensions, zoning overlays, built FAR) and quotes exact NYC Zoning Resolution section citations.
5. **Print-Ready Feasibility Dossier**: Generate clean 1-page PDF feasibility packages (`@media print`) complete with 3D massing diagrams, floor program schedules, and FAR utilization breakdowns.

---

## 5. Architectural & Geometry Highlights

* **Straight-Edge Mitered Offsetting (`straightPolygonOffset`)**: Standard GIS polygon buffers create rounded, capsule-like corners that look unrealistic for buildings. ZR-Explore uses linear mitered intersection offsetting to maintain **sharp 90° planar orthogonal walls**.
* **30-Foot Habitable Slab Width (`MIN_SLAB_WIDTH_FT = 30`)**: Eliminates unbuildable paper-thin floor slices by ensuring all massing tiers can physically accommodate rooms, corridors, and structural cores.
* **800 SF Minimum Floor Threshold (`MIN_FLOOR_AREA_SQFT = 800`)**: Enforces viable floor plates (at least 2 apartments + elevator/stair core) before stacking upper setback floors.
* **0.5-Mile 3D Urban Context**: Loads surrounding building heights within an 800m radius of the selected lot, providing realistic urban scale while maintaining 60 FPS performance.

---

## 6. Built with Agentic Engineering Skills

This project was built and maintained following the agentic workflows defined in `.agents/skills`:

* **`writing-plans` & `executing-plans`**: Structured implementation plans and milestone tracking across UI/UX overhauls, 3D geometry engine refinements, and RAG integration.
* **`systematic-debugging`**: Root-cause analysis for geometric edge cases (non-convex corner lots, polygon self-intersections, and floor stacking continuity).
* **`test-driven-development`**: Unit and benchmark verification for setback calculations, FAR aggregations, and Carto API response normalization.
* **`verification-before-completion`**: End-to-end DOM verification, cross-browser validation, and print stylesheet rendering audits before each release.

---

## 7. Tech Stack & Repository Structure

* **Frontend**: Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS 4
* **Spatial & 3D**: MapLibre GL JS 5, Turf.js
* **Data Sources**: NYC Planning MapPLUTO, NYC Planning Labs Carto SQL API, NYC Open Data (DOB permits)
* **AI & Retrieval**: Google Gemini Flash, Supabase `pgvector`, LangChain, HNSWLib

```
_6_zoning/
├── data/
│   └── vector_store/                     # Local fallback embeddings
├── public/
│   ├── demo.webp                         # Project walkthrough recording
│   └── manifest.json                     # PWA manifest
├── scripts/
│   ├── ingest_supabase_vector.ts         # Supabase pgvector ingestion
│   ├── ingest_vector_db.ts               # Local HNSWLib generator
│   └── ingest-pdf.ts                     # Zoning Resolution PDF parser
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── chat/route.ts             # Grounded RAG AI chat endpoint
│   │   │   └── lookup/route.ts           # MapPLUTO Carto SQL parcel query bridge
│   │   ├── globals.css                   # Design system & HUD styles
│   │   ├── layout.tsx                    # Root layout & font configuration
│   │   ├── page.tsx                      # Main spatial workspace orchestrator
│   │   └── print.css                     # Print stylesheet for 1-page feasibility report
│   ├── components/
│   │   ├── DiscoveryWizard.tsx           # Interactive guided tour modal
│   │   ├── GlossaryTooltip.tsx           # Interactive zoning dictionary (FAR, Sky Exposure)
│   │   ├── Header.tsx                    # Navigation header & tab switcher
│   │   ├── Map.tsx                       # MapLibre 3D vector map & extrusion layers
│   │   ├── MassingPreview.tsx            # 2D SVG silhouette preview with stepped tiers
│   │   ├── ScenarioComparison.tsx        # Multi-scenario comparison matrix & pro-forma
│   │   ├── ScenarioOverlay.tsx           # Floating real-time massing compliance HUD
│   │   ├── ScratchPad.tsx                # Side-drawer calculation memo & sketchpad
│   │   ├── Sidebar.tsx                   # Master sidebar: Explorer, Builder, AI Chat, Matrix
│   │   └── UseGroupMatrix.tsx            # NYC Use Groups 1–18 reference table
│   ├── data/
│   │   ├── glossary.ts                   # NYC zoning glossary definitions
│   │   └── useGroups.ts                  # Use group allowances & parking rules
│   └── utils/
│       ├── communityTranslations.ts      # Jargon-free translations for Resident view
│       ├── massingLogic.ts               # Straight-edge geometry & 3D setback engine
│       └── mihCalculations.ts            # MIH Option 1 & 2 bonus yield calculations
├── package.json
├── tsconfig.json
└── README.md
```

---

## 8. Local Development

### 1. Clone the repository and install dependencies:
```bash
git clone git@github.com:CTC3PO/zr-explore.git
cd zr-explore
npm install
```

### 2. Set up environment variables:
Create `.env.local` in the project root:
```bash
# Required for ZR-Scout AI consultant
GOOGLE_GENERATIVE_AI_API_KEY=your_gemini_api_key

# Optional: Supabase pgvector store (falls back to local vector store if omitted)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

### 3. Start the development server:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Sample Parcels to Test:
* **Downtown Brooklyn (High-Density Mixed-Use)**: `BBL: 3001500001` (C6-4 / DB)
* **Long Island City (Special Mixed-Use / MIH)**: `BBL: 4000500020` (M1-5/R7-3)
* **SoHo Historic Cast-Iron District**: `BBL: 1004850032` (M1-5B)
* **Williamsburg Waterfront (Infill)**: `BBL: 3023240015` (M1-2/R6A)

---

## 9. License

MIT License © 2026 CTC3PO. Built for architectural innovation, urban planning intelligence, and spatial computing excellence.
