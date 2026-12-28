#!/usr/bin/env python3
"""Automated cutout and 2.5D depth-relief pipeline for penthouse visual & character assets."""

from __future__ import annotations

import json
import os
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

ARTIFACT_DIR = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/f73f3e2e-fe65-492a-ab06-0e985fed2839"
)
UPLOAD_DIR = Path("/home/antigravity/upload/e3b9445a-f66c-4ad6-aaed-82430604b3c5")
OUT_DIR = Path("/home/antigravity/public/assets")

CHARACTER_SPECS = [
    {
        "id": "maya",
        "prefix": "char_maya_",
        "name": "Maya",
        "role": "Rain Lounge · Left",
        "activity": "Warming up with late-night coffee by the glass",
        "pose": "seated",
        "lines": [
            "The rain sounds completely different from sixty floors up—like static over a velvet speaker.",
            "Pull up the cushion if you want the corner view. The neon catches the curved glass right at midnight.",
            "Chloe disappeared upstairs to tweak the studio monitors again. She swears the lighting feels warmer from up there.",
        ],
    },
    {
        "id": "elena",
        "prefix": "char_elena_",
        "name": "Elena",
        "role": "Rain Lounge · Right",
        "activity": "Unwinding after an evening skyline session",
        "pose": "seated",
        "lines": [
            "The curved walnut stair was worth every sketch. It pulls the whole lower lounge up into the bedroom wing.",
            "Try shifting the mood to Warm Amber when you walk upstairs—it softens the black marble tub completely.",
            "Take your time wandering. You can step right off the path into the reading alcove whenever something catches your eye.",
        ],
    },
    {
        "id": "chloe",
        "prefix": "char_chloe_",
        "name": "Chloe",
        "role": "Mezzanine Overlook",
        "activity": "Directing sightlines across both floors",
        "pose": "standing",
        "lines": [
            "From up here you can see the entire arc of the sofa and the skyline stretching past the kitchen wing.",
            "Want me somewhere else in the shot? Move me over to the window, kitchen island, or master suite from the Director panel.",
            "Switch to Dollhouse view anytime if you want to check the floorplan rhythm and hop straight to another room.",
        ],
    },
]


def find_latest_file(directory: Path, prefix: str) -> Path:
    matches = sorted(directory.glob(f"{prefix}*"), key=lambda p: p.stat().st_mtime, reverse=True)
    if not matches:
        raise FileNotFoundError(f"No file matching {prefix}* in {directory}")
    return matches[0]


def save_resized_jpg(src: Path, dst: Path, max_width: int, quality: int = 90) -> None:
    with Image.open(src) as img:
        img = img.convert("RGB")
        if img.width > max_width:
            ratio = max_width / float(img.width)
            new_size = (max_width, int(round(img.height * ratio)))
            img = img.resize(new_size, Image.Resampling.LANCZOS)
        img.save(dst, "JPEG", quality=quality, optimize=True)
    print(f"Saved {dst.name} ({dst.stat().st_size // 1024} KB)")


def fallback_studio_matting(rgba_img: Image.Image) -> Image.Image:
    """Fallback chroma/border matting keyed on dark warm-slate studio backdrop (#262328)."""
    arr = np.array(rgba_img.convert("RGB"), dtype=np.float32)
    h, w, _ = arr.shape
    border = np.concatenate(
        [arr[:24, :, :].reshape(-1, 3), arr[:, :24, :].reshape(-1, 3), arr[:, -24:, :].reshape(-1, 3)],
        axis=0,
    )
    bg_color = np.median(border, axis=0)
    dist = np.linalg.norm(arr - bg_color[None, None, :], axis=2)

    # Seed background from outer borders where color stays close to studio gray.
    low_diff = dist < 24.0
    bg_mask = ndimage.binary_propagation(
        np.pad(np.zeros((h - 2, w - 2), dtype=bool), 1, constant_values=True),
        mask=low_diff,
    )
    fg_mask = ~bg_mask
    fg_mask = ndimage.binary_fill_holes(fg_mask)
    labeled, n = ndimage.label(fg_mask)
    if n > 0:
        counts = np.bincount(labeled.ravel())
        counts[0] = 0
        fg_mask = labeled == counts.argmax()

    alpha = ndimage.gaussian_filter(fg_mask.astype(np.float32), sigma=1.1)
    alpha = np.clip((alpha - 0.15) / 0.7, 0.0, 1.0)
    out = np.dstack([arr.astype(np.uint8), (alpha * 255).astype(np.uint8)])
    return Image.fromarray(out, mode="RGBA")


def extract_cutout(src: Path) -> Image.Image:
    raw = Image.open(src).convert("RGBA")
    try:
        from rembg import remove  # type: ignore

        cut = remove(raw)
        if not isinstance(cut, Image.Image):
            from io import BytesIO

            cut = Image.open(BytesIO(cut))
        cut = cut.convert("RGBA")
        # Sanity check: ensure alpha actually removed background
        a = np.array(cut)[:, :, 3]
        if (a < 20).mean() < 0.15:
            print(f"rembg mask too small for {src.name}, using studio fallback")
            cut = fallback_studio_matting(raw)
        return cut
    except Exception as exc:
        print(f"rembg unavailable for {src.name} ({exc}); using studio matting fallback")
        return fallback_studio_matting(raw)


def clean_and_crop_character(cut: Image.Image) -> tuple[Image.Image, Image.Image]:
    arr = np.array(cut, dtype=np.uint8)
    alpha = arr[:, :, 3].astype(np.float32)

    # Zero faint alpha noise and softly erode 1px to eliminate studio background halos.
    alpha[alpha < 18.0] = 0.0
    solid = alpha > 40.0
    eroded = ndimage.binary_erosion(solid, iterations=1)
    feathered_mask = ndimage.gaussian_filter(eroded.astype(np.float32), sigma=0.85)
    alpha_clean = np.minimum(alpha, feathered_mask * 255.0)
    alpha_clean[alpha_clean < 18.0] = 0.0

    # Keep only largest connected component (plus minor disconnected hair wisps within 10px).
    labeled, num_features = ndimage.label(alpha_clean > 20.0)
    if num_features > 1:
        counts = np.bincount(labeled.ravel())
        counts[0] = 0
        main_label = int(counts.argmax())
        main_region = ndimage.binary_dilation(labeled == main_label, iterations=12)
        keep_mask = main_region & (alpha_clean > 18.0)
        alpha_clean = np.where(keep_mask, alpha_clean, 0.0)

    # Slight premultiplied dark-edge decontamination against warm interior tone
    rgb = arr[:, :, :3].astype(np.float32)
    edge_band = (alpha_clean > 18.0) & (alpha_clean < 225.0)
    if np.any(edge_band):
        warm_tint = np.array([62.0, 48.0, 52.0], dtype=np.float32)
        t = (1.0 - alpha_clean[edge_band] / 255.0)[:, None] * 0.28
        rgb[edge_band] = np.clip(rgb[edge_band] * (1.0 - t) + warm_tint * t, 0.0, 255.0)

    arr_out = np.dstack([rgb.astype(np.uint8), alpha_clean.astype(np.uint8)])

    ys, xs = np.where(alpha_clean > 24.0)
    if len(xs) == 0 or len(ys) == 0:
        raise RuntimeError("Empty character cutout mask")

    h, w = alpha_clean.shape
    pad = 8
    x0 = max(0, int(xs.min()) - pad)
    x1 = min(w, int(xs.max()) + pad + 1)
    y0 = max(0, int(ys.min()) - pad)
    # 0px padding at bottom so feet/base align accurately with v = 0
    y1 = min(h, int(ys.max()) + 1)

    cropped = Image.fromarray(arr_out[y0:y1, x0:x1], mode="RGBA")

    # Resize to max height 1024px
    max_h = 1024
    if cropped.height > max_h:
        scale = max_h / float(cropped.height)
        new_w = max(1, int(round(cropped.width * scale)))
        cropped = cropped.resize((new_w, max_h), Image.Resampling.LANCZOS)

    # Build smooth 2.5D relief heightmap
    c_arr = np.array(cropped, dtype=np.float32)
    c_alpha = c_arr[:, :, 3]
    mask = c_alpha > 32.0
    dist = ndimage.distance_transform_edt(mask)
    d_max = float(dist.max()) if dist.max() > 0 else 1.0
    dist_norm = np.clip(dist / d_max, 0.0, 1.0)
    # Mild gamma so shoulders/torso feel smoothly rounded
    dist_norm = np.power(dist_norm, 0.72)
    dist_smooth = ndimage.gaussian_filter(dist_norm, sigma=8.0)

    lum = (0.299 * c_arr[:, :, 0] + 0.587 * c_arr[:, :, 1] + 0.114 * c_arr[:, :, 2]) / 255.0
    lum_smooth = ndimage.gaussian_filter(lum, sigma=3.0)

    relief = (0.72 * dist_smooth + 0.28 * lum_smooth) * np.clip((c_alpha - 20.0) / 140.0, 0.0, 1.0)
    relief = ndimage.gaussian_filter(relief, sigma=1.5)
    relief_u8 = np.clip(relief * 255.0, 0.0, 255.0).astype(np.uint8)
    depth_img = Image.fromarray(relief_u8, mode="L")
    return cropped, depth_img


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    skyline_src = find_latest_file(ARTIFACT_DIR, "skyline_panorama_")
    artwork_src = find_latest_file(ARTIFACT_DIR, "penthouse_artwork_")
    save_resized_jpg(skyline_src, OUT_DIR / "skyline.jpg", max_width=2048, quality=90)
    save_resized_jpg(artwork_src, OUT_DIR / "artwork.jpg", max_width=768, quality=90)

    ref_lounge = UPLOAD_DIR / "pasted.png"
    ref_dollhouse = UPLOAD_DIR / "pasted_2.png"
    if ref_lounge.exists():
        save_resized_jpg(ref_lounge, OUT_DIR / "ref_lounge.jpg", max_width=1024, quality=88)
    if ref_dollhouse.exists():
        save_resized_jpg(ref_dollhouse, OUT_DIR / "ref_dollhouse.jpg", max_width=1024, quality=88)

    manifest = []
    for spec in CHARACTER_SPECS:
        src = find_latest_file(ARTIFACT_DIR, spec["prefix"])
        print(f"Processing {spec['id']} from {src.name}...")
        cut = extract_cutout(src)
        cropped, depth = clean_and_crop_character(cut)

        char_path = OUT_DIR / f"char_{spec['id']}.png"
        depth_path = OUT_DIR / f"char_{spec['id']}_depth.png"
        cropped.save(char_path, "PNG", optimize=True)
        depth.save(depth_path, "PNG", optimize=True)
        print(
            f"  -> {char_path.name} ({cropped.width}x{cropped.height}, {char_path.stat().st_size // 1024} KB)"
        )

        manifest.append(
            {
                "id": spec["id"],
                "name": spec["name"],
                "role": spec["role"],
                "activity": spec["activity"],
                "pose": spec["pose"],
                "lines": spec["lines"],
                "line": spec["lines"][0],
                "image": f"/assets/char_{spec['id']}.png",
                "depth": f"/assets/char_{spec['id']}_depth.png",
                "width": cropped.width,
                "height": cropped.height,
                "aspect": round(cropped.width / float(cropped.height), 4),
            }
        )

    manifest_path = OUT_DIR / "characters.json"
    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"Wrote {manifest_path}")


if __name__ == "__main__":
    os.environ.setdefault("U2NET_HOME", "/home/antigravity/.cache/u2net")
    main()
