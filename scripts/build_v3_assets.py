#!/usr/bin/env python3
"""v3 batch asset builder:
1. Processes all 17 rooms (11 existing + 6 new) with Depth-Anything-V2 into public/assets/rooms/
2. Extracts crisp 3D cutouts, 2.5D relief maps, and 192x192 face avatars for all 7 cast & pets
   using a single shared bria-rmbg ONNX session (fast!) into public/assets/cast/
"""

from __future__ import annotations

import json
import os
from io import BytesIO
from pathlib import Path
import numpy as np
import onnxruntime as ort
from PIL import Image
from scipy import ndimage

os.environ.setdefault("U2NET_HOME", "/home/antigravity/.cache/u2net")

DEPTH_MODEL_PATH = Path("/home/antigravity/.cache/depth/depth_anything_v2_vits.onnx")
UPLOAD_NEW = Path("/home/antigravity/upload/6e5f5b4b-a8a8-4dee-aa67-fa0d8b71d8b5")
UPLOAD_OLD = Path("/home/antigravity/upload/e3b9445a-f66c-4ad6-aaed-82430604b3c5")
ARTIFACT_DIR = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/f73f3e2e-fe65-492a-ab06-0e985fed2839"
)

ROOMS_OUT = Path("/home/antigravity/public/assets/rooms")
CAST_OUT = Path("/home/antigravity/public/assets/cast")

OUT_W, OUT_H = 1600, 900
DEPTH_W, DEPTH_H = 768, 432
GRID_W, GRID_H = 48, 27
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
    tensor = np.transpose(arr, (2, 0, 1))[None, :, :, :]
    outputs = sess.run(None, {input_name: tensor})
    pred = np.squeeze(outputs[0]).astype(np.float32)

    p1, p99 = np.percentile(pred, [1.5, 98.5])
    norm = np.clip((pred - p1) / max(p99 - p1, 1e-6), 0.0, 1.0)
    norm = ndimage.gaussian_filter(norm, sigma=1.6)
    norm_u8 = np.clip(norm * 255.0, 0.0, 255.0).astype(np.uint8)
    depth_img = Image.fromarray(norm_u8, mode="L").resize((DEPTH_W, DEPTH_H), Image.Resampling.BICUBIC)
    return np.asarray(depth_img, dtype=np.uint8)


def process_rooms() -> None:
    ROOMS_OUT.mkdir(parents=True, exist_ok=True)
    sources = {
        "elevator_foyer": find_latest(UPLOAD_NEW, "Elevator_foyer_in_cyberpunk*"),
        "rain_lounge": find_latest(UPLOAD_NEW, "*809b9e30.jpg"),
        "sofa_pit": UPLOAD_OLD / "pasted.png",
        "media_wall": find_latest(ARTIFACT_DIR, "room_media_wall_*.jpg"),
        "glass_balcony": find_latest(ARTIFACT_DIR, "room_glass_balcony_*.jpg"),
        "reading_alcove": find_latest(ARTIFACT_DIR, "room_reading_alcove_*.jpg"),
        "kitchen_bar": find_latest(ARTIFACT_DIR, "room_kitchen_bar_*.jpg"),
        "spiral_stair_landing": find_latest(ARTIFACT_DIR, "room_spiral_stair_landing_*.jpg"),
        "mezzanine_balcony": find_latest(UPLOAD_NEW, "Looking_from_penthouse_balcony*"),
        "night_studio": find_latest(ARTIFACT_DIR, "room_night_studio_*.jpg"),
        "master_suite": find_latest(ARTIFACT_DIR, "room_master_suite_*.jpg"),
        "dressing_lounge": find_latest(ARTIFACT_DIR, "room_dressing_lounge_*.jpg"),
        "spa_bath": find_latest(ARTIFACT_DIR, "room_spa_bath_*.jpg"),
        "agent_ops": find_latest(ARTIFACT_DIR, "room_agent_ops_*.jpg"),
        "b1_holo_room": find_latest(ARTIFACT_DIR, "room_b1_holo_room_*.jpg"),
        "b1_server_lounge": find_latest(ARTIFACT_DIR, "room_b1_server_lounge_*.jpg"),
        "dollhouse": find_latest(UPLOAD_NEW, "*8bafcdb7.jpg"),
    }

    sess = ort.InferenceSession(str(DEPTH_MODEL_PATH), providers=["CPUExecutionProvider"])
    inp_name = sess.get_inputs()[0].name

    meta = {}
    for room_id, src_path in sources.items():
        color_path = ROOMS_OUT / f"{room_id}.jpg"
        depth_path = ROOMS_OUT / f"{room_id}_depth.png"

        if color_path.exists() and depth_path.exists():
            depth_u8 = np.asarray(Image.open(depth_path).convert("L"), dtype=np.uint8)
            print(f"[cached] {room_id}")
        else:
            print(f"[depth]  {room_id} <- {src_path.name}")
            with Image.open(src_path) as raw:
                color = cover_resize(raw, OUT_W, OUT_H)
            color.save(color_path, "JPEG", quality=92, optimize=True)
            depth_u8 = predict_depth(sess, inp_name, color)
            Image.fromarray(depth_u8, mode="L").save(depth_path, "PNG", optimize=True)

        grid = Image.fromarray(depth_u8, mode="L").resize((GRID_W, GRID_H), Image.Resampling.BILINEAR)
        grid_arr = np.asarray(grid, dtype=np.float32) / 255.0
        meta[room_id] = {
            "width": OUT_W,
            "height": OUT_H,
            "gridW": GRID_W,
            "gridH": GRID_H,
            "grid": [round(float(v), 3) for v in grid_arr.ravel()],
        }

    meta_path = ROOMS_OUT / "depth_meta.json"
    meta_path.write_text(json.dumps(meta), encoding="utf-8")
    print(f"Wrote {meta_path} for {len(meta)} rooms ({meta_path.stat().st_size // 1024} KB)")


def clean_and_crop_cutout(cut: Image.Image, max_h: int = 960) -> tuple[Image.Image, Image.Image, Image.Image]:
    arr = np.array(cut.convert("RGBA"), dtype=np.uint8)
    alpha = arr[:, :, 3].astype(np.float32)

    alpha[alpha < 18.0] = 0.0
    solid = alpha > 40.0
    eroded = ndimage.binary_erosion(solid, iterations=1)
    feathered = ndimage.gaussian_filter(eroded.astype(np.float32), sigma=0.85)
    alpha_clean = np.minimum(alpha, feathered * 255.0)
    alpha_clean[alpha_clean < 18.0] = 0.0

    labeled, num_features = ndimage.label(alpha_clean > 20.0)
    if num_features > 1:
        counts = np.bincount(labeled.ravel())
        counts[0] = 0
        main_label = int(counts.argmax())
        main_region = ndimage.binary_dilation(labeled == main_label, iterations=12)
        alpha_clean = np.where(main_region & (alpha_clean > 18.0), alpha_clean, 0.0)

    rgb = arr[:, :, :3].astype(np.float32)
    edge_band = (alpha_clean > 18.0) & (alpha_clean < 225.0)
    if np.any(edge_band):
        warm_tint = np.array([58.0, 44.0, 48.0], dtype=np.float32)
        t = (1.0 - alpha_clean[edge_band] / 255.0)[:, None] * 0.28
        rgb[edge_band] = np.clip(rgb[edge_band] * (1.0 - t) + warm_tint * t, 0.0, 255.0)

    arr_out = np.dstack([rgb.astype(np.uint8), alpha_clean.astype(np.uint8)])
    ys, xs = np.where(alpha_clean > 24.0)
    h, w = alpha_clean.shape
    pad = 8
    x0 = max(0, int(xs.min()) - pad)
    x1 = min(w, int(xs.max()) + pad + 1)
    y0 = max(0, int(ys.min()) - pad)
    y1 = min(h, int(ys.max()) + 1)

    cropped = Image.fromarray(arr_out[y0:y1, x0:x1], mode="RGBA")
    if cropped.height > max_h:
        scale = max_h / float(cropped.height)
        cropped = cropped.resize((max(1, int(round(cropped.width * scale))), max_h), Image.Resampling.LANCZOS)

    # Smooth 2.5D relief map
    c_arr = np.array(cropped, dtype=np.float32)
    c_alpha = c_arr[:, :, 3]
    dist = ndimage.distance_transform_edt(c_alpha > 32.0)
    d_max = float(dist.max()) if dist.max() > 0 else 1.0
    dist_norm = np.power(np.clip(dist / d_max, 0.0, 1.0), 0.72)
    dist_smooth = ndimage.gaussian_filter(dist_norm, sigma=7.5)
    lum = (0.299 * c_arr[:, :, 0] + 0.587 * c_arr[:, :, 1] + 0.114 * c_arr[:, :, 2]) / 255.0
    lum_smooth = ndimage.gaussian_filter(lum, sigma=3.0)
    relief = (0.72 * dist_smooth + 0.28 * lum_smooth) * np.clip((c_alpha - 20.0) / 140.0, 0.0, 1.0)
    relief_u8 = np.clip(ndimage.gaussian_filter(relief, sigma=1.4) * 255.0, 0.0, 255.0).astype(np.uint8)
    depth_img = Image.fromarray(relief_u8, mode="L")

    # Build 192x192 upper-head/bust avatar on warm luxury obsidian gradient
    cw, ch = cropped.size
    side = min(cw, int(round(ch * 0.44)))
    if cw < int(round(ch * 0.55)):
        # Tall standing figure -> focus upper 34%
        side = min(cw, int(round(ch * 0.34)))
    else:
        # Seated figure or pet -> focus upper 58%
        side = min(cw, int(round(ch * 0.58)))
    # Center horizontally around upper slice centroid
    top_alpha = c_alpha[: max(32, side), :]
    _, axs = np.where(top_alpha > 40.0)
    cx = int(np.median(axs)) if len(axs) > 0 else cw // 2
    half = max(32, int(round(side * 0.58)))
    ax0 = max(0, cx - half)
    ax1 = min(cw, cx + half)
    ay0 = 0
    ay1 = min(ch, ax1 - ax0)
    head_patch = cropped.crop((ax0, ay0, ax1, ay1)).resize((192, 192), Image.Resampling.LANCZOS)

    bg = Image.new("RGBA", (192, 192), (32, 24, 30, 255))
    bg_arr = np.zeros((192, 192, 4), dtype=np.uint8)
    yy, xx = np.mgrid[0:192, 0:192]
    rad = np.sqrt(((xx - 96) / 110.0) ** 2 + ((yy - 76) / 110.0) ** 2)
    glow = np.clip(1.0 - rad, 0.0, 1.0)
    bg_arr[:, :, 0] = np.clip(24 + glow * 46, 0, 255).astype(np.uint8)
    bg_arr[:, :, 1] = np.clip(19 + glow * 26, 0, 255).astype(np.uint8)
    bg_arr[:, :, 2] = np.clip(27 + glow * 32, 0, 255).astype(np.uint8)
    bg_arr[:, :, 3] = 255
    bg = Image.fromarray(bg_arr, mode="RGBA")
    bg.alpha_composite(head_patch)
    avatar_img = bg.convert("RGB")

    return cropped, depth_img, avatar_img


def process_cast() -> None:
    CAST_OUT.mkdir(parents=True, exist_ok=True)
    from rembg import new_session, remove  # type: ignore

    print("Initializing shared bria-rmbg session...")
    rmbg_session = new_session("bria-rmbg")

    cast_sources = [
        ("maya", find_latest(ARTIFACT_DIR, "cast_maya_stand_*.jpg"), 960),
        ("chloe", find_latest(ARTIFACT_DIR, "cast_chloe_chic_*.jpg"), 960),
        ("elena", find_latest(ARTIFACT_DIR, "char_elena_*.jpg"), 860),
        ("vesper", find_latest(ARTIFACT_DIR, "cast_vesper_stand_*.jpg"), 960),
        ("atlas", find_latest(ARTIFACT_DIR, "cast_atlas_stand_*.jpg"), 960),
        ("kuro", find_latest(ARTIFACT_DIR, "pet_kuro_*.jpg"), 640),
        ("biscuit", find_latest(ARTIFACT_DIR, "pet_biscuit_*.jpg"), 680),
    ]

    manifest = {}
    for cid, src, max_h in cast_sources:
        print(f"[cutout] {cid} <- {src.name}")
        raw = Image.open(src).convert("RGBA")
        cut = remove(raw, session=rmbg_session)
        if not isinstance(cut, Image.Image):
            cut = Image.open(BytesIO(cut))
        cropped, depth_img, avatar_img = clean_and_crop_cutout(cut, max_h=max_h)

        png_path = CAST_OUT / f"{cid}.png"
        depth_path = CAST_OUT / f"{cid}_depth.png"
        avatar_path = CAST_OUT / f"{cid}_avatar.jpg"

        cropped.save(png_path, "PNG", optimize=True)
        depth_img.save(depth_path, "PNG", optimize=True)
        avatar_img.save(avatar_path, "JPEG", quality=90, optimize=True)

        manifest[cid] = {
            "id": cid,
            "image": f"/assets/cast/{cid}.png",
            "depth": f"/assets/cast/{cid}_depth.png",
            "avatar": f"/assets/cast/{cid}_avatar.jpg",
            "width": cropped.width,
            "height": cropped.height,
            "aspect": round(cropped.width / float(cropped.height), 4),
        }
        print(
            f"  -> {png_path.name} ({cropped.width}x{cropped.height}, {png_path.stat().st_size // 1024} KB)"
        )

    manifest_path = CAST_OUT / "cast_manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"Wrote {manifest_path}")


if __name__ == "__main__":
    process_rooms()
    process_cast()
