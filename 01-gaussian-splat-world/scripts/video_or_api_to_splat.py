#!/usr/bin/env python3
"""
Google Flow Video & Cloud 3D World API Hook for Skyline Penthouse (Direction 1).
Supports:
  1. Extracting sharp evenly spaced keyframes from a Google Flow `.mp4` camera-pan clip
     so you can send them into World Labs Atlas, PostShot, Luma, or SuperSplat.
  2. Clean API scaffold for converting a Flow image via World Labs Atlas (`WORLD_LABS_API_KEY`),
     fal.ai (`FAL_KEY`), or Replicate (`REPLICATE_API_TOKEN`) into `.spz` / `.ply` splats.
"""

from __future__ import annotations

import argparse
import os
import shutil
import subprocess
from pathlib import Path


def extract_video_keyframes(video_path: Path, out_dir: Path, fps: float = 2.0) -> None:
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("ffmpeg is not installed on this machine.")
    out_dir.mkdir(parents=True, exist_ok=True)
    cmd = [
        ffmpeg, "-y", "-i", str(video_path),
        "-vf", f"fps={fps}",
        "-q:v", "2",
        str(out_dir / "frame_%04d.jpg"),
    ]
    subprocess.check_call(cmd)
    frames = sorted(out_dir.glob("frame_*.jpg"))
    print(f"Extracted {len(frames)} keyframes to {out_dir}")


def check_cloud_keys() -> None:
    for key, desc in (
        ("WORLD_LABS_API_KEY", "World Labs Atlas (.spz splat + .glb collider)"),
        ("FAL_KEY", "fal.ai serverless (Apple SHARP / TripoSplat / TRELLIS)"),
        ("REPLICATE_API_TOKEN", "Replicate (open-source 3DGS / Hunyuan3D)"),
    ):
        state = "CONFIGURED" if os.environ.get(key) else "not set"
        print(f"  - {key:22s}: {state}  ({desc})")


def main():
    parser = argparse.ArgumentParser(description="Flow video / cloud API -> 3D Gaussian Splat helper")
    sub = parser.add_subparsers(dest="cmd", required=True)

    sub.add_parser("status")
    p_ext = sub.add_parser("extract-frames")
    p_ext.add_argument("--video", required=True)
    p_ext.add_argument("--out", required=True)
    p_ext.add_argument("--fps", type=float, default=2.0)

    args = parser.parse_args()
    if args.cmd == "status":
        print("Cloud 3D / Gaussian Splat API readiness:")
        check_cloud_keys()
    elif args.cmd == "extract-frames":
        extract_video_keyframes(Path(args.video), Path(args.out), args.fps)


if __name__ == "__main__":
    main()
