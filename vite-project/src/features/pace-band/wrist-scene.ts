/**
 * A wrist with the band on it, built in millimetres. The camera never zooms
 * with the wrist size, so a bigger wrist looks bigger on screen.
 */
import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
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
  WebGLRenderer,
} from "three";
import { armGeometry, ellipseByArc } from "./arm-geometry";
import { OVERLAP_MM } from "./band-math";
import type { Band, Hand } from "./types";

const TEXTURE_PX_PER_MM = 14;
const GROUND_Y = -92;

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
  scene.add(new HemisphereLight(0xffffff, 0x7c8ba1, 1.25));
  const key = new DirectionalLight(0xffffff, 3);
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
  // The limb is a left hand, mirrored for the right. The band is not, so its
  // text always reads the same way.
  const limb = new Group();
  const strap = new Group();
  arm.add(limb, strap);
  /** Which way the fingers point: 1 is right (a left hand), -1 is left. */
  let side = 1;
  const skin = new MeshStandardMaterial({ color: new Color("#aebaca"), roughness: 0.55, vertexColors: true });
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
    // Far enough to show 142 mm of height and 262 mm of arm at zoom 1.
    const height = Math.max(142, 262 / camera.aspect) / view.zoom;
    const distance = height / 2 / Math.tan((camera.fov * Math.PI) / 360);
    const yaw = (view.yaw * Math.PI) / 180;
    const pitch = 0.3;
    // Look at the middle of the hand and band, and at the band when zoomed in.
    const x = (side * 72) / view.zoom ** 2;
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
      limb.add(new Mesh(armGeometry(band.wristMm), skin));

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
      limb.scale.x = side;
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
