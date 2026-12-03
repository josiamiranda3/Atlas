# ATLAS EARTH — Planetary Observatory & Geospatial Intelligence Platform

> **"Explore. Discover. Understand."**

ATLAS EARTH is a 3D planetary exploration and geospatial intelligence web application built with **React 19**, **TypeScript**, **Vite**, **CesiumJS**, **Zustand**, **TanStack React Query**, and **Tailwind CSS 4** (**Deep Space Edition** visual system).

---

## 1. System Architecture

```text
+------------------------------------------------------------------------+
|                        ATLAS EARTH HUD (Deep Space)                    |
|  TopNavBar · SideNav (10 Modules) · ContextualPanel · GlobeControls    |
+-----------------------------------+------------------------------------+
                                    |
         +--------------------------+--------------------------+
         |                                                     |
+--------v----------+                               +----------v---------+
|  Zustand Stores   |                               |  Core Services &   |
| (Explorer, Layers,|                               |  Unified Search    |
| Location, Events, |                               | (Framing, Bounds,  |
| GeoSelection, Meas|                               | Deduplication, URL |
| Journal, Prefs)   |                               | & Storage Guards)  |
+--------+----------+                               +----------+---------+
         |                                                     |
         +--------------------------+--------------------------+
                                    |
+-----------------------------------v------------------------------------+
|                     CesiumJS Geospatial Engine                         |
|  useCesiumViewer · useCesiumLifecycle · useCameraTelemetry             |
|  useCesiumInteractions · useCesiumLayers · ImageryLayerManager         |
|  Entity Managers: Event · Marker · Orbital · Measurement · Geographic  |
+-----------------------------------+------------------------------------+
                                    |
   +---------------+----------------+----------------+----------------+
   |               |                |                |                |
+--v------+  +-----v----+     +-----v----+     +-----v----+     +-----v----+
|NASA GIBS|  | USGS &   |     |Open-Meteo|     |WTIA/NORAD|     |OSM /     |
|WMTS /   |  | NASA     |     |Weather & |     |Orbital   |     |GEBCO WMS |
|VIIRS    |  | EONET v3 |     |Geocoding |     |Telemetry |     |Bathymetry|
+---------+  +----------+     +----------+     +----------+     +----------+
```

---

## 2. Project Structure

```text
src/
├── app/                   # App shell, QueryClient providers, URL <-> store router
├── components/
│   ├── controls/          # GlobeControls (zoom, scale ceiling, projection, nadir/3D pitch)
│   ├── navigation/        # TopNavBar, SideNav (10 modules), BottomStatusBar telemetry HUD
│   └── panels/            # ContextualPanel + City/Country/Region/Event/Location/Marker views,
│                          # SearchModal (Ctrl/Cmd+K), QuickFlyModal, LayerManagerDrawer, Settings
├── core/
│   ├── config/            # i18n (EN / PT-BR), imagery defaults
│   ├── services/          # CameraNavigationService, ContinentNavigationService, CountryBounds,
│   │                      # UnifiedSearchService, EventDeduplicationService
│   └── utilities/         # Geodesic math, WGS84 validation, URL sanitizer, IndexedDB storage
├── data-access/
│   ├── geography/         # Natural Earth features, country polygons, administrative regions, oceans
│   ├── nasa/              # NASA GIBS catalog/presets + NASA EONET v3 adapter
│   ├── space/             # WTIA ISS + NORAD ephemeris propagation (ISS, Tiangong CSS, Hubble)
│   ├── usgs/              # USGS Earthquakes GeoJSON adapter
│   └── weather/           # Open-Meteo Forecast & Geocoding adapters
├── features/              # 10 lazy-loaded exploration modules (Explore, Satellite, Weather,
│                          # Events, Oceans, Space, Discover, Timeline, Measure, Journal)
├── geo-engine/
│   ├── cesium-adapter/    # CesiumGlobe, Cesium hooks, ImageryLayerManager, 6 Entity Managers
│   └── imagery/           # ImageryResolutionPolicy, GibsImageryService, TileErrorHandling
├── layouts/               # ExplorerLayout (full-bleed 3D canvas + glassmorphic floating HUD)
├── stores/                # Selective Zustand state slices
├── test/                  # Vitest + React Testing Library automated suite
└── types/                 # Shared TypeScript interfaces
```

---

## 3. Integrated Modules

1. **Planet Explorer (`/explore`)**: 3D WGS84 globe, dynamic solar day/night terminator, atmospheric scattering, starfield, projection morphing (`3D`, `ColumbusView`, `2D`), and continent polygon framing.
2. **Satellite Vision (`/satellite`)**: NASA GIBS WMTS overlays (MODIS Terra TrueColor, VIIRS NOAA-20 TrueColor, VIIRS Earth at Night City Lights, Thermal Anomalies) with date selection and smart scale-limit camera adaptation (`imageryResolutionPolicy`).
3. **Weather & Climate (`/weather`)**: Real-time atmospheric conditions and 7-day forecasts from Open-Meteo triggered by search, location click, or presets.
4. **Natural Events (`/events`)**: Unified USGS seismic feed + NASA EONET v3 events (wildfires, severe storms, volcanoes) with canonical deduplication, coincident-coordinate micro-dispersion, EONET polygon rendering, and magnitude/category filters.
5. **Ocean Explorer (`/oceans`)**: GEBCO WMS bathymetry overlay and verified abyssal trenches/ocean basins dataset.
6. **Space Observatory (`/space`)**: Multi-satellite live orbital telemetry & 3D space/nadir tracking for **ISS (NORAD 25544)**, **Tiangong CSS (NORAD 48274)**, and **Hubble Space Telescope (NORAD 20580)** with inclination-accurate orbital tracks (`51.64°`, `41.47°`, `28.47°`).
7. **Geographic Discovery (`/discover`)**: Sovereign countries with GeoJSON boundary framing, administrative regions, tallest peaks, major rivers, and deserts.
8. **Earth Timeline (`/timeline`)**: Historical NASA GIBS environmental change case studies (Aral Sea, Amazon Basin, Lake Urmia).
9. **Measurement Lab (`/measure`)**: Interactive WGS84 geodesic distance, spherical-excess polygon area, vertex undo/clear, and GeoJSON export.
10. **Exploration Journal (`/journal`)**: Offline IndexedDB (with validated LocalStorage fallback) viewpoint bookmarks with sanitized JSON import/export.

---

## 4. External Data Sources & Fallbacks

| Provider | Usage | Resilience & Fallback Behavior |
| :--- | :--- | :--- |
| **OpenStreetMap** | Global cartography base layer | Always active under overlays; unrestricted zoom down to street scale |
| **NASA GIBS WMTS** | MODIS/VIIRS satellite & night imagery | Automatic date clamping, sensor swap, and scale-ceiling camera adaptation |
| **GEBCO WMS** | Bathymetry relief overlay | Toggleable WMS overlay with global scale range |
| **USGS Earthquakes** | Seismic GeoJSON feed | Validated coordinates/timestamps, safe URL filtering, user-visible retry state |
| **NASA EONET v3** | Wildfires, storms, volcanoes | Point & Polygon geometry validation, canonical deduplication with USGS |
| **Open-Meteo** | Weather forecast & city geocoding | Bounds-checked requests; local Natural Earth / country search fallback on geocoder errors |
| **Where The ISS At? / NORAD** | Orbital telemetry | Strict telemetry validation with automatic NORAD ephemeris propagation fallback |

---

## 5. Development, Testing & Build

### Prerequisites
- Node.js 20+ (or Bun)

### Commands

```bash
# Install dependencies
npm install

# Start development server on http://localhost:3000
npm run dev

# Type-check with strict TypeScript
npm run lint

# Run automated unit, security, and integration tests
npm run test

# Create production bundle in dist/
npm run build

# Preview production build
npm run preview
```

### Environment Variables
Copy `.env.example` to `.env.local` if you want to provide a Cesium Ion token or override public open-science API endpoints (remote overrides must use `https://`, or `http://localhost` for local testing).

---

## 6. Security & Performance Guarantees

- **Strict External Link & Endpoint Sanitization**: All external links rendered from API feeds (`sourceUrl`) and endpoint overrides pass `sanitizeExternalHttpUrl` / `resolveSafeEndpoint`, blocking `javascript:`, `data:`, and other non-HTTP(S) schemes.
- **Input & Import Validation**: Journal JSON imports enforce a 5 MB payload ceiling, record count limits, coordinate bounds checks (`[-90, 90]`, `[-180, 180]`), bounded string fields, and prototype-key rejection.
- **Selective Store Subscriptions**: UI controls, layout shells, and Cesium hooks subscribe strictly to required Zustand slices so high-frequency 60fps camera/tile updates only re-render the telemetry HUD.
- **Cesium Resource Ownership & Cleanup**: Each Cesium entity domain is isolated in a dedicated manager with `isViewerAlive` guards and deterministic disposal on unmount.

---

## 7. Known Limitations

- **Client-Only Open-Science Architecture**: Weather, seismic, orbital, and imagery requests execute directly from the browser against public third-party endpoints, meaning availability and rate limits depend on upstream providers (e.g., NASA GIBS, USGS, Open-Meteo, WTIA).
- **WebGL Requirement**: Full 3D globe rendering requires browser WebGL support; environments without WebGL gracefully display the Deep Space hardware-acceleration notice instead of throwing uncaught runtime exceptions.
- **Chunk Size**: `countryBoundsService` (~284 kB country polygon metadata) and Cesium runtime assets are bundled cleanly; third-party React, state, and icon vendors are split into dedicated cacheable chunks.
