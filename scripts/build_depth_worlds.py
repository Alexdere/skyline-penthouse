#!/usr/bin/env python3
"""Generate 1600x900 room renders and Depth-Anything-V2 3D depth maps for all 11 spaces."""

from __future__ import annotations

import json
from pathlib import Path
import numpy as np
import onnxruntime as ort
from PIL import Image
from scipy import ndimage

MODEL_PATH = Path("/home/antigravity/.cache/depth/depth_anything_v2_vits.onnx")
UPLOAD_NEW = Path("/home/antigravity/upload/6e5f5b4b-a8a8-4dee-aa67-fa0d8b71d8b5")
UPLOAD_OLD = Path("/home/antigravity/upload/e3b9445a-f66c-4ad6-aaed-82430604b3c5")
ARTIFACT_DIR = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/f73f3e2e-fe65-492a-ab06-0e985fed2839"
)
OUT_DIR = Path("/home/antigravity/public/assets/rooms")

OUT_W, OUT_H = 1600, 900
DEPTH_W, DEPTH_H = 768, 432
MODEL_SIZE = 518

MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)


def find_latest(directory: Path, pattern: str) -> Path:
    matches = sorted(directory.glob(pattern), key=lambda p: p.stat().st_mtime, reverse=True)
    if not matches:
        raise FileNotFoundError(f"Could not find {pattern} in {directory}")
    return matches[0]


def cover_resize(img: Image.Image, target_w: int, target_h: int) -> Image.Image:
    img = img.convert("RGB")
    src_ratio = img.width / float(img.height)
    dst_ratio = target_w / float(target_h)
    if src_ratio > dst_ratio:
        new_h = target_h
        new_w = int(round(new_h * src_ratio))
    else:
        new_w = target_w
        new_h = int(round(new_w / src_ratio))
    img = img.resize((new_w, new_h), Image.Resampling.LANCZOS)
    x0 = (new_w - target_w) // 2
    y0 = (new_h - target_h) // 2
    return img.crop((x0, y0, x0 + target_w, y0 + target_h))


def predict_depth(sess: ort.InferenceSession, input_name: str, rgb_img: Image.Image) -> np.ndarray:
    small = rgb_img.resize((MODEL_SIZE, MODEL_SIZE), Image.Resampling.BICUBIC)
    arr = np.asarray(small, dtype=np.float32) / 255.0
    arr = (arr - MEAN[None, None, :]) / STD[None, None, :]
    tensor = np.transpose(arr, (2, 0, 1))[None, :, :, :]  # (1, 3, H, W)
    outputs = sess.run(None, {input_name: tensor})
    pred = np.squeeze(outputs[0]).astype(np.float32)
    if pred.ndim != 2:
        raise RuntimeError(f"Unexpected depth output shape: {pred.shape}")

    # Depth-Anything-V2 outputs relative inverse depth (higher = closer).
    p1, p99 = np.percentile(pred, [1.5, 98.5])
    norm = np.clip((pred - p1) / max(p99 - p1, 1e-6), 0.0, 1.0)

    # Smooth gently to avoid spiky vertex tearing along sharp thin edges while keeping crisp parallax
    norm = ndimage.gaussian_filter(norm, sigma=1.6)
    norm_u8 = np.clip(norm * 255.0, 0.0, 255.0).astype(np.uint8)
    depth_img = Image.fromarray(norm_u8, mode="L").resize((DEPTH_W, DEPTH_H), Image.Resampling.BICUBIC)
    return np.asarray(depth_img, dtype=np.uint8)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    sources = {
        "elevator_foyer": find_latest(UPLOAD_NEW, "Elevator_foyer_in_cyberpunk*"),
        "rain_lounge": find_latest(UPLOAD_NEW, "*809b9e30.jpg"),
        "sofa_pit": UPLOAD_OLD / "pasted.png",
        "reading_alcove": find_latest(ARTIFACT_DIR, "room_reading_alcove_*.jpg"),
        "kitchen_bar": find_latest(ARTIFACT_DIR, "room_kitchen_bar_*.jpg"),
        "mezzanine_balcony": find_latest(UPLOAD_NEW, "Looking_from_penthouse_balcony*"),
        "night_studio": find_latest(ARTIFACT_DIR, "room_night_studio_*.jpg"),
        "master_suite": find_latest(ARTIFACT_DIR, "room_master_suite_*.jpg"),
        "spa_bath": find_latest(ARTIFACT_DIR, "room_spa_bath_*.jpg"),
        "agent_ops": find_latest(ARTIFACT_DIR, "room_agent_ops_*.jpg"),
        "dollhouse": find_latest(UPLOAD_NEW, "*8bafcdb7.jpg"),
    }

    print(f"Loading Depth-Anything-V2 model from {MODEL_PATH}...")
    sess = ort.InferenceSession(str(MODEL_PATH), providers=["CPUExecutionProvider"])
    inp = sess.get_inputs()[0]
    print(f"Model input: name={inp.name}, shape={inp.shape}, dtype={inp.type}")

    meta = {}
    for room_id, src_path in sources.items():
        print(f"Processing {room_id} from {src_path.name}...")
        with Image.open(src_path) as raw:
            color = cover_resize(raw, OUT_W, OUT_H)
        color_path = OUT_DIR / f"{room_id}.jpg"
        color.save(color_path, "JPEG", quality=92, optimize=True)

        depth_u8 = predict_depth(sess, inp.name, color)
        depth_path = OUT_DIR / f"{room_id}_depth.png"
        Image.fromarray(depth_u8, mode="L").save(depth_path, "PNG", optimize=True)

        # Save lightweight 32x18 grid for fast JS depth queries
        grid = (
            Image.fromarray(depth_u8, mode="L")
            .resize((32, 18), Image.Resampling.BILINEAR)
        )
        grid_arr = np.asarray(grid, dtype=np.float32) / 255.0
        bottom_mean = float(depth_u8[-40:, :].mean()) / 255.0
        top_mean = float(depth_u8[:40, :].mean()) / 255.0
        meta[room_id] = {
            "width": OUT_W,
            "height": OUT_H,
            "gridW": 32,
            "gridH": 18,
            "bottomMean": round(bottom_mean, 3),
            "topMean": round(top_mean, 3),
            "grid": [round(float(v), 3) for v in grid_arr.ravel()],
        }
        print(
            f"  -> {color_path.name} ({color_path.stat().st_size // 1024} KB), "
            f"depth top={top_mean:.2f} bottom={bottom_mean:.2f}"
        )

    meta_path = OUT_DIR / "depth_meta.json"
    meta_path.write_text(json.dumps(meta), encoding="utf-8")
    print(f"Done! Wrote {meta_path} ({meta_path.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
