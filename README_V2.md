# ZR-Explore | NYC Zoning Navigator & 3D Massing Engine

> An interactive 3D map that turns NYC's 4,000-page Zoning Resolution into real-time building envelopes, development yield metrics, and plain-English zoning answers for 850,000+ tax lots.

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

## Why I Built This

Most municipal zoning tools (like ZoLa or OASIS) only show flat 2D district boundaries on a map. But if you're an architect, developer, planner, or local resident, the question is always: **"What can actually be built on this lot, and what are the trade-offs?"**

Getting that answer usually means:
* Digging through 4,000+ pages of NYC zoning code across 8 articles.
* Calculating geometry setbacks, street-wall heights, sky exposure planes, and rear yard minimums.
* Checking incentive programs like **Mandatory Inclusionary Housing (MIH)** or **FRESH supermarket bonuses**.
* Looking up building records in DOB databases.

**ZR-Explore** runs all of these calculations in the browser, generating 3D building envelopes and zoning breakdowns instantly across all 850,000+ NYC tax lots.

---

## Features

### Key Features

1. **Interactive 3D Massing**: Stack residential, commercial, and community floors in real time with dynamic setbacks, street-wall limits, and FAR calculations.
2. **Scenario Comparisons**: Compare As-of-Right massing side-by-side against MIH affordable housing options and FRESH supermarket bonuses.
3. **Multi-Lot Assemblage**: Select multiple adjacent tax lots (Shift+Click) to calculate combined lot area, merged FAR, and unified zoning envelopes.
4. **Zoning Q&A (ZR-Scout)**: Ask questions about any selected parcel and get plain-English explanations grounded in the lot's metadata and exact NYC Zoning Resolution citations.
5. **Printable Feasibility Reports**: Export a clean 1-page PDF summary (`@media print`) with 3D massing diagrams, floor program tables, and FAR utilization.

### Tailored Views (Developers, Architects, Residents)

Zoning matters to different people for different reasons. ZR-Explore adjusts its metrics based on who's looking:

```mermaid
flowchart TD
    subgraph Personas [Stakeholder Views]
        Dev[💼 Developer & Investor]
        Arch[📐 Architect & Planner]
        Cit[🏡 Resident & Community]
    end

    subgraph Solutions [Tailored Outputs]
        Dev --> D1[Max Buildable FAR + MIH Bonus Yields + Parking Rules + Pro-Forma Estimates]
        Arch --> A1[Straight-Edge Setback Offsets + Sky Exposure Planes ZR §23-65 + Quality Housing Bulk]
        Cit --> C1[Plain-English Building Heights + Sunlight Impact + Required Affordable Units + DOB Links]
    end
```

#### 💼 Developer View
* **Yield & FAR Optimization**: Instant calculation of maximum buildable square footage, allowable Floor Area Ratio (FAR), and unused air rights.
* **Quick Pro-Forma**: Compare development scenarios (As-of-Right vs. MIH vs. FRESH) with live cost and value estimates.
* **Lot Assemblage**: Merge adjacent parcels to calculate combined site area and unified bulk envelopes.

#### 📐 Architect View
* **Parametric 3D Massing**: Dynamic setbacks, street-wall heights, and floor stacking tailored to NYC Zoning Resolution articles (ZR §23-662 / §23-664).
* **Sky Exposure Plane (SEP)**: Computes angular setback slopes for narrow (<75 ft) vs. wide (≥75 ft) streets.
* **Use Group Matrix**: Quick-reference directory for NYC Use Groups 1 through 18.

#### 🏡 Resident View
* **Plain-English Translations**: Converts abstract zoning designations (e.g. *"R7A with C2-4 overlay, FAR 4.0"*) into readable context: 8 stories, ~80 ft height, ground-floor retail.
* **Neighborhood Impact**: Highlights required affordable housing units under MIH, shadow considerations, and allowed commercial uses.
* **DOB Lookup**: One-click links to active permits, filings, and violations in NYC DOB BIS and DOB NOW.

---

## How It's Built

### Architecture

```mermaid
flowchart TD
    User([User: Selects Lot / Address Search / Multi-Lot Assemblage]) --> Geosearch[NYC Planning Geosearch API & Carto SQL API]
    
    subgraph Data_Pipeline [Data Ingestion & MapPLUTO]
        Geosearch --> MapPLUTO[(NYC MapPLUTO Database)]
        MapPLUTO --> Extractor[Extract Lot Geometry, BBL, FAR Limits, Overlays, Dimensions]
    end

    subgraph Spatial_Engine [Client-Side Geometry Engine]
        Extractor --> Sanitize[Turf.js: Geometry Sanitization & Cleanup]
        Sanitize --> Offset[Straight-Edge Polygon Offsetting: straightPolygonOffset]
        Offset --> Viability[Viability Filter: Min Slab Width & Floor Area]
        Viability --> Extrude[MapLibre GL JS: 60 FPS 3D Parametric Extrusions]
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

    Spatial_Engine & AI_Advisor --> Workbench[Interactive UI: 3D HUD, ScratchPad, Scenario Matrix & PDF Export]
```

### Geometry & 3D Massing Details
* **Straight-Edge Mitered Offsetting**: Uses linear mitered polygon math instead of standard GIS rounded buffers to ensure sharp 90° planar walls for realistic buildings.
* **Floor Viability Filtering**: Enforces a 30-foot minimum slab width and 800 sq ft floor plate threshold so massing envelopes don't produce unbuildable paper-thin floor slices.
* **Client-Side Rendering**: Generates stepped massing tiers, street-wall heights, and sky exposure planes at 60 FPS in MapLibre GL JS without server-side 3D rendering overhead.

### Tech Stack & Repository Structure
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

## Local Development

### Prerequisites
* **Node.js**: `20.x` or higher
* **npm** or **pnpm**
* **Google Gemini API Key** (for ZR-Scout AI chat)
* *(Optional)* **Supabase Project** with `pgvector` (falls back to local vector store if not set)

### 1. Clone the repository and install dependencies:
```bash
git clone git@github.com:CTC3PO/zr-explore.git
cd zr-explore
npm install
```

### 2. Set up environment variables:
Create `.env.local` in the project root:
```bash
# Required for ZR-Scout AI chat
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

## License

MIT License © 2026 CTC3PO
