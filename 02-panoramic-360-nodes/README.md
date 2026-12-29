# Direction 2 — 360° Equirectangular Spherical Depth-Splat Nodes *(Staged for Later)*

This folder reserves **Direction 2** as a clean future option alongside Direction 1 (`01-gaussian-splat-world/`) and Direction 3 (`03-archviz-cycles-mesh/`), without throwing away any existing work.

## Core Idea
Instead of flat `16:9` ~60° FOV photos, each room is a **full 360°×180° equirectangular panorama** turned into a **spherical depth-splat node**:
1. Look 360° in every direction (ceiling coves, floor rugs, behind you, out the glass) with **zero black borders and zero boxy polygons**.
2. Automatically lock the true floor plane of every panorama using **RANSAC on the lower hemisphere depth points** (`y = 0`, eye height `1.62m`).
3. Place every node onto the exact coordinates in `../docs/BLUEPRINT_FLOORPLAN.json` so clicking forward produces a **Matterport-style 3D depth-warped walk transition** into the next room.

## Files Here
- `ARCHITECTURE_360_NODES.md` — Technical pipeline spec (SPAG-4D / SHARP-360 / DA360 + RANSAC floor lock + WebGL transition engine).
- `manifest.template.json` — Pre-calibrated 360° node map referencing the shared blueprint coordinates.
