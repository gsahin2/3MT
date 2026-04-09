/**
 * createDebugAnchorBox.ts
 *
 * Creates a simple coloured Babylon box as a stand-in for anchor.glb.
 * Useful for verifying that the geo-projection pipeline works before
 * loading the real model.
 */

import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { Scene } from "@babylonjs/core/scene";
import { Mesh } from "@babylonjs/core/Meshes/mesh";

/**
 * Create a bright 2 × 2 × 2 m debug box at the anchor position.
 */
export function createDebugAnchorBox(
  scene: Scene,
  parent: TransformNode,
): Mesh {
  const box = MeshBuilder.CreateBox("DebugAnchorBox", { size: 2 }, scene);
  box.parent = parent;

  const mat = new StandardMaterial("debugBoxMat", scene);
  mat.diffuseColor = new Color3(0.1, 0.85, 0.4); // vivid green
  mat.emissiveColor = new Color3(0.05, 0.3, 0.15);
  box.material = mat;

  console.log("[DebugAnchor] Created debug anchor box");
  return box;
}
