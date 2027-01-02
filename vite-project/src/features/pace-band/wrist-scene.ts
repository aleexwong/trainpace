/**
 * A wrist with the band on it, built in millimetres. The camera never zooms
 * with the wrist size, so a bigger wrist looks bigger on screen.
 */
import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  DirectionalLight,
  FrontSide,
  Group,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  RepeatWrapping,
  Scene,
  ShadowMaterial,
  SRGBColorSpace,
  Texture,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { ArmModel } from "./arm-model";
import { OVERLAP_MM } from "./band-math";
import type { Band, Hand } from "./types";

/** A wrist is wider than it is thick. This is the usual width-to-depth ratio. */
const WRIST_RATIO = 1.4;
const TEXTURE_PX_PER_MM = 14;
const GROUND_Y = -92;
/** These match scripts/build-arm-model.py. The mesh is in hundredths of a mm. */
const MODEL_WRIST_MM = 170;
const MODEL_UNIT_MM = 0.01;
const ATLAS_PX_PER_MM = 2.4;
/** One tile of the fine skin pattern covers this much skin. */
const PORE_TILE_MM = 20;

/** Points on an ellipse of the given circumference, looked up by arc length. */
export function ellipseByArc(circumference: number, ratio = WRIST_RATIO) {
  const STEPS = 2048;
  const lengths = [0];
  let py = 0;
  let pz = 1;
  for (let i = 1; i <= STEPS; i++) {
    const t = (i / STEPS) * Math.PI * 2;
    const y = -ratio * Math.sin(t);
    const z = Math.cos(t);
    lengths.push(lengths[i - 1] + Math.hypot(y - py, z - pz));
    py = y;
    pz = z;
  }
  const depth = circumference / lengths[STEPS];
  const half = { y: ratio * depth, z: depth };

  /** Angle after walking `s` mm from the front of the wrist, going down. */
  const angleAt = (s: number) => {
    const target = ((((s % circumference) + circumference) % circumference) / circumference) * lengths[STEPS];
    let lo = 0;
    let hi = STEPS;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (lengths[mid] <= target) lo = mid;
      else hi = mid;
    }
    const f = (target - lengths[lo]) / (lengths[hi] - lengths[lo]);
    return ((lo + f) / STEPS) * Math.PI * 2;
  };
  return { half, angleAt };
}

function gridGeometry(positions: number[], columns: number, uvs?: number[]) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  if (uvs) geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2));
  const rows = positions.length / 3 / columns;
  const index: number[] = [];
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < columns - 1; c++) {
      const a = r * columns + c;
      const b = a + columns;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

function bandGeometry(band: Band) {
  const { half, angleAt } = ellipseByArc(band.loopMm);
  const positions: number[] = [];
  const uvs: number[] = [];
  const ROWS = 320;
  // What faces the runner: a short band's middle, or a long band's first half,
  // so the pace and the first times show before anyone turns the wrist.
  const { top, bottom } = band.printed;
  const front = Math.min((top + bottom) / 2, top + band.loopMm * 0.2);
  for (let r = 0; r <= ROWS; r++) {
    const s = (r / ROWS) * band.lengthMm;
    const t = angleAt(s - front);
    // Lift the printed start of the band over the blank end below it.
    const lift = 0.5 * Math.min(1, Math.max(0, (OVERLAP_MM + 15 - s) / 15));
    const y = -(half.y + lift) * Math.sin(t);
    const z = (half.z + lift) * Math.cos(t);
    positions.push(-band.widthMm / 2, y, z, band.widthMm / 2, y, z);
    uvs.push(0, 1 - r / ROWS, 1, 1 - r / ROWS);
  }
  return gridGeometry(positions, 2, uvs);
}

/** The layout that scripts/build-arm-model.py writes. */
function armGeometry(mesh: ArrayBuffer) {
  const [vertices, indices] = new Uint32Array(mesh, 0, 2);
  const START = 8;
  const STRIDE = 16;
  const end = START + vertices * STRIDE;
  const shorts = new InterleavedBuffer(new Int16Array(mesh, START, vertices * 8), 8);
  const unsigned = new InterleavedBuffer(new Uint16Array(mesh, START, vertices * 8), 8);
  const bytes = new InterleavedBuffer(new Int8Array(mesh, START, vertices * STRIDE), STRIDE);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new InterleavedBufferAttribute(shorts, 3, 0));
  geometry.setAttribute("sky", new InterleavedBufferAttribute(unsigned, 1, 3, true));
  geometry.setAttribute("normal", new InterleavedBufferAttribute(bytes, 3, 8, true));
  geometry.setAttribute("uv", new InterleavedBufferAttribute(unsigned, 2, 6, true));
  geometry.setIndex(new BufferAttribute(new Uint16Array(mesh, end, indices), 1));
  return geometry;
}

function imageTexture(image: HTMLImageElement) {
  const texture = new Texture(image);
  texture.flipY = false;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

/** Skin that gets darker between the fingers and fades out below the elbow. */
function skinMaterial({ skin, pores }: ArmModel) {
  const map = imageTexture(skin);
  map.colorSpace = SRGBColorSpace;
  const bumpMap = imageTexture(pores);
  bumpMap.wrapS = bumpMap.wrapT = RepeatWrapping;
  bumpMap.repeat.set(skin.width, skin.height).divideScalar(ATLAS_PX_PER_MM * PORE_TILE_MM);
  const material = new MeshStandardMaterial({ map, bumpMap, bumpScale: 0.35, roughness: 0.5, transparent: true });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float sky;\nvarying float vSky;\nvarying float vAlong;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSky = sky;\nvAlong = position.x / 100.0;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vSky;\nvarying float vAlong;")
      .replace(
        "#include <map_fragment>",
        // Light that reaches a fold has passed through skin, so it is redder.
        `#include <map_fragment>
        diffuseColor.rgb *= pow(vec3(vSky), vec3(0.5, 0.9, 1.0));
        diffuseColor.a *= smoothstep(-235.0, -150.0, vAlong);`
      );
  };
  return material;
}

function drawBand(band: Band): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = band.widthMm * TEXTURE_PX_PER_MM;
  canvas.height = Math.round(band.lengthMm * TEXTURE_PX_PER_MM);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.scale(TEXTURE_PX_PER_MM, TEXTURE_PX_PER_MM);
  for (const s of band.shapes) {
    const level = Math.round(s.gray * 255);
    ctx.fillStyle = `rgb(${level} ${level} ${level})`;
    if (s.kind === "rect") ctx.fillRect(s.x, s.y, s.w, s.h);
    else {
      ctx.font = `bold ${s.size}px Helvetica, Arial, sans-serif`;
      ctx.fillText(s.text, s.x, s.y);
    }
  }
  return canvas;
}

export interface View {
  roll: number;
  yaw: number;
  zoom: number;
}

export interface WristScene {
  setBand(band: Band): void;
  setHand(hand: Hand): void;
  /** `roll` turns the arm, `yaw` walks around it (degrees). `zoom` 1 shows it all. */
  setView(view: View): void;
  resize(): void;
  dispose(): void;
}

/** Throws when the browser has no WebGL. */
export function createWristScene(canvas: HTMLCanvasElement, model: ArmModel): WristScene {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 10, 3000);
  // Soft light from all sides, as in a room.
  const room = new RoomEnvironment();
  const pmrem = new PMREMGenerator(renderer);
  const surroundings = pmrem.fromScene(room, 0.04);
  room.dispose();
  pmrem.dispose();
  scene.environment = surroundings.texture;
  scene.environmentIntensity = 0.55;
  const key = new DirectionalLight(0xffffff, 1.7);
  key.position.set(-90, 260, 170);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 9;
  key.shadow.normalBias = 1.5;
  Object.assign(key.shadow.camera, { left: -220, right: 220, top: 220, bottom: -220, near: 10, far: 700 });
  scene.add(key);

  const ground = new Mesh(new PlaneGeometry(1600, 1600), new ShadowMaterial({ opacity: 0.13 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = GROUND_Y;
  ground.receiveShadow = true;
  scene.add(ground);

  const arm = new Group();
  scene.add(arm);
  // The limb is modelled as a right hand with the thumb up. It is flipped so
  // the thumb points at the runner, and the band's text always reads the same way.
  const limb = new Group();
  const strap = new Group();
  arm.add(limb, strap);
  /** Which way the fingers point: 1 is right (a left hand), -1 is left. */
  let side = 1;
  let size = 1;
  const skin = skinMaterial(model);
  const limbMesh = new Mesh(armGeometry(model.mesh), skin);
  limbMesh.castShadow = true;
  limbMesh.receiveShadow = true;
  limb.add(limbMesh);
  const placeLimb = () => {
    const unit = size * MODEL_UNIT_MM;
    // A thick wrist has a longer hand, but not by as much.
    limb.scale.set((side * unit) / Math.sqrt(size), -unit, unit);
  };
  const face = new MeshStandardMaterial({ side: FrontSide, roughness: 0.9 });
  const inside = new MeshStandardMaterial({ color: 0xffffff, side: BackSide, roughness: 0.9 });

  // Drawn only when something changes, so an idle page uses no battery.
  let frame = 0;
  const draw = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      renderer.render(scene, camera);
    });
  };

  let view: View = { roll: 0, yaw: 0, zoom: 1 };
  const place = () => {
    arm.rotation.x = (view.roll * Math.PI) / 180;
    // Far enough to show 142 mm of height and 270 mm of arm at zoom 1.
    const height = Math.max(142, 270 / camera.aspect) / view.zoom;
    const distance = height / 2 / Math.tan((camera.fov * Math.PI) / 360);
    const yaw = (view.yaw * Math.PI) / 180;
    const pitch = 0.3;
    // Look at the middle of the hand and wrist, and at the band when zoomed in.
    const x = (side * 72) / view.zoom ** 2;
    camera.position.set(
      x + distance * Math.cos(pitch) * Math.sin(yaw),
      distance * Math.sin(pitch),
      distance * Math.cos(pitch) * Math.cos(yaw)
    );
    camera.lookAt(x, -3 / view.zoom ** 2, 0);
    draw();
  };

  // A phone can drop the graphics context in the background. Draw again when
  // it comes back, because nothing else would.
  canvas.addEventListener("webglcontextrestored", draw);

  const clearStrap = () => {
    strap.children.forEach((child) => (child as Mesh).geometry.dispose());
    strap.clear();
    face.map?.dispose();
  };

  return {
    setBand(band) {
      clearStrap();
      size = band.wristMm / MODEL_WRIST_MM;
      placeLimb();

      const texture = new CanvasTexture(drawBand(band));
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      face.map = texture;
      face.needsUpdate = true;
      const geometry = bandGeometry(band);
      strap.add(new Mesh(geometry, face), new Mesh(geometry, inside));
      strap.children.forEach((child) => {
        child.castShadow = true;
        child.receiveShadow = true;
      });
      draw();
    },
    setHand(hand) {
      side = hand === "left" ? 1 : -1;
      placeLimb();
      place();
    },
    setView(next) {
      view = next;
      place();
    },
    resize() {
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      place();
    },
    dispose() {
      cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextrestored", draw);
      clearStrap();
      limbMesh.geometry.dispose();
      skin.map?.dispose();
      skin.bumpMap?.dispose();
      surroundings.dispose();
      [skin, face, inside, ground.material].forEach((m) => m.dispose());
      ground.geometry.dispose();
      key.dispose();
      renderer.dispose();
    },
  };
}
