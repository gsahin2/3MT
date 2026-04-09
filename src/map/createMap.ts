/**
 * createMap.ts
 *
 * Initialises a full-screen MapLibre GL JS map with OSM tiles,
 * centered near the configured geographic anchor.
 */

import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { GEO_ANCHOR } from "../config/geoAnchorConfig";

/**
 * Create and return a MapLibre map instance.
 *
 * @param container  DOM element id.
 */
export function createMap(container: string): maplibregl.Map {
  const map = new maplibregl.Map({
    container,
    style: {
      version: 8,
      sources: {
        osm: {
          type: "raster",
          tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
          tileSize: 256,
          attribution: "&copy; OpenStreetMap contributors",
          maxzoom: 19,
        },
      },
      layers: [
        {
          id: "osm-tiles",
          type: "raster",
          source: "osm",
          minzoom: 0,
          maxzoom: 24,
          paint: {
            "raster-fade-duration": 0,
          },
        },
      ],
    },
    center: [GEO_ANCHOR.longitude, GEO_ANCHOR.latitude],
    zoom: 17,
    pitch: 60,
    bearing: -20,
    maxTileCacheSize: 200,
    maxTileCacheZoomLevels: 5,
    maxZoom: 24,
  });

  // Navigation controls for pan / zoom / rotate
  map.addControl(new maplibregl.NavigationControl(), "top-right");

  return map;
}
