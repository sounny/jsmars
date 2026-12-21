# JSMARS Release Notes

## JMARS CSV shape files
**Date:** 2026-12-14

### Highlights
- **Shapes** can read and write the desktop JMARS CSV shape file (`FeatureProviderCSV`). Point files use `longitude,latitude` and `Label:string`, with coordinates printed like `DecimalFormat("#.#####")`. A line or polygon switches the file to a `geometry` WKT column. Geometry WKT keeps coordinate precision, polygon holes, and multipart parts. Imported lines are polylines, and a drawn circle is written as a polygon. `# lon_dir = west` and `E`/`W`/`N`/`S` suffixes are honored on import. The existing CSV export is unchanged. Service worker shell cache is `jsmars-shell-v1.8.149`.

## Unreleased — Investigate shortcut

- **Investigate shortcut**: Ctrl+Shift+C toggles the Investigate Point tool. Shell cache `jsmars-shell-v1.8.137`.

## JMARS GML shape import and export
**Date:** 2026-12-14

### Highlights
- **Shapes** can read and write the desktop JMARS GML dialect from `edu.asu.jmars.util.GML`: points, lines, and polygon rings, with the `gml:id` and `gml:description` attributes and float coordinates printed like `DecimalFormat("#.######")`. Consecutive polygons stay inside one `gml:Polygon`, matching `GML.File.write`. Service worker shell cache is `jsmars-shell-v1.8.11`.

## Craterstats .diam export
**Date:** 2026-12-14

### Highlights
- **Crater counting** can write the two desktop JMARS Craterstats files (`FeatureProviderDIAM` and `FeatureProviderDIAM2014`): an older one-diameter-per-line `.diam`, and the 2014 `diameter lon lat` block. The header title and study area in km² are entered in the crater table, the same way the desktop asks for them before saving. Service worker shell cache is `jsmars-shell-v1.8.10`.

## Unreleased — Scale bar SI / Imperial units

- **Scale units** (`PlanetaryScaleBar`, `StatusBar`, Display Overlays): the map scale bar and the status-bar scale can switch between **SI (km/m)** and **Imperial (mi/ft)**, matching the desktop scale layer (`ScaleLView` factors `0.621371192` mi/km and `3280.83989376` ft/km). Default remains SI. Shell cache `jsmars-shell-v1.8.14`.

## Unreleased — Planetographic latitude readout

- **Ocentric / Ographic** (`ProjectionManager`, `StatusBar`): Map Options can show planetographic latitude on the coordinate card and the status bar. The conversion is the desktop one, `atan(tan(lat) / (polar/equatorial)²)`, using the body's radii. Longitude **W360** is on the status-bar cycle and follows the same panel. Map positions stay planetocentric. Shell cache `jsmars-shell-v1.8.16`.

## Unreleased — Graticule line width and color

- **Lat/Lon Grid** (`GridLayer`, `GridPanel`): major graticule lines use a desktop line width of 1–10 and a chosen `#rrggbb` color. The equator and prime meridian are one pixel thicker, capped at 10. Labels are built with `textContent`. Shell cache `jsmars-shell-v1.8.17`.

## Unreleased — Crater display settings

- **Crater outline, fill, and diameter label** (`CraterLayer`, `craterDisplay.js`): Crater Counting matches the desktop outline width (1 to 5, step 0.5, default 2), the fill checkbox, and the preview diameter string (`100 km` above 500 m, otherwise metres, half-even to two places). Shell cache `jsmars-shell-v1.8.19`.

## Unreleased — Profile line width

- **Profile line width** (`RadialProfileTool`, `EnhancedProfileTool`, `profileLineWidth.js`): Profiles has the desktop **Select width** control, integers 1 through 10. The default stays 2. It restyles radial lines, the radius preview, the linear draw stroke, and lines already on the map. Shell cache `jsmars-shell-v1.8.20`.

## Unreleased — Nomenclature display

- **Nomenclature points, labels, and tips** (`NomenclatureLayer`, `NomenclatureTool`): The layer can hide points, hide labels, recolor them, and turn hover tips on or off. Defaults match the desktop: red points, white labels, both shown, tips on. A tip reads like `Olympus Mons  (18.65°, 226.2°,  624 km) ` plus the origin. Names are set with `textContent`. Map Options Feature Labels and the nomenclature tool draw one shared set of markers. Shell cache `jsmars-shell-v1.8.22`.

## Unreleased — Landing site display

- **Landing ellipse display** (`LandingSitesLayer`): Fill sites, fill alpha (0–255, default 150), outline thickness 1–5 (default 2), solid or dashed outline (dashed by default), and visible site axes. An axis label reads like `140km x 50km`. Names and descriptions are set with `textContent`. Shell cache `jsmars-shell-v1.8.23`.

## Unreleased — Stamp outline display

- **Stamp outlines and fill** (`StampLayer`, `StampQueryPanel`): Hide stamp outlines, and set outline color, fill color, and fill alpha (0–255). Defaults match the desktop color combo: outline and fill are `Color.blue.darker()` (`#0000b2`), and fill alpha starts at 0. Product ids are set with `textContent`. Shell cache `jsmars-shell-v1.8.24`.

## Unreleased — Contour base elevation

- **Contour base** (`ContourLayer`, `ContourPanel`): A Base field sets the elevation datum in meters. Contours fall on that base and every interval after it. The default base is 0, matching the desktop contour stage. Shell cache `jsmars-shell-v1.8.25`.

## Unreleased — Hillshade sun angles

- **Hillshade azimuth and elevation** (`HillshadeLayer`, `HillshadePanel`): The sun starts at azimuth 45° and elevation 25°, matching the desktop shade stage. Each angle can be typed or dragged. Azimuth is clamped to 0–360 and elevation to 0–90. A blank or non-numeric entry keeps the previous angle. Shell cache `jsmars-shell-v1.8.26`.

## Unreleased — Investigate spike markers

- **Investigate spikes** (`InvestigateTool`): A click while Investigate is active drops a named marker as well as the probe popup. The default name is `Spike 0`, then `Spike 1`, and so on. The marker is an 8px circle with a green fill (`#00ff00`) and a black outline. The label is shown, white, and 15px. Style can be Circle or Square. Fill, outline, and label color can be changed, the label size is 10–20, and the marker or label can be hidden. A blank name or a name already in use is refused and no marker is added. Spike names are written with `textContent`. Shell cache `jsmars-shell-v1.8.27`.

## Unreleased — Time slider delay

- **Mars time slider delay** (`TimeSlider`): Play waits a **Time delay** between frames, matching the desktop map-slider movie control. The delay starts at 1 second and accepts 0.5 through 5 seconds in steps of 0.5. A blank or other value keeps the previous delay. Changing the delay while playback is running pauses it. Shell cache `jsmars-shell-v1.8.28`.

## Unreleased — Ground track colors

- **Ground track start and end color** (`GroundTrackLayer`, `GroundTrackPanel`): The centerline is 3 pixels wide, matching the desktop ground-track stroke. It runs from a start color to an end color. Both begin as yellow (`#ffff00`). The blend uses the desktop shortest-path HSB mix. A non-hex entry keeps the previous color. Track names in the popup are set with `textContent`. The tracks remain an approximate Keplerian model, not a live ephemeris. Shell cache `jsmars-shell-v1.8.29`.

## Unreleased — KRC point display

- **KRC data points** (`KRCPanel`): Running the thermal simulation drops a named point on the map. The first name is `KRC Point 1`. The marker is an 8px circle with a white fill and a black outline. The label is shown, white, and 12px. Label sizes are 10–18. Fill, outline, and label color can be changed, and the point or the label can be hidden. A blank name or a name already in use is refused, with the desktop message “Name must be unique.” Names are written with `textContent`. The temperatures remain a client-side simulation. Shell cache `jsmars-shell-v1.8.30`.

## Unreleased — MCD point display

- **MCD data points** (`MCDPanel`): Calculating an atmospheric profile drops a named point on the map. The first name is `MCD Point 1`. The marker is an 8px circle with a white fill and a black outline. The label is shown, white, and 12px. Label sizes are 10–18. Fill, outline, and label color can be changed, and the point or the label can be hidden. A blank name or a name already in use is refused, with the desktop message “Name must be unique.” Names are written with `textContent`. The profile remains a climate model. Shell cache `jsmars-shell-v1.8.31`.

## Unreleased — Radar horizon style

- **Radar horizons** (`RadarChart`): Synthetic horizon lines use the desktop stamp-horizon defaults. The color starts red (`#ff0000`). The width starts at 1 and can be 1–8. Changing either redraws the model radargram. The plot remains a simulation, not an observed SHARAD, MARSIS, or REASON product. Shell cache `jsmars-shell-v1.8.32`.

## Unreleased — Panner view outline

- **Panner** (`Panner`): The overview rectangle matches the desktop panner. It is a red (`#ff0000`) hairline outline with no fill. Clicking the overview still recenters the main map. Shell cache `jsmars-shell-v1.8.33`.

## Unreleased — Profile chart tick colors

- **Profile chart** (`ProfileChart`): Distance and elevation tick labels use the desktop chart color, white (`#ffffff`), at 12px. **Distance ticks** and **Elevation ticks** recolor the domain and range labels. A non-hex color is ignored. Shell cache `jsmars-shell-v1.8.34`.

## Unreleased — KRC chart style

- **KRC chart** (`KRCChart`): The primary temperature curve uses the desktop plot color, gold (`#f9c062`). Axis tick labels are white at 12px. The subsurface 10 cm curve stays a separate color so the two temperatures can be told apart. Results remain a client-side simulation. Shell cache `jsmars-shell-v1.8.35`.

## Unreleased — MCD chart style

- **MCD chart** (`MCDChart`): Temperature, pressure, and wind profiles use the desktop plot color, gold (`#f9c062`). Axis tick labels are white at 12px. The profile remains a model, not a spacecraft measurement. Shell cache `jsmars-shell-v1.8.36`.

## Unreleased — CSFD chart style

- **CSFD chart** (`CSFDChart`): The measured crater series uses the desktop plot color, gold (`#f9c062`). Axis tick labels are white at 12px. Isochron overlays keep their own colors. Shell cache `jsmars-shell-v1.8.37`.

## Unreleased — Desktop shape style

- **Shapes** (`shapeStyle.js`): A finished line, polygon, circle, or rectangle uses the desktop shape style. The outline is white, the fill is solid red, and the line width is 1. Measurement and sampling drawings are left unchanged. Shell cache `jsmars-shell-v1.8.38`.

## Unreleased — Shape labels

- **Shape labels** (`shapeLabel.js`): The shape name is drawn on the map in bold white at 16px with a black outline, matching the desktop label style. Renaming the shape updates the label. Names are assigned as text. Shell cache `jsmars-shell-v1.8.39`.

## Unreleased — Selected shape outline

- **Shape selection** (`shapeSelection.js`): A selected shape uses the desktop outline, yellow (`#ffff00`) at line width 3. Choosing another shape restores the previous outline. Shell cache `jsmars-shell-v1.8.40`.

## Unreleased — Shape point size

- **Shape points** (`shapePoint.js`): The Point tool draws a 3px square with a red fill and a white outline, matching the desktop point size. Lines and polygons are left unchanged. Shell cache `jsmars-shell-v1.8.41`.

## Unreleased — DMS coordinate search

- **Location search** (`coordinateQuery.js`): The search box, command palette, and places parser accept the desktop location-bar formats: decimal degrees, degrees and decimal minutes, and degrees, minutes, and seconds, with N/S/E/W. A pair that cannot be read as latitude first is tried as longitude first. Shell cache `jsmars-shell-v1.8.42`.

## Unreleased — PPD zoom

- **Zoom** (`zoomPpd.js`): The map has the desktop zoom list, in pixels per degree: 1, 2, 4, and the rest of the powers of two through 2^20. Choosing a step sets that many screen pixels per degree. The menu shows the nearest step after a +/- or wheel zoom. Shell cache `jsmars-shell-v1.8.43`.

## Unreleased — Overview map outline

- **Overview map** (`minimapOutline.js`): The bottom-right overview draws the current view in red with a hairline stroke and no fill, matching the desktop panner. Shell cache `jsmars-shell-v1.8.44`.

## Unreleased — Georeference projection file

- **Map export** (`georeferencePrj.js`): Export World File also downloads a `.prj` geographic coordinate system. The body is a sphere of mean radius in meters with inverse flattening 0, matching the desktop georeference export. Shell cache `jsmars-shell-v1.8.45`.

## Unreleased — Sample value readout

- **Point sampling** (`sampleValue.js`): Numeric layer values in the sample popup and table use the desktop five-decimal readout (`0.00000`, half-even). Layer names and returned values are inserted as text. Shell cache `jsmars-shell-v1.8.46`.

## Unreleased — GeoTIFF opacity and ignore value

- **Custom GeoTIFF** (`geotiffDisplay.js`): Uploaded layers open at full opacity. The Ignore value field accepts a blank, a single number, or a per-band list (`255,255,0`, `0,-,-`) and draws matches transparent, matching the desktop upload dialog. Shell cache `jsmars-shell-v1.8.47`.

## Unreleased — Measurement table style

- **Measurement table** (`measureTableStyle.js`): Rows are 28px tall in 13px type, with the desktop alternating row colors. The selected row uses selection gray `rgb(126, 132, 153)`. Shell cache `jsmars-shell-v1.8.48`.

## Unreleased — Desktop time field

- **Mars time** (`timeField.js`): The solar-time panel accepts desktop ET, UTC, spacecraft-clock, and orbit strings. UTC is shown as an instant. SCLK and orbit are recognized and labeled, because ephemeris conversion needs a clock kernel. Shell cache `jsmars-shell-v1.8.49`.

## Unreleased — Georeference link table

- **Export Map** (`georefLinkTable.js`): **Export Link Table (.txt)** writes the desktop four-corner table for the current view. Pixel y grows upward, and the corners match the world-file bounds. Shell cache `jsmars-shell-v1.8.50`.

## Unreleased — Recent places

- **Map** (`viewHistory.js`): Previous Place and Next Place sit at the top-right of the map. Each body keeps the last 20 center-and-zoom views. Pans and zooms within 500 ms share one view. Alt+Left and Alt+Right step through them. Shell cache `jsmars-shell-v1.8.51`.

## Unreleased — Measurement table export

- **Measurement** (`tableExport.js`): **Export Table (.tab)** writes the visible measurement columns as tab-separated text with a header row. The delete column is omitted. Shell cache `jsmars-shell-v1.8.52`.

## Unreleased — Reset projection

- **Map** (`resetProjection.js`): **0N, 0E** recenters the map on the equator and prime meridian and keeps the current zoom. Shell cache `jsmars-shell-v1.8.53`.

## Unreleased — Graticule labels

- **Lat/Lon Grid** (`GraticuleLayer.js`): The overlay lines are solid. Each 10° line is labeled at the edge of the view. Latitude uses N and S. Longitude is east 0–360. Shell cache `jsmars-shell-v1.8.55`.

## Unreleased — Map navigation keys

- **View → Navigation**: Arrow keys move the map center by half the current view. Page Down zooms in and Page Up zooms out. Typing, sidebar focus, and the Investigate tool leave the keys idle. Shell cache `jsmars-shell-v1.8.56`.

## Unreleased — Center Window

- **Map menu**: Right-click the map and choose **Center Window** to move that point to the middle of the view. The zoom stays the same. Shell cache `jsmars-shell-v1.8.57`.

## Unreleased — Zoom In and Zoom Out click tools

- **Toolbar**: Zoom In and Zoom Out sit at the top right of the map. A click recenters on that point and steps the zoom by one doubling of pixels per degree. At the zoom limit the view still recenters. Shell cache `jsmars-shell-v1.8.58`.

## Unreleased — Cursor status line

- **Status bar**: Moving the pointer over the map shows the desktop cursor line, `OCENTRIC  <latitude>°N, <longitude>°E `. Latitude is planetocentric and rounded to a thousandth of a degree. Longitude is east-positive, wrapped to 0–360. Southern latitudes use S. Shell cache `jsmars-shell-v1.8.60`.

## Unreleased — Pan tool

- **Map**: A **Pan** button (`Pan   Ctrl+⇧-P`) selects the hand cursor. Dragging with the middle mouse button pans the map with the pointer and restores the previous tool on release. Shell cache `jsmars-shell-v1.8.62`.

## Unreleased — Show Layer Manager

- **View**: **Show Layer Manager** opens the sidebar and expands the Layer Manager section. **Ctrl+H** is the desktop accelerator. Shell cache `jsmars-shell-v1.8.63`.

## Unreleased — Confirm on exit

- **Options**: **Confirm on exit** is off by default. Turning it on asks the browser to confirm before the page is left. The legacy prompt text is `Exit JSMARS ?`. The choice is stored in this browser. Shell cache `jsmars-shell-v1.8.64`.

## Unreleased — Measure shortcut

- **Tools**: **Ctrl+Shift+M** selects the distance tool, the same accelerator as the desktop Measure command. Pressing it again leaves the tool selected. The Distance button tooltip reads `Measure   Ctrl+⇧-M`. Shell cache `jsmars-shell-v1.8.65`.

## Unreleased — Main and panner marks

- **Map**: The main view shows a circled **M** at the bottom left, and the panner shows a circled **P** at its top left, matching the desktop view marks. **Map Options → Hide M & P Icons** hides both and remembers the choice. Shell cache `jsmars-shell-v1.8.66`.

## Unreleased — Selection tool

- **Tools**: **Ctrl+Shift+D** returns to the pointer, the same accelerator as the desktop Selection command. The map **Selection** button starts selected. Choosing Distance (or another draw tool) clears it, and the shortcut selects it again. Shell cache `jsmars-shell-v1.8.67`.

## Unreleased — Draw Profile shortcut

- **Tools**: **Ctrl+Shift+Z** selects the linear profile tool, the same accelerator as the desktop Draw Profile command. Pressing it again leaves the tool selected. The Linear Profile button tooltip reads `Draw Profile   Ctrl+⇧-Z`. Shell cache `jsmars-shell-v1.8.68`.

## Unreleased — Draw Shape shortcut

- **Tools**: **Ctrl+Shift+X** starts a polygon, the same accelerator as the desktop Draw Shape command. If a shape is already being drawn, the shortcut leaves that draw selected. The polygon button tooltip reads `Draw Shape   Ctrl+⇧-X`. Shell cache `jsmars-shell-v1.8.69`.

## Unreleased — Autoclose Add Layer

- **Layers**: **Layer Manager → Autoclose Add Layer** closes the available-layers list after a layer is added, matching the desktop option. It stays off until enabled, and the choice is remembered in this browser. Shell cache `jsmars-shell-v1.8.70`.

## Unreleased — Resize Main View

- **Map**: **Resize** arms a drag box. Releasing a box fits the map to that extent, matching the desktop Resize View tool. **Undo** restores the previous center and zoom. Escape or a second click cancels before the drag. Shell cache `jsmars-shell-v1.8.71`.

## Unreleased — Copy Window Bounds

- **Map**: **Bounds** copies the current view as `north south east west`, the same order as the desktop Copy Window Bounds command. A status line confirms the copy. Shell cache `jsmars-shell-v1.8.72`.

## Unreleased — Reset Layers

- **Layers**: **Reset Layers** asks “Are you sure you want to reset the layers?” and then restores the current body's default layer. Cancel leaves the stack unchanged. Shell cache `jsmars-shell-v1.8.73`.

## Unreleased — Reload Saved Layers

- **Layers**: **Reload Saved Layers** restores the first layer stack saved for the current body. Later additions stay in place until that reload. Shell cache `jsmars-shell-v1.8.74`.

## Unreleased — View Log

- **Help**: **View Log** opens a read-only dialog titled “Log content as of” the current time. Warnings, errors, and body changes are kept, and the oldest quarter of the log is dropped after 200 lines. Shell cache `jsmars-shell-v1.8.75`.

## Unreleased — Center of projection

- **Status**: **Center of projection** shows the map center as degrees and a hemisphere, and it follows pan and zoom. Shell cache `jsmars-shell-v1.8.76`.

## Unreleased — Zoom & Center

- **Map**: Right-click **Zoom & Center** lists **Pix/Deg** steps. Choosing one recenters on that point and sets the zoom. Shell cache `jsmars-shell-v1.8.77`.

## Unreleased — View Entire Surface

- **Map**: **View Entire Surface** fits the full latitude range. **Meridian centered (-180 to 180)** centers on 0°, and **Meridian on left (0 to 360)** centers on 180°. Shell cache `jsmars-shell-v1.8.78`.

## Unreleased — Center on crater

- **Craters**: **Center on crater** pans to the latest crater. **Remove last crater** deletes it. Both stay disabled until a crater exists. Shell cache `jsmars-shell-v1.8.79`.

## Unreleased — Location field

- **Map**: The location field recenters on `lat, lon`. Invalid text and a latitude past +/-90 use the desktop input-error strings. Shell cache `jsmars-shell-v1.8.80`.

## Unreleased — Report a Problem

- **Help**: **Report a Problem** requires an email and a description. **SEND** copies the report and a local debug summary to the clipboard. No IP address is collected. Shell cache `jsmars-shell-v1.8.81`.

## Unreleased — File Cache Manager

- **Options**: **Manage File Cache** reports the browser cache size in megabytes. **CLEAN** deletes Cache Storage files and leaves local settings in place. Shell cache `jsmars-shell-v1.8.82`.

## Unreleased — Longitude System

- **Options**: Map Options → **Longitude System** offers Positive East 0 to 360, Positive East -180 to 180, Positive West 0 to 360, and Positive West -180 to 180. The readout follows the map center, and the choice is saved in this browser. Shell cache `jsmars-shell-v1.8.83`.

## Unreleased — Latitude System

- **Options**: Map Options → **Latitude System** offers **Ocentric** and **Ographic**. Ographic converts the map-center latitude with the body ellipsoid. The choice is saved in this browser. Shell cache `jsmars-shell-v1.8.84`.

## Unreleased — JMARS Help links

- **Help**: **JMARS HomePage**, **JMARS News**, and **Video Tutorials** sit next to About. Tutorials open the published JMARS pages, including **All Video Tutorials**. Shell cache `jsmars-shell-v1.8.85`.

## Unreleased — Select Startup Layers

- **File**: **Select Startup Layers...** opens **Save Layers...**. Checked layers are stored for the current body and restored the next time that body is shown. Shell cache `jsmars-shell-v1.8.86`.

## Unreleased — Default time format

- **View**: Map Options → **Default time format** offers **ET**, **UTC**, **Orbit+Offset**, and **Sclk**. ET is seconds past J2000. UTC is `utc:` plus the clock time. Orbit+Offset and Sclk say they need a spacecraft clock. The choice is saved in this browser. Shell cache `jsmars-shell-v1.8.87`.

## Unreleased — Check for Updates

- **Help**: **Check for Updates** warns to save a session or layer file. **CONTINUE** reloads the page so the latest JSMARS shell can load. **CANCEL** closes the dialog. Shell cache `jsmars-shell-v1.8.88`.

## Unreleased — Check for Updates Schedule

- **Map Options**: **Check for Updates Schedule** stores Daily, Monthly (30 days), Never, On every start, or Weekly. Opening the page records a check when the saved interval has elapsed. Never leaves the last check time unchanged. Shell cache `jsmars-shell-v1.8.89`.

## Unreleased — Memory Meter

- **View**: **Memory Meter** in Map Options shows used JavaScript heap as a percent of the heap limit on the status bar. It stays hidden until turned on, and the choice is remembered. Clicking the bar runs garbage collection only when the browser exposes `gc()`. Shell cache `jsmars-shell-v1.8.90`.

## Unreleased — Network Settings

- **Options**: **Network Settings** in Map Options runs **TEST CONNECTION** against Google and `appserver.mars.asu.edu`. The dialog states that the browser uses the system proxy and does not store a proxy host, username, or password. **PROCEED** closes it. Shell cache `jsmars-shell-v1.8.91`.

## Unreleased — Save and Load Layers

- **File**: **Save Layers...** downloads the checked layers as a JSON list for the current body. **Load Layers...** reads that list back. Desktop `.jlf` files are Java archives and are refused. A list for another body is not loaded. Shell cache `jsmars-shell-v1.8.92`.

## Unreleased — Set Default Web Browser

- **Options**: **Set Default Web Browser** chooses **New tab** or **This tab** for links. A web page cannot start another program, so the desktop `%URL%` command is not used. **CLEAR** returns the choice to **New tab**. Shell cache `jsmars-shell-v1.8.93`.

## Unreleased — Set Default File Location

- **Options**: **Set Default File Location** remembers the last folder name. The browser still chooses the download folder. That name is added to the start of files saved from this page. **SELECT DIRECTORY** uses the browser folder picker when it is available. Shell cache `jsmars-shell-v1.8.94`.

## Unreleased — Dock Layer Manager

- **View**: Drag the Layer Manager header to float it. **Dock Layer Manager** returns it to the sidebar and opens that section. The choice is remembered. Shell cache `jsmars-shell-v1.8.95`.

## Unreleased — UI Theme

- **Options**: **UI Theme** offers Dark mode and Light mode. Confirming a change saves it for the next reload, then the sidebar, status bar, and tool chrome use that theme. Map imagery is unchanged. Shell cache `jsmars-shell-v1.8.96`.

## Unreleased — Memory Settings

- **Options**: **Memory Settings** shows the browser's total memory and the page heap, then saves a desktop-style `-Xmx` and `-Xss` choice in this profile. The dialog states that a browser does not apply those flags. Shell cache `jsmars-shell-v1.8.97`.

## Unreleased — Export at higher resolution

- **File**: **Export at higher resolution...** writes a JPEG at the next pixels-per-degree steps, 2×, 4×, or 8× the current step. Checked, shapes and labels grow with the image. Unchecked, the JPEG stays at the current view size. The long edge stays within 4096 pixels. Shell cache `jsmars-shell-v1.8.98`.

## Unreleased — Save Session As

- **File**: **Save Session As...** downloads the current session JSON under a chosen name. A name already used in this browser asks before it is replaced. Shell cache `jsmars-shell-v1.8.99`.

## Unreleased — Undo Entire Surface Resize

- **View**: **Resize to View Entire Surface** fits the whole body and remembers the center and zoom. **Undo Entire Surface Resize** restores that view once. Shell cache `jsmars-shell-v1.8.100`.

## Unreleased — About

- **Help**: **About** opens on the map with the JSMARS name, version 0.14.0, and a link to the About page. Shell cache `jsmars-shell-v1.8.101`.

## Unreleased — Autosave

- **Session**: Every 5 minutes, and when the page closes, JSMARS keeps a backup of the body, layers, and map view. **Restore Autosave** puts that backup back. After 3 failed backups, autosave stops. Shell cache `jsmars-shell-v1.8.102`.

## Unreleased — Restore Zoom on Selection

- **Bookmarks**: **Restore Zoom on Selection** is off by default, matching desktop JMARS. A bookmark pans to its place and keeps the current zoom unless the option is on. Shell cache `jsmars-shell-v1.8.103`.

## Unreleased — Bookmark CSV export

- **Bookmarks**: **Export to CSV** downloads saved views with east longitude, latitude, name, zoom, and body. Shell cache `jsmars-shell-v1.8.104`.

## Unreleased — Edit Bookmark

- **Bookmarks**: **Edit** renames a saved view. The dialog shows the place, and an empty name is rejected. Shell cache `jsmars-shell-v1.8.105`.

## Unreleased — Search Bookmarked Places

- **Bookmarks**: **Search Bookmarked Places** filters the saved-views list by name, body, or coordinates. Shell cache `jsmars-shell-v1.8.106`.

## Unreleased — Bookmark labels

- **Bookmarks**: **Labels** stores a comma-separated list and groups labeled saved views under those labels. Shell cache `jsmars-shell-v1.8.107`.

## Unreleased — Layer rename

- **Layer Manager**: **Rename** opens **Change Layer Name**. A blank name restores the default layer name. Shell cache `jsmars-shell-v1.8.108`.

## Unreleased — Unique bookmark names

- **Bookmarks**: Saving a bookmark whose name matches an existing bookmark, ignoring case, replaces that bookmark with the current view. Shell cache `jsmars-shell-v1.8.109`.

## Unreleased — Confirm bookmark deletion

- **Bookmarks**: Deleting a saved view opens **Confirm Bookmark Deletion** and names that bookmark. Shell cache `jsmars-shell-v1.8.110`.

## Unreleased — Bookmark tooltips

- **Bookmarks**: Hovering a saved view shows its location, zoom, body, and name. Shell cache `jsmars-shell-v1.8.111`.

## Unreleased — Bookmark Current Place shortcut

- **Bookmarks**: **Ctrl+P** saves the current map view, matching the desktop Places shortcut. Shell cache `jsmars-shell-v1.8.112`.

## Unreleased — Empty bookmark names

- **Bookmarks**: A blank bookmark name shows **Bookmark name cannot be empty** and is not saved. Shell cache `jsmars-shell-v1.8.113`.

## Unreleased — Bookmark path separators

- **Bookmarks**: A bookmark name cannot contain `/` or `\`. Shell cache `jsmars-shell-v1.8.114`.

## Unreleased — Bookmarks by body

- **Bookmarks**: The saved-views list and JSON export show the current body's bookmarks. Shell cache `jsmars-shell-v1.8.115`.

## Unreleased — Bookmark name order

- **Bookmarks**: Saved views and JSON export are ordered by name, ignoring case. Shell cache `jsmars-shell-v1.8.116`.

## Unreleased — Default bookmark name

- **Bookmarks**: Saving a view starts with the current latitude and longitude. Shell cache `jsmars-shell-v1.8.117`.

## Unreleased — Restore bookmark projection

- **Bookmarks**: New bookmarks store the current viewpoint, and **Restore Projection on Selection** restores it. Shell cache `jsmars-shell-v1.8.118`.

## Unreleased — Recent map views

- **Recent**: Saved Views lists the last 20 map views for the current body, newest first. Shell cache `jsmars-shell-v1.8.119`.

## Unreleased — Grid on Panner

- **Grid on Panner**: The Lat/Lon Grid draws its major lines on the Panner View. Visible on Panner starts on. Shell cache `jsmars-shell-v1.8.122`.

## Unreleased — Grid on 3D

- **Grid on 3D**: Showing the Lat/Lon Grid and switching to the 3D globe turns on the globe grid. Visible on 3D starts on. Shell cache `jsmars-shell-v1.8.123`.

## Unreleased — Grid Label Font and Color

- **Grid Label Font and Color**: Lat/Lon Grid coordinate labels can use a chosen color and size. Labels start at 10px in the grid color. Shell cache `jsmars-shell-v1.8.124`.

## Unreleased — Scale Bar Ruler Color

- **Ruler Color**: Map Options → Display Overlays can set the map scale bar color. The bar keeps its starting look until a color is chosen. Shell cache `jsmars-shell-v1.8.125`.

## Unreleased — Scale Label Alignment

- **Label Alignment**: Map Options → Display Overlays can place the scale label above or below the bar and align it left, center, or right. The label starts above the bar and centered. Shell cache `jsmars-shell-v1.8.126`.

## Unreleased — Scale Bar Tick Count

- **Tick Count**: Map Options → Display Overlays can set the scale bar tick count from 0 to 25. Ticks appear when the count is at least 2. The count starts at 0. Shell cache `jsmars-shell-v1.8.127`.

## Unreleased — Scale Label Font

- **Label Font**: Map Options → Display Overlays can set the scale label size. The label starts at 10px. Shell cache `jsmars-shell-v1.8.128`.

## Unreleased — Scale Bar Ruler Length

- **Ruler Length %**: Map Options → Display Overlays can set the map scale bar length from 0 to 100 percent of the map width. The ruler starts at 20%. Shell cache `jsmars-shell-v1.8.129`.

## Unreleased — Scale Label Color

- **Label Color**: Map Options → Display Overlays can set the scale label color. The label keeps its starting color until a color is chosen. Shell cache `jsmars-shell-v1.8.130`.

## Unreleased — Scale Label Outline

- **Label Outline**: Map Options → Display Overlays can set the scale label outline color. The label starts with no outline. Shell cache `jsmars-shell-v1.8.131`.

## Unreleased — Minor Grid Labels

- **Show Minor Labels**: The Lat/Lon Grid can label minor lines. Minor labels start off. Shell cache `jsmars-shell-v1.8.132`.

## Unreleased — Minor Grid Line Color

- **Minor Line Color**: The Lat/Lon Grid can set the minor line color. Minor lines keep their starting color until a color is chosen. Shell cache `jsmars-shell-v1.8.133`.

## Unreleased — Minor Grid Line Width

- **Minor Line Width**: The Lat/Lon Grid can set the minor line width from 1 to 10. Minor lines start at width 1. Shell cache `jsmars-shell-v1.8.134`.

## Unreleased — Grid Label Outline

- **Grid Label Outline**: Lat/Lon Grid coordinate labels can use a chosen outline color. Labels start with no outline. Shell cache `jsmars-shell-v1.8.135`.

## Unreleased — Minor Grid Spacing

- **Minor Spacing**: When adaptive zoom spacing is off, the Lat/Lon Grid can set the minor spacing to a value that divides evenly into 90. Minor lines keep the current spacing until a spacing is chosen. Shell cache `jsmars-shell-v1.8.136`.

## Unreleased — Measure distance status

- **Status bar**: A finished line measurement shows the desktop distance line, `DISTANCE   |   <degrees>° = <kilometers> KM  `. Fraction digits follow the current pixels per degree and the body's equatorial radius. Shell cache `jsmars-shell-v1.8.59`.

## Unreleased — Live measure distance

- **Status bar**: While a distance line is being drawn, the bar shows `DISTANCE   |   <degrees>° = <kilometers> KM  `. Degrees are the great-circle length through the vertices and the pointer. Kilometers use the body's equatorial radius. The line clears when the draw stops. Shell cache `jsmars-shell-v1.8.61`.

## v0.14.0 - Mission JSMARS: Space Data Analysts (`/spacecamp/`), Live Leaderboard & Unobstructed 3D Globe HUD
**Date:** 2026-11-12

### Highlights
- **Mission JSMARS: Space Data Analysts (`spacecamp/index.html`, `src/features/spacecamp/`)**:
  - Launched an evergreen, self-guided and classroom-ready planetary GIS & remote-sensing mission game at `/spacecamp/` (*Atelier numérique de planification de missions et d'analyse en télédétection*) while keeping the root `/` scientific viewer 100% untouched via shared `src/app-init.js`.
  - **Wide-Screen Docked Right Side Panel (`384px`)**: Co-docks `#map`, `#globe-view`, and `#status-bar` (`body.sc-panel-open`) with a collapsible edge tab (`#sc-edge-toggle-btn`) and zero startup blocking modal so all JSMARS layers and tools remain unobstructed.
  - **Strict English Default + Instant `EN | FR` Switch**: Defaults to English regardless of OS browser locale, with 1-click full French translation persisted via cookie (`jsmars_sc_lang`).
- **5 Progressive Scientific Rounds (`60 + 90 + 120 + 150 + 180 = 600 Max Points`)**:
  - **Round 1 (Earth EO - 60 pts)**: Added 10 m ESA Copernicus Sentinel-2 Cloudless WMS (`earth_s2_cloudless`) on Earth to classify 4 real Moroccan land covers (Middle Atlas Cedar Forest, Ben Guerir Urban Corridor, Doukkala Irrigated Cropland, Erg Chebbi Sahara Dunes) + geodesic Measurement.
  - **Round 2 (Mars Laser Altimetry - 90 pts)**: MOLA Colorized Elevation layer stacking, reticle scanning of Olympus Mons & Valles Marineris (with `SearchBar.setSpoilerFilter` anti-spoiler protection), and MOLA elevation profiling.
  - **Round 3 (Mars Rover Path & Payload Planning - 120 pts)**: Multi-waypoint rover route engineering from Jezero Crater Floor (`18.38°N, 77.58°E`) to Nili Carbonate Highlands (`18.72°N, 76.95°E`) scored against live USGS 128 ppd MOLA DEM slopes with an inline SVG elevation sparkline + payload tool selection.
  - **Round 4 (Artemis Lunar South Pole Landing Site Selection - 150 pts)**: Integrated live 4-criteria Artemis engineering scorecard inside `LunarSitePlanner` over real NASA LRO LOLA slope, solar visibility, Earth radio visibility, and PSR water-ice rasters (`jmars:lunar-site-inspected`).
  - **Round 5 (Europa Ocean World Finale - 180 pts)**: Auto-unlocks after scoring in 3 trails or 25 minutes (playable solo without an instructor), featuring corrected Conamara Chaos coordinates (`8.85°N, 86.15°E`), 9 m/px Galileo SSI mosaic activation, and vector shape / 3D Globe cartography.
- **Precision Flight Operations Avionics UI (`SpaceCampIcons.js`, `spacecamp.css`, `SpaceCampOverlay.js`)**:
  - Engineered a dark-titanium Flight Operations console (`#05080f` recessed telemetry wells, `#090d16` panel chassis, `#0e1421` task modules, `JetBrains Mono` `tabular-nums` readouts, 3-cell Operator/Telemetry/Standing strip, collapsible Sensor & GIS Spec accordion, and zero-emoji `1.75px` monoline aerospace SVG icons).
  - Calibrated for a 1-hour live workshop (`5m` Intro + `5 × 5m` Trails = `25m` + `5m` Podium + `25m` Buffer) with `5m Trail` / `25m (5×5m)` / `60m Event` projector timer presets and `15:00` fallback auto-unlock on Round 5 (`autoUnlockMinutes: 15`).
  - Upgraded Earth WMS base/relief layers (`jmars-config.js`, `EnhancedProfileTool.js`, `RadialProfileTool.js`) to CORS-enabled ESA Copernicus / EOX WMS (`https://tiles.maps.eox.at/wms`) for zero-503 tile reliability, and filtered Web-Mercator-only (`*_3857`) WMS capability entries in `JMARSWMS.parseCapabilities()` + `createLeafletLayer()` to prevent HTTP 400 SRS mismatches on `EPSG:4326` maps.
  - Added `src/util/leaflet-draw-patch.js` (`applyLeafletDrawPatch`) so polygons and polylines finish reliably when clicking either the first or last vertex (`18px` touch/mouse snap radius), paired with dedicated **Measure Area (Polygon)** and **Measure Distance (Line)** actions in Round 1.
  - Centered `.map-top-hud` and reserved a `30px` right control gutter when `body.sc-panel-open` is active so top HUD and edge-toggle controls never overlap Leaflet zoom/draw toolbars on medium or wide viewports.
  - Updated Briefing Slide 1 with verified co-creator profiles and cropped portraits for **Dr. Moulay Anwar Sounny-Slitine** (`assets/spacecamp/anwar-avatar.jpg`) and **Sara Bensalem** (`assets/spacecamp/sara-avatar.jpg`), added the Noor III Ouarzazate CSP aerial plate on Slide 2 (`assets/spacecamp/noor-ouarzazate.jpg`), and removed callsign registration prompts from lecture slides.
  - Added USGS Mars WMS layers (`mars_mola_color`, `mars_mola_themis_blend`, `mars_themis_day`, `mars_mola_bw`) in `jmars-config.js`, switched Space Camp layer toggles to `jmarsState.setActiveLayers()` so MOLA and 9 m/px Galileo mosaics mount on the 2D map immediately, and upgraded `mola-dem.js` to read Cloud-Optimized GeoTIFF overviews (`<= 512x512`) and `128x128` spatial buckets for sub-second Mars elevation profiles.
  - Hardened Service Worker (`sw.js` v1.8.6) WMS/tile cancellation fallbacks for 3D Cesium Web Workers, filtered null children in `SpaceCampOverlay` modal/drawer renders, collapsed sibling tool drawers in `openToolByTitle`, and upgraded `SpaceCampCopilot` offline diagnostics to answer planetary science questions and cross-round engineering critiques directly.
  - Hardened workshop & measurement/profiling tools (`sw.js` `v1.8.8`): fixed planetary `haversineDistance` and WMS XML/sentinel error guards in `EnhancedProfileTool` and `RadialProfileTool`; removed `+20%` Y-axis relief inflation and added live loading status in `ProfileChart`; moved `#profile-chart-container` directly beneath **Linear Profile** so both controls stay visible on laptop viewports; added `dblclick`/`Enter` completion and `jmars:draw-vertex-changed` hooks in `leaflet-draw-patch`; added `#sc-tool-coach` floating `Finish`/`Cancel` coach bar, Slide 5 active **Start Mission** button, Round 2 live MOLA cross-section readout with Earth scale comparisons + **Center on Target**, Round 3 **Count Craters** shortcut, Round 5 auto-enabled polygon drawing, and full `FR` localization across `SpaceCampOverlay` and `SpaceCampLeaderboardPage`.
  - Telemetry- & user-testing hardening (`sw.js` `v1.8.9`):
    - Upgraded core planetary tools: planetary radius angular scaling, zoom-adaptive defaults, `[25 m..1,000 km]` clamping, keyboard sizing, and persistent craters across tool switches in `CraterLayer`; live planetary-scaled distances/areas and `km²` formatting (`>= 100,000 m²`) in `leaflet-draw-patch`; smooth auto-scroll to measurement table in `MeasureTool`; full reticle/hover cleanup across tool resets and body switches in `RadialProfileTool` and `EnhancedProfileTool`; non-spoiler `EN | FR` hint in `SearchBar`; and `jmars:lunar-thematic-changed` sync in `LunarSitePlanner`.
    - Upgraded Space Camp pedagogical scaffolding & safety (`SpaceCampCookies`, `SpaceCampEngine`, `SpaceCampOverlay`): normalized leetspeak/token callsign moderation (`handleModerated`), unclaimed-points in-place nudge, Round 1 4/4 classification readiness spotlight (`#sc-r1-measure-card.is-ready-highlight`), Round 2/5 1-click wrong-body button + `WARMER`/`COLDER` delta badges + 0-pt sector hint after 2 misses, Round 3 Step 3A diagnostic **Check My 3 Tools** verification (`evaluateRound3Tools`) + Jezero traverse auto-focus + Undo Last Point (`#sc-undo-rover-btn`) + live Nili target distance readout, and Round 4 4-pill quick NASA LOLA thematic switcher.
- **Live Firebase Realtime Database Scoreboard & Winner's Circle (`database.rules.json`, `SpaceCampFirebase.js`, `SpaceCampLeaderboardPage.js`)**:
  - Real-time score and discovery feed streaming backed by Firebase RTDB (`sounny-com`) with unreadable player write secrets, `[0..600]` server-enforced bounds, unique case-insensitive callsign claiming with 3 collision-free suggestions, and shared-PC operator switching.
  - Accessible both via the in-app **Leaderboard** console tab and the standalone 1080p/4K projector & Winner's Circle Podium dashboard at `/spacecamp/leaderboard/` (`All-Time` vs `Live Today` filters + Specialist Mission Commendations).
- **Telemetry-Grounded AI CapCom (`SpaceCampCopilot.js`)**:
  - Built-in Socratic telemetry diagnostics out of the box plus optional local-session Gemini API key integration using `gemini-3.8-flash` on the official `/v1beta/interactions` REST API (`Api-Revision: 2026-05-20`).
- **Unobstructed 3D Globe Right-Rail HUD & Coordinate Clamping (`ViewModeToggle.js`, `globeViewModel.js`, `CesiumGlobe.js`, `StatusBar.js`, `PlanetaryScaleBar.js`, `style.css`)**:
  - Replaced the center-blocking 3D globe panel with a docked `54px` dark-titanium vertical icon rail on the right edge (`> 768px`) and a compact single-row bottom pill dock on mobile (`<= 768px`), keeping 100% of the planetary disk unobstructed.
  - Moved **Solar Terminator** and **3D Globe & Data Provenance** into dismissible contextual popovers paired with a bottom-right provenance summary pill (`#globe-micro-attribution`), and offset Cesium bottom-left credits past `#controls`.
  - Wired live 3D hover/camera telemetry (`jmars:globe-hover`) into `#status-bar` and clamped out-of-range EPSG:4326 latitudes to `[-90°, +90°]` (`[-89.9°, +89.9°]` in `PlanetaryScaleBar.getMetersPerPixel()`).

## v0.13.0 - Astronomical 3D Solar Ephemeris & 26-Body JMARS Solar System Catalog
**Date:** 2026-11-11

### Highlights
- **Astronomical 3D Solar Terminator (`src/util/solarEphemeris.js`, `CesiumGlobe.js`, `ViewModeToggle.js`)**:
  - Eliminated the legacy 3D `"Light"` button's hardcoded `z = -0.15` (`+8.63°N`) solar declination trap and prime-meridian (`0°E`) noon offset.
  - Implemented **IAU WGCCRE (Archinal et al., 2018)** rotational elements ($\alpha_0, \delta_0, W_0, \dot{W}$, plus lunar E1 libration bounding lunar solar declination strictly within $\pm 1.59^\circ$) coupled with **JPL J2000 Keplerian heliocentric orbits** across every supported planetary system.
  - Renamed the 3D control to **Terminator** with explicit scientific provenance: **Live UTC Ephemeris** (`[Ephemeris]`, synchronized with real-time UTC, the Mars $L_s$ `TimeSlider`, and Earth's `SkyAtmosphere` clock) and **Local Hour [Model]** (`[Model]`, anchoring local solar hour `00:00–24:00` to the camera's viewed longitude while preserving seasonal declination).
  - Appended an explicit smooth-ellipsoid disclaimer in `.globe-provenance` whenever terminator shading is active, clarifying that 3D DEM shadows are not loaded and local crater/mountain shadows in imagery remain baked spacecraft illumination.
- **Mars Subsolar Longitude & TimeSlider Sync (`MarsTime.js`, `TimeSlider.js`)**:
  - Fixed `MarsTime.computeState(date).subSolarLon` using Allison & McEwen (2000) Eq. (20) & (24) (`180 - mtc * 15 - eotDeg` including equation of center) and updated `TimeSlider.setLs()` to emit `date: MarsTime.lsToDate(newLs, currentMY)` so scrubbing $L_s$ updates the 3D seasonal terminator live.
- **26 Verified JMARS Solar System Worlds (`jmars-config.js`, `geo.js`, `globeViewModel.js`, `BodySelector.js`)**:
  - Expanded JSMARS from 4 bodies to **26 spacecraft-mapped worlds** organized into 7 semantic `<optgroup>` sections: **Inner Planets & Moon** (*Mars, Moon, Earth, Mercury, Venus*), **Mars Moons** (*Phobos, Deimos*), **Asteroids & Dwarf Planets** (*Ceres, Vesta*), **Jupiter System** (*Jupiter, Io, Europa, Ganymede, Callisto*), **Saturn System** (*Saturn, Mimas, Enceladus, Tethys, Dione, Rhea, Titan, Iapetus, Phoebe*), **Neptune System** (*Triton*), and **Pluto System** (*Pluto, Charon*).
  - Every WMS/WMTS/XYZ layer was live-verified over HTTPS with `Access-Control-Allow-Origin: *` for both 2D Leaflet and 3D WebGL. Simulated gas-giant mosaics (`Uranus Simulated Global Mosaic` / `Neptune Simulated Global Mosaic`) were audited and excluded to uphold 100% real spacecraft data integrity.
  - Added IAU IAU oblate spheroid 3D ellipsoids (`globeViewModel.js`) with radius-proportional minimum camera zoom distances for small moons/asteroids, 10,000–50,000 km gas-giant scale bar steps (`PlanetaryScaleBar.js`), 56 new IAU landmarks (`landmarks.json`), Venera 9/13/14, Vega 2 & ESA Huygens landing sites (`landing-sites.json`), 26-body deep-link URL parsing (`URLStateEngine.js`), and canonical `switchActiveBody` synchronization in `Ctrl+K` `QuickActions` (`index.html`).
- **Verification & PWA Shell (`sw.js` v1.7.0)**:
  - Expanded automated Mocha unit test suite to **1,218 passing tests (0 failures)** and desktop + mobile Playwright E2E suite (`verification/test_localhost_full.py`) covering Pluto, Titan (`Ctrl+K` switch + Huygens), Mars 3D Ephemeris/Model Terminator, and triaxial Phobos.

## v0.12.0 - JMARS Desktop Parity: Geologic Patterns, ESRI Shapefiles, Command Palette & Mobile HUD
**Date:** 2026-11-10

### Highlights
- **Geologic Fill Pattern Library (`StyleEditor.js`, `ShapeLayer.js`)**: Added 6 planetary SVG `<pattern>` fills (*Ejecta Blanket*, *Crater Material*, *Volcanic Plains*, *Fracture Zone*, *Layered Deposits*, *Chaos / Breccia*) selectable via the right-click Style Editor and preserved across GeoJSON and Session round-trips.
- **Binary ESRI Shapefile Triad & Multi-Part WKT I/O (`ShapeIO.js`)**: Added standards-compliant browser binary serialization of ESRI Shapefile triads (`.shp`, `.shx`, `.dbf` partitioned by Point/Arc/Polygon geometry class), companion `.shp` + `.dbf` multi-file import, and multi-feature `.wkt` import/export.
- **Dynamic Custom Attribute Columns & Multi-Body Geodesic Buffers (`ShapeTable.js`, `ShapeLayer.js`)**: Added `+ Column` custom schema extension, XSS-safe inline attribute editing, and planet-calibrated geodesic `Buffer` generation across Mars, Moon, Earth, and Europa.
- **Independent Geodesic Measurement & Draw Isolation (`MeasureTool.js`, `MeasurementTable.js`, `jmars-vectors.js`)**: Added initial forward geodesic **Azimuth** ($0^\circ\text{–}360^\circ$) on polylines, geodesic **Perimeter** on polygons, per-row `×` deletion, and `_exclusiveDrawOwner` draw isolation so Measurements, Profiles, and Area Sampling never leak temporary geometries into the Shapes table.
- **Global `Ctrl+K` Command & Navigation Palette (`QuickActions.js`, `KeyboardShortcuts.js`)**: Added a unified accessible modal command palette (`Ctrl+K` / `⌘+K` and top-HUD `Search / Cmd` button) combining fuzzy IAU landmark search, direct `lat, lon` fly-to, saved bookmarks, planetary body switching, 2D/3D view toggling, and tool launch.
- **Full Session Shape Persistence (`SessionManager.js`)**: Saved and restored `ShapeLayer` features, geologic fill patterns, circle radii, and custom attribute dictionaries across cross-body session loads.
- **Mobile & Desktop Top-HUD Ergonomics (`style.css`, `index.html`, `Sidebar.js`)**: Centered `#map-top-hud` (`2D | 3D` + `Search / Cmd`) over the visible map area on desktop (tracking sidebar collapse) and repositioned it cleanly below `#status-bar` on mobile viewports (`<= 768px`), resolving the mobile Europa 2D/3D status-bar overlap.
- **Verification & PWA Shell (`sw.js` v1.6.0)**: Expanded automated Mocha suite to **1,210 passing unit tests** (`scripts/run_tests.py` with fast-fail `pageerror` diagnostics) plus full desktop + mobile Playwright E2E verification (`verification/test_localhost_full.py`).

## v0.11.0 - Core Hardening, Geodesy Unification & Accessibility Milestone
**Date:** 2026-10-13

### Highlights
- **Universal Multi-Body Planetary Radius**: Centralized all planetary geodesic radii in `src/util/geo.js` with `getPlanetaryRadius(body, type)` supporting Mars, Moon, Earth, and Europa ($R_{\text{mean}}$, $R_{\text{eq}}$, $R_{\text{pol}}$). Completely eliminated hardcoded Mars fallbacks across `RadialProfileTool`, `LandingSitesLayer`, `InvestigateTool` (gravity anomalies, dipole fields), `ThreeDEngine`, `NomenclatureTool`, and `SamplingTool`.
- **Reproducible Spatial Sampling**: Replaced non-deterministic sampling with Mulberry32 seeded pseudo-random coordinate generation keyed to feature bounding boxes.
- **Service Worker Hardening (v1.5.2)**: Resolved critical navigation cache collision where opening secondary pages overwritten the cached root shell. Precached all owned application assets across `src/`, `assets/icons/`, `assets/lunar-south-pole/manifest.json`, and `vendor/`.
- **NASA Artemis III October 2024 Alignment**: Updated lunar landing candidate database to NASA's refined candidate exploration regions (including Peak near Cabeus B, Haworth, Malapert Massif, Mons Mouton, Mons Mouton Plateau, Nobile Rim 1, Nobile Rim 2, de Gerlache Rim 2, Slater Plain), updated target launch date to NET 2027+, and removed cancelled VIPER rover references.
- **Information Architecture**: Reorganized sidebar from a flat list of 23 tools into 5 structured semantic categories:
  1. Measure & Inspect
  2. Cartography & Geology
  3. Planetary Data & Orbital Layers
  4. Physical Models & Simulations [Modeled]
  5. Mission Planning & 3D Visualization
- **WCAG 2.1 AA Accessibility & Ergonomics**:
  - Full keyboard support (Enter and Space) and ARIA attributes (`role="button"`, `tabindex="0"`, `aria-expanded`, `aria-controls`) across all sidebar collapsible headers in `CollapsibleGroup.js` and `MobileSheet.js`.
  - Welcome dialog focus trapping, Escape key dismiss, and focus restoration.
  - Minimum 44x44px touch targets on info popover buttons (`.tool-info-btn`).
  - Screen reader accessible toast notifications (`role="status"` and `aria-live="polite"`).
  - PWA lifecycle check for waiting service workers and safe `controllerchange` update reloads.
- **Scientific Provenance Badges**: Explicit badges distinguishing procedural/illustrative textures in 3D viewer and multispectral ratio proxies in Band Math from raw spacecraft observations.
- **Automated Verification Harness**: Added `scripts/run_tests.py` providing a headless Playwright runner executing all unit tests with 100% pass rate.

### New Features
- **Lunar Base Site Planner** (`src/features/lunar-site/`): full-screen south polar workspace built on real LOLA data. Ten PGDA landing-site DEMs (Barker et al. 2021, 5 m slope resampled to 20 m), regional 120 m DEM (PDS GDR), and Mazarico et al. (2011) solar visibility, Earth visibility and PSR maps.
- Slope hazard classes with user thresholds, roughness proxy, distance to PSR, flat-area finder, corridor elevation profiles, landing pads with user-defined blast buffers, geometric horizon / Sun-path analysis.
- DXF and SVG site plan import with per-polygon slope / sun / PSR checks.
- **Exports:** terrain OBJ (Z-up or Y-up), elevation and max-slope GeoTIFF, site plan DXF in the same local frame, corridor CSV, plan JSON save/load (preserving slope thresholds, CAD unit/scale/rotation/origin, and layer visibility checkboxes), and one-click export window reset. Optional live read of the USGS-hosted LOLA 5 m COG.
- **Fuzzy Search, Direct Coordinates & Cross-Body Navigation**: Upgraded `SearchBar` with Levenshtein typo-tolerant landmark search, direct coordinate parsing (`18.38N, 77.58E`, `0–360°E` normalization), planetary body badges, automatic cross-body switching when selecting a landmark on another body, and keyboard/ARIA combobox navigation.
- **WMS Discovery Cancellation & Modal Shortcut Isolation**: Wired `AbortSignal` into `JMARSWMS.fetchCapabilities()` to cancel in-flight WMS requests during rapid body switches, and isolated global keyboard shortcuts while the Lunar Base Site Planner modal (`body.lsp-open`) is active.
- Data package build script `scripts/build_lunar_south_pole_assets.py` with a provenance manifest.
- Service worker (`jsmars-shell-v1.5.2`) never caches `.tif` rasters.

### Known limitations
- No longest-continuous-darkness layer (not a published raster), no boulder density, no bundled blast radii. See `docs/lunar-site-planner.md`.

## v0.10.0 - 2D | 3D Cesium Globe
**Date:** 2026-09-27

### 3D globe
- A **2D | 3D** control on the map switches between the existing Leaflet map and a full-size CesiumJS globe. CesiumJS 1.145.0 (Apache-2.0, © Cesium GS, Inc.) is loaded from jsDelivr only on the first switch to 3D. It is not part of the initial page and is not precached by the service worker.
- Mars uses `Ellipsoid.MARS`, the Moon uses `Ellipsoid.MOON`, Earth uses WGS84, and Europa uses the IAU radii already in JSMARS. The active WMS/XYZ basemap is draped on that ellipsoid. There is no Cesium ion token and no Earth imagery on other bodies.
- Entering 3D frames the current 2D center. Returning to 2D restores the 3D look point and a zoom matched to the camera height. Switching body while in 3D follows the map's body change.
- Drawing, measuring, crater counting, profiles, stamps, shapes, and other Leaflet tools are disabled in 3D, with a note in the Tools panel. The service worker does not cache the Cesium bundle.

### Honesty
- The removed sidebar viewer was a three.js globe with a procedural texture and a synthetic regional mesh. It did not sample MOLA or LOLA elevation. This release does not add elevation terrain either. The globe is the reference ellipsoid plus published imagery. Copy that said "3D MOLA terrain" now says imagery on the ellipsoid, with elevation terrain planned.
- 2D elevation profiles still query the USGS MOLA 128 ppd Cloud-Optimized GeoTIFF.

### Not carried over from the sidebar panel
- Procedural "photorealistic" textures (replaced by real WMS/XYZ imagery).
- Synthetic terrain mesh, vertical exaggeration, and wireframe (they were not a DEM).
- Decorative limb-glow atmosphere on Mars. Earth can still use Cesium's sky atmosphere. Other bodies do not get an Earth-blue atmosphere.
- A separate "focus the thumbnail on the 2D map" control. The 3D view is the map, and returning to 2D keeps the 3D camera position.


## v0.9.1 - Science Honesty & Docs Alignment
**Date:** 2026-09-20

### Trust / provenance
- **Radar sounder:** Visible **Model** badge, source string, and explicit disclaimer that results are a physically-based simulation with illustrative presets, not observed SHARAD/MARSIS/REASON radargrams. PDS Geosciences SHARAD and MARSIS archive links are in the panel. Chart title and CSV export use "synthetic" language.
- **Mineral index visualizer:** Relabeled from hyperspectral/CRISM band math to an educational / approximate overlay. **Model** badge states that overlays are not per-pixel CRISM/THEMIS cubes, with PDS CRISM/THEMIS archive links.
- **KRC / MCD:** Strengthened simulation vs live language. KRC remains an unambiguous client-side thermal **Model**. MCD keeps analytical vs live LMD GCM choice and now shows Model / Live GCM / Offline Fallback badges (no silent fallback).

### Docs
- README body list now includes Europa (Mars / Moon / Earth / Europa). Phase 9 matches the documentation-portal roadmap; Titan/Venus are noted as future work, not as an unchecked Europa expansion.

## v0.9.0 - Europa Planetary Body Integration
**Date:** 2026-09-13

### New Features
- **Europa Planetary Body**: Added Jupiter's icy moon Europa as a fully-supported planetary body with canonical key `'europa'`.
- **USGS Global Mosaic WMS Integration**: Live global controlled mosaic powered by USGS Astrogeology MapServer WMS (`GALILEO_VOYAGER` layer from Galileo SSI and Voyager missions).
- **Physical Geodesy Constants**: Added Europa parameters to `BODIES` ($R_{\text{mean}} = 1560.8\text{ km}$, $R_{\text{eq}} = 1564.13\text{ km}$, $R_{\text{pol}} = 1557.40\text{ km}$, flattening $0.0043$).
- **Dynamic Scale Bar & Measurement**: Scale bar and distance/area measurement tools automatically calibrate to Europa's radius ratio ($1560.8 / 6371 \approx 0.2450$).
- **Europa Surface Nomenclature & Landmarks**: Added major IAU named surface features including Conamara Chaos, Pwyll Crater, Cilix Crater, Tyre impact structure, Agenor Linea, Astypalaea Linea, Thera Macula, Thrace Macula, and Tara Corona.
- **Nomenclature Filtering**: Added support and visual category styling for icy world feature classes: *Linea* (tectonic bands), *Macula* (dark spots/chaos), and *Corona* (circular volcano-tectonic depressions).
- **Default Scientific Bookmarks**: Added preset points of interest for Conamara Chaos, Pwyll Crater, Agenor Linea, Thera Macula, and Tyre structure.

## v0.8.1 - Stabilization Milestone
**Date:** 2026-09-05

### Fixes
- Fixed session restore sequencing so saved body switches complete before saved layers and viewport are restored.
- Fixed stale session/share view serialization by consolidating live map view sync into one JMARSMap state/URL path.
- Fixed cross-body bookmark navigation so Moon/Earth/Mars bookmarks switch the active body before panning.
- Removed unsafe dynamic HTML insertion for bookmark and stamp result content by using DOM APIs/textContent.
- Canonicalized active body keys to lowercase across map initialization, state, deep links, and late-created UI consumers.
- Added enforceable layer visibility state with explicit layer-manager visibility checkboxes and map rendering parity.

## v0.8.0 - Planetary Geodesy, Astrodynamics & Cartography Milestone
**Date:** 2026-08-24

### New Features

#### Astrodynamics & Interplanetary Trajectories (`TrajectoryEngine.js`, `TrajectoryPanel.js`)
- Heliocentric Hohmann transfer orbit solver between Earth, Mars, Venus, and Jupiter.
- Computes Trans-Mars Injection ($\Delta v_1$), Mars Orbit Insertion ($\Delta v_2$), $C_3$ launch energy, departure phase angle, and flight duration in days/months.
- Upcoming Earth-Mars synodic launch window schedule generator and mission plan CSV export.

#### Planetary Hypsometric Tinting Engine (`ColorRampEngine.js`)
- Multi-stop scientific colormap generator (`mola_rainbow`, `viridis`, `magma`, `coolwarm`, `topographic`, `grayscale`).
- 256-step RGB Lookup Table (LUT) compilation and direct numerical array-to-RGBA image buffer colorization for real-time elevation and thermal rendering.

#### Topographic Slope & Landing Site Hazard Analysis (`ContourLayer.js`)
- Central difference numerical gradient estimator calculating terrain slope angles ($\theta^\circ$) and cardinal aspect facing directions ($\alpha^\circ$).
- Automated spatial safety categorization for lander/rover site certification ($< 5^\circ$ Safe, $5^\circ-15^\circ$ Moderate, $15^\circ-25^\circ$ Steep, $> 25^\circ$ Critical / Escarpment).

#### GIS Georeferencing World File Engine (`ExportTool.js`)
- Standard 6-line affine transformation world file generator and parser (`.pgw` / `.jgw`) enabling direct export of map views into QGIS, ArcGIS, GDAL, and WebGIS workflows.

#### GIS Vector Well-Known Text (WKT) Support (`ShapeIO.js`)
- Full WKT geometry serialization (`toWKT`) and parser (`parseWKT`) for Points, Linestrings, Polygons, and MultiPolygons.

#### Spatial Proximity Search & Planetary Geodesy (`geo.js`, `PlacesManager.js`)
- Nearest-feature spatial proximity search querying planetary landmarks within distance radius $R\text{ km}$.
- Forward destination point calculation (`computeDestinationPoint`) and analytical cross-track / along-track distance solvers.
- Multi-segment geodesic polyline length and closed polygon perimeter estimation.

---

## v0.7.0 - Subsurface Geophysics & Planetary Graticules
**Date:** 2026-08-24

### New Features
- **Subsurface Radar Sounder (SHARAD/MARSIS)**: 1D A-scope power trace and 2D B-scope radargram simulations across Planum Boreum, Planum Australe, Medusae Fossae, and Utopia Planitia with dielectric permittivity and loss tangent tuning.
- **Planetary Lat/Lon Graticule Grid Layer**: Adaptive zoom spacing ($30^\circ \to 0.05^\circ$), major/minor subdivisions, edge coordinate annotations, and multi-format coordinate labeling ($0^\circ-360^\circ\text{ E}$, $\pm 180^\circ$, $0^\circ-360^\circ\text{ W}$).
- **Comprehensive IAU Planetary Nomenclature**: Multi-body gazetteer dataset for Mars and Moon across 9 morphological classes with instant search.
- **Planetary Graphic Scale Bar Control**: Accurate planet-aware scale calculation using exact planetary radii ($R_{\text{Mars}} = 3389.5\text{ km}, R_{\text{Moon}} = 1737.4\text{ km}$) and latitude cosine distortion.
- **Topographic Transect & Linked Cursor Synchronization**: Interactive elevation transect chart with bi-directional cursor linking driving a real-time crosshair marker on the map.

---

## v0.6.0 - Planetary Science & 3D Parity Push
**Date:** 2026-08-23

### New Features

#### KRC Mars 1D Thermal Model
- Client-side 1D heat conduction finite difference solver based on Hugh Kieffer's KRC model.
- Diurnal surface and subsurface temperature curves ($T(t)$ from 0 to 24h LTST).
- Subsurface depth temperature profile ($T(z)$ from 0 to 1 m, 24 layers).
- Seasonal orbital temperature curves ($T(L_s)$ from 0° to 360°).
- Interactive parameter controls: Thermal Inertia, Albedo, Dust Optical Depth ($\tau$), Elevation, Latitude.
- Map click probe to simulate any Martian coordinate.
- Multi-mode canvas chart and CSV export.

#### Mars Time & Solar Longitude ($L_s$) Calendar Slider
- Real-time astronomical calculations: Earth UTC <-> Mars Sol Date (MSD) <-> Mars Year (MY) <-> Solar Longitude ($L_s$) <-> Subsolar point.
- Interactive scrubbing slider and playback engine (1x, 5x, 20x).
- Global event synchronization (`jmars:time-changed`) driving thermal, atmospheric, and 3D lighting models.

#### 3D Terrain & Globe Viewer (WebGL)
- Correction (2026-09-27): the mesh was procedural, not MOLA elevation. See v0.10.0.
- Real-time 3D planetary mesh displaced by MOLA DEM topography.
- Solar illumination angle computed from active $L_s$ and local solar time.
- Orbit camera controls (drag to rotate, wheel to zoom).
- Vertical exaggeration slider (1x to 20x) and wireframe mode.

#### Mars Climate Database (MCD) Atmospheric Profiler
- Vertical atmospheric structure from surface to 50 km altitude.
- Temperature $T(z)$, Pressure $P(z)$ (log scale), Density $\rho(z)$, and horizontal wind speed $u(z), v(z)$.
- Scale height and surface boundary conditions calculation.
- Interactive canvas profile chart and CSV export.

#### Crater Counting CSFD & Isochron Dating
- Real-time Cumulative Size-Frequency Distribution ($N(>D)/\text{km}^2$) log-log chart.
- Hartmann & Neukum isochron models (10 Ma to 4.3 Ga) and geological epoch boundaries (Noachian, Hesperian, Amazonian).
- Surface model age estimation.

#### Spectral Band Math & Mineralogy Indices
- Standard Martian remote sensing mineral indices (BD530 Ferric iron, BD1900 Hydrated minerals, BD1500 Water ice, D2300 Smectite, THEMIS Olivine ratio).
- Custom formula parser and colormaps (Viridis, Magma, Coolwarm, Jet, Rainbow, Grayscale).

#### Map Viewpoints & Polar Projections
- Switch between Global Equirectangular, North Polar (Planum Boreum), and South Polar (Planum Australe) views.
- Planetocentric vs Planetographic latitude and East 360° / East 180° / West 360° longitude formatting.

---

## v0.5.0 - Feature Parity Push (P1/P2)
**Date:** 2026-06-13

### New Features

#### Stamp Layer (Footprint Browser)
- Query USGS ODE REST API for instrument footprints (THEMIS, CTX, HiRISE, MOC, CRISM)
- Interactive footprint polygons on map with hover/click behavior
- Results table with product ID, coordinates, solar longitude
- Export search results as CSV

#### Advanced Shape Layer
- Full drawing palette: Point, Line, Polygon, Circle, Rectangle
- Interactive attribute table with inline editing
- Measurements computed per shape (distance for lines, area for polygons)
- Import: GeoJSON, CSV, KML file formats
- Export: GeoJSON, CSV, KML file formats
- Drag-and-drop file import onto map
- Enhanced style editor with color presets, dash patterns, stroke/fill opacity

#### Landing Sites
- Interactive markers for Mars rovers/landers (Viking through Perseverance)
- Moon landing sites (Apollo, Chang'e, Chandrayaan, SLIM)
- Agency-colored markers with mission info popups

#### Ground Track Visualization
- Approximate spacecraft ground tracks (MRO, Odyssey, MAVEN, Mars Express, MGS)
- Configurable visibility per spacecraft
- Color-coded tracks with orbit labels

#### Map Export
- Export current view as PNG or JPEG (via html2canvas CDN)
- Export georeferencing world file (.pgw/.jgw) for GIS software

#### Places Manager
- Save/recall map locations
- Coordinate string parsing (lat, lon entry)
- Local storage persistence
- Import/export places as JSON

### Improvements

#### Multi-Body WMS Discovery
- WMS GetCapabilities now runs for Moon and Earth (not just Mars)
- Added USGS Moon WMS endpoint
- Body switching triggers WMS rediscovery

#### Enhanced Geo Utilities
- Mars/Moon/Earth body constants (radii, flattening)
- Haversine distance with body-specific radii
- Azimuth (initial bearing) calculation
- DMS coordinate formatting
- Spherical polygon area computation
- Great circle interpolation
- Planetocentric/planetographic latitude conversion

#### Core Architecture
- New EventBus module for centralized event dispatch
- New ToolManager for mutual-exclusion tool activation
- New PluginRegistry for feature registration
- Expanded event constants for all features

#### Documentation
- New ARCHITECTURE.md with project structure and patterns
- Updated release notes

---

## v0.4.6 - Layer Discovery Enhancements
**Date:** 2026-03-14

### Improvements
- Added a filter box to the Layer Manager "Available Layers" section to quickly narrow large layer catalogs by layer name or ID.
- Added an available-layer count indicator that shows filtered results versus total discoverable layers.

---

## v0.4.5 - Quick Actions & Workflow Boost
**Date:** 2026-03-14

### Improvements
- Added a new Quick Command palette in the sidebar for fast actions (save/load session, reset view, open panels, toggle sidebar).
- Added keyboard shortcut support (`Ctrl+K` / `⌘+K`) to focus the command input for faster navigation.
- Added command suggestions and inline status feedback behavior to improve accessibility and usability.

---

## v0.4.4 - Layer Manager Accessibility
**Date:** 2026-03-14

### Improvements
- Added a dedicated layer settings (⚙) button to each active layer card in the Layer Manager.
- Enabled keyboard access to open layer settings from focused layer cards using Enter/Space.
- Improved modal accessibility by wiring `aria-labelledby` and returning focus to the previously focused element when closing settings.

---

## v0.4.3 - Layer Settings Panel
**Date:** 2025-12-13

### Improvements
- Added a double-click layer settings panel with metadata, opacity control, and quick removal.

---

## v0.4.2 - MOLA Profiles Fixes
**Date:** 2025-12-06

### Improvements
- Switched profile tools to sample the USGS MOLA 128ppd DEM directly, replacing the hillshade-based queries.
- Stabilized profile chart rendering when samples contain gaps or null elevation values.
- Wired the linear profile control and synchronized profile tool buttons to stop/start cleanly.

---

## v0.4.1 - Polish
**Date:** 2025-11-29

### Improvements
- **Logging**: Reduced console noise by moving verbose logs to debug level.
- **Configuration**: Hardened default layer selection logic.

---

## v0.4.0 - Code Quality & Stability
**Date:** 2025-11-29

### Improvements
- **Architecture**: Centralized event handling using constants to improve maintainability.
- **Testing**: Added a browser-based unit test suite (`tests/index.html`) covering core state and WMS logic.
- **Performance**: Optimized application startup sequence to ensure reliable layer loading.

---

## v0.3.2 - Multi-body & Bookmarks
**Date:** 2025-11-28

### New Features
- **Multi-body Support:** Switch the entire map context between Mars, Earth, and Moon using the new dropdown in the header.
- **Bookmarks Tool:** Save your favorite map views (location and zoom) to quickly navigate back to them. Bookmarks are saved to your browser's local storage and included in Session files.

---

## v0.3.1 - Science Tools Expansion
**Date:** 2025-11-28

### New Features
- **Nomenclature Tool:** View and filter labels for major Martian landmarks (Craters, Montes, Valles) directly on the map.
- **Investigate Tool:** Click any point on the map to inspect coordinates and query underlying WMS layers for data values (via `GetFeatureInfo`).

---

## v0.3.0 - Session Management & Usability
**Date:** 2025-11-28

### New Features
- **Session Management:** Save your entire workspace (Active Layers, Craters, Measurements, View) to a `.json` file and load it back later to resume work.
- **Layer Reordering:** Drag and drop layers in the Layer Manager to change their draw order.
- **Enhanced Exports:** Added GeoJSON export support for Crater Counting and Measurement tools.

### Improvements
- Added "Session" section to the sidebar.
- Improved data handling for tools to support state persistence.

---

## v0.2.1 - Navigation Overlay
**Date:** 2025-11-22

### New Features
- **North Arrow Control:** Added a compass-inspired control with a one-click "Reset view" action and a sidebar toggle.

---

## v0.2.0 - Vector Support & UI Polish
**Date:** 2025-11-21

### New Features
- **Loading Indicator:** A visual "Loading map data..." overlay appears during tile fetching.
- **Vector Drawing:** Added `Leaflet.Draw` toolbar. Users can now draw Polygons, Rectangles, Lines, and Markers.
- **Architecture:** Integrated `JMARSVectors` module.

### Fixes
- Improved error handling for WMS capabilities fetching.

---

## v0.1.0 - Foundations
**Date:** 2025-11-21

### Initial Release
- Basic Map View (Leaflet).
- WMS Layer Support (USGS Mars).
- Layer Manager (Toggle, Opacity).
- Coordinate Readout.
