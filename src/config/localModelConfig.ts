/**
 * Local model configuration.
 *
 * Provides transforms for models dynamically loaded from the /public/models folder.
 */

export interface LocalModelTransform {
  x: number;
  y: number;
  z: number;
  rotationX: number;
  rotationY: number;
  rotationZ: number;
  scale: number;
}

/**
 * Default transform applied to all dynamically loaded GLB models.
 * (Often models need X-rotation of -90 degrees (-Math.PI/2) to stand upright in Babylon).
 */
export const DEFAULT_TRANSFORM: LocalModelTransform = {
  x: 0,
  y: 0,
  z: 0,
  rotationX: -Math.PI / 2,
  rotationY: 0,
  rotationZ: 0,
  scale: 1,
};

/**
 * Overrides for specific models based on their filename.
 */
export const MODEL_TRANSFORMS: Record<string, Partial<LocalModelTransform>> = {
  // Example override:
  // "crane1.glb": { x: 10, scale: 1.5 },
};

export function getModelTransform(filename: string): LocalModelTransform {
  return { ...DEFAULT_TRANSFORM, ...(MODEL_TRANSFORMS[filename] || {}) };
}
