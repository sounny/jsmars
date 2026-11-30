# Change Log

## [Unreleased]

### Fixed
- **Space Camp phone layout (kid playthrough, Nov 25 2026)** (`spacecamp.css`, `spacecamp/leaderboard/index.html`, `SpaceCampLeaderboardPage.js`, `SpaceCampOverlay.js`): on `<= 768px` the mission panel, its collapse tab and the active-tool coach now sit above the 64px "JSMARS Menu & Tools" peek strip (previously 34px of the panel and the coach's Finish button were underneath it); long 20-character callsigns wrap so the projector leaderboard fits 360–414px; both leaderboards show "Loading…" until the first snapshot instead of flashing "No scores logged".
- **Map-drawing tools keep the menu off the map on small screens** (`app-init.js`): launching Measurement, Profiles, Investigate or Crater Counting from Space Camp or `Ctrl+K` at `<= 900px` no longer opens the sidebar over the map (a child's first tap used to land on Layer Manager); an open sidebar/sheet is folded away instead. `MeasureTool` also ignores a double-fired `draw:created` for the same geometry so one measurement draws one line.
- **Kid-friendly Space Camp copy (EN/FR)** (`spacecamp-missions.json`, `SpaceCampOverlay.js`, `SpaceCampCopilot.js`): plain-language glosses next to *shield volcano*, *high-albedo*, *chlorophyll*, *caldera*, *trough*, *lineaments* and *chaos terrain*, hemisphere hints explained, and the off-target scan message rewritten ("Not there yet — the target is about 7,700 km to the north-west (NW). Move the map that way, then scan again!").
- **Hint-cost display matches scoring** (`SpaceCampOverlay.js`): each hint level costs `hintCost` once (`points − hintsUsed × hintCost`), so Hint 2 now reads "−8p total" (or "−4p" after Hint 1) instead of implying −4 then −8 more, and a solved target shows the math (e.g. "30 pts − 2 hints × 4 = 22 pts").
- **Status-bar load pill no longer cut off at 361–414px** (`style.css`): icon-only on screen there, label kept for screen readers.

## [0.13.0] - 2026-11-11

### Added
- **Astronomical 3D Solar Ephemeris (`src/util/solarEphemeris.js`, `CesiumGlobe.js`, `ViewModeToggle.js`)**: Real-time IAU WGCCRE (Archinal et al., 2018) + JPL J2000 Keplerian subsolar point and body-fixed sunlight solver across all worlds, with explicit **Terminator** UI (`Live UTC Ephemeris` `[Ephemeris]` vs `Local Hour [Model]` anchored to viewed longitude), `TimeSlider` $L_s$ sync, Earth `SkyAtmosphere` clock sync, and smooth-ellipsoid provenance disclosure.
- **26-Body JMARS Solar System Catalog (`jmars-config.js`, `geo.js`, `globeViewModel.js`, `BodySelector.js`, `PlanetaryScaleBar.js`)**: Added 22 verified HTTPS/CORS spacecraft-mapped worlds across 7 `<optgroup>` planetary systems (*Mercury, Venus, Phobos, Deimos, Ceres, Vesta, Jupiter, Io, Ganymede, Callisto, Saturn, Mimas, Enceladus, Tethys, Dione, Rhea, Titan, Iapetus, Phoebe, Triton, Pluto, Charon*), IAU oblate spheroid 3D ellipsoids, small-body zoom scaling, 56 new IAU landmarks, and Venera/Vega/Huygens landing sites.

### Fixed
- **3D Globe Lighting Trap (`CesiumGlobe.js`, `MarsTime.js`, `TimeSlider.js`)**: Removed hardcoded `z = -0.15` (`+8.63°N`) solar vector and prime-meridian `0°E` noon trap; fixed `MarsTime.computeState().subSolarLon` per Allison & McEwen (2000) Eq. (20) & (24); emitted `date` on `TimeSlider.setLs()`.
- **Multi-Body Deep-Link & Command Palette Sync (`URLStateEngine.js`, `index.html`, `StatusBar.js`, `jmars-map.js`)**: Replaced hardcoded 4-body whitelist in `URLStateEngine.parseURLToState` with dynamic `JMARS_CONFIG.bodies` lookup, wired `QuickActions` `onSwitchBody` through canonical `switchActiveBody`, deduplicated WMS capability layers by layer name, and guarded Mars MOLA elevation timer on cross-body switches (`sw.js` `jsmars-shell-v1.7.0`, 1,218 passing unit tests).

## [0.12.0] - 2026-11-10

### Added
- **Geologic SVG Pattern Library (`StyleEditor.js`, `ShapeLayer.js`)**: Six planetary geologic unit fill patterns (*Ejecta*, *Crater Material*, *Volcanic Plains*, *Fracture Zone*, *Layered Deposits*, *Chaos/Breccia*) rendered via SVG `<defs>` and persisted in GeoJSON/Sessions.
- **ESRI Shapefile Triad & WKT I/O (`ShapeIO.js`)**: Pure browser binary `.shp`/`.shx`/`.dbf` export, multi-file `.shp` + `.dbf` import, and multi-feature `.wkt` import/export.
- **Custom Shape Attributes & Multi-Body Buffering (`ShapeTable.js`, `ShapeLayer.js`)**: Dynamic `+ Column` custom attributes with XSS-safe inline editing, inline non-blocking toolbar inputs, and planet-calibrated geodesic buffers across Mars, Moon, Earth, and Europa.
- **Independent Geodesic Azimuth & Perimeter (`MeasureTool.js`, `MeasurementTable.js`)**: Forward geodesic bearing ($0^\circ\text{–}360^\circ$) for distance lines, geodesic perimeter for polygons, per-row delete controls, and `_exclusiveDrawOwner` draw isolation from `ShapeLayer`.
- **Global `Ctrl+K` Command Palette (`QuickActions.js`, `KeyboardShortcuts.js`)**: Accessible modal palette and top-HUD `Search / Cmd` trigger searching coordinates, commands, bookmarks, and fuzzy IAU landmarks.
- **Session Shape Persistence (`SessionManager.js`)**: Full save/restore of vector shapes, styles, geologic patterns, and custom attributes after canonical body switching.

### Fixed
- **Mobile 2D/3D HUD Overlap (`style.css`, `index.html`)**: Positioned `#map-top-hud` cleanly below `#status-bar` on `<= 768px` viewports and centered it over the active map canvas on desktop, resolving the mobile Europa 2D/3D button overlap (`tickets/2026-11-04_2D-3D-buttons-placement.md`).
- **Offline/Headless `L.Draw` Resilience (`MeasureTool.js`, `EnhancedProfileTool.js`, `SamplingTool.js`)**: Guarded `L.Draw` constructors and event names when `Leaflet.Draw` is unavailable.
- **Test Runner Diagnostics (`scripts/run_tests.py`, `scripts/dev_server.py`)**: Upgraded local servers to `ThreadingHTTPServer` and added fast-fail `pageerror` reporting; expanded suite to 1,210 passing unit tests (`sw.js` `jsmars-shell-v1.6.0`).

## [0.11.0] - 2026-10-13

### Added
- **Lunar Base Site Planner (`src/features/lunar-site/`)**: Full-screen lunar south pole engineering workspace built on real LRO LOLA 20 m & 120 m DEMs and Mazarico et al. (2011) illumination/PSR maps, with slope hazard classification, corridor profiling, landing pad blast buffers, horizon analysis, DXF/SVG CAD import, and OBJ/GeoTIFF/DXF/CSV/JSON exports.
- **Universal Multi-Body Geodesy (`src/util/geo.js`)**: Centralized `getPlanetaryRadius(body, type)` across Mars, Moon, Earth, and Europa; updated NASA Artemis III October 2024 candidate landing regions.
- **Fuzzy Search & Accessibility**: Levenshtein typo-tolerant landmark search, direct coordinate parsing, 5-category sidebar organization, WCAG 2.1 AA keyboard/ARIA controls, and `scripts/run_tests.py` headless test runner.

## [0.10.0] - 2026-09-27

### Added
- **2D | 3D view toggle:** 2D remains the Leaflet map. 3D is a full-size CesiumJS 1.145 globe (Apache-2.0) loaded on first use, with Mars, Moon, Earth, and Europa ellipsoids and the active WMS/XYZ imagery draped on them. Camera position syncs both ways. Map drawing tools are disabled in 3D with a short note.

### Changed
- Removed the sidebar three.js "3D Terrain & Globe" panel and the three.js script tag. That panel drew a procedural texture and a synthetic heightfield. It did not load MOLA elevation.
- Index, README, and in-app copy no longer say "3D MOLA terrain." The globe is labeled as imagery on the reference ellipsoid. Elevation terrain is planned. 2D profiles still sample the USGS MOLA 128 ppd DEM.

## [0.9.1] - 2026-09-20

### Changed
- Radar, mineral-index, KRC, and MCD panels now show explicit **Model** / **Live GCM** / **Offline Fallback** provenance (text badges, not color-only) so synthetic output cannot be mistaken for measured SHARAD/MARSIS/CRISM products.
- README and docs Phase 9 aligned with the documentation portal; shipped bodies are Mars, Moon, Earth, and Europa (Titan/Venus remain future work).

## [0.8.0] - 2026-08-24

### Added
- **Astrodynamics & Interplanetary Trajectories (`TrajectoryEngine.js`)**: Heliocentric Hohmann transfer orbit solver, TMI/MOI Delta-V budgets, $C_3$ launch energy, flight duration, and Earth-Mars synodic launch window schedules.
- **Planetary Hypsometric Tinting Engine (`ColorRampEngine.js`)**: Multi-stop scientific colormap generator (`mola_rainbow`, `viridis`, `magma`, `coolwarm`, `topographic`, `grayscale`), 256-step RGB LUTs, and array-to-RGBA colorization.
- **Topographic Slope & Landing Site Hazard Analysis (`ContourLayer.js`)**: Numerical central difference gradient estimator calculating slope ($\theta^\circ$), aspect ($\alpha^\circ$), and landing site hazard ratios.
- **GIS Georeferencing World File Engine (`ExportTool.js`)**: Standard 6-line affine transformation world file generator and parser (`.pgw` / `.jgw`) for QGIS/ArcGIS/GDAL interoperability.
- **GIS Vector Well-Known Text (WKT) Support (`ShapeIO.js`)**: WKT geometry serializer and parser for Points, Linestrings, Polygons, and MultiPolygons.
- **Spatial Proximity Search & Planetary Geodesy (`geo.js`, `PlacesManager.js`)**: Nearest-feature spatial proximity search, forward destination point calculation (`computeDestinationPoint`), cross-track distance, and geodesic path metrics.
- **Test Suite & CI/CD**: Expanded to 67 automated Mocha/Chai unit tests with 100% passing verification.

## [0.7.0] - 2026-08-24

### Added
- **Subsurface Radar Sounder (SHARAD / MARSIS)**: 1D A-scope power trace and 2D B-scope radargram simulations across Planum Boreum, Planum Australe, Medusae Fossae, and Utopia Planitia with dielectric permittivity and loss tangent tuning.
- **Planetary Lat/Lon Graticule Grid Layer**: Adaptive zoom spacing ($30^\circ \to 0.05^\circ$), major/minor subdivisions, edge coordinate annotations, and multi-format coordinate labeling ($0^\circ-360^\circ\text{ E}$, $\pm 180^\circ$, $0^\circ-360^\circ\text{ W}$).
- **Comprehensive IAU Planetary Nomenclature**: Multi-body gazetteer dataset for Mars and Moon across 9 morphological classes with instant search, category filtering, and rich popup info.
- **Planetary Graphic Scale Bar Control**: Accurate planet-aware scale calculation using exact planetary radii ($R_{\text{Mars}} = 3389.5\text{ km}, R_{\text{Moon}} = 1737.4\text{ km}$) and latitude cosine distortion.
- **Topographic Transect & Linked Cursor Synchronization**: Interactive elevation transect chart with bi-directional cursor linking driving a real-time crosshair marker on the map.
- **Spatial POI Bookmarks & Multi-Body Navigation**: Cross-body planetary bookmarks with pre-loaded scientific POIs and JSON import/export.
- **Test Suite & CI/CD**: Expanded to 44 automated Mocha/Chai unit tests with 100% passing verification.

## [0.6.0] - 2026-08-23

### Added
- **KRC 1D Mars Thermal Model**: 1D numerical heat conduction simulation, diurnal & seasonal temperature curves, depth profiles, CO2 frost detection, and CSV export.
- **Mars Astronomy & Time Slider**: Real-time Solar Longitude ($L_s$), Mars Sol Date (MSD), Mars Year (MY), subsolar coordinates, and time scrubbing slider.
- **3D Terrain & Globe Viewer**: Interactive WebGL 3D terrain displaced by MOLA DEM with solar lighting and vertical exaggeration.
- **Mars Climate Database (MCD) Profiler**: Vertical profiles of temperature, pressure, density, dust, and wind up to 50 km.
- **Crater Counting CSFD & Isochron Dating**: Cumulative log-log size-frequency distribution ($N(>D)/\text{km}^2$), Hartmann & Neukum isochron models (10 Ma to 4.3 Ga), and surface model age estimation.
- **Spectral Band Math & Mineralogy**: CRISM/THEMIS mineral parameter indices (BD530, BD1900, BD1500, D2300, Olivine) with colormap stretch.
- **Map Viewpoints & Projections**: Global Equirectangular, North Polar (Planum Boreum), and South Polar (Planum Australe) viewpoints.
- **Test Suite**: Expanded test suite to 23 automated Mocha unit tests.

## [0.5.0] - 2026-06-13

### Added
- **Stamp Layer**: USGS ODE REST API footprint search for THEMIS, CTX, HiRISE, MOC, CRISM with CSV export.
- **Advanced Shape Layer**: Draw Point, Line, Polygon, Circle, Rectangle with interactive attribute table and GeoJSON/CSV/KML import/export.
- **Landing Sites**: Interactive markers for Mars and Moon landing sites with mission metadata.
- **Ground Tracks**: Approximate spacecraft orbit visualization for MRO, Odyssey, MAVEN, MEX, and MGS.
- **Map Export**: PNG, JPEG, and georeferencing world file (.pgw/.jgw) export.
- **Places Manager**: Location bookmarks with coordinate string parsing.

## [0.4.1] - 2025-11-29

### Changed
- **Logging**: Cleaned up verbose debug logs from the previous release, moving them to `console.debug` to reduce console noise during normal operation.
- **Configuration**: Explicitly defined `defaultLayer` for Mars in `jmars-config.js` to ensure the Viking basemap loads reliably.

## [0.4.0] - 2025-11-29

### Added
- **Test Suite**: Added `tests/index.html` and `tests/unit.js` using Mocha/Chai to verify core logic (`JMARSState`, `JMARSWMS`).
- **Constants**: Created `src/constants.js` to centralize event names (`EVENTS.BODY_CHANGED`, etc.).

### Changed
- **Refactoring**: Updated all modules (`JMARSMap`, `JMARSState`, `LayerManager`, Tools) to use `EVENTS` constants instead of hardcoded strings.
- **Initialization**: Improved application bootstrap sequence. `JMARSMap` now correctly initializes the default body state and `LayerManager` syncs immediately, preventing blank maps on load.
- **Logging**: Reduced console noise in `JMARSVectors` by moving verbose logs to `console.debug`.
- **State Management**: Added `reset()` method to `JMARSState` for better testability.

### Fixed
- **Race Condition**: Resolved an issue where the Layer Manager might miss the initial layer configuration if initialized after the map event.