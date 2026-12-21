# JSMARS Roadmap

This plan outlines how to grow the JSMARS project into a richer browser-based client that stays true to the features of the JMARS desktop program.

## Phase 0: Foundations (Completed)
- [x] **Project Skeleton**: Root `/index.html`, `/src` modules.
- [x] **Map Base**: Leaflet map centered on Mars.
- [x] **Config**: `jmars-config.js` for endpoints and defaults.

## Phase 1: WMS Integration (Completed)
- [x] **Capabilities**: `jmars-wms.js` to fetch/parse GetCapabilities.
- [x] **Layer Registry**: `layers/index.js` for metadata.
- [x] **Rendering**: Dynamic WMS tile layers.

## Phase 2: Core UI & Map Interface (In Progress)
- [x] **Sidebar (Layer Manager)**:
    - [x] Collapsible panel on the left.
    - [x] Drag-and-drop reordering (z-index).
    - [x] Double-click for "Settings/Options" panel.
    - [x] Added available-layer filtering to quickly find layers by name/ID.
    - [x] **Autoclose Add Layer**: A remembered option that closes the available-layers list after a layer is added.
    - [x] **Reset Layers**: Confirms, then restores the current body's default layer.
    - [x] **Reload Saved Layers**: Restores the first saved layer stack for the current body.
    - [x] **Rename**: Change an active layer name, or clear it to restore the default.
    - [x] **Fixed Overlays**: Toggles for Grid, Scalebar.
    - [x] **Show Layer Manager**: Opens the sidebar on the Layer Manager section (`Ctrl+H`).
- [ ] **Navigation Bar**:
    - Top bar with Zoom controls, Lat/Lon readout.
    - Unified Search/Landmark tool.
    - [x] **PPD zoom**: A map dropdown lists the desktop pixels-per-degree steps (1, 2, 4, …).
- [x] **View navigation keys**: Arrow keys pan by half the view. Page Down zooms in and Page Up zooms out.
- [x] **Center Window**: Right-click the map and center that point without changing zoom.
- [x] **Zoom In / Zoom Out click tools**: A click recenters and steps pixels per degree by one doubling.
- [x] **View Log**: Read-only session log dialog, with the oldest quarter dropped after 200 lines.
- [x] **Report a Problem**: Copies an email, description, and local debug summary to the clipboard.
- [x] **Manage File Cache**: Shows the browser cache size and deletes cache files without clearing saved settings.
- [x] **Longitude System**: Four desktop longitude ranges for the map center, remembered in the browser.
- [x] **Latitude System**: Ocentric and Ographic readouts for the map center, remembered in the browser.
- [x] **JMARS Help links**: Home page, news, and the published video tutorial list.
- [x] **Select Startup Layers**: Save the checked layers for a body and restore them on the next visit.
- [x] **Default time format**: ET and UTC readouts, with Orbit+Offset and Sclk left for a spacecraft clock.
- [x] **Check for Updates**: Warns to save work, then reloads the page.
- [x] **Check for Updates Schedule**: Daily, Weekly, Monthly, On every start, or Never. Opening the page records a check when one is due.
- [x] **Memory Meter**: Optional status-bar heap percent, hidden until turned on.
- [x] **Network Settings**: Test reachability of Google and the JMARS app server without storing proxy credentials.
- [x] **Save and Load Layers**: JSON layer list for the current body. Desktop `.jlf` files are refused.
- [x] **Set Default Web Browser**: Links open in a new tab or in this tab. The desktop program command is not used.
- [x] **Set Default File Location**: Remember a folder name and prefix saved files with it. The browser still chooses the download folder.
- [x] **Dock Layer Manager**: Drag the Layer Manager out of the sidebar, then dock it back.
- [x] **UI Theme**: Options choice of Dark mode or Light mode, applied on the next reload.
- [x] **Memory Settings**: Installer-style heap and stack choices, saved in the browser profile, beside the live page-heap readout.
- [x] **Export at higher resolution**: JPEG export at the next desktop pixels-per-degree steps.
- [x] **Save Session As**: Name the session file, and confirm before replacing a name already used in this browser.
- [x] **Undo Entire Surface Resize**: Restore the center and zoom from before the last whole-surface fit.
- [x] **About**: Help dialog with the JSMARS name, version, and a link to the About page.
- [x] **Quick Actions Palette (`Ctrl+K`)**:
    - [x] Accessible modal Command & Navigation Palette (`#quick-command-backdrop`) and top-HUD trigger (`#quick-cmd-trigger`).
    - [x] Unified fuzzy search across IAU landmarks, saved bookmarks, direct `lat, lon` coordinates, planetary body switches, 2D/3D view modes, science tools, and session actions.
    - [x] **DMS coordinates**: The location search accepts decimal degrees, degrees and decimal minutes, and degrees, minutes, and seconds.
- [x] **Map Tools**:
    - [x] **Panner View**: Overview map (MiniMap) linked to main viewport. The view rectangle is a red hairline outline with no fill, matching the desktop panner.
    - [x] **Cursor status line**: Planetocentric latitude and east longitude while the pointer is over the map (`OCENTRIC  0°N, 10°E `).
    - [x] **Pan tool**: Hand-cursor pan mode (`Pan   Ctrl+⇧-P`) and middle-mouse drag panning.
    - [x] **Center of projection**: Status readout of the map center in degrees and a hemisphere.
    - [x] **Zoom & Center**: Right-click a point and choose a pixels-per-degree step to center and zoom.
    - [x] **View Entire Surface**: Fits the full latitude range, centered on the 0° or 180° meridian.
    - [x] **Location field**: Enter coordinates to recenter, with the desktop invalid-input and latitude errors.
    - [x] **Panner View**: Overview map (MiniMap) linked to main viewport.
    - [x] **Overview outline**: The overview draws the current view in red with a hairline stroke and no fill.
    - [x] **Recent places**: Previous Place and Next Place keep 20 center-and-zoom views per body. Motions within 500 ms share one view.
    - [x] **M & P view marks**: Circled M on the main map and P on the panner, with a remembered Hide M & P Icons option.
    - [x] **Selection tool**: `Ctrl+Shift+D` returns to the pointer and leaves Selection selected, matching the desktop Selection command.
    - [x] **Resize Main View**: Drag a box to fit the map to that extent, with Undo Entire Surface Resize restoring the previous center and zoom.
    - [x] **Copy Window Bounds**: Copies the current view as north, south, east, west, matching the desktop clipboard line.
    - [x] **Lat/Lon Grid**: Graticule overlay with configurable spacing/colors.
- [x] **Scalebar**: Custom scale bar in **SI (km/m)** or **Imperial (mi/ft)** (Display Overlays → Scale units; desktop conversion factors).
    - [x] **Lat/Lon Grid**: Graticule overlay with configurable spacing, line width 1–10, and line color.
    - [x] **Reset Projection to 0N, 0E**: Recenter on the equator and prime meridian without changing zoom.
    - [x] **Graticule labels**: solid 10° lines labeled N/S and east 0–360 at the view edge.
    - [x] **Grid on Panner**: The Lat/Lon Grid can draw its major lines on the panner.
    - [x] **Grid on 3D**: The Lat/Lon Grid can turn on the globe grid.
    - [x] **Grid Label Font and Color**: Coordinate labels can use a chosen color and size.
    - [x] **Minor Grid Labels**: Minor lat/lon lines can show coordinate labels.
    - [x] **Minor Line Color**: Minor grid lines can use a chosen color.
    - [x] **Minor Line Width**: Minor grid lines can use a width from 1 to 10.
    - [x] **Grid Label Outline**: Coordinate labels can use a chosen outline color.
    - [x] **Investigate shortcut**: Ctrl+Shift+C toggles Investigate Point.
    - [x] **Minor Spacing**: Fixed minor grid spacing can be set separately from the major spacing.
- [x] **Scalebar**: Custom metric/imperial scalebar.
- [x] **Confirm on exit**: Optional browser leave confirmation, off by default and remembered locally.
    - [x] **Ruler Color**: The map scale bar can use a chosen color.
    - [x] **Label Alignment**: The scale label can sit above or below the bar and align left, center, or right.
    - [x] **Tick Count**: The map scale bar can show 0 to 25 ticks.
    - [x] **Label Font**: The scale label can use a chosen size.
    - [x] **Ruler Length %**: The map scale bar length can be set as a percent of the map width.
    - [x] **Label Color**: The scale label can use a chosen color.
    - [x] **Label Outline**: The scale label can use a chosen outline color.
    - [x] **North Arrow**: Simple directional indicator.
    - [x] **Ocentric / Ographic readout**: Status bar and coordinate card follow the desktop latitude conversion and E180 / E360 / W360.

## Phase 3: Science Tools (Feature Modules)
### 3.1 Crater Counting Tool (Foundation Implemented)
- [x] **Interaction**: "Ghost Circle" cursor, Scroll to resize, Click to place.
- [x] **Display**: Outline width 1–5, fill toggle, and the desktop diameter label on the preview circle.
- [x] **Increment step size**: 10 km, 1 km, 100 m, 10 m, 1 m, or a custom metre step. A plain wheel notch changes the diameter by ten steps, and the diameter can reach zero.
- [x] **Center on crater** and **Remove last crater** for the latest logged crater.
- [x] **Data**: Table view (ID, Lat, Lon, Diameter).
- [x] **Export**: CSV, GeoJSON, and Craterstats `.diam` (old format and 2014 `diameter lon lat`).

### 3.2 Radial Profile Viewer (Foundation Implemented)
- [x] **Draw Profile shortcut**: `Ctrl+Shift+Z` selects the linear profile tool, matching the desktop Draw Profile command.
- [x] **Algorithm**: Sample elevation along N radiating lines from a center point.
- [x] **Mock Data**: Use noise function or base map pixel intensity.
- [x] **UI**: Controls for Line Count, Angular Offset, Length.
- [x] **Line width**: Map profile strokes from 1 to 10 pixels, default 2.
- [x] **Visualization**: Multi-line chart.
- [x] **Visualization**: Multi-line chart. Distance and elevation tick labels start white at 12px, and each axis color can be changed.

### 3.3 Custom Shapes & Geologic Patterns (Completed, v0.12.0)
- [x] **Pattern Library**: Planetary SVG `<pattern>` library for Ejecta Blanket, Crater Material, Volcanic Plains, Fracture Zone, Layered Deposits, and Chaos/Breccia (`StyleEditor.js`).
- [x] **Style Manager**: Right-click context Style Editor applying SVG geologic fill patterns, stroke dash arrays, colors, and opacities to polygon/circle/rectangle shapes.
- [x] **Drawing & GIS Attributes**: Points, Lines, Polygons, Circles, and Rectangles with multi-body geodesic buffering, custom attribute columns (`+ Column`), WKT (`.wkt`), binary ESRI Shapefile triad (`.shp`/`.shx`/`.dbf`), and desktop JMARS GML (`.gml`) import/export (`ShapeLayer.js`, `ShapeTable.js`, `ShapeIO.js`, `GmlIO.js`).
- [x] **Style Manager**: Right-click context Style Editor applying SVG geologic fill patterns, stroke dash arrays, colors, and opacities to polygon/circle/rectangle shapes. New shapes start with the desktop white outline, solid red fill, and line width of 1.
- [x] **Shape labels**: Shape names are drawn on the map in bold white at 16px with a black outline.
- [x] **Selected outline**: A selected shape is drawn in yellow at line width 3.
- [x] **Point size**: Drawn points are 3px squares with a red fill and a white outline.
- [x] **Drawing & GIS Attributes**: Points, Lines, Polygons, Circles, and Rectangles with multi-body geodesic buffering, custom attribute columns (`+ Column`), WKT (`.wkt`), and binary ESRI Shapefile triad (`.shp`/`.shx`/`.dbf`) import/export (`ShapeLayer.js`, `ShapeTable.js`, `ShapeIO.js`).
- [x] **Draw Shape shortcut**: `Ctrl+Shift+X` starts a polygon, matching the desktop Draw Shape command, and leaves an in-progress shape draw selected.
- [x] **Measurements**: Independent geodesic distance & area tools isolated from `ShapeLayer`, computing forward geodesic Azimuth ($0^\circ\text{–}360^\circ$), Length, Perimeter, and Spherical Area with per-row deletion (`MeasureTool.js`, `MeasurementTable.js`).
- [x] **Measurement table**: 28px rows, 13px type, alternating row colors, and the desktop selection gray.

### Custom GeoTIFF upload
- [x] **Ignore value**: A local GeoTIFF opens at full opacity. An optional ignore value (`0`, `255,255,0`, or `0,-,-`) is drawn transparent.
- [x] **Measurement table export**: tab-separated `.tab` of the visible measurement columns, including the header row.
- [x] **Measure shortcut**: `Ctrl+Shift+M` selects the distance tool, matching the desktop Measure command.
- [x] **Distance status line**: `DISTANCE   |   degrees° = kilometers KM` with pixel-scaled fraction digits.
- [x] **Live measure distance**: `DISTANCE   |   degrees° = kilometers KM` on the status bar while a distance line is being drawn.

### 3.4 Investigate Tool (New)
- [x] **Pixel Inspector**: Click to query WMS/Numeric values at a point.
- [x] **Point sample readout**: Numeric map values use the desktop `0.00000` format, and the sample popup inserts layer names and returned values as text.
- [ ] **Spectral Plot**: If multi-band data is available, plot spectrum.

## Phase 4: Data Management & Search
- [x] **Unified Search**:
    - [x] **Landmarks**: Levenshtein typo-tolerant fuzzy search against local IAU JSON gazetteer with cross-body navigation (`SearchBar.js`, `QuickActions.js`).
    - [x] **Bookmarks**: Save/Rename/Delete current viewport (localStorage & Session).
    - [x] **Restore Zoom on Selection**: Off by default, matching the desktop Places option.
    - [x] **Export to CSV**: Download bookmarks with east longitude, latitude, name, zoom, and body.
    - [x] **Edit Bookmark**: Rename a saved view from the bookmark list.
    - [x] **Search Bookmarked Places**: Filter the saved-views list by name, body, or coordinates.
    - [x] **Bookmark labels**: Group saved views by comma-separated labels.
    - [x] **Unique bookmark names**: Saving a matching name replaces the existing bookmark.
    - [x] **Confirm Bookmark Deletion**: Deleting a saved view names the bookmark and asks first.
    - [x] **Bookmark tooltip**: Show location, zoom, body, and name on a saved view.
    - [x] **Bookmark Current Place**: Ctrl+P saves the current map view.
    - [x] **Bookmark name**: A blank name is rejected and is not saved.
    - [x] **Bookmark name**: A name with a path separator is rejected.
    - [x] **Bookmarks by body**: The saved-views list shows the current body's bookmarks.
    - [x] **Bookmark order**: Saved views are listed by name, ignoring case.
    - [x] **Default bookmark name**: A new bookmark starts with the current coordinates.
    - [x] **Restore Projection on Selection**: Selecting a bookmark can restore its saved viewpoint.
    - [x] **Recent**: The last 20 map views for the current body can be restored.
- [x] **Nomenclature Tool**:
    - [x] Toggleable layer of major landmarks (Craters, Mons, Valles).
    - [x] Filter by type.
    - [x] **Display**: Show points, show labels, point color, label color, and hover tips.
- [x] **Session Management**:
    - [x] Save session (Active layers, order, opacity, craters, measurements, vector shapes with geologic patterns & custom attributes, bookmarks).
    - [x] Load session (JSON file upload with cross-body switch sequencing).
    - [x] Autosave the body, layers, and map view every 5 minutes, with Restore Autosave.
- [x] **Multi-body Support**:
    - [x] Body selector (Mars, Moon, Earth, Europa).
    - [ ] Configurable endpoints and coordinate systems.

## Phase 5: Advanced Layers & Tools (Completed)
- [x] **Stamp Layer**:
    - [x] Query footprint databases (THEMIS, CTX, HiRISE, MOC, CRISM).
    - [x] Render outlines on map.
    - [x] **Display**: Hide stamp outlines, outline color, fill color, and fill alpha.
    - [x] Footprint metadata inspection and CSV export.
- [x] **Ground Track**:
    - [x] Visualize spacecraft orbits (MRO, ODY, MAVEN, MEX, MGS).
- [x] **Landing Sites**:
    - [x] **Display**: Fill sites, fill alpha, outline thickness 1–5, solid or dashed outline, and visible site axes.
- [x] **Time Awareness**: Time slider for temporal WMS layers and astronomical state.
- [x] **3D Visualization**: Replaced by the Cesium globe view (v0.10.0). The earlier sidebar widget was a procedural three.js globe, not MOLA terrain.
- [x] **Production Hardening**: Tile caching, debouncing, comprehensive test suite.

## Phase 6: Planetary Science & Parity Push (Completed)
- [x] **KRC Mars 1D Thermal Model**:
    - [x] Diurnal surface and subsurface heat conduction simulation.
    - [x] Seasonal temperature curve calculation vs Solar Longitude ($L_s$).
    - [x] Subsurface depth temperature profile (0 to 1 m).
    - [x] Map probe mode to simulate any coordinate.
    - [x] Chart series uses the desktop gold plot color, and tick labels are white at 12px.
- [x] **Mars Time & Calendar ($L_s$)**:
    - [x] Conversion between Earth UTC, Mars Sol Date (MSD), Mars Year (MY), and Solar Longitude ($L_s$).
    - [x] Interactive scrubbing slider and playback engine.
    - [x] **Desktop time field**: ET, UTC, SCLK, and orbit strings. UTC becomes an instant. SCLK and orbit wait for a clock kernel.
- [x] **3D Terrain & Globe Viewer (WebGL)**:
    - [x] Sidebar three.js globe. Correction: the texture and heightfield were procedural, not a MOLA DEM. Removed in v0.10.0.
    - [x] Replaced by a full-view CesiumJS globe (see below).
- [x] **Mars Climate Database (MCD) Atmospheric Profiler**:
    - [x] Vertical profiles of temperature, pressure, density, dust, and wind up to 50 km.
    - [x] A profile drops a named 8px point with the desktop defaults — white fill, black outline, white 12px label — and refuses a blank or duplicate name.
    - [x] Chart series uses the desktop gold plot color, and tick labels are white at 12px.
- [x] **Crater Counting CSFD & Isochron Age Dating**:
    - [x] Cumulative log-log size-frequency distribution ($N(>D)/\text{km}^2$).
    - [x] Hartmann & Neukum isochron overlays (10 Ma to 4.3 Ga) and model age estimation.
    - [x] Measured series uses the desktop gold plot color, and tick labels are white at 12px.
- [x] **Spectral Band Math & Mineralogy**:
    - [x] Mineral parameter presets (BD530 Ferric iron, BD1900 Hydrated minerals, BD1500 Water ice, D2300 Smectite, Olivine).
    - [x] Colormaps (Viridis, Magma, Coolwarm, Jet, Rainbow).
    - [x] UI labeled as an **educational / approximate mineral-index visualizer** (illustrative overlays, not per-pixel CRISM cubes).
- [x] **Map Projections & Polar Views**:
    - [x] Global Equirectangular, North Polar (Planum Boreum), and South Polar (Planum Australe) viewpoints.

## 3D globe view (CesiumJS, v0.10.0)
- [x] **2D | 3D toggle.** 2D is the Leaflet map. 3D is a full-size CesiumJS globe, loaded from a pinned CDN release on first use.
- [x] **Ellipsoids:** `Ellipsoid.MARS`, `Ellipsoid.MOON`, WGS84, and an IAU Europa ellipsoid. No Cesium ion token and no Earth basemap on other bodies.
- [x] **Imagery drape** of the active WMS/XYZ layer. Camera syncs into 3D and back to 2D.
- [ ] **Elevation terrain** (MOLA / LOLA) is not implemented. The globe is the reference ellipsoid.

## Phase 7: Subsurface Geophysics & Advanced Cartography (Completed)
- [x] **Subsurface Radar Sounder (SHARAD / MARSIS analog)**:
    - [x] 1D A-scope power trace and 2D B-scope radargram simulations.
    - [x] Polar ice stratigraphy and dielectric interface detection.
    - [x] Radargram CSV export and track camera fly-to.
    - [x] UI Model badge, illustrative-preset disclaimer, and PDS SHARAD/MARSIS archive links (not observed radargrams).
    - [x] Horizon lines use the desktop default: red, width 1, with widths 1–8.
- [x] **Planetary Graticule Grid Layer**:
    - [x] Adaptive zoom spacing ($30^\circ \to 0.05^\circ$), major/minor subdivisions, edge labels.
    - [x] Multi-format coordinate labeling ($0^\circ-360^\circ\text{ E}$, $\pm 180^\circ$, $0^\circ-360^\circ\text{ W}$).
- [x] **Comprehensive IAU Planetary Nomenclature**:
    - [x] Multi-body gazetteer dataset for Mars, Moon, and Europa with instant search.
- [x] **Planetary Scale Bar & North Arrow**:
    - [x] Exact planetary physical distance calculation accounting for body radii and latitude distortion.
- [x] **Topographic Transect & Linked Map Cursor**:
    - [x] Bi-directional cursor linking driving synchronized crosshair marker on map track.
- [x] **Spatial POI Bookmarks & Multi-Body Navigation**:
    - [x] Pre-loaded scientific POIs across Mars, Moon, and Europa with JSON import/export.

## Phase 8: Planetary Geodesy, Astrodynamics & Publication Cartography (Completed)
- [x] **Astrodynamics & Interplanetary Trajectories (`TrajectoryEngine.js`, `TrajectoryPanel.js`)**:
    - [x] Heliocentric Hohmann transfer orbit solver between Earth, Mars, Venus, and Jupiter.
    - [x] Trans-Mars Injection ($\Delta v_1$), Mars Orbit Insertion ($\Delta v_2$), $C_3$ launch energy, and flight duration in days/months.
    - [x] Synodic launch window opportunities schedule and mission plan CSV export.
    - [x] Satellite mechanics: Vis-Viva orbital speed, planetary escape velocity, orbital periods, and Areostationary synchronous orbit geometry.
- [x] **Planetary Hypsometric Tinting & Scientific Colormaps (`ColorRampEngine.js`)**:
    - [x] Multi-stop colormap generator (`mola_rainbow`, `viridis`, `magma`, `coolwarm`, `topographic`, `grayscale`).
    - [x] 256-step RGB LUT generation and array-to-RGBA direct buffer colorization.
- [x] **Hillshade sun angles** (`HillshadeLayer`): Azimuth defaults to 45° (0–360) and elevation to 25° (0–90), matching the desktop shade stage.
- [x] **Investigate spike markers** (`InvestigateTool`): Named spikes use the desktop DataSpike defaults — circle, green fill, black outline, white 15px label — with circle/square style and show or hide controls.
- [x] **Time slider delay** (`TimeSlider`): Play waits the desktop movie delay, 1 second by default, adjustable from 0.5 to 5 seconds in 0.5 second steps. Changing it while playback is running pauses the slider.
- [x] **Ground track colors** (`GroundTrackLayer`): Centerlines are 3 pixels wide and blend from a start color to an end color. Both default to yellow, matching the desktop ground-track view.
- [x] **KRC point display** (`KRCPanel`): A simulation drops a named 8px point with the desktop defaults — white fill, black outline, white 12px label — and refuses a blank or duplicate name.
- [x] **Topographic Slope & Landing Site Hazard Analysis (`ContourLayer.js`)**:
    - [x] **Base elevation**: Contours start at a desktop-style base (default 0 m) and repeat every interval.
    - [x] Central difference numerical gradient estimator for terrain slope ($\theta^\circ$) and aspect facing directions ($\alpha^\circ$).
    - [x] Automated spatial safety categorization for lander/rover site certification.
- [x] **GIS Georeferencing & World File Engine (`ExportTool.js`)**:
    - [x] 6-line affine transformation world file generator and parser (`.pgw` / `.jgw`) for QGIS, ArcGIS, and GDAL interoperability.
    - [x] **Projection sidecar**: The world-file export also writes the desktop `.prj` sphere (mean radius in meters, inverse flattening 0).
    - [x] **Corner link table**: four desktop lines of pixel x, pixel y, longitude, and latitude for the current view.
- [x] **GIS Vector Well-Known Text (WKT) Serialization (`ShapeIO.js`)**:
    - [x] WKT geometry serializer and parser for Points, Linestrings, Polygons, and MultiPolygons.
- [x] **Planetary Spatial Proximity Search & Navigation (`geo.js`, `PlacesManager.js`)**:
    - [x] Nearest-feature spatial proximity search querying planetary landmarks within distance radius $R\text{ km}$.
    - [x] Forward destination point calculation (`computeDestinationPoint`) and cross-track / along-track distance solvers.
    - [x] Cumulative polyline length and closed polygon perimeter estimation.

## Phase 9: Comprehensive Documentation Portal & Website (Active)
- [x] **Interactive Documentation Web Portal (`docs/index.html`)**:
    - [x] Standalone, zero-build, responsive documentation website with dark titanium scientific styling.
    - [x] Interactive sidebar navigation with search filter across all 18 tools and layers.
    - [x] Mathematical equations, scientific background, and physical formulas for planetary science engines.
    - [x] Step-by-step user tutorials, workflows, and parameter references.
    - [x] Keyboard shortcuts cheat sheet and GIS export format specifications.
- [x] **Shipped planetary bodies (v0.13.0 — 26 Verified Worlds)**: Mars, Moon, Earth, Mercury, Venus, Phobos, Deimos, Ceres, Vesta, Jupiter, Io, Europa, Ganymede, Callisto, Saturn, Mimas, Enceladus, Tethys, Dione, Rhea, Titan, Iapetus, Phoebe, Triton, Pluto, and Charon (all HTTPS + CORS spacecraft mosaics; simulated Uranus/Neptune mosaics intentionally excluded).
- [ ] **Interactive Code & Live Tool Sandboxes**:
    - [ ] Embedded interactive calculation widgets for KRC, MCD, CSFD, and Astrodynamics in the docs portal.
- [ ] **Automated Doc Generator & API References**:
    - [ ] JSDoc-compatible API reference extraction for all `src/` ES modules.

## Phase 10: Core Hardening, Geodesy Unification & Accessibility (Completed, 2026-10-13)
- [x] **Universal Geodesy**: Exported authoritative `getPlanetaryRadius(body, type)` in `src/util/geo.js` supporting Mars, Moon, Earth, Europa; eliminated hardcoded Mars radius fallbacks across profile tools, gravity inspection, landing site calculations, and 3D globe models.
- [x] **Reproducible Spatial Sampling**: Replaced non-deterministic sampling with Mulberry32 seeded pseudo-random distribution keyed to polygon coordinates.
- [x] **Service Worker Hardening (v1.5.1)**: Isolated root shell caching and precached all 132 active application files.
- [x] **Artemis III Site Alignment**: Updated landing database to NASA's official October 2024 candidate exploration regions, updated launch date to NET 2027+, and purged cancelled VIPER references.
- [x] **Information Architecture**: Reorganized sidebar into 5 semantic categories (Measure & Inspect, Cartography & Geology, Planetary Data & Orbital Layers, Physical Models & Simulations [Modeled], Mission Planning & 3D Visualization).
- [x] **WCAG 2.1 AA Accessibility**: Full keyboard support (Enter/Space), ARIA buttons/controls, focus-trapped dialogs, 44x44px touch targets on info buttons, and screen-reader polite toasts.
- [x] **Scientific Data Provenance**: Watermark/badge indicating illustrative procedural textures in 3D viewer and multispectral ratio proxies in Band Math.
- [x] **Automated Test Runner**: Added `scripts/run_tests.py` verifying all unit tests pass with 0 failures.

## Phase 11: JMARS Desktop Parity — Geologic Patterns, Shapefiles, Command Palette & Mobile HUD (Completed, 2026-11-10)
- [x] **Geologic SVG Fill Patterns**: 6 planetary geologic unit patterns injected into Leaflet SVG `<defs>` and persisted in GeoJSON/Session exports.
- [x] **ESRI Shapefile Triad & Multi-Feature WKT I/O**: Pure browser binary `.shp` + `.shx` + `.dbf` export and `.shp` + `.dbf` / `.wkt` import alongside GeoJSON, CSV, KML, and desktop JMARS GML.
- [x] **Custom Attribute Table & Multi-Body Geodesic Buffering**: Dynamic custom attribute columns (`+ Column`) with XSS-safe inline editing, and planet-scaled geodesic buffers across Mars, Moon, Earth, and Europa.
- [x] **Independent Geodesic Azimuth & Perimeter**: Forward bearing ($0^\circ\text{–}360^\circ$) on polylines, perimeter on polygons, and `_exclusiveDrawOwner` draw isolation preventing `ShapeLayer` hijacking.
- [x] **Global `Ctrl+K` Command Palette & Mobile HUD Fix**: Unified Command & Navigation Palette (`QuickActions.js`) and responsive `#map-top-hud` placement resolving mobile 2D/3D overlap with `#status-bar`.

## Phase 12: Astronomical 3D Solar Ephemeris & 26-Body JMARS Solar System Expansion (Completed, 2026-11-11)
- [x] **Astronomical 3D Solar Ephemeris (`src/util/solarEphemeris.js`, `CesiumGlobe.js`, `ViewModeToggle.js`)**: Replaced the hardcoded fake `z = -0.15` (`+8.63°N`) directional vector and prime-meridian `0°E` noon trap with real IAU WGCCRE (Archinal et al., 2018) pole orientation + prime-meridian rotation + lunar libration + JPL J2000 Keplerian heliocentric orbits. Added explicit **`Terminator`** UI distinguishing **`Live UTC Ephemeris`** (`[Ephemeris]`, synced with `TimeSlider` $L_s$ and Earth `SkyAtmosphere`) from **`Local Hour [Model]`** (anchored to viewed longitude), plus smooth-ellipsoid vs baked-relief provenance disclosure.
- [x] **MarsTime Subsolar Longitude Fix (`MarsTime.js`, `TimeSlider.js`)**: Corrected `MarsTime.computeState().subSolarLon` per Allison & McEwen (2000) Eq. (20) & (24) (`180 - mtc * 15 - eotDeg`) and emitted `MarsTime.lsToDate()` from `TimeSlider.setLs()`.
- [x] **26-World JMARS Solar System Catalog (`jmars-config.js`, `geo.js`, `globeViewModel.js`, `BodySelector.js`, `URLStateEngine.js`)**: Added 22 verified spacecraft-mapped worlds across 7 `<optgroup>` planetary systems (Mercury, Venus, Phobos, Deimos, Ceres, Vesta, Jupiter, Io, Ganymede, Callisto, Saturn, Mimas, Enceladus, Tethys, Dione, Rhea, Titan, Iapetus, Phoebe, Triton, Pluto, Charon), IAU IAU oblate spheroid 3D ellipsoids, small-body camera zoom scaling, 56 new IAU landmarks, and Venera/Vega/Huygens landing sites.

## Phase 13: Mission JSMARS: Space Data Analysts (`/spacecamp/` & Live Firebase Leaderboard) (Completed, 2026-11-12)
- [x] **Isolated Subroute Architecture (`src/app-init.js`, `spacecamp/index.html`, `spacecamp/leaderboard/index.html`)**: Extracted shared `initJSMARSApp()` bootstrap so `/` remains untouched for planetary scientists while `/spacecamp/` delivers a docked 384 px wide-screen Mission Control side panel with strict English default and instant `EN | FR` switch (*Atelier numérique de planification de missions et d'analyse en télédétection*).
- [x] **5 Progressive Scientific Rounds (`SpaceCampEngine.js`, `spacecamp-missions.json` — 600 Max Points)**:
  - [x] Round 1 (`60 pts`): Moroccan Earth Observation land-cover classification on 10 m ESA Copernicus Sentinel-2 WMS (`earth_s2_cloudless`) + geodesic Measurement.
  - [x] Round 2 (`90 pts`): Mars MOLA laser altimetry target scanning (Olympus Mons & Valles Marineris with `SearchBar` spoiler filtering) + topographic profiling.
  - [x] Round 3 (`120 pts`): Jezero Crater to Nili Highlands Mars rover payload & multi-waypoint traverse planner scored against live USGS 128 ppd MOLA DEM slopes.
  - [x] Round 4 (`150 pts`): Artemis Lunar South Pole landing site evaluation integrated with `LunarSitePlanner` over real NASA LRO LOLA slope, solar, Earth comms, and PSR water-ice rasters.
  - [x] Round 5 (`180 pts`): Auto-unlocking Europa Conamara Chaos finale (`8.85°N, 86.15°E`) with 9 m/px Galileo SSI mosaic activation and vector/3D cartography.
- [x] **Tamper-Protected Live Firebase Scoreboard & AI CapCom (`database.rules.json`, `SpaceCampFirebase.js`, `SpaceCampCopilot.js`, `SpaceCampLeaderboardPage.js`)**: Unreadable per-player write secrets, case-insensitive unique callsigns with collision-free suggestions, in-app `🏆 Leaderboard` modal + standalone 1080p/4K Winner's Circle Podium dashboard, and telemetry-grounded `AI CapCom` with optional `gemini-3.8-flash` Interactions API integration.
- [x] **Unobstructed 3D Globe Right-Rail HUD & Geodesy Clamping (`ViewModeToggle.js`, `globeViewModel.js`, `CesiumGlobe.js`, `StatusBar.js`, `PlanetaryScaleBar.js`, `style.css`)**: Replaced the center-blocking 3D control rectangle with a right-edge monoline SVG icon rail (and mobile pill dock), contextual Terminator/Provenance popovers, live `jmars:globe-hover` status-bar telemetry, Cesium credit alignment, and `[-90°, +90°]` EPSG:4326 latitude clamping (`1,235` passing unit tests).

## Documentation & Process
- [x] **Documentation Portal**: Live web portal in `docs/index.html`.
- [x] **Release Notes**: Maintained in `docs/release-notes.md`.
- [x] **User Guide**: Maintained in `docs/user-guide.md`.
- [x] **Work Log**: Maintained in `docs/LOG.md`.
- [x] **Automated CI/CD**: 1,218 automated unit tests verifying 100% test pass via `scripts/run_tests.py` plus headless desktop/mobile E2E verification (`verification/test_localhost_full.py`).

## Lunar Base Site Planner (v0.10.0, 2026-10-12)
- [x] South pole LOLA site DEMs, slope, illumination, Earth visibility, PSR
- [x] Slope thresholds, flat-area finder, corridor profiles, blast buffers, horizon analysis
- [x] DXF/SVG import; OBJ/GeoTIFF/DXF/CSV/JSON export; live LOLA 5 m COG
- [ ] Longest continuous darkness (needs PGDA product on request)
- [ ] Boulder density (needs NAC-derived boulder maps)
- [ ] First-party proxy for PGDA COGs so more sites can stream instead of being bundled

## Post-Workshop To-Do: SpaceCamp Firebase & GCP Hardening (`tickets/2026-11-13_post-workshop-firebase-hardening.md`)
- [ ] Restrict `sounny-com` Browser API key HTTP referrers (`jsmars.sounny.com/*`, `jsmars-sounny.web.app/*`, `sounny-com.firebaseapp.com/*`, `localhost`) and lock allowed GCP API scopes
- [ ] Verify `sounny-com` Spark vs. Blaze billing alert (`$5` cap alert if Blaze)
- [ ] Optional: Add Firebase App Check (reCAPTCHA v3) to `SpaceCampFirebase.js` + RTDB enforcement to block scripted `curl` score/handle spam
