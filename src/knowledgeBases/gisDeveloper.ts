// Auto-packaged GIS Developer knowledge base for the SkillSynth interviewer.
// This reference material is injected into the interviewer's system prompt
// ONLY when the candidate selects the 'GIS Developer' role (under Software Engineer).
// The AI uses it to ground questions, escalate difficulty, and score answers.

export const GIS_DEVELOPER_KNOWLEDGE_BASE = `
# GIS Knowledge Base — Reference for Konu PropTech AI Interview Agent

**Purpose of this document:** This is a complete, structured reference on Geographic Information Systems (GIS), written so an AI interviewer agent can use it to (1) understand GIS concepts deeply enough to evaluate candidate answers, (2) ask progressively harder questions, and (3) judge whether a candidate's response reflects real hands-on experience vs. surface-level familiarity. It's scoped toward what a **GIS Developer at a PropTech company (Konu)** actually needs on the job — land/parcel data, mapping web apps, spatial queries tied to real estate.

---

## 1. What is GIS?

**Geographic Information System (GIS)**: a system for capturing, storing, querying, analyzing, and visualizing data that has a location component (spatial data) combined with descriptive data (attribute data).

Two data models underlie almost everything in GIS:

- **Vector data** — discrete features represented as:
  - **Points** (a single location — e.g., a property marker, a metro station)
  - **Lines** (e.g., roads, pipelines, boundaries)
  - **Polygons** (e.g., a land parcel, a zoning district, a building footprint)
- **Raster data** — a grid of cells/pixels, each holding a value (e.g., satellite imagery, elevation/DEM data, heatmaps, land-use classification rasters)

Every spatial feature is tied to a **Coordinate Reference System (CRS)** that defines how its coordinates map to real positions on Earth. Two datasets that "don't line up" on a map almost always have a CRS mismatch — this is one of the most common real-world GIS bugs.

**For a PropTech context specifically**, GIS is the layer that answers questions like:
- Which parcels fall inside this municipality's zoning boundary?
- What's the distance from this property to the nearest metro/school/highway?
- Which plots overlap a flood-risk zone or restricted-development area?
- Show me all listed properties within a 2km radius of a point, filtered by price/type.
- Merge/split parcel boundaries after subdivision or consolidation.

---

## 2. The Core GIS Stack — Four Layers

\`\`\`
Raw spatial data (surveys, imagery, government parcel data, GPS)
        ↓
  DATABASE LAYER — PostGIS (stores + queries spatial data)
        ↓
  DESKTOP/ANALYSIS LAYER — QGIS (humans edit, validate, analyze)
        ↓
  SERVING LAYER — GeoServer (publishes data as web map services)
        ↓
  FRONTEND — web/mobile app displays it (Leaflet, Mapbox GL, OpenLayers)
\`\`\`

Alternatively, **ArcGIS** (Esri) can replace the PostGIS+QGIS+GeoServer combination as a single commercial, all-in-one ecosystem.

---

## 3. PostGIS — The Spatial Database Layer

**What it is:** PostGIS is not a database itself — it's an **extension for PostgreSQL** that adds spatial data types and functions. You install PostgreSQL, then run \`CREATE EXTENSION postgis;\` to enable it.

### Core concepts a candidate should know:
- **Geometry vs Geography types**: \`geometry\` assumes planar (flat) coordinates — faster, used for projected/local data. \`geography\` assumes coordinates are on a sphere (lat/lng, EPSG:4326) — more accurate for large-area distance/area calculations, slightly slower.
- **SRID (Spatial Reference ID)**: an integer code identifying a specific CRS (e.g., \`4326\` = WGS84 lat/lng, \`3857\` = Web Mercator used by most web maps, or a local UTM zone for accurate local distance measurements).
- **Spatial indexing**: PostGIS uses **GiST indexes** on geometry columns. Without one, a spatial query has to scan every row — devastating at scale. \`CREATE INDEX idx_name ON table USING GIST (geom);\`

### Common spatial functions (a candidate should be fluent, not just aware):
| Function | Purpose |
|---|---|
| \`ST_Distance(a, b)\` | distance between two geometries |
| \`ST_DWithin(a, b, distance)\` | true if within a given distance (uses index — preferred over \`ST_Distance\` in WHERE clauses) |
| \`ST_Within(a, b)\` | true if geometry a is fully inside b |
| \`ST_Intersects(a, b)\` | true if geometries touch/overlap at all |
| \`ST_Contains(a, b)\` | true if b is fully inside a |
| \`ST_Buffer(geom, distance)\` | creates a polygon extended outward by a distance (e.g., "500m buffer around a school") |
| \`ST_Union(geom set)\` | merges multiple geometries into one (e.g., merging adjacent parcels) |
| \`ST_Area\`, \`ST_Length\` | area of a polygon / length of a line, in CRS units |
| \`ST_Transform(geom, srid)\` | reprojects a geometry from one CRS to another |
| \`ST_AsGeoJSON(geom)\` | converts geometry to GeoJSON for sending to a frontend map |
| \`ST_MakePoint(x, y)\` | builds a point from coordinates |

### Real PropTech example query:
\`\`\`sql
-- Find all property listings within 2km of a given point, ordered nearest first
SELECT id, name, ST_Distance(geom::geography, ST_MakePoint(78.486, 17.385)::geography) AS dist_m
FROM listings
WHERE ST_DWithin(geom::geography, ST_MakePoint(78.486, 17.385)::geography, 2000)
ORDER BY dist_m;
\`\`\`

### Interview signal to test for:
Does the candidate know **why** \`ST_DWithin\` is preferred over computing \`ST_Distance\` and filtering with \`WHERE distance < X\`? (Answer: \`ST_DWithin\` can use the spatial index; a raw distance filter forces a full computation on every row before filtering — much slower at scale.)

---

## 4. QGIS — The Desktop Analysis Tool

**What it is:** A free, open-source desktop GIS application. It's where a human analyst manually views, edits, digitizes, and analyzes spatial data before/after it goes into a system.

### Core skills:
- **Digitizing**: manually tracing/drawing polygons or lines on top of a base map or scanned image (e.g., converting a scanned land survey into actual parcel polygons).
- **Attribute table editing**: adding/editing the non-spatial data tied to each feature.
- **Geoprocessing tools**: buffer, clip, dissolve, intersect, union, spatial join — the same operations PostGIS does via SQL, but through a GUI.
- **Styling/symbology**: choropleth maps, graduated colors, categorized styling (e.g., color parcels by zoning type).
- **Georeferencing**: aligning a scanned paper map or image to real-world coordinates.
- **PyQGIS**: QGIS has a built-in Python console and plugin architecture. GIS developers write Python scripts to automate repetitive tasks (batch processing hundreds of files, custom validation rules, automated exports).

### Interview signal:
A candidate who's only "clicked around" QGIS can usually describe buffer/clip/dissolve. A candidate with real experience can explain **when to use QGIS vs. writing a SQL query directly in PostGIS** — e.g., QGIS for one-off visual validation and cartographic output, SQL/PostGIS for repeatable, large-scale, production queries.

---

## 5. GeoServer — The Serving Layer

**What it is:** A Java-based server that takes spatial data (usually from PostGIS, or from shapefiles/rasters) and publishes it as **standardized web services** that any frontend map library can consume.

### Key service types:
- **WMS (Web Map Service)** — returns a rendered map **image** (PNG/JPEG) for a given bounding box. Fast, good for display-only maps, but you can't interact with individual features client-side (no click-to-select feature data).
- **WFS (Web Feature Service)** — returns the actual **vector feature data** (as GeoJSON/GML) — the frontend can then render, style, and interact with individual features (click a parcel, see its attributes).
- **WMTS (Web Map Tile Service)** — pre-rendered map tiles, for fast performance at scale (like how Google Maps loads pre-cut image tiles instead of one giant image).
- **WCS (Web Coverage Service)** — for raster/coverage data (less common in day-to-day work, more relevant for imagery/elevation data).

### Why it matters:
Without GeoServer (or an equivalent), your frontend would need to query PostGIS directly — which means exposing your database to the internet, no caching, no standardized format, and no access control layer. GeoServer is the "backend API" specifically for spatial data.

### Typical flow at a PropTech company:
\`\`\`
PostGIS (parcel boundaries, listings, zoning polygons)
     ↓ GeoServer connects as a data store
GeoServer publishes a WFS layer: "parcels_hyderabad"
     ↓
Frontend map (Mapbox GL / Leaflet) requests that WFS layer
     ↓
User sees interactive parcel boundaries on the map, can click to see details
\`\`\`

### Interview signal:
Ask the candidate to explain **WMS vs. WFS** — this is one of the most common gaps. A surprising number of "GIS experienced" candidates have only ever consumed a WMS layer (a picture) and don't understand that WFS gives you the actual feature/attribute data needed for interactivity.

---

## 6. ArcGIS — The Commercial Alternative

**What it is:** Esri's proprietary, all-in-one GIS ecosystem — effectively replaces PostGIS + QGIS + GeoServer with one paid stack.

| Open-source equivalent | ArcGIS component |
|---|---|
| PostGIS | ArcSDE / Enterprise Geodatabase (though ArcGIS can also connect directly to PostGIS) |
| QGIS | ArcGIS Pro (desktop analysis tool) |
| GeoServer | ArcGIS Enterprise / ArcGIS Online (serving layer) |
| PyQGIS | ArcPy (Esri's Python scripting library) |

### Why organizations use it:
- Government agencies, utilities, and large enterprises often **require** ArcGIS due to existing contracts, support SLAs, or regulatory/industry standardization.
- More polished cartographic tools, more built-in analysis toolboxes, dedicated enterprise support.
- Expensive — per-seat licensing, which is why many startups/PropTech companies default to the open-source stack (PostGIS/QGIS/GeoServer) and only bring in ArcGIS when a client, government dataset, or regulation specifically demands it.

### Interview signal:
A candidate should be able to say **which parts of a task each tool is better suited for**, not just "I've used ArcGIS." E.g., "ArcGIS Pro has better out-of-box cartographic/print layout tools; QGIS is more flexible for scripting custom pipelines because it's open and Python-native." That kind of comparative answer indicates real depth.

---

## 7. Supporting Skills That Round Out a GIS Developer

### SQL
Since PostGIS queries are standard SQL + spatial functions, strong fundamentals matter: joins, \`GROUP BY\`/aggregates, subqueries, indexing/query performance, \`EXPLAIN ANALYZE\` to debug slow spatial queries.

### Python (geospatial libraries)
- \`geopandas\` — pandas-like dataframes but for spatial data; most common tool for scripting spatial data pipelines outside QGIS.
- \`shapely\` — geometry operations in pure Python (buffer, intersection, etc. without a database).
- \`fiona\` — reading/writing vector file formats (shapefile, GeoJSON, etc.).
- \`rasterio\` — reading/processing raster data (satellite imagery, elevation).
- \`folium\` / \`plotly\` — quick interactive map visualization from Python.

### GDAL/OGR
The underlying open-source library almost every GIS tool (QGIS, PostGIS, GeoServer, geopandas) uses internally for format conversion and data I/O. A candidate doesn't need to be a GDAL expert, but should recognize the name and know it's "the thing that converts/reads/writes almost every spatial format under the hood" (shapefile ↔ GeoJSON ↔ KML ↔ raster formats, etc.).

### Coordinate Reference Systems (CRS) — the most common weak spot
- **WGS84 (EPSG:4326)** — the standard lat/lng system GPS uses.
- **Web Mercator (EPSG:3857)** — what most web map tiles (Google Maps, Mapbox, OpenStreetMap) use for display; distorts area/distance at high latitudes.
- **UTM zones** — local projected systems, much more accurate for measuring real distances/areas in a specific region (important for accurate parcel area calculations in a PropTech context).
- A common real bug: two spatial layers appear misaligned or a distance calculation comes out wrong — usually a CRS mismatch or measuring distance in a geographic (unprojected) CRS instead of a projected one.

### Raster vs Vector — practical distinction
- Vector: precise boundaries, discrete objects (parcels, roads, buildings) — what most PropTech work centers on.
- Raster: continuous surfaces (satellite imagery, elevation, heatmaps, land classification) — used for things like slope analysis, land-use classification, or displaying satellite basemaps under parcel overlays.

---

## 8. GIS Specifically for PropTech (Konu Context)

The typical GIS use cases in a real estate/PropTech product:

1. **Parcel/land data management** — storing property boundaries, ownership, zoning classification, subdivision history as polygons with attributes.
2. **Proximity search** — "show properties within X distance of Y" (metro, school, highway) — \`ST_DWithin\` / \`ST_Buffer\` pattern.
3. **Zoning & regulation overlay** — checking whether a parcel falls inside a restricted zone, flood plain, heritage zone, etc. (\`ST_Within\`, \`ST_Intersects\`).
4. **Map-based property discovery UI** — frontend map (Mapbox GL/Leaflet) rendering listings, backed by GeoServer WFS or a direct PostGIS-backed API.
5. **Boundary merges/splits** — when parcels get subdivided or consolidated (\`ST_Union\`, \`ST_Difference\`).
6. **Site suitability analysis** — combining multiple layers (slope, zoning, proximity, existing infrastructure) to score land parcels for development potential.
7. **Geocoding** — converting an address into coordinates (and reverse) — often via a third-party API (Google/Mapbox geocoding) rather than self-hosted, but the candidate should know the term and where it fits.

---

## 9. Suggested Difficulty Tiers for an AI Interview Agent

**Tier 1 — Foundational (should be instant, no hesitation):**
- Define GIS, vector vs raster, what PostGIS/QGIS/GeoServer/ArcGIS each are.
- Name 3 PostGIS spatial functions and what they do.

**Tier 2 — Applied (tests real hands-on use):**
- Write a SQL query to find all parcels within a 1km buffer of a point.
- Explain WMS vs WFS and when you'd use each.
- Explain what happens if you don't spatially index a table with millions of geometries.
- Walk through how you'd digitize a scanned survey map in QGIS and get it into a usable database.

**Tier 3 — Depth/judgment (separates genuine experience from memorized definitions):**
- "Two layers that should align are misaligned on the map — walk me through how you'd debug this." (Correct instinct: check CRS/SRID mismatch first.)
- "Why would you choose \`ST_DWithin\` over filtering on \`ST_Distance\` in a WHERE clause?"
- "When would you choose ArcGIS over the open-source stack for a client project, and why?"
- "You have a table of 5 million property polygons and a proximity search is timing out — what do you check first?" (Expected reasoning path: is there a GiST index on the geometry column → is the query using an index-friendly function like \`ST_DWithin\` → is the CRS a geography type causing expensive calculations vs. a projected geometry type.)

**Red flags to watch for:**
- Can name tools but can't explain what problem each one solves.
- Confuses "GIS" broadly with "Google Maps API usage" — no grasp of underlying data structures.
- Cannot explain CRS/projection issues at all — this trips up almost everyone without real hands-on experience and is a strong signal of practical depth (or lack of it).
- Describes ArcGIS/QGIS only in terms of clicking buttons, with no scripting/automation (PyQGIS/ArcPy/geopandas) experience — fine for a junior/GIS-analyst role, a gap for a GIS *developer* role.

---

*This document is meant to be handed directly to an AI agent as reference material — it does not require external lookup to answer standard GIS interview questions using it.*
`;