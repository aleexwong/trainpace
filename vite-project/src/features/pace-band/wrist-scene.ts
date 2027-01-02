/**
 * A wrist with the band on it, built in millimetres. The camera never zooms
 * with the wrist size, so a bigger wrist looks bigger on screen.
 */
import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CapsuleGeometry,
  Color,
  DirectionalLight,
  FrontSide,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShadowMaterial,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import { OVERLAP_MM } from "./band-math";
import type { Band, Hand } from "./types";

/** A wrist is wider than it is thick. This is the usual width-to-depth ratio. */
const WRIST_RATIO = 1.4;
const TEXTURE_PX_PER_MM = 14;
const GROUND_Y = -92;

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

/** [distance along the arm, width scale, depth scale]. Exactly 1 under the band. */
const ARM: [number, number, number][] = [
  // A clean cut through the forearm, with a soft edge.
  [-105, 0.001, 0.001],
  [-105, 1.1, 1.26],
  [-103, 1.16, 1.33],
  [-34, 1, 1],
  [26, 1, 1],
  [52, 1.18, 1],
  [80, 1.32, 0.88],
  [100, 1.31, 0.72],
  [114, 1.18, 0.5],
  [124, 0.8, 0.22],
  [126, 0.001, 0.001],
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
  const geometry = gridGeometry(positions, AROUND + 1);
  // The first and last column are the same line: share normals to hide the join.
  const normals = geometry.getAttribute("normal");
  for (let first = 0; first < normals.count; first += AROUND + 1) {
    const last = first + AROUND;
    const n = new Vector3(
      normals.getX(first) + normals.getX(last),
      normals.getY(first) + normals.getY(last),
      normals.getZ(first) + normals.getZ(last)
    ).normalize();
    normals.setXYZ(first, n.x, n.y, n.z);
    normals.setXYZ(last, n.x, n.y, n.z);
  }
  return geometry;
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
export function createWristScene(canvas: HTMLCanvasElement): WristScene {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 10, 3000);
  scene.add(new HemisphereLight(0xffffff, 0x94a3b8, 2));
  const key = new DirectionalLight(0xffffff, 2.6);
  key.position.set(-90, 260, 170);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 5;
  key.shadow.normalBias = 1.5;
  Object.assign(key.shadow.camera, { left: -220, right: 220, top: 220, bottom: -220, near: 10, far: 700 });
  scene.add(key);

  const ground = new Mesh(new PlaneGeometry(1600, 1600), new ShadowMaterial({ opacity: 0.2 }));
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
  const skin = new MeshStandardMaterial({ color: new Color("#b3bfcd"), roughness: 0.6 });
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
    // Far enough to show 142 mm of height and 245 mm of arm at zoom 1.
    const height = Math.max(142, 245 / camera.aspect) / view.zoom;
    const distance = height / 2 / Math.tan((camera.fov * Math.PI) / 360);
    const yaw = (view.yaw * Math.PI) / 180;
    const pitch = 0.3;
    // Look at the middle of the arm, and at the band when zoomed in.
    const x = (side * 22) / view.zoom ** 2;
    camera.position.set(
      x + distance * Math.cos(pitch) * Math.sin(yaw),
      distance * Math.sin(pitch),
      distance * Math.cos(pitch) * Math.cos(yaw)
    );
    camera.lookAt(x, -12 / view.zoom ** 2, 0);
    draw();
  };

  // A phone can drop the graphics context in the background. Draw again when
  // it comes back, because nothing else would.
  canvas.addEventListener("webglcontextrestored", draw);

  const clearArm = () => {
    [limb, strap].forEach((group) => {
      group.children.forEach((child) => (child as Mesh).geometry.dispose());
      group.clear();
    });
    face.map?.dispose();
  };

  return {
    setBand(band) {
      clearArm();
      const { half } = ellipseByArc(band.wristMm);
      const palm = half.y * 1.28;
      const depth = half.z;
      // Two joints per finger, slightly curled, so the hand reads as a hand.
      const fingers = [0.74, 0.25, -0.25, -0.73].flatMap((f, i) => {
        const reach = [68, 76, 71, 56][i];
        const radius = palm * [0.205, 0.215, 0.205, 0.18][i];
        const knuckle = new Vector3(104, f * palm, 0);
        const joint = new Vector3(104 + reach * 0.55, f * palm * 1.08, -depth * 0.12);
        const tip = new Vector3(104 + reach, f * palm * 1.12, -depth * 0.6);
        return [capsule(knuckle, joint, radius), capsule(joint, tip, radius * 0.9)];
      });
      const thumbBase = new Vector3(46, half.y * 0.66, 0);
      const thumbJoint = new Vector3(80, half.y * 1.6, depth * 0.2);
      const thumbTip = new Vector3(112, half.y * 1.95, depth * 0.25);
      limb.add(
        new Mesh(armGeometry(band.wristMm)),
        capsule(thumbBase, thumbJoint, half.y * 0.34),
        capsule(thumbJoint, thumbTip, half.y * 0.28),
        ...fingers
      );
      limb.children.forEach((child) => ((child as Mesh).material = skin));

      const texture = new CanvasTexture(drawBand(band));
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      face.map = texture;
      face.needsUpdate = true;
      const geometry = bandGeometry(band);
      strap.add(new Mesh(geometry, face), new Mesh(geometry, inside));
      [...limb.children, ...strap.children].forEach((child) => {
        child.castShadow = true;
        child.receiveShadow = true;
      });
      draw();
    },
    setHand(hand) {
      side = hand === "left" ? 1 : -1;
      limb.scale.set(side, -1, 1);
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
      clearArm();
      [skin, face, inside, ground.material].forEach((m) => m.dispose());
      ground.geometry.dispose();
      key.dispose();
      renderer.dispose();
    },
  };
}
