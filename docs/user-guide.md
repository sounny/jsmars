# JSMARS User Guide

Welcome to JSMARS, a web-based planetary GIS viewer.

## Getting Started
1. Open `index.html` in your browser.
2. The map will load centered on Mars (Lat 0, Lon 0). Use the grouped planetary body selector at the top of the sidebar (or press **Ctrl+K** and type a world's name) to switch across **26 verified Solar System worlds** organized into 7 planetary systems (*Inner Planets & Moon*, *Mars Moons*, *Asteroids & Dwarf Planets*, *Jupiter System*, *Saturn System*, *Neptune System*, and *Pluto System*).
3. Turn on **Panner View** under Display Overlays to show the overview map. The current view is a red outline with no fill. Click the overview to recenter the main map.

## Managing Layers
- **Add/Remove:** Use the buttons in the "Layer Manager" panel (top-right) to add layers from the available list or remove active layers.
- **Autoclose Add Layer:** Turn this on to close the available-layers list after a layer is added. The choice is remembered in this browser. It is off until you enable it.
- **Reset Layers:** Click **Reset Layers** and confirm to replace the active stack with the current body's default layer. Cancel leaves the stack unchanged.
- **Reload Saved Layers:** The first layer stack loaded for a body is kept in this browser. **Reload Saved Layers** restores that stack. Later additions stay in place until you reload.
- **Dock Layer Manager:** Drag the Layer Manager header to float it. **Dock Layer Manager** puts it back in the sidebar. The choice is remembered.
- **Find Layers Faster:** Use the **Filter available layers** search box to narrow long layer lists by name or ID.
- **Opacity:** Use the slider below each active layer name to adjust transparency.
- **Rename:** On an active layer, **Rename** opens **Change Layer Name**. Enter a new name, or leave the name blank to return to the default layer name. The custom name is shown as text.
- **Settings:** Double-click an active layer, press **Enter/Space** when the layer item is focused, or use the **⚙ settings button** to open its settings panel with metadata, attribution, and a quick opacity control.
- **Save and Load Layers:** In Session, **Save Layers...** downloads a JSON layer list. **Load Layers...** reads that list back onto the current body. Desktop `.jlf` files are Java archives and are refused. A list saved for another body is not loaded.

## Sessions
- **Save Session As:** In the Session panel, **Save Session As...** asks for a file name and downloads the current session JSON. A name you have already used from this browser asks before it is replaced. **Save Session** still downloads a new timestamped file.


## Tool Categories & Organization
The sidebar organizes 23 tools into 5 structured, accessible categories:
1. **📐 Measure & Inspect**: Point investigation, distance & area measurement, radial & linear elevation profiles, reproducible statistical sampling, and lat/lon coordinate grids.
2. **🌋 Cartography & Geology**: Crater counting with CSFD isochron dating, IAU planetary nomenclature, contour lines, dynamic hillshade relief, custom GeoTIFF upload, and vector shapes. Nomenclature can show or hide points and labels, recolor them (red points and white labels by default), and turn hover tips on or off.
2. **🌋 Cartography & Geology**: Crater counting with CSFD isochron dating, IAU planetary nomenclature, contour lines, dynamic hillshade relief, custom GeoTIFF upload, and vector shapes. Contour lines take a base elevation in meters (default 0) so the interval can start on that datum.
2. **🌋 Cartography & Geology**: Crater counting with CSFD isochron dating, IAU planetary nomenclature, contour lines, dynamic hillshade relief, custom GeoTIFF upload, and vector shapes. Hillshade starts at the desktop sun angles, azimuth 45° and elevation 25°, and both can be typed.
1. **📐 Measure & Inspect**: Point investigation, distance & area measurement, radial & linear elevation profiles, reproducible statistical sampling, and lat/lon coordinate grids. An investigate click also drops a named spike. The marker starts as an 8px green circle with a black outline, and the label is white at 15px. Circle or square, fill, outline, label color, label size, and show or hide are in the Investigate panel. A blank or duplicate name is refused.
2. **🌋 Cartography & Geology**: Crater counting with CSFD isochron dating, IAU planetary nomenclature, contour lines, dynamic hillshade relief, custom GeoTIFF upload, and vector shapes.
3. **🛰️ Planetary Data & Orbital Layers**: Spacecraft landing sites (including updated NASA Artemis III October 2024 candidate regions), USGS ODE instrument footprint browser (Stamp), Keplerian orbit ground tracks, and interplanetary transfer trajectory planning.
2. **🌋 Cartography & Geology**: Crater counting with CSFD isochron dating, IAU planetary nomenclature, contour lines, dynamic hillshade relief, custom GeoTIFF upload, and vector shapes.
3. **🛰️ Planetary Data & Orbital Layers**: Spacecraft landing sites (including updated NASA Artemis III October 2024 candidate regions), USGS ODE instrument footprint browser (Stamp), Keplerian orbit ground tracks, and interplanetary transfer trajectory planning. Landing ellipses can be filled, given a fill alpha, drawn with an outline from 1 to 5 (solid or dashed), and labeled with their axis sizes.
2. **🌋 Cartography & Geology**: Crater counting with CSFD isochron dating, IAU planetary nomenclature, contour lines, dynamic hillshade relief, custom GeoTIFF upload, and vector shapes.
3. **🛰️ Planetary Data & Orbital Layers**: Spacecraft landing sites (including updated NASA Artemis III October 2024 candidate regions), USGS ODE instrument footprint browser (Stamp), Keplerian orbit ground tracks, and interplanetary transfer trajectory planning. Stamp footprints can hide their outlines and use a chosen outline color, fill color, and fill alpha.
3. **🛰️ Planetary Data & Orbital Layers**: Spacecraft landing sites (including updated NASA Artemis III October 2024 candidate regions), USGS ODE instrument footprint browser (Stamp), Keplerian orbit ground tracks, and interplanetary transfer trajectory planning. Ground-track centerlines are 3 pixels wide and run from a start color to an end color. Both start as yellow. The tracks stay an approximate Keplerian model, not a live ephemeris.
4. **🔬 Physical Models & Simulations [Modeled]**: KRC 1D thermal conduction, MCD vertical atmospheric profiler, subsurface radar sounding, and multispectral mineral ratio proxies.
5. **🚀 Mission Planning & 3D Visualization**: Full-screen Lunar Base Site Planner (LOLA South Pole DEMs, slope hazards, blast buffers, DXF/SVG CAD site imports), 3D interactive globe and terrain viewer, Mars solar time slider, and publication cartographic map export. The time slider play control waits a **Time delay** between frames. It starts at 1 second and can be set from 0.5 to 5 seconds in steps of 0.5. Changing the delay while playback is running pauses it.
4. **🔬 Physical Models & Simulations [Modeled]**: KRC 1D thermal conduction, MCD vertical atmospheric profiler, subsurface radar sounding, and multispectral mineral ratio proxies. A KRC run also drops a named point: an 8px circle with a white fill and a black outline, and a white 12px label. Label sizes run from 10 to 18. A blank or duplicate name is refused. The temperatures remain a simulation.
5. **🚀 Mission Planning & 3D Visualization**: Full-screen Lunar Base Site Planner (LOLA South Pole DEMs, slope hazards, blast buffers, DXF/SVG CAD site imports), 3D interactive globe and terrain viewer, Mars solar time slider, and publication cartographic map export.

## Accessibility & Keyboard Navigation
- **Tool Accordions & Sections:** Every collapsible section header is fully keyboard accessible (`role="button"`). Press **Tab** to navigate and **Enter** or **Space** to toggle any tool panel open or closed.
- **Map navigation:** With the map focused, the arrow keys pan by half the current view. **Page Down** zooms in and **Page Up** zooms out, the same keys as the desktop Navigation menu. These keys stay idle while you are typing, while a sidebar control has focus, and while Investigate is active.
- **Center Window:** Right-click the map and choose **Center Window**. That point moves to the middle of the view and the zoom stays the same.
- **Zoom In / Zoom Out:** The buttons at the top right match the desktop tools. Turn one on, then click the map. That point becomes the center and the zoom steps in or out by one doubling of pixels per degree. At the zoom limit the view still recenters. Click the same button again to leave the tool.
- **Selection:** Press **Ctrl+Shift+D** or click **Selection** on the map to return to the pointer. The shortcut leaves Selection on if it is already selected.
- **Draw Profile:** Press **Ctrl+Shift+Z** to start a linear elevation profile, the desktop Draw Profile shortcut. Pressing it again leaves the tool selected.
- **Draw Shape:** Press **Ctrl+Shift+X** to start a polygon, the desktop Draw Shape shortcut. If a shape is already being drawn, the shortcut leaves that draw selected.
- **Resize Main View:** Click **Resize**, then drag a box on the map. The map fits that extent. **Undo** restores the previous center and zoom. Click **Resize** again or press **Escape** to cancel before the drag.
- **Dialogs & Modals:** The welcome modal and full-screen tools support **Escape** key dismissal and automated focus trapping.
- **Touch-Friendly Controls:** Popover buttons and mobile sheet controls feature expanded 44x44px minimum touch targets.
- **Screen Reader Notifications:** Status updates, PWA toasts, and copy-link confirmations announce politely via ARIA live regions.
- **View Log:** **View Log**, next to About, opens a read-only session log titled with the current time. **CLOSE** or Escape dismisses it. The log keeps warnings, errors, and body changes, and drops the oldest quarter of lines after 200.
- **Center of projection:** The status bar shows **Center of projection** as degrees and a hemisphere for the current map center. It updates when you pan or zoom.
- **Zoom & Center:** Right-click the map and choose a **Pix/Deg** step. The clicked point becomes the center and the zoom matches that pixels-per-degree step. Escape dismisses the menu.
- **View Entire Surface:** **View Entire Surface** fits the full map in the current window. Choose **Meridian centered (-180 to 180)** or **Meridian on left (0 to 360)**. Escape closes the menu.
- **Crater focus:** In Crater Counting, **Center on crater** pans to the latest crater and **Remove last crater** deletes it. Both stay disabled until a crater exists.
- **Location field:** Type `lat, lon` (for example `10 S, 20 W`) and press Enter or **Go**. The map recenters and keeps its zoom. Invalid text reports “Input error: Provided coordinates are not valid”. A latitude past +/-90 reports “Input error: Latitude may not exceed +/-90”.
- **Report a Problem:** **Report a Problem**, next to About, asks for an email and how to recreate the problem. **SEND** copies that report plus a local debug summary to the clipboard. It does not send the report anywhere by itself.
- **File Cache:** **Manage File Cache**, next to About, shows how many megabytes the browser cache is using. **CLEAN** deletes those cache files and leaves saved settings in place.
- **Longitude System:** Map Options → **Longitude System** shows the map center as Positive East 0 to 360, Positive East -180 to 180, Positive West 0 to 360, or Positive West -180 to 180. The choice is remembered in this browser.
- **Latitude System:** Map Options → **Latitude System** shows the map center as **Ocentric** or **Ographic**. Ographic uses the body ellipsoid. The choice is remembered in this browser.
- **JMARS Help:** **JMARS HomePage**, **JMARS News**, and **Video Tutorials** sit next to About. The tutorial list opens the published JMARS pages in a new tab.
- **Startup Layers:** **Select Startup Layers...** in the Layer Manager saves the checked layers for this body. They are restored the next time that body is shown.
- **Default time format:** Map Options → **Default time format** shows the current time as **ET** (`et:` seconds past J2000) or **UTC** (`utc:`). **Orbit+Offset** and **Sclk** stay labeled as needing a spacecraft clock. The choice is remembered in this browser.
- **Check for Updates:** **Check for Updates**, next to About, warns to save a session or layer file first. **CONTINUE** reloads the page. **CANCEL** leaves it open.
- **Check for Updates Schedule:** In Map Options, choose **Daily**, **Monthly** (30 days), **Never**, **On every start**, or **Weekly**. Opening the page records a check when one is due. **Never** leaves the last check time unchanged.
- **Memory Meter:** In Map Options, **Memory Meter** shows a status-bar bar for the JavaScript heap, as a percent of the heap limit. It stays off until you turn it on. Clicking the bar runs garbage collection only when the browser exposes it.
- **Network Settings:** In Map Options, **Network Settings** tests whether the browser can reach Google and `appserver.mars.asu.edu`. The browser uses the system proxy. JSMARS does not store a proxy host, username, or password.
- **Set Default Web Browser:** In Map Options, choose **New tab** or **This tab**. A web page cannot start another program, so the desktop `%URL%` command is not used. **CLEAR** returns the choice to **New tab**. **OK** saves it.
- **Set Default File Location:** In Map Options, enter a folder name. The browser still chooses the download folder. That name is added to the start of files saved from this page.

## Planetary Science Tools

### KRC Mars 1D Thermal Model
1. Open the **KRC Thermal Model** section under Tools.
2. Click **📍 Pick Location** and click on any point on Mars (or type latitude/elevation).
3. Adjust Thermal Inertia ($J\cdot m^{-2}\cdot K^{-1}\cdot s^{-1/2}$), Albedo, and Dust Opacity ($\tau$).
4. Click **Run Simulation** to solve the 1D heat diffusion equation. The panel is labeled **Model** — output is a client-side Kieffer-style simulation, not TES/THEMIS measurements.
5. Toggle between **Diurnal** temperature curves ($T(t)$), **Depth** subsurface profiles ($T(z)$), and **Seasonal** curves ($T(L_s)$). The primary curve is gold and the tick labels are white at 12px, matching the desktop chart. The temperatures remain a simulation.
6. Export simulation tables via **Export CSV** or save charts via **PNG**.

### 3D Globe
1. Use the **2D | 3D** control at the top of the map. 2D is the flat Leaflet map. 3D replaces it with a CesiumJS globe of the active body.
2. The globe uses the body's reference ellipsoid and drapes the imagery layer you have turned on (USGS, OpenPlanetary, NASA GIBS, or NASA Trek). **Elevation terrain is not loaded** — Olympus Mons will not stand above the surrounding plains. That is planned. The bottom-right attribution pill (`ⓘ`) or the **Globe Info** (`i`) button on the right-edge icon rail (bottom pill dock on mobile) opens the full imagery, ellipsoid, and elevation provenance popover.
3. Drag to orbit, scroll or use **+ / −** on the right-edge icon rail (or mobile bottom dock) to zoom, **Reset** to return to overview, and **Spin** to rotate. **Grid** draws a latitude/longitude overlay. **Terminator** opens a dismissible solar illumination popover beside the rail with two provenance-labeled modes: **Live UTC Ephemeris** (`[Ephemeris]`, computing the true subsolar point from JPL J2000 orbits + IAU WGCCRE body pole/rotation elements, synced with the Mars $L_s$ Time Slider or snapped to real-time UTC via **Now**) and **Local Hour [Model]** (`[Model]`, anchoring local solar hour `00:00–24:00` to your currently viewed longitude while keeping the body's true seasonal solar declination). Note that terminator shading applies to the smooth reference ellipsoid only (local crater shadows in tiles remain baked spacecraft illumination). Hovering or moving the 3D globe updates the bottom `#status-bar` live.
4. Switch back to **2D** to restore the place you were looking at in 3D.
5. Drawing, measuring, crater counting, profiles, and the other map tools stay in 2D. They are greyed out while 3D is open.

### Elevation profiles
1. Open **Profiles** under Tools and draw a line. The chart’s distance and elevation tick labels start white at 12px, matching the desktop chart.
2. **Distance ticks** and **Elevation ticks** recolor those labels. The elevations themselves are sampled from the selected height source.

### Mars Climate Database (MCD) Profiler
1. Open the **MCD Atmospheric Profiler** section under Tools.
2. Choose **1D Analytical Physics Model** (offline) or **LMD MCD v6.1 Live GCM**. Live fetch is a climate model, not a spacecraft profile; failures are labeled **Offline Fallback**.
3. Pick a location or specify coordinates, elevation, and local solar hour.
4. Click **Calculate Profile** to generate vertical profiles up to 50 km altitude.
5. Toggle between **Temp** $T(z)$, **Pressure** $P(z)$ (log scale), and **Wind** speed curves.
6. A successful profile also drops a named point: an 8px circle with a white fill and a black outline, and a white 12px label. The first name is **MCD Point 1**. Label sizes run from 10 to 18. A blank or duplicate name is refused. The profile remains a climate model, not a spacecraft measurement.

### Elevation Profiles
1. Open **Profiles** under Tools.
2. **Select width** sets the map line from 1 to 10 pixels. The default is 2, matching the desktop profile stroke.
3. **Linear Profile** draws a path. **Radial Profile** takes a center click and an edge click.
5. Toggle between **Temp** $T(z)$, **Pressure** $P(z)$ (log scale), and **Wind** speed curves. Each curve is gold and the tick labels are white at 12px, matching the desktop chart. The profile remains a model, not a spacecraft measurement.

### Crater Counting & CSFD Isochron Dating
1. Under **Crater Counting**, click **Start Crater Counting**.
2. Resize the ghost circle cursor using the mouse scroll wheel, and click to digitize craters. The preview shows the circle diameter, for example `100 km`, or metres when the circle is 500 m or smaller. **Outline width** runs from 1 to 5. Uncheck **Fill craters** for an outline only, or **Visible circle diameter value** to hide that label.
3. The integrated **CSFD Chart** plots cumulative size-frequency distribution ($N(>D)/\text{km}^2$) against Hartmann & Neukum isochron models ($10\text{ Ma} - 4.3\text{ Ga}$).
2. Resize the ghost circle cursor using the mouse scroll wheel, and click to digitize craters.
3. The integrated **CSFD Chart** plots cumulative size-frequency distribution ($N(>D)/\text{km}^2$) against Hartmann & Neukum isochron models ($10\text{ Ma} - 4.3\text{ Ga}$). The measured series is gold and the tick labels are white at 12px, matching the desktop chart. The isochrons keep their own colors.
4. The system calculates model surface age and geological epoch (Amazonian / Hesperian / Noachian).
5. **Craterstats .diam:** open **Craterstats .diam**, enter the header title and the counting area in square kilometers, then download the **2014 format** (`diameter lon lat`) or the **old format** (one diameter per line). These files match the desktop JMARS Craterstats export. The counting area is the value you type. It is not measured from the map.

### Educational Mineral-Index Visualizer
1. Open the **Mineral Index Visualizer** section under Tools.
2. Select a preset (e.g. **BD530 Ferric Iron**, **BD1900 Hydrated Clays**, **BD1500 Water Ice**, **THEMIS Olivine**) or enter a custom formula. These are CRISM-style teaching formulas over illustrative overlays — **not** per-pixel CRISM/THEMIS cubes.
3. Choose a colormap (**Viridis**, **Magma**, **Coolwarm**, **Jet**, **Rainbow**) and adjust color stretch.
4. Click **Apply Educational Overlay**. The panel is labeled **Model**.

### Subsurface Radar Sounder (simulation)
1. Open the **Subsurface Radar Sounder** section under Tools. The panel is labeled **Model**.
2. Choose an *illustrative* ground-track region (Planum Boreum, Planum Australe, Medusae Fossae, Utopia Planitia, or Europa ice-shell presets). These are not measured SHARAD/MARSIS/REASON radargrams.
3. Configure target dielectric permittivity ($\varepsilon_r$) and loss tangent ($\tan\delta$).
4. Click **Synthesize Radargram** and toggle between the **2D B-Scope** and **1D A-Scope**. Horizon lines start red and 1px wide. Width choices are 1–8. The plot stays a simulation. Use the PDS SHARAD/MARSIS archive links in the panel for observed data.
5. Export synthetic radargram tables via **Export Synthetic Radar CSV**.

### Interplanetary Trajectory & Astrodynamics Planner
1. Open the **Interplanetary Trajectory** section under Tools.
2. Select origin body (Earth, Mars, Venus) and destination body.
3. Click **Calculate Transfer Budget** to compute heliocentric Hohmann transfer orbits, Trans-Mars Injection ($\Delta v_1$), Mars Orbit Insertion ($\Delta v_2$), $C_3$ launch energy, and flight duration in days/months.
4. Inspect upcoming Earth-Mars synodic launch opportunities and export mission plans to CSV.

## Planetary Cartography & Overlays

### Main and panner marks
The main map shows a circled **M** at the bottom left. The panner shows a circled **P** at its top left. Under **Map Options**, **Hide M & P Icons** hides both marks. The choice is remembered in this browser.

### Planetary Lat/Lon Graticule Grid
- Toggle the **Lat/Lon Grid** in the sidebar to overlay adaptive planetary coordinate graticule lines. In **Tools → Lat/Lon Grid**, set **line width** from 1 to 10 (the desktop choices) and a **line color**. The equator and prime meridian draw one pixel thicker, up to 10.
- Toggle the **Lat/Lon Grid** in Map Options to overlay solid 10° parallels and meridians. Labels sit at the edge of the view: latitude reads N or S, and longitude reads east 0–360, such as `40°E` and `30°S`.
- Customize line color, opacity, major/minor divisions, and coordinate notation formats ($0^\circ-360^\circ\text{ E}$, $\pm 180^\circ$, $0^\circ-360^\circ\text{ W}$).
- **Visible on Panner:** When the Lat/Lon Grid is shown, the same major lines also draw on the Panner View. The checkbox starts on. Panner labels stay off.
- **Visible on 3D:** When the Lat/Lon Grid is shown, switching to the 3D globe also turns on the globe grid. The checkbox starts on.
- **Label Font and Color:** Set the coordinate label color and size. Labels start at 10px in the grid color.
- **Show Minor Labels:** Label the minor lat/lon lines. Minor labels start off.
- **Minor Line Color:** Set the minor grid line color. Minor lines keep their starting color until a color is chosen.
- **Minor Line Width:** Set the minor grid line width from 1 to 10. Minor lines start at width 1.
- **Label Outline:** Set the coordinate label outline color. Labels start with no outline.
- **Investigate Point:** Press **Ctrl+Shift+C** (or **Cmd+Shift+C**) to turn the Investigate Point tool on or off. The shortcut is ignored while typing in a field.
- **Minor Spacing:** When adaptive zoom spacing is off, set the minor grid spacing to a value that divides evenly into 90. Minor lines keep the current spacing until a spacing is chosen.

### Publication Cartography & GIS World File Export
- Under **Map Export**, export high-resolution publication-ready maps with neatline borders, coordinate tick labels, scale bars, and titles.
- Click **Export World File** to download a `.pgw` georeferencing sidecar and a `.prj` geographic coordinate system. The projection is a sphere of the body's mean radius in meters, matching the desktop georeference export, for QGIS, ArcGIS, and GDAL.
- Click **Export World File** to download `.pgw` or `.jgw` georeferencing sidecar files for direct import into QGIS, ArcGIS, and GDAL.
- Click **Export Link Table** to download the desktop four-corner table. Each line is pixel x, pixel y, longitude, and latitude. Pixel y grows upward, so the first line is the northwest corner of the current map view.

## Independent Geodesic Measurement (Distance, Azimuth, Area & Perimeter)
1. Open **Measurement** under **Measure & Inspect** in the sidebar.
2. Click **Distance** to draw a multi-segment polyline (computes planet-scaled geodesic length and initial forward **Azimuth** bearing $0^\circ\text{–}360^\circ$) or **Area** to draw a polygon (computes spherical **Area** and geodesic **Perimeter**).
3. Measurements stay strictly isolated from the **Shapes** layer. The table uses the desktop row height (28px), 13px type, and alternating row colors. The selected row is the desktop gray. Delete individual rows with **×**, or export to **GeoJSON** / **CSV**.

## Point Sampling
1. Open **Sampling** in the Tools list and click **Sample Point**, then click the map.
2. Numeric layer values are shown to five decimal places (`0.00000`), matching the desktop map readout. Layer names and returned values are shown as text.
## Custom GeoTIFF
1. Open **Custom GeoTIFF** in the Tools list and choose a local `.tif` file.
2. The layer opens at full opacity. **Ignore value** can stay blank. One number, such as `0`, hides that value in every band. A list such as `255,255,0` or `0,-,-` hides a color the way the desktop upload dialog does.
3. Measurements stay strictly isolated from the **Shapes** layer. Review values in the table, delete individual rows with **×**, or export to **GeoJSON** / **CSV**. **Export Table (.tab)** writes the visible columns as a tab-separated file, the same layout as the desktop table export.
2. Click **Distance**, or press **Ctrl+Shift+M** (the desktop Measure shortcut), to draw a multi-segment polyline (computes planet-scaled geodesic length and initial forward **Azimuth** bearing $0^\circ\text{–}360^\circ$). **Area** draws a polygon (computes spherical **Area** and geodesic **Perimeter**). The shortcut leaves Distance selected if it is already on.
3. Measurements stay strictly isolated from the **Shapes** layer. Review values in the table, delete individual rows with **×**, or export to **GeoJSON** / **CSV**.
4. A finished line also prints the desktop distance line on the status bar: `DISTANCE   |   10.00° = 100 KM  `. The degree and kilometer places follow the current pixels per degree.
4. While a distance line is still being drawn, the status bar shows the desktop distance line, such as `DISTANCE   |   10.00° = 593 KM  `. It clears when the draw stops.

## Drawing Shapes, Geologic Patterns & Shapefile/WKT I/O
1. Open the **Shapes** section under **Cartography & Geology** (or use the map draw toolbar).
2. Select a geometry tool: **Point**, **Line**, **Polygon**, **Circle**, or **Rectangle**. A finished line or polygon uses the desktop shape style: a white outline, a solid red fill, and a line width of 1.
2. Select a geometry tool: **Point**, **Line**, **Polygon**, **Circle**, or **Rectangle**. The shape name is drawn on the map in bold white at 16px with a black outline, matching the desktop label style. Renaming the shape in the table updates the label. The name is shown as text, including names that look like markup.
2. Select a geometry tool: **Point**, **Line**, **Polygon**, **Circle**, or **Rectangle**. A point is a 3px square with a red fill and a white outline, matching the desktop point size.
3. **Geologic Fill Patterns:** Right-click any polygon, circle, or rectangle on the map to open the **Style Editor** and apply stroke/fill colors, dash styles, and SVG geologic unit patterns (*Ejecta Blanket*, *Crater Material*, *Volcanic Plains*, *Fracture Zone*, *Layered Deposits*, *Chaos / Breccia*).
4. **Custom Attributes & Geodesic Buffers:** Click **+ Column** in the shape table toolbar to add custom attribute fields (double-click any cell to edit inline), or select a shape and click **Buffer** to generate a planet-scaled geodesic buffer polygon in kilometers.
5. **GIS Import / Export:** Import and export **GeoJSON**, **WKT (`.wkt`)**, **ESRI Shapefile triads (`.shp` + `.shx` + `.dbf`)**, **CSV**, **JMARS CSV**, **KML**, or desktop **JMARS GML (`.gml`)**. JMARS CSV is the desktop shape table: `longitude,latitude,Label:string` when every shape is a point, and a quoted `geometry` WKT column when a line or polygon is included. That WKT keeps coordinate precision, polygon holes, and multipart parts. A drawn circle is written as a polygon. A leading `# lon_dir = west` treats unsigned longitudes as west. The older **CSV** export keeps `id,type,latitude,longitude`. The GML file is the JMARS shape dialect (`<JMARS srsName="EPSG:4326">` with `gml:Point`, `gml:LineString`, and `gml:LinearRing` polygons). Coordinates are east longitude then latitude, and consecutive polygons share one `gml:Polygon` wrapper. Polygon holes are not written. Select both `.shp` and `.dbf` together when importing a shapefile to preserve all attribute columns. Shapes, patterns, and attributes are also saved inside JSMARS Session `.json` files.
4. **Custom Attributes & Geodesic Buffers:** Click **+ Column** in the shape table toolbar to add custom attribute fields (double-click any cell to edit inline), or select a shape and click **Buffer** to generate a planet-scaled geodesic buffer polygon in kilometers. A selected shape uses the desktop outline: yellow, with a line width of 3.
5. **GIS Import / Export:** Import and export **GeoJSON**, **WKT (`.wkt`)**, **ESRI Shapefile triads (`.shp` + `.shx` + `.dbf`)**, **CSV**, or **KML**. Select both `.shp` and `.dbf` together when importing a shapefile to preserve all attribute columns. Shapes, patterns, and attributes are also saved inside JSMARS Session `.json` files.

## Navigation & Quick Command Palette (`Ctrl+K`)
- **Quick Command Palette (`Ctrl+K` / `⌘+K`):** Click **Search / Cmd** at the top of the map or press **Ctrl+K** anywhere to jump to IAU landmarks (typo-tolerant fuzzy search), fly directly to coordinates, recall saved bookmarks, switch planetary bodies, toggle **2D | 3D**, or launch any science tool. Coordinates accept decimal degrees (`18.65, 226.2E`), degrees and decimal minutes (`18°39.0'N, 226.2°E`), and degrees, minutes, and seconds (`18°39'0"N, 133°48'0"W`).
- **Pan:** Click and drag the map.
- **Previous Place / Next Place:** The arrows at the top-right of the map step through the last 20 views for the current body. A quick pan or zoom within half a second stays one view. **Alt+Left** and **Alt+Right** do the same.
- **Quick Command Palette (`Ctrl+K` / `⌘+K`):** Click **Search / Cmd** at the top of the map or press **Ctrl+K** anywhere to jump to IAU landmarks (typo-tolerant fuzzy search), fly directly to `lat, lon` coordinates, recall saved bookmarks, switch planetary bodies, toggle **2D | 3D**, or launch any science tool.
- **Pan:** Click and drag the map, or press the **Pan** button (`Pan   Ctrl+⇧-P`) for the hand cursor. A middle-mouse drag also pans, then restores the previous tool.
- **Layer Manager:** Use **Show Layer Manager** on the map, or press **Ctrl+H**, to open the sidebar on the Layer Manager section.
- **Zoom:** Use the +/- buttons or your mouse wheel.
- **Coordinates:** View current latitude and longitude in the status bar. Click the format button to cycle **E180**, **E360**, **W360**, and **DMS**. Under **Map Options → Viewpoint**, switch **Planetocentric / Planetographic** (desktop ocentric → ographic, `atan(tan(lat) / (polar/equatorial)²)`) and east or west longitude. The status bar and the coordinate card use the same setting. The map itself stays planetocentric.
- **Zoom:** Use the +/- buttons, your mouse wheel, or the **PPD** menu on the map. That menu lists the desktop zoom steps in pixels per degree (1, 2, 4, 8, and so on). Choosing **32** matches the desktop startup zoom.
- **Overview map:** Open the bottom-right overview. The current view is a red outline, matching the desktop panner.
- **Reset Projection to 0N, 0E:** The **0N, 0E** button at the top-right of the map recenters on the equator and prime meridian and keeps the current zoom.
- **Coordinates:** View current Latitude/Longitude in the status bar. Click the format button to cycle between $E180$, $E360$, and $DMS$.
- **Coordinates:** View current Latitude/Longitude in the status bar. Click the format button to cycle between $E180$, $E360$, and $DMS$. Moving the pointer over the map also prints the desktop cursor line, such as `OCENTRIC  0°N, 10°E `. Southern latitudes use S, and longitude is east-positive from 0° to 360°.
- **Copy Window Bounds:** Click **Bounds** to copy the current view as `north south east west`, the same order as the desktop window-bounds line.
- **Map Viewpoints:** Use the Map Options panel to jump between Global Equirectangular, North Polar (Planum Boreum), and South Polar (Planum Australe) views.
- **North Arrow & Planetary Scale Bar:** View real-time physical scale bars calibrated to true planetary radii ($R_{\text{Mars}} = 3389.5\text{ km}$, $R_{\text{Moon}} = 1737.4\text{ km}$, $R_{\text{Europa}} = 1560.8\text{ km}$) with cosine latitude distortion. Under **Map Options → Display Overlays → Scale units**, switch **SI (km/m)** and **Imperial (mi/ft)**. The map bar and the status-bar scale use the same setting. Imperial lengths use the desktop factors `0.621371192` mi/km and `3280.83989376` ft/km.

## Desktop time field
Open **Mars Solar Time & Ephemeris** in the Tools list. The **Time** box accepts the desktop forms: a bare ephemeris number (`12345.5` or `et:10`), UTC (`2020-001T12:00:00`, `2020/01/01-12:00:00`, or `2020 JAN 01 12:00:00`), spacecraft clock (`ODY:1/12345.5`), and orbit (`100+1:02:03`). UTC is shown as an instant. Spacecraft clock and orbit stay labeled as such, because converting them to ephemeris time needs a clock kernel.
- **UI Theme:** In Map Options, open **UI Theme** and choose **Dark mode** or **Light mode**. JSMARS asks you to confirm. The new theme is saved and takes effect the next time you reload. Map imagery is unchanged.
- **Memory Settings:** In Map Options, open **Memory Settings** to see the memory the browser reports and the page heap in use. **SAVE** remembers a desktop-style `-Xmx` and `-Xss` choice in this browser profile. A browser does not apply those flags, and the reported heap limit stays the browser's own limit.
- **Export at higher resolution:** In Export Map, open **Export at higher resolution...**. Choose one of the next pixels-per-degree steps (2×, 4×, or 8× the current step), name a `.jpg` file, and press **OK**. Checked, the JPEG grows with that step, so shapes and labels grow with it. Unchecked, the JPEG stays at the current view size. The capture uses the map on screen, and the long edge stays within 4096 pixels.
- **Undo Entire Surface Resize:** **Resize to View Entire Surface** fits the whole body and remembers the center and zoom. **Undo Entire Surface Resize** puts that view back once, then waits until the next entire-surface fit.
- **About:** In Map Options, **About** opens the JSMARS name, version 0.14.0, and a link to the About page. The map stays open.
- **Autosave:** Every 5 minutes, and when the page closes, JSMARS keeps a backup of the body, layers, and map view in this browser. In **Session**, **Restore Autosave** puts that backup back. Bookmarks already stay saved as you edit them. After 3 failed backups, autosave stops and asks you to use **Save Session**.
- **Restore Zoom on Selection:** Under Saved Views, this option is off by default, matching desktop JMARS. Choosing a bookmark then pans to that place and keeps the current zoom. Turn it on to also apply the zoom saved with the bookmark.
- **Export to CSV:** Under Saved Views, **Export to CSV** downloads the bookmarks. Columns are east longitude, latitude, name, zoom, and body. Desktop labels, pixels-per-degree, and projection center are not stored on these bookmarks.
- **Edit Bookmark:** Under Saved Views, **Edit** opens the bookmark name and place. Save stores the new name. An empty name is rejected. Desktop menu labels are not stored on these bookmarks.
- **Search Bookmarked Places:** Under Saved Views, type a name, body, or coordinates to filter the bookmark list. Clear the field to show every saved view again.
- **Bookmark labels:** Under Saved Views, **Labels** stores a comma-separated list for that bookmark. Labeled bookmarks are grouped under those labels. Bookmarks with no labels stay at the end of the list.
- **Unique bookmark names:** Saving a bookmark whose name matches an existing bookmark, ignoring case, replaces that bookmark with the current view.
- **Confirm Bookmark Deletion:** Deleting a saved view asks for confirmation and names that bookmark. Cancel leaves the bookmark in the list.
- **Bookmark tooltip:** Hover a saved view to see its location, zoom, body, and name. Click the saved view to go to that place.
- **Bookmark Current Place (`Ctrl+P` / `⌘+P`):** Press **Ctrl+P** to save the current map view as a bookmark. The shortcut asks for a name, the same way **Save** does.
- **Bookmark name:** Saving a bookmark with a blank name shows **Bookmark name cannot be empty** and does not save the bookmark.
- **Bookmark name:** A bookmark name cannot contain `/` or `\`. Saving such a name shows **Name may not contain path separator** and does not save the bookmark.
- **Bookmarks by body:** Saved views lists only the bookmarks for the current body. Switching bodies shows that body's bookmarks. Export writes the current body's bookmarks.
- **Bookmark order:** Saved views are listed by name, ignoring case. JSON export uses the same order.
- **Default bookmark name:** Saving a view starts with the current latitude and longitude, in Lat, Lon order.
- **Restore Projection on Selection:** Saved views remember the viewpoint. With this option on, selecting a bookmark restores that viewpoint. The option starts on.
- **Recent:** Saved Views lists the last 20 map views for the current body, newest first. Choosing one restores that center and zoom. A pan or zoom within half a second stays one view.
- **North Arrow & Planetary Scale Bar:** View real-time physical scale bars calibrated to true planetary radii ($R_{\text{Mars}} = 3389.5\text{ km}$, $R_{\text{Moon}} = 1737.4\text{ km}$, $R_{\text{Europa}} = 1560.8\text{ km}$) with cosine latitude distortion.
- **Confirm on exit:** The **Confirm on exit** control on the map is off by default. Turn it on to have the browser ask before leaving the page. The choice is remembered in this browser.
- **Ruler Color:** Under **Map Options → Display Overlays**, set the map scale bar color. The bar keeps its starting look until a color is chosen.
- **Label Alignment:** Under **Map Options → Display Overlays**, place the scale label above or below the bar, and align it left, center, or right. The label starts above the bar and centered.
- **Tick Count:** Under **Map Options → Display Overlays**, set the scale bar tick count from 0 to 25. Ticks appear when the count is at least 2. The count starts at 0.
- **Label Font:** Under **Map Options → Display Overlays**, set the scale label size. The label starts at 10px.
- **Ruler Length %:** Under **Map Options → Display Overlays**, set the map scale bar length from 0 to 100 percent of the map width. The ruler starts at 20%.
- **Label Color:** Under **Map Options → Display Overlays**, set the scale label color. The label keeps its starting color until a color is chosen.
- **Label Outline:** Under **Map Options → Display Overlays**, set the scale label outline color. The label starts with no outline.

## Troubleshooting
- **"Loading map data..." stuck?** The map server might be slow or down. Try refreshing the page.
- **Missing Layers?** Check your internet connection; layers are fetched dynamically from USGS/OpenPlanetary.


## Lunar Base Site Planner

Open **Lunar Base Site Planner** in the sidebar and press **Open Site Planner**. Pick a south pole site, choose a thematic layer (slope hazard, solar or Earth visibility, PSR, roughness proxy, elevation), set your slope thresholds, and use the tool bar: Inspect, Corridor, Place pad, Horizon, Place CAD, Export window. Import DXF/SVG plans and export OBJ, GeoTIFF, DXF, CSV or a plan JSON. Press Esc or the close button to return to the main map. Full guide: [lunar-site-planner.md](lunar-site-planner.md).

## Mission JSMARS: Space Data Analysts (`/spacecamp/`)

Open `https://jsmars.sounny.com/spacecamp/` to launch **Mission JSMARS: Space Data Analysts** (*Atelier numérique de planification de missions et d'analyse en télédétection*), an interactive 5-round Earth Observation and Planetary GIS game built on top of the full JSMARS scientific suite while leaving the root `/` scientific viewer untouched.

- **Docked Wide-Screen Side Panel:** Co-docks a collapsible 384 px Mission Control panel on the right edge (`›` / `‹`), keeping 100% of the map and all 23 JSMARS tools open on the left.
- **Language Toggle (`EN | FR`):** Defaults to English on load with a one-click French toggle saved in a browser cookie.
- **1-Hour Event Budget & Evergreen Solo Play:** Paced for a 60-minute classroom workshop (**5 min** Intro Slides, **5 × 5 min** Trails = **25 min** core play, **5 min** Winner's Circle Podium, plus **25 min** buffer for setup, transitions, and questions), while remaining playable solo any day of the year. Claim a unique callsign (saved via cookie with `⇄` shared-PC switching, automatic collision suggestions, and live Firebase Realtime Database sync).
- **5 Progressive Rounds (5 Min Each · 600 Max Points):**
  1. **Round 1 (~5m · 60 pts) - Earth Observation:** Classify 4 real Moroccan satellite targets on 10 m ESA Copernicus Sentinel-2 imagery (Middle Atlas Cedar Forest, Ben Guerir Urban Corridor, Doukkala Irrigated Cropland, Erg Chebbi Sahara Dunes) + geodesic Measurement.
  2. **Round 2 (~5m · 90 pts) - Mars Laser Altimetry:** Switch to Mars, stack MOLA Colorized Elevation, scan Olympus Mons and Valles Marineris, and slice a MOLA topographic cross-section.
  3. **Round 3 (~5m · 120 pts) - Mars Rover Traverse Planning:** Select JSMARS payload planning tools and plot a multi-waypoint rover route from Jezero Crater Floor (`18.38°N, 77.58°E`) to the Nili Carbonate Highlands (`18.72°N, 76.95°E`) scored against live USGS 128 ppd MOLA DEM slopes.
  4. **Round 4 (~5m · 150 pts) - Artemis Lunar South Pole Siting:** Open the Lunar Base Site Planner (`85°S-90°S`) and click real NASA LRO LOLA slope, solar illumination, Earth radio visibility, and PSR water-ice rasters to engineer and score an Artemis landing site.
  5. **Round 5 (~5m · 180 pts) - Europa Ocean World Finale:** Auto-unlocks after scoring in 3 trails (or 15 minutes) to scan Conamara Chaos (`8.85°N, 86.15°E`), activate the 9 m/px Galileo SSI mosaic, and map fractured ice rafts or inspect the 3D Globe.
- **AI CapCom (`✨ AI CapCom`):** Provides live telemetry-grounded Socratic guidance out of the box, with optional local-session Gemini API key support (`gemini-3.8-flash` via `/v1beta/interactions`).
- **Live Leaderboard & Winner's Circle:** Click **`🏆 Leaderboard`** inside the side panel or open the standalone 1080p/4K projector dashboard at `https://jsmars.sounny.com/spacecamp/leaderboard/` (`Live Today` vs `All-Time` filters, Top 3 Podium, and Specialist Mission Commendations).

