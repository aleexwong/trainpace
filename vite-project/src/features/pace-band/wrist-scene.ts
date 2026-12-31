/**
 * A wrist with the band on it, built in millimetres. The camera never zooms
 * with the wrist size, so a bigger wrist looks bigger on screen.
 */
import {
  AmbientLight,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CapsuleGeometry,
  Color,
  DirectionalLight,
  FrontSide,
  Group,
  Mesh,
  MeshLambertMaterial,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import { OVERLAP_MM } from "./band-math";
import type { Band } from "./types";

/** A wrist is wider than it is thick. This is the usual width-to-depth ratio. */
const WRIST_RATIO = 1.4;
const TEXTURE_PX_PER_MM = 14;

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
  for (let r = 0; r <= ROWS; r++) {
    const s = (r / ROWS) * band.lengthMm;
    // The seam sits at the back of the wrist, half a loop from the front.
    const t = angleAt(s - band.loopMm / 2);
    // Lift the printed start of the band over the blank end below it.
    const lift = 0.5 * Math.min(1, Math.max(0, (OVERLAP_MM + 15 - s) / 15));
    const y = -(half.y + lift) * Math.sin(t);
    const z = (half.z + lift) * Math.cos(t);
    positions.push(-band.widthMm / 2, y, z, band.widthMm / 2, y, z);
    uvs.push(0, 1 - r / ROWS, 1, 1 - r / ROWS);
  }
  return gridGeometry(positions, 2, uvs);
}

/** [distance along the arm, width scale, depth scale]. Exactly 1 under the band. */
const ARM: [number, number, number][] = [
  [-260, 1.5, 2],
  [-110, 1.2, 1.4],
  [-34, 1, 1],
  [30, 1, 1],
  [58, 1.2, 1],
  [90, 1.33, 0.85],
  [118, 1.3, 0.68],
  [128, 1.1, 0.45],
  [131, 0.01, 0.01],
];

function armGeometry(wristMm: number) {
  const { half } = ellipseByArc(wristMm);
  const AROUND = 72;
  const positions: number[] = [];
  for (let i = 0; i < ARM.length - 1; i++) {
    const [x0, w0, d0] = ARM[i];
    const [x1, w1, d1] = ARM[i + 1];
    for (let k = i === 0 ? 0 : 1; k <= 12; k++) {
      const f = k / 12;
      const e = f * f * (3 - 2 * f);
      for (let a = 0; a <= AROUND; a++) {
        const t = (a / AROUND) * Math.PI * 2;
        positions.push(
          x0 + (x1 - x0) * f,
          Math.sin(t) * half.y * (w0 + (w1 - w0) * e),
          Math.cos(t) * half.z * (d0 + (d1 - d0) * e)
        );
      }
    }
  }
  return gridGeometry(positions, AROUND + 1);
}

function capsule(from: Vector3, to: Vector3, radius: number) {
  const direction = to.clone().sub(from);
  const geometry = new CapsuleGeometry(radius, direction.length(), 8, 20);
  const mesh = new Mesh(geometry);
  mesh.position.copy(from).add(to).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), direction.normalize());
  return mesh;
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

export interface WristScene {
  setBand(band: Band): void;
  /** Turn the wrist, in degrees. */
  setTurn(degrees: number): void;
  resize(): void;
  dispose(): void;
}

/** Throws when the browser has no WebGL. */
export function createWristScene(canvas: HTMLCanvasElement): WristScene {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new Scene();
  const camera = new PerspectiveCamera(22, 1, 10, 2000);
  scene.add(new AmbientLight(0xffffff, 1.9));
  const key = new DirectionalLight(0xffffff, 1.7);
  key.position.set(-120, 260, 300);
  scene.add(key);

  const arm = new Group();
  scene.add(arm);
  const skin = new MeshLambertMaterial({ color: new Color("#a9b4c2") });
  const face = new MeshLambertMaterial({ side: FrontSide });
  const inside = new MeshLambertMaterial({ color: 0xffffff, side: BackSide });

  // Drawn only when something changes, so an idle page uses no battery.
  let frame = 0;
  const draw = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      renderer.render(scene, camera);
    });
  };

  const clearArm = () => {
    arm.children.forEach((child) => (child as Mesh).geometry.dispose());
    arm.clear();
    face.map?.dispose();
  };

  return {
    setBand(band) {
      clearArm();
      const { half } = ellipseByArc(band.wristMm);
      const palm = half.y * 1.3;
      const fingers = [0.72, 0.24, -0.24, -0.7].map((f, i) =>
        capsule(
          new Vector3(112, f * palm, 0),
          new Vector3([172, 184, 176, 156][i], f * palm * 1.08, -4),
          palm * 0.215
        )
      );
      const thumb = capsule(
        new Vector3(56, half.y * 0.72, -3),
        new Vector3(108, half.y * 1.75, -6),
        half.y * 0.32
      );
      arm.add(new Mesh(armGeometry(band.wristMm)), thumb, ...fingers);
      arm.children.forEach((child) => ((child as Mesh).material = skin));

      const texture = new CanvasTexture(drawBand(band));
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      face.map = texture;
      face.needsUpdate = true;
      const geometry = bandGeometry(band);
      arm.add(new Mesh(geometry, face), new Mesh(geometry, inside));
      draw();
    },
    setTurn(degrees) {
      arm.rotation.x = (degrees * Math.PI) / 180;
      draw();
    },
    resize() {
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Show at least 100 mm of height and 105 mm of arm, on any screen shape.
      const viewHeight = Math.max(100, 105 / camera.aspect);
      const distance = viewHeight / 2 / Math.tan((camera.fov * Math.PI) / 360);
      camera.position.set(-distance * 0.24, distance * 0.14, distance * 0.96);
      camera.lookAt(4, 0, 0);
      camera.updateProjectionMatrix();
      draw();
    },
    dispose() {
      cancelAnimationFrame(frame);
      clearArm();
      [skin, face, inside].forEach((m) => m.dispose());
      renderer.dispose();
    },
  };
}
