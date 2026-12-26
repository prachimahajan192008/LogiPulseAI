<div align="center">

# LOGIPULSE AI

### *The Intelligence Behind Every Delivery.*

An enterprise-grade logistics & supply-chain intelligence command center for real-time fleet visualization, multi-vehicle 2-Opt route optimization, delivery-time (ETA) prediction, demand forecasting, and supply-risk mitigation — demonstrated on the **Pune, Maharashtra** metropolitan distribution network.

![React](https://img.shields.io/badge/React-19-20D9E8?style=flat-square&logo=react&logoColor=080B12)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-398BFF?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Leaflet](https://img.shields.io/badge/Leaflet-Esri_Dark-21D69A?style=flat-square&logo=leaflet&logoColor=080B12)
![Firebase](https://img.shields.io/badge/Firebase-Auth_%26_Firestore-FFB454?style=flat-square&logo=firebase&logoColor=080B12)
![License](https://img.shields.io/badge/License-Apache_2.0-9875FF?style=flat-square)

</div>

---

## Overview

Regional freight and last-mile networks across fast-growing industrial corridors face rising order velocity, cold-chain SLA constraints, and urban congestion—yet dispatch teams often rely on static spreadsheets and fragmented tracking portals.

**LOGIPULSE AI** unifies geospatial fleet operations, deterministic operations-research algorithms, predictive demand modeling, and cloud-synced workspace workflows in a single dark-mode command center crafted with modern **21st.dev** interface patterns (obsidian liquid-glass surfaces, cursor-tracking spotlight Bento grids, live animated diagrams, and a global `⌘K` command palette).

> **Operational Transparency:** Simulated fleet telemetry and vehicle route playback are explicitly labeled in the UI, while route optimization savings, ETA durations, delay probabilities, and inventory stockout projections are computed live by pure, unit-tested TypeScript algorithms—paired with real Firebase Google Authentication and Cloud Firestore persistence.

---

## Key Features

### 1. Executive Overview & Interactive Pune Fleet Map
- **Command Hero & Asymmetric Bento KPIs:** Animated count-up metrics, directional trends, and Recharts sparklines for Total Orders, Active Shipments, Delivered Today, Delayed Deliveries, Average Delivery Time, and Inventory Risk.
- **Interactive Dark-Mode Fleet Map (Leaflet + Keyless Esri Basemaps):** Switch between *Dark Tactical*, *Clean Light*, and *Satellite* layers over Pune with dual-layer glowing arterial routes, custom bearing-rotated directional vehicle markers, `1x / 2x / 4x` route simulation playback, route visibility toggles, and rich shipment inspection popovers.
- **Live Operations Activity Stream:** Pause/resume real-time event feed with category filters (*All Events*, *Risks & Alerts*, *Fleet Flow*) and deep links to affected shipments and pages.
- **Animated Features Bento with Live Diagrams:** Interactive SVG Pune Hub-to-Fleet Optimization Mesh, scrubbable 7-hour Corridor ETA Congestion Waveform (`08h`–`20h`), and live Supply Risk Radar queue.

### 2. Multi-Vehicle Route Optimizer (`2-Opt CVRP`)
- Select origin warehouse (**Chakan**, **Talegaon**, or **Ranjangaon**), toggle stops across 10 Pune metro zones, configure fleet size (`1–5` vehicles), vehicle payload capacity (`kg`), and urgent priority weighting.
- Visualizes naive **Original** sequential routes alongside color-coded **Optimized** multi-vehicle loops with real distance saved (`km` / `%`), time saved (`min`), and estimated fuel saved (`L`).

### 3. Delivery-Time ETA Predictor
- Pre-loads active Pune shipments or simulates custom corridor distance, traffic conditions (*Low*, *Moderate*, *Heavy*, *Severe*), vehicle class (*EV Delivery Van*, *14ft Cargo Truck*, *Cold-Chain Reefer*, *Express Cargo Bike*), and stop counts.
- Computes remaining duration, arrival clock, model confidence, delay probability, traffic penalty, stop dwell time, delay risk classification meter, and a 4-stage visual delivery timeline (*Actual → Estimated → Predicted*).

### 4. Demand Forecasting Engine
- Evaluates 4 industrial and cold-chain SKUs across 5 Pune hubs over `7-Day`, `14-Day`, and `30-Day` horizons.
- Bridges 21 days of historical demand into forward predictions with shaded upper/lower uncertainty envelopes, exact stockout date detection, days-of-cover analysis, and one-click pallet-rounded replenishment scheduling.

### 5. Supply Intelligence, Shipment Ledger, Analytics & Settings
- **Supply Intelligence Console:** Severity-ranked risk alerts (*Delayed Shipments*, *Inventory Shortages*, *High-Demand Locations*) with root-cause diagnostics and executable mitigation actions logged to Firestore.
- **Shipment Tracking Ledger:** Searchable, status-filterable dispatch table with cold-chain temperature readings, full shipment detail modal, and one-click jump to the ETA Predictor.
- **Operational Analytics:** `7D / 30D / 90D` SLA performance trends, cost-per-km (`₹/km`) vs. vehicle utilization, and Pune hub throughput charts.
- **Command Center Settings & `⌘K` Palette:** Global keyboard command menu (`⌘K` / `Ctrl+K`), collapsible Wensity glass sidebar, role-view switcher, and cloud-synced user preferences.

---

## System Architecture

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│  PRESENTATION & MOTION LAYER (React 19 · TypeScript · Tailwind CSS v4)      │
│  AuthScreen · Wensity Sidebar · Floating TopBar · ⌘K CommandMenu · 8 Pages  │
├──────────────────────────────────────────────────────────────────────────────┤
│  GEOSPATIAL & DATA VISUALIZATION LAYER                                      │
│  Leaflet + Esri ArcGIS Tiles · Dual-Layer Polylines · Recharts Analytics    │
├──────────────────────────────────────────────────────────────────────────────┤
│  DETERMINISTIC OPERATIONS-RESEARCH ENGINE (src/utils/logisticsMath.ts)      │
│  Haversine · Bearing · Polyline Interp · Sweep + 2-Opt VRP · ETA · Forecast │
├──────────────────────────────────────────────────────────────────────────────┤
│  IDENTITY & ZERO-TRUST CLOUD LAYER (Firebase Web SDK)                       │
│  Google Sign-In Popup · Cloud Firestore · Eight-Pillar Security Rules       │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Project Structure

```text
├── src/
│   ├── components/
│   │   ├── ui/                      # 21st.dev primitives (SpotlightCard, LiveLogisticsDiagram, CommandMenu)
│   │   ├── AuthScreen.tsx           # Google Sign-In obsidian glass gate
│   │   ├── BentoKpiCard.tsx         # Cursor-tracking Spotlight KPI card with sparkline
│   │   ├── FirestoreErrorBoundary.tsx
│   │   ├── LiveActivityPanel.tsx    # Filterable real-time operations feed
│   │   ├── PuneLogisticsMap.tsx     # Interactive Leaflet fleet & simulation map
│   │   ├── ShipmentDetailModal.tsx  # Full manifest inspection modal
│   │   ├── Sidebar.tsx              # Collapsible Wensity liquid-glass sidebar
│   │   └── TopBar.tsx               # Floating search, date, alerts & profile bar
│   ├── context/
│   │   └── AuthContext.tsx          # Firebase Auth state & operator hydration
│   ├── data/
│   │   └── puneNetworkData.ts       # Pune hubs, stops, corridors, shipments, SKUs, alerts
│   ├── pages/                       # 8 operational workspaces
│   ├── services/
│   │   └── userWorkspaceService.ts  # Defensively validated Firestore sync service
│   ├── types/
│   │   └── logistics.ts             # Domain TypeScript interfaces
│   ├── utils/
│   │   ├── logisticsMath.ts         # Pure VRP, ETA, Geospatial & Forecast algorithms
│   │   └── logisticsMath.test.ts    # Automated unit test suite (node:test)
│   ├── firebase.ts                  # Firebase SDK init, connection check & error handler
│   ├── App.tsx                      # Root application shell & state orchestration
│   └── index.css                    # Tailwind v4 & ambient glass tokens
├── firebase-blueprint.json          # Canonical Firestore entity & collection schema
├── firestore.rules                  # Hardened Eight-Pillar Zero-Trust security rules
├── firestore.rules.test.ts          # 12 "Dirty Dozen" adversarial payload TDD tests
├── security_spec.md                 # Data invariants & security audit specification
└── eslint.config.mjs                # ESLint config for Firestore security rules
```

---

## Algorithmic Intelligence Engine

All analytical engines live in `src/utils/logisticsMath.ts` with zero UI coupling:

1. **Geospatial Geometry & Circuity:** Great-circle Haversine distance scaled by a `1.24×` Pune urban road circuity factor, forward azimuth compass bearing (`0°–360°`), and piecewise polyline interpolation for smooth `requestAnimationFrame` vehicle simulation.
2. **Multi-Vehicle Capacitated VRP (`optimizeRouteVRP`):**
   - Computes an honest sequential baseline (**Original**).
   - Clusters stops radially around the hub via **Polar Angular Sweep** while enforcing per-vehicle kg payload limits (transparently surfacing overflow in `unassignedStops`).
   - Builds priority-weighted **Nearest-Neighbor** tours (*Critical `0.72×`*, *High `0.88×`*, *Standard `1.0×`*) refined by iterative **2-Opt local search**.
   - Includes a zero-fabrication guardrail so already-optimal inputs never display artificial savings.
3. **Physics & Congestion ETA Model (`predictShipmentETA`):** Combines vehicle class base speeds (`27–39 km/h`), traffic multipliers (`1.0×` to `1.95×`), per-stop dwell times, delay probability scoring, risk tiers, and milestone clock projection.
4. **Seasonal Demand Forecaster (`computeDemandForecast`):** Combines a 21-day historical curve, linear trend slope, 7-day sinusoidal seasonality, regional hub multipliers, widening uncertainty intervals, exact stockout day detection, and 50-unit pallet rounding.

---

## Authentication & Zero-Trust Firestore Security

- **Google Sign-In:** Implemented via Firebase Auth (`signInWithPopup`) with clean session hydration (`onAuthStateChanged`), role switching (*Operations Director*, *Dispatch Lead*, *Fleet Analyst*), and Sign Out.
- **Owner-Scoped Cloud Data Model (`firebase-blueprint.json`):**
  - `/users/{userId}` — Non-PII operator profile metadata.
  - `/users/{userId}/private/account` — Split-collection isolated PII document.
  - `/users/{userId}/workspace/settings` — Synced display, map, simulation, and alert preferences.
  - `/users/{userId}/operations/{operationId}` — Audit trail of route optimizations, restocks, and alert mitigations.
- **Hardened Security Rules (`firestore.rules`):** Enforces a global default-deny catch-all, verified email requirement (`email_verified == true`), Master Gate parent document verification, strict create/update schema validation helpers, explicit string `.size()` bounds, server `request.time` timestamp integrity, action-based `affectedKeys().hasOnly(...)` updates, terminal state locking on completed operations, and query-enforced `allow list` rules.

---

## Tech Stack

| Category | Technologies |
|---|---|
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4 |
| **Animation & UI** | Framer Motion 15, Lucide React, 21st.dev Glass & Spotlight Patterns |
| **Maps & Charts** | Leaflet 1.9, Esri ArcGIS Keyless Basemaps, Recharts 3 |
| **Backend & Auth** | Firebase Authentication (Google), Cloud Firestore |
| **Testing & Linting** | Node `node:test`, `tsx`, TypeScript (`tsc --noEmit`), `@firebase/eslint-plugin-security-rules` |

---

## Getting Started

### Prerequisites
- **Node.js** `20+` and **npm**
- A **Firebase project** with **Google Authentication** and **Cloud Firestore** enabled

### 1. Clone & Install Dependencies

```bash
git clone <YOUR_REPOSITORY_URL>
cd logipulse-ai
npm install
```

### 2. Configure Firebase

Create a `firebase-applet-config.json` file in the project root with your own Firebase Web App credentials (never commit private secrets or service account keys):

```json
{
  "projectId": "<YOUR_FIREBASE_PROJECT_ID>",
  "appId": "<YOUR_FIREBASE_APP_ID>",
  "apiKey": "<YOUR_FIREBASE_WEB_API_KEY>",
  "authDomain": "<YOUR_FIREBASE_PROJECT_ID>.firebaseapp.com",
  "firestoreDatabaseId": "<YOUR_FIRESTORE_DATABASE_ID>",
  "storageBucket": "<YOUR_FIREBASE_PROJECT_ID>.firebasestorage.app",
  "messagingSenderId": "<YOUR_MESSAGING_SENDER_ID>"
}
```

Deploy the included Firestore security rules to your Firebase project via Firebase CLI (`firebase deploy --only firestore:rules`), and ensure `localhost` (plus your production host) is added under **Firebase Console → Authentication → Settings → Authorized domains**.

### 3. Run Locally

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

### 4. Production Build & Type Check

```bash
npm run lint
npm run build
```

---

## Testing & Security Verification

Run the automated mathematical unit tests and the 12-payload Firestore security test suite:

```bash
# Run VRP, ETA, Geospatial & Demand Forecasting unit tests
npx tsx --test src/utils/logisticsMath.test.ts

# Run Phase 0 "Dirty Dozen" Firestore Security TDD tests
npx tsx --test firestore.rules.test.ts

# Lint Firestore security rules with @firebase/eslint-plugin-security-rules
npx eslint firestore.rules
```

---

## Roadmap

- [ ] Integrate live road-graph routing APIs (OSRM / Google Routes) for real-time turn-by-turn geometry and traffic matrices.
- [ ] Stream live OBD-II GPS and cold-chain IoT sensor telemetry via MQTT / WebSockets.
- [ ] Add natural-language AI dispatch assistance for automated corridor rerouting and shift-handover summaries.
- [ ] Expand regional network coverage across the Mumbai–Pune–Nashik industrial corridor with an offline-capable Driver PWA.

---

## License

This project is licensed under the **Apache License 2.0**.
