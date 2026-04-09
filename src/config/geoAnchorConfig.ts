/**
 * Geographic anchor configuration.
 *
 * Only ONE anchor point exists for the entire Babylon scene.
 * All local 3D models are positioned relative to this single anchor.
 */

export interface GeoAnchorConfig {
  /** Anchor latitude in decimal degrees (WGS-84) */
  latitude: number;
  /** Anchor longitude in decimal degrees (WGS-84) */
  longitude: number;
  /** Anchor altitude in meters above mean sea level */
  altitude: number;
}

/**
 * Default geographic anchor.
 * Change these values to place the entire 3D scene at a different location.
 */
export const GEO_ANCHOR: GeoAnchorConfig = {
  latitude: 41.015137,
  longitude: 28.97953,
  altitude: 0,
};
