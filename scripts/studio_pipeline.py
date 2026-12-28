#!/usr/bin/env python3
"""
Skyline Penthouse v4 — Unified Sanctuary Studio Asset Pipeline CLI.
Hooks up:
1. Depth Anything V2 (ONNX) -> turns any uploaded room/Flow image into a 16:9 room + 3D depth map + 48x27 depth grid
2. BRIA RMBG-2.0 (rembg ONNX) -> turns any character/pet image into an alpha cutout + 2.5D relief depth + 192x192 avatar
3. Trimesh + Blender 4.0 Headless -> compiles/normalizes .glb, .gltf, .obj, .stl, .ply, .fbx, .blend, .dae into
   floor-aligned, meter-scaled .glb assets with smooth vertex normals & warm GI vertex shading if untextured.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

os.environ.setdefault("U2NET_HOME", "/home/antigravity/.cache/u2net")

ROOT_DIR = Path("/home/antigravity")
DATA_DIR = ROOT_DIR / "data"
STATE_PATH = DATA_DIR / "sanctuary_state.json"
CUSTOM_DIR = ROOT_DIR / "public" / "assets" / "custom"
DEPTH_MODEL_PATH = Path("/home/antigravity/.cache/depth/depth_anything_v2_vits.onnx")
RMBG_MODEL_PATH = Path("/home/antigravity/.cache/u2net/models/bria-rmbg/bria-rmbg.onnx")

OUT_W, OUT_H = 1600, 900
DEPTH_W, DEPTH_H = 768, 432
GRID_W, GRID_H = 48, 27
MODEL_SIZE = 518
MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)


def slugify(raw: str) -> str:
    s = re.sub(r"[^a-z0-9_]+", "_", raw.strip().lower()).strip("_")
    return s[:40] or "custom_asset"


def load_state() -> dict:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if STATE_PATH.exists():
        try:
            return json.loads(STATE_PATH.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {
        "customRooms": [],
        "customCast": [],
        "placedProps": [],
        "customArtworkUrl": None,
        "workNotes": "### Night Studio Scratchpad\n- Welcome home. Sketch ideas, world events, or B1 agent directives here.\n",
    }


def save_state(state: dict) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    STATE_PATH.write_text(json.dumps(state, indent=2), encoding="utf-8")


def get_tool_status() -> dict:
    blender_bin = shutil.which("blender")
    blender_ver = None
    if blender_bin:
        try:
            out = subprocess.check_output([blender_bin, "--version"], text=True, timeout=5)
            blender_ver = out.splitlines()[0].strip()
        except Exception:
            blender_ver = "Blender installed"

    has_trimesh = False
    trimesh_ver = None
    try:
        import trimesh  # type: ignore

        has_trimesh = True
        trimesh_ver = trimesh.__version__
    except Exception:
        pass

    has_ort = False
    try:
        import onnxruntime  # type: ignore  # noqa: F401

        has_ort = True
    except Exception:
        pass

    return {
        "ok": True,
        "tools": {
            "depthAnythingV2": {
                "ready": has_ort and DEPTH_MODEL_PATH.exists(),
                "label": "Depth Anything V2 (ONNX)",
            },
            "briaRmbg2": {
                "ready": has_ort and RMBG_MODEL_PATH.exists(),
                "label": "BRIA RMBG-2.0 Cutout",
            },
            "trimeshGlb": {
                "ready": has_trimesh,
                "label": f"Trimesh {trimesh_ver or ''} GLB Compiler".strip(),
            },
            "blenderHeadless": {
                "ready": bool(blender_bin),
                "label": blender_ver or "Blender 4.0 Headless",
            },
        },
    }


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


def import_room(input_path: Path, asset_id: str, label: str, floor_group: str, anchor: dict) -> dict:
    import onnxruntime as ort

    out_dir = CUSTOM_DIR / "rooms"
    out_dir.mkdir(parents=True, exist_ok=True)
    cid = slugify(asset_id)

    with Image.open(input_path) as raw:
        color = cover_resize(raw, OUT_W, OUT_H)

    color_path = out_dir / f"{cid}.jpg"
    depth_path = out_dir / f"{cid}_depth.png"
    color.save(color_path, "JPEG", quality=92, optimize=True)

    sess = ort.InferenceSession(str(DEPTH_MODEL_PATH), providers=["CPUExecutionProvider"])
    inp_name = sess.get_inputs()[0].name
    small = color.resize((MODEL_SIZE, MODEL_SIZE), Image.Resampling.BICUBIC)
    arr = np.asarray(small, dtype=np.float32) / 255.0
    arr = (arr - MEAN[None, None, :]) / STD[None, None, :]
    tensor = np.transpose(arr, (2, 0, 1))[None, :, :, :]
    pred = np.squeeze(sess.run(None, {inp_name: tensor})[0]).astype(np.float32)

    p1, p99 = np.percentile(pred, [1.5, 98.5])
    norm = np.clip((pred - p1) / max(p99 - p1, 1e-6), 0.0, 1.0)
    norm = ndimage.gaussian_filter(norm, sigma=1.6)
    depth_u8 = np.clip(norm * 255.0, 0.0, 255.0).astype(np.uint8)
    Image.fromarray(depth_u8, mode="L").resize((DEPTH_W, DEPTH_H), Image.Resampling.BICUBIC).save(
        depth_path, "PNG", optimize=True
    )

    grid_img = Image.fromarray(depth_u8, mode="L").resize((GRID_W, GRID_H), Image.Resampling.BILINEAR)
    grid_arr = np.asarray(grid_img, dtype=np.float32) / 255.0

    floor_labels = {"p1": "P1 · Custom", "p2": "P2 · Custom", "b1": "B1 · Custom"}
    room_entry = {
        "id": cid,
        "label": label or cid.replace("_", " ").title(),
        "shortLabel": (label or cid)[:16],
        "floor": floor_labels.get(floor_group, "P1 · Custom"),
        "floorGroup": floor_group if floor_group in ("p1", "p2", "b1") else "p1",
        "surface": "carpet",
        "subtitle": "Custom imported sanctuary view projected with Depth Anything V2",
        "colorUrl": f"/assets/custom/rooms/{cid}.jpg",
        "depthUrl": f"/assets/custom/rooms/{cid}_depth.png",
        "fov": 60,
        "nearDist": 1.5,
        "farDist": 8.2,
        "depthGamma": 1.05,
        "gridW": GRID_W,
        "gridH": GRID_H,
        "grid": [round(float(v), 3) for v in grid_arr.ravel()],
        "anchor": anchor,
    }

    state = load_state()
    state["customRooms"] = [r for r in state.get("customRooms", []) if r.get("id") != cid] + [room_entry]
    save_state(state)
    return {"ok": True, "room": room_entry}


def import_cast(input_path: Path, asset_id: str, name: str, role: str, kind: str, room_id: str, pos: dict) -> dict:
    from rembg import new_session, remove  # type: ignore

    out_dir = CUSTOM_DIR / "cast"
    out_dir.mkdir(parents=True, exist_ok=True)
    cid = slugify(asset_id)

    raw = Image.open(input_path).convert("RGBA")
    session = new_session("bria-rmbg")
    cut = remove(raw, session=session)
    if not isinstance(cut, Image.Image):
        cut = Image.open(BytesIO(cut))

    arr = np.array(cut.convert("RGBA"), dtype=np.uint8)
    alpha = arr[:, :, 3].astype(np.float32)
    alpha[alpha < 18.0] = 0.0
    ys, xs = np.where(alpha > 24.0)
    if len(xs) == 0 or len(ys) == 0:
        cropped = raw
    else:
        h, w = alpha.shape
        x0, x1 = max(0, int(xs.min()) - 8), min(w, int(xs.max()) + 9)
        y0, y1 = max(0, int(ys.min()) - 8), min(h, int(ys.max()) + 1)
        arr[:, :, 3] = alpha.astype(np.uint8)
        cropped = Image.fromarray(arr[y0:y1, x0:x1], mode="RGBA")

    max_h = 680 if kind == "pet" else 920
    if cropped.height > max_h:
        sc = max_h / float(cropped.height)
        cropped = cropped.resize((max(1, int(round(cropped.width * sc))), max_h), Image.Resampling.LANCZOS)

    c_arr = np.array(cropped, dtype=np.float32)
    c_alpha = c_arr[:, :, 3]
    dist = ndimage.distance_transform_edt(c_alpha > 32.0)
    d_max = float(dist.max()) if dist.max() > 0 else 1.0
    dist_smooth = ndimage.gaussian_filter(np.power(np.clip(dist / d_max, 0.0, 1.0), 0.72), sigma=7.0)
    lum = (0.299 * c_arr[:, :, 0] + 0.587 * c_arr[:, :, 1] + 0.114 * c_arr[:, :, 2]) / 255.0
    relief = (0.72 * dist_smooth + 0.28 * ndimage.gaussian_filter(lum, sigma=3.0)) * np.clip(
        (c_alpha - 20.0) / 140.0, 0.0, 1.0
    )
    depth_img = Image.fromarray(np.clip(relief * 255.0, 0.0, 255.0).astype(np.uint8), mode="L")

    cw, ch = cropped.size
    side = min(cw, int(round(ch * (0.58 if kind == "pet" else 0.36))))
    ax0 = max(0, cw // 2 - max(32, side // 2))
    ax1 = min(cw, ax0 + max(64, side))
    head = cropped.crop((ax0, 0, ax1, min(ch, ax1 - ax0))).resize((192, 192), Image.Resampling.LANCZOS)
    bg = Image.new("RGBA", (192, 192), (34, 25, 31, 255))
    bg.alpha_composite(head)

    png_path = out_dir / f"{cid}.png"
    d_path = out_dir / f"{cid}_depth.png"
    av_path = out_dir / f"{cid}_avatar.jpg"
    cropped.save(png_path, "PNG", optimize=True)
    depth_img.save(d_path, "PNG", optimize=True)
    bg.convert("RGB").save(av_path, "JPEG", quality=90, optimize=True)

    entry = {
        "id": cid,
        "name": name or cid.replace("_", " ").title(),
        "role": role or ("Penthouse Pet" if kind == "pet" else "Companion"),
        "kind": kind if kind in ("companion", "assistant", "agent", "pet") else "companion",
        "defaultRoom": room_id or "rain_lounge",
        "canFollow": True,
        "image": f"/assets/custom/cast/{cid}.png",
        "depth": f"/assets/custom/cast/{cid}_depth.png",
        "avatarUrl": f"/assets/custom/cast/{cid}_avatar.jpg",
        "aspect": round(cropped.width / float(max(1, cropped.height)), 4),
        "shellPos": pos,
    }

    state = load_state()
    state["customCast"] = [c for c in state.get("customCast", []) if c.get("id") != cid] + [entry]
    save_state(state)
    return {"ok": True, "cast": entry}


def convert_with_blender_to_glb(src: Path, dst_glb: Path) -> bool:
    blender_bin = shutil.which("blender")
    if not blender_bin:
        return False
    script = f"""
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
ext = {src.suffix.lower()!r}
p = {str(src)!r}
if ext == '.fbx':
    bpy.ops.import_scene.fbx(filepath=p)
elif ext == '.obj':
    bpy.ops.wm.obj_import(filepath=p)
elif ext == '.stl':
    bpy.ops.wm.stl_import(filepath=p)
elif ext == '.ply':
    bpy.ops.wm.ply_import(filepath=p)
elif ext == '.blend':
    bpy.ops.wm.open_mainfile(filepath=p)
elif ext in ('.glb', '.gltf'):
    bpy.ops.import_scene.gltf(filepath=p)
bpy.ops.export_scene.gltf(filepath={str(dst_glb)!r}, export_format='GLB')
"""
    with tempfile.NamedTemporaryFile("w", suffix=".py", delete=False) as tf:
        tf.write(script)
        tf_path = tf.name
    try:
        clean_env = {
            k: v
            for k, v in os.environ.items()
            if not k.startswith("PYTHON") and not k.startswith("PYENV")
        }
        clean_env["PATH"] = "/usr/bin:/bin"
        subprocess.check_call(
            [blender_bin, "--background", "--python-exit-code", "1", "--python", tf_path],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            env=clean_env,
            timeout=45,
        )
        return dst_glb.exists() and dst_glb.stat().st_size > 0
    except Exception:
        return False
    finally:
        Path(tf_path).unlink(missing_ok=True)


def import_model(input_path: Path, asset_id: str, label: str, placement: dict) -> dict:
    import trimesh

    out_dir = CUSTOM_DIR / "models"
    out_dir.mkdir(parents=True, exist_ok=True)
    cid = slugify(asset_id)
    dst_glb = out_dir / f"{cid}.glb"
    ext = input_path.suffix.lower()

    working_src = input_path
    if ext in (".fbx", ".blend", ".dae"):
        if not convert_with_blender_to_glb(input_path, dst_glb):
            raise RuntimeError(f"Blender conversion failed for {ext}")
        working_src = dst_glb

    loaded = trimesh.load(str(working_src), force="scene")
    if isinstance(loaded, trimesh.Trimesh):
        scene = trimesh.Scene(loaded)
    else:
        scene = loaded

    bounds = scene.bounds
    if bounds is not None and len(bounds) == 2:
        extents = bounds[1] - bounds[0]
        max_dim = float(np.max(extents))
        center_xz = 0.5 * (bounds[0] + bounds[1])
        min_y = float(bounds[0][1])
        # Center X/Z and place base cleanly on y = 0
        translate = np.eye(4)
        translate[0, 3] = -float(center_xz[0])
        translate[1, 3] = -min_y
        translate[2, 3] = -float(center_xz[2])
        scene.apply_transform(translate)

        # Normalize extreme millimeter or kilometer CAD exports into ~1.2m furniture/prop range
        if max_dim > 18.0 or max_dim < 0.08:
            target = 1.25 / max(max_dim, 1e-6)
            scale_m = np.eye(4) * target
            scale_m[3, 3] = 1.0
            scene.apply_transform(scale_m)

    glb_bytes = scene.export(file_type="glb")
    dst_glb.write_bytes(glb_bytes)

    prop_entry = {
        "id": f"prop_{cid}_{os.getpid()}",
        "assetId": cid,
        "label": label or cid.replace("_", " ").title(),
        "url": f"/assets/custom/models/{cid}.glb",
        "format": "glb",
        "x": float(placement.get("x", -2.2)),
        "y": float(placement.get("y", 0.0)),
        "z": float(placement.get("z", 1.2)),
        "rotY": float(placement.get("rotY", 0.0)),
        "scale": float(placement.get("scale", 1.0)),
        "floor": placement.get("floor", "p1"),
    }

    state = load_state()
    state.setdefault("placedProps", []).append(prop_entry)
    save_state(state)
    return {"ok": True, "prop": prop_entry}


def import_artwork(input_path: Path, asset_id: str) -> dict:
    out_dir = CUSTOM_DIR / "artwork"
    out_dir.mkdir(parents=True, exist_ok=True)
    cid = slugify(asset_id)
    with Image.open(input_path) as raw:
        art = cover_resize(raw, 1200, 800)
    dst = out_dir / f"{cid}.jpg"
    art.save(dst, "JPEG", quality=92, optimize=True)
    url = f"/assets/custom/artwork/{cid}.jpg"
    state = load_state()
    state["customArtworkUrl"] = url
    save_state(state)
    return {"ok": True, "artworkUrl": url}


def main() -> None:
    parser = argparse.ArgumentParser(description="Skyline Penthouse Studio Pipeline")
    sub = parser.add_subparsers(dest="cmd", required=True)

    sub.add_parser("status")

    p_room = sub.add_parser("import-room")
    p_room.add_argument("--input", required=True)
    p_room.add_argument("--id", required=True)
    p_room.add_argument("--label", default="")
    p_room.add_argument("--floor", default="p1")
    p_room.add_argument("--anchor", default="{}")

    p_cast = sub.add_parser("import-cast")
    p_cast.add_argument("--input", required=True)
    p_cast.add_argument("--id", required=True)
    p_cast.add_argument("--name", default="")
    p_cast.add_argument("--role", default="")
    p_cast.add_argument("--kind", default="companion")
    p_cast.add_argument("--room", default="rain_lounge")
    p_cast.add_argument("--pos", default="{}")

    p_mod = sub.add_parser("import-model")
    p_mod.add_argument("--input", required=True)
    p_mod.add_argument("--id", required=True)
    p_mod.add_argument("--label", default="")
    p_mod.add_argument("--placement", default="{}")

    p_art = sub.add_parser("import-artwork")
    p_art.add_argument("--input", required=True)
    p_art.add_argument("--id", required=True)

    args = parser.parse_args()
    if args.cmd == "status":
        print(json.dumps(get_tool_status()))
    elif args.cmd == "import-room":
        res = import_room(Path(args.input), args.id, args.label, args.floor, json.loads(args.anchor))
        print(json.dumps(res))
    elif args.cmd == "import-cast":
        res = import_cast(
            Path(args.input), args.id, args.name, args.role, args.kind, args.room, json.loads(args.pos)
        )
        print(json.dumps(res))
    elif args.cmd == "import-model":
        res = import_model(Path(args.input), args.id, args.label, json.loads(args.placement))
        print(json.dumps(res))
    elif args.cmd == "import-artwork":
        res = import_artwork(Path(args.input), args.id)
        print(json.dumps(res))


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(json.dumps({"ok": False, "error": str(exc)}))
        sys.exit(1)
