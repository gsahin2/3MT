/**
 * loadLocalModels.ts
 *
 * Automatically scans the /public/models/ directory and loads all .glb files
 * (except anchor.glb) into the LocalSceneRoot using configured transforms.
 */

import { SceneLoader } from "@babylonjs/core/Loading/sceneLoader";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { Scene } from "@babylonjs/core/scene";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { getModelTransform } from "../config/localModelConfig";

import "@babylonjs/loaders/glTF";

/**
 * Bulk load all models found in the models directory and place them in the local scene.
 */
export async function loadLocalModels(
  scene: Scene,
  parent: TransformNode,
): Promise<TransformNode[]> {
  // Vite syntax to find all matching files at build/dev time
  const files = import.meta.glob('/public/models/*.glb');
  const filenames = Object.keys(files)
    .map(p => p.split('/').pop()!)
    .filter(name => name !== 'anchor.glb');

  console.log("[LocalModels] Discovered models for bulk loading:", filenames);
  const loadedRoots: TransformNode[] = [];

  const loadPromises = filenames.map(async (filename) => {
    try {
      const result = await SceneLoader.ImportMeshAsync("", "/models/", filename, scene);

      // Wrapper node for clean hierarchy
      const modelRoot = new TransformNode(`LocalModel_${filename}`, scene);
      modelRoot.parent = parent;

      // Apply transform from config
      const transform = getModelTransform(filename);
      modelRoot.position = new Vector3(transform.x, transform.y, transform.z);
      modelRoot.rotation = new Vector3(
        transform.rotationX,
        transform.rotationY,
        transform.rotationZ,
      );
      modelRoot.scaling = new Vector3(transform.scale, transform.scale, transform.scale);

      for (const mesh of result.meshes) {
        if (!mesh.parent || mesh.parent.name === "__root__") {
          mesh.parent = modelRoot;
        }
      }

      loadedRoots.push(modelRoot);
      console.log(`[LocalModels] Loaded ${filename} with meshes:`, result.meshes.length);
    } catch (err) {
      console.error(`[LocalModels] Failed to load ${filename}:`, err);
    }
  });

  await Promise.all(loadPromises);
  return loadedRoots;
}
