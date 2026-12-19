# KAPITAL.ID

An interactive network intelligence map visualizing Indonesia’s industrial and corporate ecosystem — tracing ownership structures, subsidiaries, contractors, suppliers, joint ventures, financing flows, and capital circulation across national enterprises, state-owned entities (BUMN), and international partners.

## Overview

| Metric | Value |
| --- | --- |
| **Unique Entities** | 1,083 companies, holdings, banks, agencies & legal entities (PT) |
| **Mapped Relationships** | 1,583 directed links (ownership, capital, contracts, supply chains, JVs) |
| **Primary Filings** | 1,377 links backed by IDX filings, annual reports & official disclosures |
| **Reported Estimates** | 206 links reflecting reported supply chains & market intelligence |
| **Tracked Capital** | $266.8B in unique flows & anchor deals |
| **Case Files** | 14 curated industrial dossiers |

## Key Features

- **Interactive Network Graph** — High-density HTML5 Canvas 2D renderer with spatial-grid collision relaxation, viewport culling, drag-to-pan, scroll-to-zoom, node pinning, and 5 layout modes (`NETWORK`, `ORBIT`, `CLUSTERS`, `FLOW`, `HOLDINGS`).
- **Crisp Focus Highlighting** — Screen-space entity labels with dark backing plates, automatic overlap avoidance, yellow (`#e8ff00`) selection focus, white hover badges, and full connected-counterparty highlighting at any zoom level.
- **Company & Case File Dossiers** — Slide-out archival dossiers for every entity and all 14 Case Files with monogram emblems, documentary imagery, historical timelines, evidence lockers, news feeds, risk matrices, and direct TradingView links (with an on-demand live chart widget toggle).
- **Multi-View Exploration** — Switch between `MAP`, paginated `INDEX` (60 rows/page with search, filters, and full CSV export), `SECTORS` flow matrix, and `ABOUT`.
- **Tactile Audio Feedback** — Lightweight procedural Web Audio API sound effects (paper open/close, page turn, stamp, node click) with a top-bar **SFX** mute toggle.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4, `lucide-react`
- **Visualization:** Custom HTML5 Canvas 2D engine & pure TypeScript graph analytics/layout modules
- **Typography:** Hanken Grotesk & IBM Plex Mono
- **Testing:** `node:test` via `tsx`

## Getting Started

```bash
# Install dependencies
npm install

# Run the development server (port 3000)
npm run dev

# Run data integrity & graph logic tests
npx tsx --test src/utils/graph.test.ts

# Type-check & build for production
npm run lint
npm run build
```

## Project Structure

```text
src/
├── components/   # NetworkCanvas, HUD panels, dossier modals, Index/Sectors/About views
├── data/         # 1,083 entities, 1,583 relationships, 14 case files & dossier media
├── types/        # Core ecosystem TypeScript definitions
├── utils/        # Graph analytics, layout engine, TradingView helpers, SFX & unit tests
└── assets/       # Archival industrial documentary imagery
```

## Data Sources & Disclaimer

Relationship records prioritize publicly verifiable sources including Indonesia Stock Exchange (IDX) filings, annual reports, corporate disclosures, regulatory registries, and reputable financial reporting. This project is provided strictly for informational and analytical visualization purposes and does not constitute investment advice.
