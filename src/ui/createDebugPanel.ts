/**
 * createDebugPanel.ts
 *
 * Populates the #debug-panel element with a live readout of
 * the current configuration and model state.
 */

import { GEO_ANCHOR } from "../config/geoAnchorConfig";
import { DEFAULT_TRANSFORM } from "../config/localModelConfig";
import { DEBUG } from "../config/debugConfig";

/**
 * Get count of discovered models for display in the debug panel.
 */
function getDiscoveredCount(): number {
  const files = import.meta.glob('/public/models/*.glb', { eager: true });
  const count = Object.keys(files).filter(p => !p.endsWith('anchor.glb')).length;
  return count;
}

/**
 * Render the debug panel into the DOM.
 */
export function createDebugPanel(): void {
  if (!DEBUG.showDebugPanel) return;

  const el = document.getElementById("debug-panel");
  if (!el) return;

  const count = getDiscoveredCount();
  const anchorMode = DEBUG.useDebugAnchorBox ? "DEBUG BOX" : "anchor.glb";
  const localVisible = DEBUG.hideLocalModels ? "HIDDEN" : "Visible";

  el.innerHTML = `
    <h3>🛰️ 3MT Anchor Debug</h3>
    <table>
      <tr><td>Latitude</td><td>${GEO_ANCHOR.latitude.toFixed(6)}</td></tr>
      <tr><td>Longitude</td><td>${GEO_ANCHOR.longitude.toFixed(6)}</td></tr>
      <tr><td>Altitude</td><td>${GEO_ANCHOR.altitude.toFixed(1)} m</td></tr>
      <tr><td>Anchor mode</td><td>${anchorMode}</td></tr>
    </table>
    <h4>Local Models</h4>
    <table>
      <tr><td>Status</td><td>${localVisible}</td></tr>
      <tr><td>Discovered</td><td>${count} .glb files</td></tr>
      <tr><td>Default Rot</td><td>(${fmt(DEFAULT_TRANSFORM.rotationX)}, ${fmt(DEFAULT_TRANSFORM.rotationY)}, ${fmt(DEFAULT_TRANSFORM.rotationZ)})</td></tr>
      <tr><td>Default Scale</td><td>${DEFAULT_TRANSFORM.scale}</td></tr>
    </table>
  `;
}

function fmt(rad: number): string {
  return (rad * (180 / Math.PI)).toFixed(1) + "°";
}
