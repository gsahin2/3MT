/**
 * main.ts — Application entry point
 *
 * Wires everything together:
 *  1. Create the MapLibre map
 *  2. Add the Babylon custom layer
 *  3. Create the debug panel (if enabled)
 */

import "./styles.css";
import { createMap } from "./map/createMap";
import { BabylonAnchorLayer } from "./map/BabylonAnchorLayer";
import { createDebugPanel } from "./ui/createDebugPanel";

// ── Bootstrap ──────────────────────────────────────────────────────
const map = createMap("map");

map.on("load", () => {
  // Add the Babylon.js custom render layer
  const babylonLayer = new BabylonAnchorLayer();
  map.addLayer(babylonLayer);

  console.log("[main] Babylon anchor layer added to map");
});

// Debug panel (synchronous — doesn't need the map to be loaded)
createDebugPanel();
