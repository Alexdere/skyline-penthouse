# Direction 2 Technical Architecture — 360° Spherical Depth Nodes

## Pipeline
1. **Input:** `4096×2048` (or `2560×1280`) equirectangular 360°×180° room panorama (`.png` / `.jpg`) from Google Flow, World Labs, Blender Cycles 360° camera, or 360° capture.
2. **Spherical Depth Estimation:** Run **DA360 / DAP / PaGeR** (via `SPAG-4D`) or **Apple SHARP-360** to produce a seam-free spherical depth map.
3. **Floor Plane Calibration:** Fit a horizontal plane `n ≈ (0, 1, 0)` across lower-hemisphere points via RANSAC, shift vertically so `floorY = 0.0m`, and record camera eye height (`~1.62m`).
4. **Disocclusion Handling (Optional):** Fill behind-furniture holes via **OmniRoam** or view-warped fallback before exporting `.spz` / spherical mesh.
5. **Matterport-Style Transition:** On portal click, dolly camera forward inside Node A's 3D depth shell while cross-dissolving with parallax alignment into Node B's 3D depth shell.
6. **Shared Overlay & Props:** Render `.glb` furniture and 3D cast cutouts (`/shared/assets/cast/`) directly onto the locked `y = 0` plane so they occlude naturally inside the 360° room.
