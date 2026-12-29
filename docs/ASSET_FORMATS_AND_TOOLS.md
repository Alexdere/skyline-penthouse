# Asset Formats, Tools & Cloud GPU Pipeline Guide

## What Formats Each Folder Accepts

| Format | Folder | What It Does |
| :--- | :--- | :--- |
| **`.spz`** (gzipped compact & World Labs / Niantic SPZ v2) | `01-gaussian-splat-world/` | Loads directly as an oriented 3D Gaussian splat radiance field on the calibrated floor |
| **`.ply`** (standard 3DGS binary little-endian) | `01-gaussian-splat-world/` | Parses `x, y, z, f_dc_0..2, opacity, scale_0..2, rot_0..3` directly in-browser or server-side |
| **`.splat`** (Antimatter15 32-byte packed format) | `01-gaussian-splat-world/` | Instant browser binary import with anisotropic scales & quaternions |
| **`.jpg` / `.png` / `.webp` (Flow room render)** | `01-gaussian-splat-world/` | Runs `Depth Anything V2` -> anisotropic floor-aligned `.spz` + `.ply` splat (with client fallback) |
| **`.glb` / `.gltf` / `.obj` / `.stl` / `.ply`** | Both `01` & `03` | Auto-centers X/Z, places base on `y = 0`, spawns with in-world Move / Lift / Rotate / Scale gizmo |
| **`.mp4` (Google Flow camera-pan clip)** | `01-gaussian-splat-world/scripts/video_or_api_to_splat.py` | Extracts sharp evenly spaced keyframes ready for Gaussian Splat reconstruction |

---

## Connecting External Cloud GPU / 3D World APIs (Optional Upgrade)

This remote VM has **4 CPU cores, 15 GB RAM, and no GPU**, so heavy multi-view 3DGS training runs best via an external API (while viewing, light baking, `.ply`/`.spz` conversion, and Blender scripting run locally):

- **World Labs Atlas (`WORLD_LABS_API_KEY`):** Best single-call image/prompt → downloadable **`.spz` splat + aligned `.glb` floor collider**.
- **fal.ai (`FAL_KEY`):** Fast serverless endpoints for **Apple SHARP**, **TripoSplat**, **TRELLIS**, or **Hunyuan3D** (Flow image crop → sculpted `.glb` hero chair/sofa/pet!).
- **Replicate (`REPLICATE_API_TOKEN`):** Same single-call access for open-source depth/splat/mesh models.

Use `01-gaussian-splat-world/scripts/video_or_api_to_splat.py` as the unified hook for Flow `.mp4` videos and cloud API keys — no keys are ever hardcoded into the repo.
