#!/usr/bin/env python3
"""
Skyline Penthouse — Direction 1: Anisotropic 3D Gaussian Splat Generator.
Converts Flow room renders + Depth Anything V2 depth maps into:
  1. Standard binary little-endian 3DGS `.ply` (x,y,z, f_dc_0..2, opacity, scale_0..2, rot_0..3)
  2. Compact gzip-compressed `.spz` (`SPZ1` custom compact binary, decoded in-browser via DecompressionStream)
Includes silhouette depth-discontinuity pruning so foreground edges never streak,
surface-normal tangent alignment for elliptical Gaussians, and lower-hemisphere floor calibration to y = 0.0.
"""

from __future__ import annotations

import argparse
import gzip
import json
import math
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path("/home/antigravity")
ROOMS_SRC = ROOT / "public" / "assets" / "rooms"
DEPTH_MODEL_PATH = Path("/home/antigravity/.cache/depth/depth_anything_v2_vits.onnx")
OUT_DIR = ROOT / "skyline-penthouse" / "01-gaussian-splat-world" / "public" / "assets" / "splats"

SH_C0 = 0.28209479177387814

SPLAT_ROOMS = [
    ("rain_lounge",      "Rain Lounge",             "p1", 60.0, 1.55, 8.6, 1.05),
    ("sofa_pit",         "Window Sofa Pit",         "p1", 58.0, 1.55, 8.0, 1.08),
    ("glass_balcony",    "Sky-Terrace Balcony",     "p1", 60.0, 1.50, 9.2, 1.04),
    ("media_wall",       "Cinema & Broadcast Wall", "p1", 58.0, 1.55, 8.2, 1.05),
    ("reading_alcove",   "Reading Alcove",          "p1", 58.0, 1.55, 8.0, 1.05),
    ("kitchen_bar",      "Kitchen & Bar",           "p1", 58.0, 1.55, 8.2, 1.05),
    ("night_studio",     "Night Studio",            "p2", 58.0, 1.55, 8.2, 1.05),
    ("master_suite",     "Master Suite",            "p2", 58.0, 1.55, 8.0, 1.05),
    ("b1_holo_room",     "B1 World Sim & Holo",     "b1", 60.0, 1.55, 8.4, 1.05),
]


def predict_depth_for_image(rgb_img: Image.Image, target_w: int, target_h: int) -> np.ndarray:
    import onnxruntime as ort

    mean = np.array([0.485, 0.456, 0.406], dtype=np.float32)
    std = np.array([0.229, 0.224, 0.225], dtype=np.float32)
    small = rgb_img.convert("RGB").resize((518, 518), Image.Resampling.BICUBIC)
    arr = np.asarray(small, dtype=np.float32) / 255.0
    arr = (arr - mean[None, None, :]) / std[None, None, :]
    tensor = np.transpose(arr, (2, 0, 1))[None, :, :, :]

    sess = ort.InferenceSession(str(DEPTH_MODEL_PATH), providers=["CPUExecutionProvider"])
    inp_name = sess.get_inputs()[0].name
    pred = np.squeeze(sess.run(None, {inp_name: tensor})[0]).astype(np.float32)
    p1, p99 = np.percentile(pred, [1.5, 98.5])
    norm = np.clip((pred - p1) / max(p99 - p1, 1e-6), 0.0, 1.0)
    norm = ndimage.gaussian_filter(norm, sigma=1.4)
    depth_u8 = np.clip(norm * 255.0, 0.0, 255.0).astype(np.uint8)
    return np.asarray(
        Image.fromarray(depth_u8, mode="L").resize((target_w, target_h), Image.Resampling.BICUBIC),
        dtype=np.float32,
    ) / 255.0


def build_gaussians(
    color_img: Image.Image,
    depth_01: np.ndarray,
    fov_deg: float = 60.0,
    near_dist: float = 1.55,
    far_dist: float = 8.4,
    depth_gamma: float = 1.05,
    grid_w: int = 240,
    grid_h: int = 135,
):
    rgb = np.asarray(color_img.convert("RGB").resize((grid_w, grid_h), Image.Resampling.LANCZOS), dtype=np.float32) / 255.0
    d_img = Image.fromarray(np.clip(depth_01 * 255.0, 0, 255).astype(np.uint8), mode="L")
    d = np.asarray(d_img.resize((grid_w, grid_h), Image.Resampling.BILINEAR), dtype=np.float32) / 255.0

    # Gentle smoothing prevents micro-staircasing in surface normals
    d_smooth = ndimage.gaussian_filter(d, sigma=0.75)
    curved = np.power(np.clip(d_smooth, 1e-4, 1.0), depth_gamma)
    z_dist = far_dist + (near_dist - far_dist) * curved  # shape (H, W), positive forward distance

    # Perspective unprojection (OpenGL camera: +X right, +Y up, -Z forward)
    tan_half = math.tan(math.radians(fov_deg) * 0.5)
    aspect = float(grid_w) / float(grid_h)
    us = np.linspace(0.0, 1.0, grid_w, dtype=np.float32)
    vs = np.linspace(1.0, 0.0, grid_h, dtype=np.float32)
    uu, vv = np.meshgrid(us, vs)
    ndc_x = uu * 2.0 - 1.0
    ndc_y = vv * 2.0 - 1.0

    px = ndc_x * tan_half * aspect * z_dist
    py = ndc_y * tan_half * z_dist
    pz = -z_dist
    P = np.stack([px, py, pz], axis=-1)  # (H, W, 3)

    # Surface tangents & normals from central differences
    dP_du = np.gradient(P, axis=1)
    dP_dv = -np.gradient(P, axis=0)
    normals = np.cross(dP_du, dP_dv)
    n_len = np.linalg.norm(normals, axis=-1, keepdims=True)
    normals = normals / np.maximum(n_len, 1e-6)
    # Force normals to face back toward camera (+Z hemisphere)
    cam_dir = -P / np.maximum(np.linalg.norm(P, axis=-1, keepdims=True), 1e-6)
    flip = np.sum(normals * cam_dir, axis=-1, keepdims=True) < 0.0
    normals = np.where(flip, -normals, normals)

    # Silhouette cliff pruning (drop extreme stretched edge pixels rather than making streaks)
    dz_dx = np.abs(np.gradient(z_dist, axis=1)) / np.maximum(z_dist, 0.5)
    dz_dy = np.abs(np.gradient(z_dist, axis=0)) / np.maximum(z_dist, 0.5)
    rel_grad = np.maximum(dz_dx, dz_dy)
    valid = rel_grad < 0.095

    # Floor plane calibration: align lower 28% valid pixels (floor/rug) to y = 0.0
    lower_mask = valid & (vv < 0.30)
    floor_y = float(np.percentile(py[lower_mask], 14)) if np.any(lower_mask) else -1.55
    shift_y = -floor_y
    py_cal = py + shift_y
    P_cal = np.stack([px, py_cal, pz], axis=-1)

    # Anisotropic Gaussian radii proportional to pixel spacing in world meters
    sx = np.clip(np.linalg.norm(dP_du, axis=-1) * 1.48, 0.012, 0.24)
    sy = np.clip(np.linalg.norm(dP_dv, axis=-1) * 1.48, 0.012, 0.24)
    sz = np.clip(np.minimum(sx, sy) * 0.28, 0.004, 0.06)

    # Soften slight overlap factor on steep grazing angles so walls stay crisp
    cos_inc = np.clip(np.sum(normals * cam_dir, axis=-1), 0.28, 1.0)
    sx = np.clip(sx * (0.95 + 0.22 * (1.0 - cos_inc)), 0.012, 0.28)
    sy = np.clip(sy * (0.95 + 0.22 * (1.0 - cos_inc)), 0.012, 0.28)

    # Flatten valid arrays
    pts = P_cal[valid]
    cols = rgb[valid]
    norms = normals[valid]
    scales = np.stack([sx[valid], sy[valid], sz[valid]], axis=-1)

    # Quaternion aligning local +Z (0,0,1) -> normal (nx,ny,nz)
    # Using shortest-arc formula: w = 1 + nz, xyz = (-ny, nx, 0) normalized
    nx, ny, nz = norms[:, 0], norms[:, 1], norms[:, 2]
    qw = 1.0 + nz
    qx = -ny
    qy = nx
    qz = np.zeros_like(nz)
    qlen = np.sqrt(qw * qw + qx * qx + qy * qy + qz * qz)
    small = qlen < 1e-5
    qw = np.where(small, 0.0, qw / np.maximum(qlen, 1e-6))
    qx = np.where(small, 1.0, qx / np.maximum(qlen, 1e-6))
    qy = np.where(small, 0.0, qy / np.maximum(qlen, 1e-6))
    qz = np.where(small, 0.0, qz / np.maximum(qlen, 1e-6))
    quats = np.stack([qw, qx, qy, qz], axis=-1).astype(np.float32)

    return {
        "positions": pts.astype(np.float32),
        "colors": cols.astype(np.float32),
        "normals": norms.astype(np.float32),
        "scales": scales.astype(np.float32),
        "quats": quats,
        "eyeY": round(float(shift_y), 3),
        "floorY": 0.0,
        "count": int(pts.shape[0]),
    }


def write_3dgs_ply(out_path: Path, data: dict) -> None:
    n = data["count"]
    pos = data["positions"]
    cols = data["colors"]
    scales = np.log(np.maximum(data["scales"], 1e-5)).astype(np.float32)
    quats = data["quats"]  # w, x, y, z
    f_dc = ((cols - 0.5) / SH_C0).astype(np.float32)
    opacity = np.full((n, 1), 2.94, dtype=np.float32)  # sigmoid(2.94) ≈ 0.95

    dtype = np.dtype([
        ("x", "<f4"), ("y", "<f4"), ("z", "<f4"),
        ("f_dc_0", "<f4"), ("f_dc_1", "<f4"), ("f_dc_2", "<f4"),
        ("opacity", "<f4"),
        ("scale_0", "<f4"), ("scale_1", "<f4"), ("scale_2", "<f4"),
        ("rot_0", "<f4"), ("rot_1", "<f4"), ("rot_2", "<f4"), ("rot_3", "<f4"),
    ])
    arr = np.empty(n, dtype=dtype)
    arr["x"], arr["y"], arr["z"] = pos[:, 0], pos[:, 1], pos[:, 2]
    arr["f_dc_0"], arr["f_dc_1"], arr["f_dc_2"] = f_dc[:, 0], f_dc[:, 1], f_dc[:, 2]
    arr["opacity"] = opacity[:, 0]
    arr["scale_0"], arr["scale_1"], arr["scale_2"] = scales[:, 0], scales[:, 1], scales[:, 2]
    arr["rot_0"], arr["rot_1"], arr["rot_2"], arr["rot_3"] = quats[:, 0], quats[:, 1], quats[:, 2], quats[:, 3]

    header = (
        "ply\n"
        "format binary_little_endian 1.0\n"
        f"element vertex {n}\n"
        "property float x\nproperty float y\nproperty float z\n"
        "property float f_dc_0\nproperty float f_dc_1\nproperty float f_dc_2\n"
        "property float opacity\n"
        "property float scale_0\nproperty float scale_1\nproperty float scale_2\n"
        "property float rot_0\nproperty float rot_1\nproperty float rot_2\nproperty float rot_3\n"
        "end_header\n"
    ).encode("ascii")

    with open(out_path, "wb") as f:
        f.write(header)
        f.write(arr.tobytes())


def write_compact_spz(out_path: Path, data: dict) -> None:
    """
    Writes compact gzip-compressed SPZ1 binary format for ultra-fast browser loading:
      Header (16 bytes): magic b'SPZ1', uint32 count, float32 eyeY, uint32 flags(0)
      Per splat (24 bytes): float32 x,y,z | float16 sx,sy | int8 nx,ny,nz,pad | uint8 r,g,b,a
    """
    n = data["count"]
    pos = data["positions"].astype("<f4")
    scales_f16 = data["scales"][:, :2].astype("<f2")
    norms_i8 = np.clip(np.round(data["normals"] * 127.0), -127, 127).astype("<i1")
    pad = np.zeros((n, 1), dtype="<i1")
    rgb_u8 = np.clip(np.round(data["colors"] * 255.0), 0, 255).astype("u1")
    alpha_u8 = np.full((n, 1), 255, dtype="u1")

    rec_dtype = np.dtype([
        ("x", "<f4"), ("y", "<f4"), ("z", "<f4"),
        ("sx", "<f2"), ("sy", "<f2"),
        ("nx", "<i1"), ("ny", "<i1"), ("nz", "<i1"), ("pad", "<i1"),
        ("r", "u1"), ("g", "u1"), ("b", "u1"), ("a", "u1"),
    ])
    recs = np.empty(n, dtype=rec_dtype)
    recs["x"], recs["y"], recs["z"] = pos[:, 0], pos[:, 1], pos[:, 2]
    recs["sx"], recs["sy"] = scales_f16[:, 0], scales_f16[:, 1]
    recs["nx"], recs["ny"], recs["nz"], recs["pad"] = norms_i8[:, 0], norms_i8[:, 1], norms_i8[:, 2], pad[:, 0]
    recs["r"], recs["g"], recs["b"], recs["a"] = rgb_u8[:, 0], rgb_u8[:, 1], rgb_u8[:, 2], alpha_u8[:, 0]

    header = struct.pack("<4sIfI", b"SPZ1", n, float(data["eyeY"]), 0)
    with gzip.open(out_path, "wb", compresslevel=6) as gz:
        gz.write(header)
        gz.write(recs.tobytes())


def process_single(input_path: Path, splat_id: str, label: str, floor: str = "p1"):
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    with Image.open(input_path) as img:
        color = img.convert("RGB")
        depth = predict_depth_for_image(color, 768, 432)
    data = build_gaussians(color, depth)
    ply_path = OUT_DIR / f"{splat_id}.ply"
    spz_path = OUT_DIR / f"{splat_id}.spz"
    write_3dgs_ply(ply_path, data)
    write_compact_spz(spz_path, data)

    entry = {
        "id": splat_id,
        "label": label,
        "floor": floor,
        "spzUrl": f"/assets/splats/{splat_id}.spz",
        "plyUrl": f"/assets/splats/{splat_id}.ply",
        "count": data["count"],
        "eyeY": data["eyeY"],
        "spzKB": round(spz_path.stat().st_size / 1024, 1),
        "plyKB": round(ply_path.stat().st_size / 1024, 1),
    }
    return entry


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--single", action="store_true")
    parser.add_argument("--input")
    parser.add_argument("--id")
    parser.add_argument("--label", default="Custom Splat")
    parser.add_argument("--floor", default="p1")
    args = parser.parse_args()

    OUT_DIR.mkdir(parents=True, exist_ok=True)

    if args.single:
        entry = process_single(Path(args.input), args.id, args.label, args.floor)
        print(json.dumps({"ok": True, "splat": entry}))
        return

    manifest = []
    for room_id, label, floor, fov, near_d, far_d, gamma in SPLAT_ROOMS:
        col_path = ROOMS_SRC / f"{room_id}.jpg"
        dep_path = ROOMS_SRC / f"{room_id}_depth.png"
        if not col_path.exists() or not dep_path.exists():
            print(f"[skip] missing source for {room_id}")
            continue
        with Image.open(col_path) as c_im, Image.open(dep_path) as d_im:
            depth = np.asarray(d_im.convert("L"), dtype=np.float32) / 255.0
            data = build_gaussians(c_im, depth, fov, near_d, far_d, gamma)

        ply_path = OUT_DIR / f"{room_id}.ply"
        spz_path = OUT_DIR / f"{room_id}.spz"
        write_3dgs_ply(ply_path, data)
        write_compact_spz(spz_path, data)

        entry = {
            "id": room_id,
            "label": label,
            "floor": floor,
            "spzUrl": f"/assets/splats/{room_id}.spz",
            "plyUrl": f"/assets/splats/{room_id}.ply",
            "count": data["count"],
            "eyeY": data["eyeY"],
            "spzKB": round(spz_path.stat().st_size / 1024, 1),
            "plyKB": round(ply_path.stat().st_size / 1024, 1),
        }
        manifest.append(entry)
        print(f"[splat] {room_id}: {data['count']:,} gaussians | eyeY={data['eyeY']}m | spz={entry['spzKB']} KB | ply={entry['plyKB']} KB")

    (OUT_DIR / "splats_manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"Wrote splats_manifest.json ({len(manifest)} rooms)")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(json.dumps({"ok": False, "error": str(exc)}), file=sys.stderr)
        sys.exit(1)
