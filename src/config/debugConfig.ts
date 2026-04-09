/**
 * Debug configuration flags.
 *
 * These allow quick toggling of debug / diagnostic modes
 * without touching the main scene code.
 */

export interface DebugConfig {
  /** Replace anchor.glb with a simple Babylon box */
  useDebugAnchorBox: boolean;
  /** Hide all dynamically loaded models in the /models directory (except anchor) */
  hideLocalModels: boolean;
  /** Show the on-screen debug panel */
  showDebugPanel: boolean;
}

export const DEBUG: DebugConfig = {
  useDebugAnchorBox: false,
  hideLocalModels: false,
  showDebugPanel: true,
};
