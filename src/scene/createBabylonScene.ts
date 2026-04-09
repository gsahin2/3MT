/**
 * createBabylonScene.ts
 *
 * Sets up a clean, stable Babylon.js scene — following the "viewer-first"
 * philosophy.  This scene is completely self-contained before it gets
 * attached to the map.  Think of it as a standalone GLB viewer that
 * happens to render into a shared WebGL context.
 *
 * Key design decisions:
 *  - We create the Engine with an *existing* WebGL2 context (provided by
 *    MapLibre) so both renderers share the same canvas.
 *  - The scene has its own camera & lights, but the camera is overridden
 *    each frame by the MapLibre view matrix (see BabylonAnchorLayer).
 *  - autoClear is disabled because MapLibre already clears the canvas.
 */

import { Engine } from "@babylonjs/core/Engines/engine";
import { Scene } from "@babylonjs/core/scene";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Color4 } from "@babylonjs/core/Maths/math.color";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";

export interface BabylonSceneBundle {
  engine: Engine;
  scene: Scene;
  camera: FreeCamera;
  /** Root of everything that is georeferenced */
  geoAnchorRoot: TransformNode;
  /** Child of geoAnchorRoot — parent for local GLB models */
  localSceneRoot: TransformNode;
}

/**
 * Create a Babylon scene attached to an existing WebGL2 rendering context.
 *
 * @param gl   The WebGL2 context (shared with MapLibre).
 * @param canvas  The canvas element that MapLibre owns.
 */
export function createBabylonScene(
  gl: WebGL2RenderingContext,
  canvas: HTMLCanvasElement,
): BabylonSceneBundle {
  // ── Engine ──────────────────────────────────────────────────────────
  // Create the Babylon engine from the existing GL context so we don't
  // fight MapLibre for the canvas.
  const engine = new Engine(gl as any, true, {
    useHighPrecisionMatrix: true,
    // We don't want Babylon to resize the canvas — MapLibre does that.
    adaptToDeviceRatio: false,
  });
  engine.enableOfflineSupport = false;

  // ── Scene ───────────────────────────────────────────────────────────
  const scene = new Scene(engine);
  scene.autoClear = false;
  scene.autoClearDepthAndStencil = false;
  scene.clearColor = new Color4(0, 0, 0, 0); // transparent
  scene.detachControl();
  // Needed: right-handed coordinate system matches GL clip space
  scene.useRightHandedSystem = true;

  // ── Camera ──────────────────────────────────────────────────────────
  // A dummy camera is required by the scene.  Its matrices will be
  // overridden each frame with MapLibre's mercator projection.
  const camera = new FreeCamera("camera", new Vector3(0, 0, -1), scene);
  camera.minZ = 0.1;
  camera.maxZ = 1e9;
  camera.attachControl(false); // no user controls — MapLibre drives

  // ── Lighting ────────────────────────────────────────────────────────
  // Ambient fill from above to prevent pitch-black faces.
  const hemiLight = new HemisphericLight("hemiLight", new Vector3(0, 1, 0), scene);
  hemiLight.intensity = 0.6;

  // A directional "sun" for shadows and definition.
  const dirLight = new DirectionalLight("dirLight", new Vector3(-0.5, -1, 0.5), scene);
  dirLight.intensity = 0.8;

  // ── Scene graph roots ───────────────────────────────────────────────
  // GeoAnchorRoot: positioned by the geo-projection matrix each frame
  const geoAnchorRoot = new TransformNode("GeoAnchorRoot", scene);

  // LocalSceneRoot: a child of the anchor where local GLB models live
  const localSceneRoot = new TransformNode("LocalSceneRoot", scene);
  localSceneRoot.parent = geoAnchorRoot;

  return { engine, scene, camera, geoAnchorRoot, localSceneRoot };
}
