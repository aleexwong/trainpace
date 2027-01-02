"""Builds the arm in src/features/pace-band/assets/ from MakeHuman's CC0 body.

    git clone --depth 1 https://github.com/makehumancommunity/makehuman
    curl -O https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip
    unzip makehuman_system_assets_cc0.zip 'skins/*' -d assets
    pip install numpy scipy pillow
    python3 scripts/build-arm-model.py makehuman assets

Output frame, in millimetres, for a 170 mm wrist: the band sits at the origin,
fingers point to +x, the thumb to +y and the back of the hand to +z.
"""
import json
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.spatial import cKDTree

DATA = Path(sys.argv[1]) / "makehuman/data"
SKIN = Path(sys.argv[2]) / "skins/young_caucasian_male/young_lightskinned_male_diffuse.png"
OUT = Path(__file__).resolve().parent.parent / "src/features/pace-band/assets"

WRIST_MM = 170
WRIST_RATIO = 1.4  # Same as WRIST_RATIO in wrist-scene.ts.
BAND_TO_WRIST_JOINT_MM = 20  # Where a watch sits: just above the wrist bones.
ATLAS_PX_PER_MM = 2.4  # A little over what the source photo holds.
TILE_PX = 512

# Degrees of bend at each joint for a relaxed hand, knuckle first. The source
# hand is already a little bent, so these only change how much.
CURL = {2: (-9, 2, 1), 3: (-5, 5, 3), 4: (-1, 8, 4), 5: (2, 9, 4)}
# Degrees to bring each finger towards the middle one.
CLOSE = {2: 3, 3: 0, 4: -3, 5: -7}


def normal(v):
    return v / np.linalg.norm(v, axis=-1, keepdims=True)


def rotation(axis, degrees):
    x, y, z = normal(np.asarray(axis, float))
    k = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
    a = np.radians(degrees)
    return np.eye(3) + np.sin(a) * k + (1 - np.cos(a)) * k @ k


def smoothstep(lo, hi, v):
    f = np.clip((v - lo) / (hi - lo), 0, 1)
    return f * f * (3 - 2 * f)


# --- Body shape ------------------------------------------------------------
verts, tex, faces, group = [], [], [], ""
for line in open(DATA / "3dobjs/base.obj"):
    p = line.split()
    if not p:
        continue
    if p[0] == "v":
        verts.append([float(c) for c in p[1:4]])
    elif p[0] == "vt":
        tex.append([float(c) for c in p[1:3]])
    elif p[0] == "g":
        group = p[1]
    elif p[0] == "f" and group == "body":
        faces.append([[int(i) - 1 for i in c.split("/")[:2]] for c in p[1:]])
V, tex = np.array(verts), np.array(tex)

for name in ("caucasian-male-young", "universal-male-young-averagemuscle-averageweight"):
    for line in open(DATA / f"targets/macrodetails/{name}.target"):
        p = line.split()
        if len(p) == 4 and p[0] != "#":
            V[int(p[0])] += [float(c) for c in p[1:]]
V *= 100  # decimetres to millimetres

rig = json.load(open(DATA / "rigs/default.mhskel"))
weights = json.load(open(DATA / "rigs/default_weights.mhw"))["weights"]
joint = {n: V[i].mean(0) for n, i in rig["joints"].items()}


def head(bone):
    return joint[f"{bone}.R____head"]


# --- Turn the arm into the output frame ------------------------------------
wrist = head("wrist")
x = normal(wrist - head("lowerarm01"))
y = head("finger2-1") - head("finger5-1")
y = normal(y - x * (y @ x))
frame = np.stack([x, y, np.cross(x, y)])
V = (V - wrist) @ frame.T
joint = {n: (p - wrist) @ frame.T for n, p in joint.items()}

# --- Pose ------------------------------------------------------------------
turn = {}
reach = normal(head("finger3-1"))
# Straighten the wrist.
turn["wrist.R"] = rotation(np.cross(reach, [1, 0, 0]), np.degrees(np.arccos(reach[0])))
for f, bends in CURL.items():
    along = normal(joint[f"finger{f}-3.R____tail"] - head(f"finger{f}-1"))
    across = normal(np.cross([0, 0, 1], along))
    for i, bend in enumerate(bends, 1):
        turn[f"finger{f}-{i}.R"] = rotation(across, bend)
    turn[f"finger{f}-1.R"] = rotation([0, 0, 1], -CLOSE[f]) @ turn[f"finger{f}-1.R"]

pose = {}


def solve(bone):
    if bone is None:
        return np.eye(3), np.zeros(3)
    if bone not in pose:
        r, t = solve(rig["bones"][bone]["parent"])
        h = joint[rig["bones"][bone]["head"]]
        local = turn.get(bone, np.eye(3))
        pose[bone] = r @ local, r @ (h - local @ h) + t
    return pose[bone]


posed, total, on_arm = np.zeros_like(V), np.zeros(len(V)), np.zeros(len(V))
for bone, pairs in weights.items():
    ids = np.array([i for i, _ in pairs], int)
    w = np.array([w for _, w in pairs])
    r, t = solve(bone)
    posed[ids] += w[:, None] * (V[ids] @ r.T + t)
    total[ids] += w
    if re.match(r"(lowerarm|wrist|finger|metacarpal).*\.R", bone):
        on_arm[ids] += w
V = np.where(total[:, None] > 0, posed / np.maximum(total, 1e-9)[:, None], V)
faces = [f for f in faces if min(on_arm[i] for i, _ in f) > 0.3]

used = sorted({i for f in faces for i, _ in f})
slot = {v: k for k, v in enumerate(used)}
P = V[used] + [BAND_TO_WRIST_JOINT_MM, 0, 0]
F = np.array([[slot[i] for i, _ in f] for f in faces])
UV = np.array([[tex[t] for _, t in f] for f in faces])


# --- Catmull-Clark ---------------------------------------------------------
def subdivide(P, F, UV):
    n = len(P)
    centre = P[F].mean(1)
    edges = np.stack([F, np.roll(F, -1, 1)], 2).reshape(-1, 2)
    unique, which, count = np.unique(np.sort(edges, 1), axis=0, return_inverse=True, return_counts=True)
    which = which.reshape(-1)
    middle = P[unique].mean(1)
    around = np.zeros_like(middle)
    np.add.at(around, which, np.repeat(centre, 4, 0))
    border = count == 1
    edge = np.where(border[:, None], middle, (2 * middle + around) / 4)

    valence = np.bincount(F.ravel(), minlength=n)[:, None]
    face_avg, mid_avg, mid_n = np.zeros_like(P), np.zeros_like(P), np.zeros((n, 1))
    np.add.at(face_avg, F.ravel(), np.repeat(centre, 4, 0))
    for side in (0, 1):
        np.add.at(mid_avg, unique[:, side], middle)
        np.add.at(mid_n, unique[:, side], 1)
    Q = (face_avg / valence + 2 * mid_avg / mid_n + (valence - 3) * P) / valence
    on_border = np.unique(unique[border])
    Q[on_border] = P[on_border]

    e = n + which.reshape(-1, 4)
    c = n + len(unique) + np.arange(len(F))
    uv_mid, uv_c = (UV + np.roll(UV, -1, 1)) / 2, UV.mean(1)
    quads = [np.stack([F[:, k], e[:, k], c, e[:, k - 1]], 1) for k in range(4)]
    quv = [np.stack([UV[:, k], uv_mid[:, k], uv_c, uv_mid[:, k - 1]], 1) for k in range(4)]
    return np.concatenate([Q, edge, centre]), np.concatenate(quads), np.concatenate(quv)


P, F, UV = subdivide(P, F, UV)

# --- Fit the wrist to the band ---------------------------------------------
t = np.linspace(0, 2 * np.pi, 4096)
ring = np.hypot(np.diff(WRIST_RATIO * np.sin(t)), np.diff(np.cos(t))).sum()
half_z = WRIST_MM / ring
half_y = half_z * WRIST_RATIO


def section(at, width=5):
    q = P[abs(P[:, 0] - at) < width]
    lo, hi = q.min(0), q.max(0)
    return np.array([*(lo + hi)[1:] / 2, *(hi - lo)[1:] / 2])


mid = np.mean([section(a) for a in (-12, -6, 0, 6, 12)], 0)
scale = (half_y + half_z) / (mid[2] + mid[3])
print("wrist before the fit (half width, half depth):", mid[2:].round(1), "scale", scale.round(3))
P = P * scale
P[:, 1:] -= mid[:2] * scale
angle = np.arctan2(P[:, 1] / half_y, P[:, 2] / half_z)
on_ellipse = np.stack([half_y * np.sin(angle), half_z * np.cos(angle)], 1)
# Short on the hand side, long on the forearm, where the change would show.
grip = (1 - smoothstep(20, np.where(P[:, 0] > 0, 46, 100), abs(P[:, 0])))[:, None]
P[:, 1:] += (on_ellipse - P[:, 1:]) * grip

# --- Normals and shade between the fingers ---------------------------------
tris = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])
N = np.zeros_like(P)
cross = np.cross(P[tris[:, 1]] - P[tris[:, 0]], P[tris[:, 2]] - P[tris[:, 0]])
for k in range(3):
    np.add.at(N, tris[:, k], cross)
N = normal(N)


def open_sky(rays=64, reach=70):
    """How much of the space around each point other skin does not block."""
    i = np.arange(rays) + 0.5
    up, turn = np.sqrt(1 - i / rays), np.pi * (1 + 5**0.5) * i
    flat = np.sqrt(1 - up**2)
    local = np.stack([flat * np.cos(turn), flat * np.sin(turn), up], 1)
    a, e1, e2 = P[tris[:, 0]], P[tris[:, 1]] - P[tris[:, 0]], P[tris[:, 2]] - P[tris[:, 0]]
    middle = a + (e1 + e2) / 3
    tree = cKDTree(middle)
    sky = np.ones(len(P))
    for v in np.flatnonzero(P[:, 0] > 15):
        near = tree.query_ball_point(P[v], reach)
        n = N[v]
        near = np.array([j for j in near], int)
        near = near[(middle[near] - P[v]) @ n > 0.1]
        if not len(near):
            continue
        side = normal(np.cross(n, [1, 0, 0] if abs(n[0]) < 0.9 else [0, 1, 0]))
        d = local @ np.stack([side, np.cross(n, side), n])
        o = P[v] + n * 0.4 - a[near]
        q = np.cross(o, e1[near])
        h = np.cross(d[:, None], e2[near][None])
        det = np.einsum("tk,rtk->rt", e1[near], h)
        det = np.where(abs(det) < 1e-9, 1e-9, det)
        u = np.einsum("tk,rtk->rt", o, h) / det
        w = (d @ q.T) / det
        far = np.einsum("tk,tk->t", e2[near], q) / det
        hit = (u >= 0) & (w >= 0) & (u + w <= 1) & (far > 0)
        gap = np.where(hit, far, reach).min(1).clip(0, reach)
        sky[v] = (gap / reach).mean() ** 0.8
    return sky


sky = open_sky()

# --- Atlas: the hand on the left, the forearm on the right -----------------
# Both at the same scale, so the fine skin pattern has one size everywhere.
source = np.asarray(Image.open(SKIN).convert("RGB")).astype(float)
pixels = np.stack([UV[..., 0], 1 - UV[..., 1]], -1) * source.shape[0]
hand = UV[:, :, 1].mean(1) < 0.3
GAP = 6
pieces, left = [], GAP
atlas_uv = np.zeros_like(pixels)
for part in (hand, ~hand):
    q = pixels[part]
    along, across = q[:, 1] - q[:, 0], q[:, 3] - q[:, 0]
    area_px = abs(along[:, 0] * across[:, 1] - along[:, 1] * across[:, 0]).sum()
    c = P[F[part]]
    area_mm = np.linalg.norm(np.cross(c[:, 1] - c[:, 0], c[:, 3] - c[:, 0]), axis=1).sum()
    zoom = ATLAS_PX_PER_MM * np.sqrt(area_mm / area_px)
    lo, hi = q.min((0, 1)), q.max((0, 1))
    w, h = np.ceil((hi - lo) * zoom).astype(int)
    atlas_uv[part] = (q - lo) * zoom + [left, GAP]
    yy, xx = np.mgrid[-GAP : h + GAP, -GAP : w + GAP]
    at = [yy / zoom + lo[1] - 0.5, xx / zoom + lo[0] - 0.5]
    pieces.append((left, np.stack([ndimage.map_coordinates(source[..., k], at, order=3, mode="nearest") for k in range(3)], -1)))
    left += w + 2 * GAP
    print("source px per mm:", round(ATLAS_PX_PER_MM / zoom, 2))
size = np.array([left, max(p.shape[0] for _, p in pieces)])
atlas = np.tile(source.reshape(-1, 3).mean(0), (size[1], size[0], 1))
for at, piece in pieces:
    atlas[: piece.shape[0], at - GAP : at - GAP + piece.shape[1]] = piece
# Bring back the edge that enlarging the photo loses.
atlas += 0.7 * (atlas - ndimage.gaussian_filter(atlas, (1.6, 1.6, 0)))
OUT.mkdir(exist_ok=True)
Image.fromarray(atlas.clip(0, 255).astype("uint8")).save(OUT / "arm-skin.webp", quality=86, method=6)

# --- Fine skin pattern: a tile of small cells with grooves between them ----
rng = np.random.default_rng(4)
CELLS = 26
grid = np.stack(np.meshgrid(np.arange(CELLS), np.arange(CELLS)), -1).reshape(-1, 2)
points = (grid + 0.5 + rng.uniform(-0.45, 0.45, grid.shape)) / CELLS
yy, xx = np.mgrid[0:TILE_PX, 0:TILE_PX] / TILE_PX
near, _ = cKDTree(points, boxsize=1).query(np.stack([xx, yy], -1).reshape(-1, 2), k=2)
groove = np.clip((near[:, 1] - near[:, 0]) * CELLS / 0.35, 0, 1).reshape(TILE_PX, TILE_PX)
grain = ndimage.gaussian_filter(rng.normal(size=(TILE_PX, TILE_PX)), 5, mode="wrap")
tile = ndimage.gaussian_filter(groove, 1.2, mode="wrap") + 0.25 * grain / grain.std()
tile = (tile - tile.min()) / np.ptp(tile)
Image.fromarray((tile * 255).astype("uint8")).resize((256, 256), Image.LANCZOS).save(OUT / "arm-pores.webp", quality=70)

# --- File: vertex count, index count, 16 bytes a vertex, 16-bit indices ----
coords = np.round(atlas_uv / size * 65535).clip(0, 65535).astype(int).reshape(-1, 2)
keys = np.column_stack([F.ravel(), coords])
unique, index = np.unique(keys, axis=0, return_inverse=True)
index = index.reshape(-1, 4)
index = np.concatenate([index[:, [0, 1, 2]], index[:, [0, 2, 3]]])
assert len(unique) < 65536
v = unique[:, 0]
out = np.zeros(len(v), dtype=[("p", "<i2", 3), ("sky", "<u2"), ("n", "i1", 4), ("uv", "<u2", 2)])
out["p"] = np.round(P[v] * 100)
out["sky"] = np.round(sky[v] * 65535)
out["n"][:, :3] = np.round(N[v] * 127)
out["uv"] = unique[:, 1:]
with open(OUT / "arm.bin", "wb") as f:
    f.write(np.array([len(v), index.size], "<u4").tobytes())
    f.write(out.tobytes())
    f.write(index.astype("<u2").tobytes())
print("atlas", size, len(v), "vertices", len(index), "triangles")
