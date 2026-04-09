# 3MT Anchors — MapLibre + Babylon.js PoC

A proof-of-concept that renders 3D GLB models on a geographic map using **one
geographic anchor** and **plain Babylon.js local transforms** for every model
in the scene.

---

## Quick Start

```bash
# Install dependencies
npm install

# Start the dev server (opens in browser)
npm run dev
```

The app will open at `http://localhost:5173`.

---

## How It Works

### Architecture

```
MapLibre Canvas (WebGL2)
└── Babylon Engine (shares GL context)
    └── Scene
        ├── GeoAnchorRoot          ← only node with geographic math
        │   ├── anchor.glb         ← sits at the anchor position
        │   └── LocalSceneRoot     ← plain Babylon transform node
        │       └── sample.glb     ← local x/y/z offsets, no geo math
        └── Lights + Camera
```

### Why only one geographic anchor?

Traditional approaches place every model with its own latitude / longitude,
each requiring a per-model geospatial projection matrix.  This causes:

- Floating-point errors at large scales
- Inverted / sheared / exploded meshes
- Competing axis-fix hacks

Instead, we use **one** geographic anchor:

1. **GeoAnchorRoot** is positioned via a single mercator projection matrix
   derived from MapLibre's camera.  This is the *only* place where geographic
   math touches Babylon.
2. **LocalSceneRoot** is a plain `TransformNode` child of the anchor.
   Every model below it uses standard Babylon local transforms (x, y, z,
   rotation, scale) — exactly like a standalone GLB viewer.

This keeps the rendering stable, predictable, and easy to debug.

---

## Configuration

### Geographic Anchor

Edit `src/config/geoAnchorConfig.ts`:

```ts
export const GEO_ANCHOR: GeoAnchorConfig = {
  latitude: 41.015137,
  longitude: 28.97953,
  altitude: 0,
};
```

### Sample Model Transform

Edit `src/config/localModelConfig.ts`:

```ts
export const SAMPLE_TRANSFORM: LocalModelTransform = {
  x: 50,      // meters east of anchor
  y: 0,       // meters up
  z: 0,       // meters north of anchor
  rotationX: 0,
  rotationY: 0,
  rotationZ: 0,
  scale: 1,
};
```

### Debug Flags

Edit `src/config/debugConfig.ts`:

```ts
export const DEBUG: DebugConfig = {
  useDebugAnchorBox: false,  // true → replace anchor.glb with a green box
  hideSampleModel: false,    // true → hide sample.glb entirely
  showDebugPanel: true,      // true → show the on-screen HUD
};
```

---

## How to Replace Models

### anchor.glb

1. Export your model as `.glb`.
2. Copy it to `public/models/anchor.glb` (overwrite the file).
3. Restart the dev server.

### sample.glb

1. Export your model as `.glb`.
2. Copy it to `public/models/sample.glb` (overwrite the file).
3. Adjust `SAMPLE_TRANSFORM` in `localModelConfig.ts` if the new model needs
   different positioning / scale.
4. Restart the dev server.

---

## Debug Mode

### Debug Anchor Box

Set `useDebugAnchorBox: true` in `debugConfig.ts`.
This replaces `anchor.glb` with a bright green Babylon box so you can verify
the geo-projection pipeline works before loading the real model.

### Hide Sample

Set `hideSampleModel: true` in `debugConfig.ts`.
This hides `sample.glb` entirely so you can inspect the anchor in isolation.

### Debug Panel

The floating panel in the top-left corner shows:

- Current anchor geographic coordinates
- Anchor mode (model vs. debug box)
- Sample model local position / rotation / scale
- Sample visibility state

---

## Extending: Multiple Local Models

The architecture is designed to scale.  To add more models:

1. Create a new config entry (or extend `localModelConfig.ts` to hold an
   array).
2. Create a new loader module in `src/scene/` (follow `loadSampleModel.ts`
   as a template).
3. Parent the new model under `localSceneRoot` — it will automatically
   inherit the geographic anchor position.
4. Use standard Babylon local transforms for placement.

No new geographic math is needed.

---

## Known Limitations

| Limitation | Notes |
|---|---|
| Single anchor only | By design — this PoC demonstrates the concept |
| No dynamic anchor repositioning | Would need live model-matrix updates |
| OSM tiles load slowly at high zoom | Normal OSM behavior |
| No shadows | Could be added with Babylon ShadowGenerator |
| No terrain elevation | MapLibre terrain API could be wired in later |
| Model scale may need tuning | Depends on the GLB authoring unit (meters assumed) |
| No UI controls for transforms | Config files only — a GUI panel would be a natural next step |

---

## Tech Stack

| Tool | Version | Purpose |
|---|---|---|
| Vite | 6.x | Dev server & bundler |
| TypeScript | 5.7 | Type safety |
| MapLibre GL JS | 5.x | Map rendering |
| Babylon.js | 7.x | 3D engine (WebGL2) |
| @babylonjs/loaders | 7.x | glTF/GLB import |

---

## Project Structure

```
src/
├── main.ts                     Entry point
├── styles.css                  Full-screen map + debug panel
├── config/
│   ├── geoAnchorConfig.ts      Geographic anchor (lat/lon/alt)
│   ├── localModelConfig.ts     Sample model local transform
│   └── debugConfig.ts          Debug toggle flags
├── map/
│   ├── createMap.ts            MapLibre setup
│   └── BabylonAnchorLayer.ts   Custom layer (Babylon ↔ MapLibre)
├── scene/
│   ├── createBabylonScene.ts   Babylon engine / scene / lights
│   ├── loadAnchorModel.ts      anchor.glb loader
│   ├── loadSampleModel.ts      sample.glb loader
│   └── createDebugAnchorBox.ts Debug anchor box
└── ui/
    └── createDebugPanel.ts     On-screen debug HUD
```
