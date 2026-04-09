/**
 * loadAnchorModel.ts
 *
 * Loads anchor.glb and parents it under the GeoAnchorRoot.
 * The anchor model sits exactly at the geographic origin.
 */

import { SceneLoader } from "@babylonjs/core/Loading/sceneLoader";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { Scene } from "@babylonjs/core/scene";

// Side-effect import — registers the glTF loader plugin.
import "@babylonjs/loaders/glTF";

/**
 * Load anchor.glb and attach it to the given parent node.
 *
 * @returns The root TransformNode of the imported anchor hierarchy.
 */
export async function loadAnchorModel(
  scene: Scene,
  parent: TransformNode,
): Promise<TransformNode> {
  const result = await SceneLoader.ImportMeshAsync(
    "",              // meshNames — empty = all
    "/models/",      // rootUrl  — Vite serves /public at /
    "anchor.glb",    // sceneFilename
    scene,
  );

  // Create a clean wrapper node so the imported hierarchy is easy to manage.
  const anchorRoot = new TransformNode("AnchorModelRoot", scene);
  anchorRoot.parent = parent;

  for (const mesh of result.meshes) {
    // Only reparent top-level meshes (whose parent is the __root__)
    if (!mesh.parent || mesh.parent.name === "__root__") {
      mesh.parent = anchorRoot;
    }
  }

  console.log("[AnchorModel] Loaded anchor.glb — meshes:", result.meshes.length);
  return anchorRoot;
}
