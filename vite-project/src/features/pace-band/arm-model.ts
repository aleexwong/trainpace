/**
 * The arm in the 3D view: a real body mesh, not shapes built in code.
 * scripts/build-arm-model.py makes the files from MakeHuman's CC0 assets.
 */
import meshUrl from "./assets/arm.bin?url";
import poresUrl from "./assets/arm-pores.webp?url";
import skinUrl from "./assets/arm-skin.webp?url";

export interface ArmModel {
  mesh: ArrayBuffer;
  skin: HTMLImageElement;
  pores: HTMLImageElement;
}

async function loadMesh() {
  const response = await fetch(meshUrl);
  if (!response.ok) throw new Error(`Arm model: HTTP ${response.status}`);
  return response.arrayBuffer();
}

async function loadImage(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

export async function loadArm(): Promise<ArmModel> {
  const [mesh, skin, pores] = await Promise.all([loadMesh(), loadImage(skinUrl), loadImage(poresUrl)]);
  return { mesh, skin, pores };
}
