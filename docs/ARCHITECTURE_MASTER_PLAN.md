# Skyline Penthouse — Architecture Master Plan

## Why Separate Visuals From Physics Solves "Boxes & Wrong Floors"

Previous iterations ran into two structural traps:
1. **Boxy scripted geometry:** Coding rooms out of primitive cubes/cylinders (`add_box` / `add_cyl`) can never match the curved travertine plaster, soft indirect lighting, and material depth of your Google Flow renders.
2. **Guessed coordinates:** Estimating floor heights and stair curves independently across files makes floors drift away from the actual visuals.

Every direction in this repository now shares **two strict rules**:
- **Single Source of Truth (`docs/BLUEPRINT_FLOORPLAN.json` + `shared/blueprint.js`):** All room anchors, the curved West/SW glass bay, the **sweeping S-ribbon staircase** (`P1 y=0.0m → P2 y=3.4m`), and Floor B1 (`y=-4.0m`) are traced directly from `dollhouse.jpg` and `rain_lounge.jpg`.
- **Decoupled Visual Layer vs. Physics/Floor Layer:** The rendered scene handles photorealistic radiance (splats, 360° spherical depth, or Cycles raytraced lightmaps), while an invisible calibrated floor/stair solver handles walking, gravity, VR eye-height (`1.62m`), and `.glb` prop contact shadows.

---

## Side-by-Side Comparison of the 3 Folders (No Git Branches Needed)

| Folder | Port | Approach | Best For | Current Status |
| :--- | :--- | :--- | :--- | :--- |
| **`01-gaussian-splat-world/`** | `8081` | **True 3D Gaussian Splatting (`.ply` / `.splat` / `.spz`)** + invisible floor shadow-catcher + `.glb` prop importer | Maximum photorealism from Google Flow images/videos, World Labs Atlas, or Apple SHARP with real 3D parallax & zero polygon boxes | **Live & Built** (9 pre-built rooms + drag-and-drop importer) |
| **`02-panoramic-360-nodes/`** | *TBD* | **360° Equirectangular Spherical Depth-Splat Nodes** + Matterport-style walk transitions | Complete 360° look-around per room with RANSAC-locked floors & zero black borders | **Staged Spec & Template** (ready for later) |
| **`03-archviz-cycles-mesh/`** | `8083` | **Blueprint-Traced Sculpted Archviz Mesh + Blender 4.0 Cycles Raytraced Lightmaps** | Continuous 6-DOF walking up the real sweeping S-curve stairs, editable geometry, crisp soft GI shadows baked from real raytracing | **Live & Built** (3 Cycles-baked lightmap atlases) |
| **`root` (existing v4)** | `8080` | Preserved original v4 hybrid prototype | Reference baseline (completely untouched) | **Intact** |

---

## Recommended Long-Term Hybrid Path
1. Use **`01-gaussian-splat-world/`** as the visual container for rooms captured or generated via **Google Flow video sweeps / World Labs Atlas / Apple SHARP** (`.spz` / `.ply`).
2. Use **`03-archviz-cycles-mesh/`** both as a continuous multi-floor walkable master space *and* as the source of calibrated furniture/collision/lighting knowledge for **Floor B1 working agents** and **WebXR VR**.
3. Keep **`02-panoramic-360-nodes/`** ready whenever you produce full 360°×180° equirectangular renders.
