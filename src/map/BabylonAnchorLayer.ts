/**
 * BabylonAnchorLayer.ts
 *
 * A MapLibre "CustomLayerInterface" that owns the entire Babylon.js scene.
 *
 * Architecture:
 *  ┌──────────────────────────────────────────────┐
 *  │  MapLibre canvas  (WebGL2 context)           │
 *  │  ┌────────────────────────────────────────┐  │
 *  │  │  Babylon Engine (shares GL context)    │  │
 *  │  │  ┌──────────────────────────────────┐  │  │
 *  │  │  │  Scene                           │  │  │
 *  │  │  │  ├── GeoAnchorRoot               │  │  │
 *  │  │  │  │   ├── anchor.glb              │  │  │
 *  │  │  │  │   └── LocalSceneRoot          │  │  │
 *  │  │  │  │       └── sample.glb          │  │  │
 *  │  │  └──┘                               │  │  │
 *  │  └────────────────────────────────────────┘  │
 *  └──────────────────────────────────────────────┘
 *
 * The ONLY place where geographic math touches Babylon is inside `render()`,
 * where we compute a single world matrix for GeoAnchorRoot from the
 * MapLibre mercator projection.  Everything below that node uses plain
 * Babylon local transforms.
 */

import maplibregl from "maplibre-gl";
import { Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";

import { createBabylonScene, BabylonSceneBundle } from "../scene/createBabylonScene";
import { loadAnchorModel } from "../scene/loadAnchorModel";
import { loadLocalModels } from "../scene/loadLocalModels";
import { createDebugAnchorBox } from "../scene/createDebugAnchorBox";

import { GEO_ANCHOR, GeoAnchorConfig } from "../config/geoAnchorConfig";
import { DEFAULT_TRANSFORM, getModelTransform } from "../config/localModelConfig";
import { DEBUG } from "../config/debugConfig";

/**
 * Custom MapLibre layer that renders the Babylon.js scene.
 */
export class BabylonAnchorLayer implements maplibregl.CustomLayerInterface {
  id = "babylon-anchor-layer";
  type = "custom" as const;
  renderingMode = "3d" as const;

  private bundle: BabylonSceneBundle | null = null;
  private anchorMercator: maplibregl.MercatorCoordinate | null = null;
  private anchorModelRoot: TransformNode | null = null;
  private localModelRoots: TransformNode[] = [];

  // Scale factor: mercator units → meters at anchor latitude.
  private meterScale = 1;

  // ── Lifecycle: onAdd ──────────────────────────────────────────────
  onAdd(_map: maplibregl.Map, gl: WebGLRenderingContext | WebGL2RenderingContext): void {
    const gl2 = gl as WebGL2RenderingContext;
    const canvas = _map.getCanvas();

    // 1️⃣ Create the stable Babylon viewer scene
    this.bundle = createBabylonScene(gl2, canvas);

    // 2️⃣ Compute mercator anchor + meter scale
    this.anchorMercator = maplibregl.MercatorCoordinate.fromLngLat(
      [GEO_ANCHOR.longitude, GEO_ANCHOR.latitude],
      GEO_ANCHOR.altitude,
    );
    this.meterScale = this.anchorMercator.meterInMercatorCoordinateUnits();

    // 3️⃣ Load models (async — they will appear once loaded)
    this.loadModels();
  }

  // ── Lifecycle: render ─────────────────────────────────────────────
  render(gl: WebGLRenderingContext | WebGL2RenderingContext, options: maplibregl.CustomRenderMethodInput): void {
    if (!this.bundle || !this.anchorMercator) return;

    const { engine, scene, camera, geoAnchorRoot } = this.bundle;

    // ────────────────────────────────────────────────────────────────
    // Build the geo-projection matrix for the GeoAnchorRoot.
    //
    // MapLibre gives us a clip-space matrix ("mainMatrix") that maps
    // mercator coordinates → NDC.  We combine it with a model matrix
    // that positions + scales our anchor in mercator space.
    // ────────────────────────────────────────────────────────────────

    // MapLibre projection: mercator → clip
    const mp = options.defaultProjectionData.mainMatrix;
    const mapMatrix = Matrix.FromArray(mp as unknown as number[]);

    // Model matrix: translate to anchor mercator position, then
    // scale so that 1 Babylon unit ≈ 1 meter.
    const s = this.meterScale;
    const tx = this.anchorMercator.x;
    const ty = this.anchorMercator.y;
    const tz = this.anchorMercator.z;

    // Column-major 4×4
    const modelMatrix = Matrix.FromArray([
      s,  0,  0, 0,
      0, -s,  0, 0, // Y flipped (mercator Y grows down, Babylon Y grows up)
      0,  0,  s, 0,
      tx, ty, tz, 1,
    ]);

    // Combined view-projection from MapLibre's perspective
    const vpMatrix = modelMatrix.multiply(mapMatrix);

    // Override Babylon's camera matrices with MapLibre's projection
    camera.freezeProjectionMatrix(vpMatrix);
    camera.position = new Vector3(tx, ty, tz);

    // Reset GeoAnchorRoot so it sits at identity — the vpMatrix
    // already encodes its position.
    geoAnchorRoot.position = Vector3.Zero();
    geoAnchorRoot.scaling = Vector3.One();

    // ────────────────────────────────────────────────────────────────
    // Render the Babylon scene into the shared WebGL context.
    //
    // We must carefully manage GL state so that Babylon's render pass
    // does not corrupt MapLibre's own rendering (tiles, labels, etc).
    // ────────────────────────────────────────────────────────────────
    const gl2 = gl as WebGL2RenderingContext;

    // Save MapLibre's current GL state
    const savedDepthTest = gl2.isEnabled(gl2.DEPTH_TEST);
    const savedDepthMask = gl2.getParameter(gl2.DEPTH_WRITEMASK);
    const savedBlend = gl2.isEnabled(gl2.BLEND);
    const savedCullFace = gl2.isEnabled(gl2.CULL_FACE);
    const savedStencil = gl2.isEnabled(gl2.STENCIL_TEST);
    const savedViewport = gl2.getParameter(gl2.VIEWPORT);

    engine.wipeCaches(true);
    scene.render(false);

    // Clear depth buffer after Babylon renders so that MapLibre tiles
    // (which render after this custom layer) are not occluded by
    // Babylon's depth writes.
    gl2.clear(gl2.DEPTH_BUFFER_BIT);

    // Restore MapLibre's GL state
    if (savedDepthTest) gl2.enable(gl2.DEPTH_TEST); else gl2.disable(gl2.DEPTH_TEST);
    gl2.depthMask(savedDepthMask);
    if (savedBlend) gl2.enable(gl2.BLEND); else gl2.disable(gl2.BLEND);
    if (savedCullFace) gl2.enable(gl2.CULL_FACE); else gl2.disable(gl2.CULL_FACE);
    if (savedStencil) gl2.enable(gl2.STENCIL_TEST); else gl2.disable(gl2.STENCIL_TEST);
    gl2.viewport(savedViewport[0], savedViewport[1], savedViewport[2], savedViewport[3]);

    // Unbind Babylon's VAO / program so MapLibre's own shaders work
    gl2.bindVertexArray(null);
    gl2.useProgram(null);
    gl2.activeTexture(gl2.TEXTURE0);
    gl2.bindTexture(gl2.TEXTURE_2D, null);
    gl2.bindTexture(gl2.TEXTURE_CUBE_MAP, null);
    gl2.bindBuffer(gl2.ARRAY_BUFFER, null);
    gl2.bindBuffer(gl2.ELEMENT_ARRAY_BUFFER, null);
    gl2.bindFramebuffer(gl2.FRAMEBUFFER, null);
    gl2.bindRenderbuffer(gl2.RENDERBUFFER, null);
    gl2.pixelStorei(gl2.UNPACK_FLIP_Y_WEBGL, 0);
    gl2.pixelStorei(gl2.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0);
  }

  // ── Lifecycle: onRemove ───────────────────────────────────────────
  onRemove(): void {
    if (this.bundle) {
      this.bundle.scene.dispose();
      this.bundle.engine.dispose();
      this.bundle = null;
    }
  }

  // ── Private helpers ───────────────────────────────────────────────

  private async loadModels(): Promise<void> {
    if (!this.bundle) return;
    const { scene, geoAnchorRoot, localSceneRoot } = this.bundle;

    try {
      // Anchor
      if (DEBUG.useDebugAnchorBox) {
        createDebugAnchorBox(scene, geoAnchorRoot);
      } else {
        this.anchorModelRoot = await loadAnchorModel(scene, geoAnchorRoot);
      }

      // Local models (unless hidden by debug flag)
      if (!DEBUG.hideLocalModels) {
        this.localModelRoots = await loadLocalModels(scene, localSceneRoot);
      }
    } catch (err) {
      console.error("[BabylonAnchorLayer] Failed to load models:", err);
    }
  }

}
