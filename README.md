# ZR-Explore | NYC Zoning Navigator & 3D Building Simulator

An interactive tool that turns NYC's complex zoning code into real-time 3D building simulations, feasibility metrics, and plain-English zoning intelligence.

Live app: [zr-explore.vercel.app](https://zr-explore.vercel.app)

---

## What It Does

Most zoning tools stop at showing district codes on a map. ZR-Explore lets you test what you can actually build on any NYC tax lot:

- **Interactive 3D Massing & FAR Builder**: Stack residential, commercial, and community facility floors in real time. The geometry engine calculates street-wall heights and setbacks with realistic architectural proportions (minimum 30' slab depths, 800 SF floor minimums, and sharp planar walls).
- **Scenario Blueprints & Bonuses**: Test As-of-Right massings side-by-side with Mandatory Inclusionary Housing (MIH) and FRESH supermarket bonus programs.
- **Persona-Aware AI Consultant (ZR-Scout)**: Ask questions tailored to your perspective:
  - **Developer**: FAR yields, bonus programs, parking rules, and development metrics.
  - **Architect**: Sky exposure plane ratios, street-wall continuity, and exact Zoning Resolution citations.
  - **Citizen**: Plain-English building heights, neighborhood shadows, and affordable housing requirements.
- **Assemblage Analysis**: Select multiple adjacent tax lots to calculate merged parcel area, combined FAR, and site potential.
- **Exportable Feasibility Reports**: Generate clean, print-ready feasibility packages with massing diagrams, floor program schedules, and FAR utilization breakdowns.

---

## Tech Stack

- **Frontend**: Next.js, React, TypeScript, Tailwind CSS
- **Map & 3D Engine**: MapLibre GL JS with custom 3D building extrusions and surrounding urban context
- **Geospatial Processing**: Turf.js (straight-edge polygon offsetting, parcel sanitization, area calculations)
- **Data Sources**: NYC Planning ArcGIS REST services, MapPLUTO, NYC Open Data (DOB permits)
- **AI Layer**: Google Gemini with lot context grounding and NYC Zoning Resolution knowledge

---

## Getting Started

1. Clone the repo and install dependencies:
   ```bash
   git clone git@github.com:CTC3PO/zr-explore.git
   cd zr-explore
   npm install
   ```

2. Add your environment variables in `.env.local`:
   ```bash
   GOOGLE_API_KEY=your_gemini_api_key
   ```

3. Start the dev server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.
