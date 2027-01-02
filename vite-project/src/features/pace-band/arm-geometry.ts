import { BufferAttribute, BufferGeometry } from "three";
import { ARM_LIGHT, ARM_POINTS, ARM_QUADS } from "./arm-mesh";

/** A wrist is wider than it is thick. This is the usual width-to-depth ratio. */
const WRIST_RATIO = 1.4;
/** Distance around the wrist of the mesh as it comes. */
const MESH_WRIST_MM = 131;
const MESH_HALF = { y: 22.8, z: 19 };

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

function decode(base64: string) {
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)).buffer;
}

/** x, y, z and light. */
const STRIDE = 4;

interface QuadMesh {
  points: Float32Array;
  quads: Uint32Array;
}

/** One round of Catmull-Clark smoothing on a closed mesh. Four times the faces. */
function smooth({ points, quads }: QuadMesh): QuadMesh {
  const nPoints = points.length / STRIDE;
  const nFaces = quads.length / 4;
  // A closed quad mesh has twice as many edges as faces.
  const nEdges = nFaces * 2;
  const firstFace = nPoints + nEdges;
  const out = new Float32Array((firstFace + nFaces) * STRIDE);
  const outQuads = new Uint32Array(nFaces * 16);
  const faceSum = new Float32Array(nPoints * STRIDE);
  const edgeSum = new Float32Array(nPoints * STRIDE);
  const valence = new Uint8Array(nPoints);

  for (let f = 0; f < nFaces; f++) {
    for (let k = 0; k < STRIDE; k++) {
      let sum = 0;
      for (let c = 0; c < 4; c++) sum += points[quads[f * 4 + c] * STRIDE + k];
      out[(firstFace + f) * STRIDE + k] = sum / 4;
      for (let c = 0; c < 4; c++) faceSum[quads[f * 4 + c] * STRIDE + k] += sum / 4;
    }
  }

  const edges = new Map<number, number>();
  const edgeOf = (a: number, b: number) => {
    const key = Math.min(a, b) * nPoints + Math.max(a, b);
    let edge = edges.get(key);
    if (edge === undefined) {
      edge = nPoints + edges.size;
      edges.set(key, edge);
      valence[a]++;
      valence[b]++;
      for (let k = 0; k < STRIDE; k++) {
        const ends = points[a * STRIDE + k] + points[b * STRIDE + k];
        out[edge * STRIDE + k] = ends / 4;
        edgeSum[a * STRIDE + k] += ends / 2;
        edgeSum[b * STRIDE + k] += ends / 2;
      }
    }
    return edge;
  };
  for (let f = 0; f < nFaces; f++) {
    for (let c = 0; c < 4; c++) {
      const point = quads[f * 4 + c];
      const after = edgeOf(point, quads[f * 4 + ((c + 1) % 4)]);
      const before = edgeOf(quads[f * 4 + ((c + 3) % 4)], point);
      for (let k = 0; k < STRIDE; k++) out[after * STRIDE + k] += out[(firstFace + f) * STRIDE + k] / 4;
      outQuads.set([point, after, firstFace + f, before], (f * 4 + c) * 4);
    }
  }

  for (let p = 0; p < nPoints; p++) {
    const n = valence[p];
    for (let k = 0; k < STRIDE; k++) {
      const i = p * STRIDE + k;
      out[i] = (faceSum[i] / n + (2 * edgeSum[i]) / n + (n - 3) * points[i]) / n;
    }
  }
  return { points: out, quads: outQuads };
}

let smoothArm: { points: Float32Array; index: BufferAttribute } | undefined;

/** The smooth arm, made once. Every wrist size starts from it. */
function getSmoothArm() {
  if (smoothArm) return smoothArm;
  const places = new Int16Array(decode(ARM_POINTS));
  const light = new Uint8Array(decode(ARM_LIGHT));
  const { points, quads } = smooth(
    smooth({
      points: Float32Array.from({ length: light.length * STRIDE }, (_, i) => {
        const point = Math.floor(i / STRIDE);
        const k = i % STRIDE;
        return k < 3 ? places[point * 3 + k] / 100 : light[point] / 255;
      }),
      quads: Uint32Array.from(new Uint16Array(decode(ARM_QUADS))),
    })
  );
  const index = new Uint32Array((quads.length / 4) * 6);
  for (let f = 0; f < quads.length / 4; f++) {
    const [a, b, c, d] = quads.subarray(f * 4, f * 4 + 4);
    index.set([a, b, c, a, c, d], f * 6);
  }
  smoothArm = { points, index: new BufferAttribute(index, 1) };
  return smoothArm;
}

const ease = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};

/**
 * A left forearm and hand for this wrist size, in millimetres. Under the band
 * the wrist is exactly the ellipse that the band goes around.
 */
export function armGeometry(wristMm: number): BufferGeometry {
  const { points, index } = getSmoothArm();
  const { half } = ellipseByArc(wristMm);
  // Hands differ less than wrists do.
  const hand = 1.05 * Math.sqrt(wristMm / 170);
  const forearm = wristMm / MESH_WRIST_MM;
  const count = points.length / STRIDE;
  const shaped = new Float32Array(count * 3);
  const shade = new Float32Array(count * 3);
  for (let p = 0; p < count; p++) {
    const i = p * STRIDE;
    const x = points[i];
    const y = points[i + 1];
    const z = points[i + 2];
    const exact = 1 - ease((Math.abs(x) - 21) / 30);
    const angle = Math.atan2(y / MESH_HALF.y, z / MESH_HALF.z);
    const scale = x > 0 ? hand : forearm;
    shaped[p * 3] = x > 21 ? 21 + (x - 21) * hand : x;
    shaped[p * 3 + 1] = y * scale + (half.y * Math.sin(angle) - y * scale) * exact;
    shaped[p * 3 + 2] = z * scale + (half.z * Math.cos(angle) - z * scale) * exact;
    shade.fill(0.35 + 0.65 * points[i + 3], p * 3, p * 3 + 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(shaped, 3));
  geometry.setAttribute("color", new BufferAttribute(shade, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}
