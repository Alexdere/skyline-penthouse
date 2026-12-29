# Roadmap: Home Away From Home, Working Agents & VR

## Phase 1 — Solid Foundations (Completed in This Repo Update)
- Traced single-source-of-truth blueprint (`docs/BLUEPRINT_FLOORPLAN.json` & `shared/blueprint.js`)
- Separate browsable folders on `main` (no branch juggling):
  - `01-gaussian-splat-world/` (`.ply` / `.splat` / `.spz` viewer + 9 generated Flow splat rooms + importer)
  - `02-panoramic-360-nodes/` (360° spherical node architecture staged for later)
  - `03-archviz-cycles-mesh/` (sculpted curved architecture + real Blender 4.0 Cycles raytraced lightmaps)

## Phase 2 — Real Captured / Generated 3D Hero Assets
- Feed Google Flow **8–10 second slow camera sweeps** through `video_or_api_to_splat.py` into **World Labs Atlas / PostShot / Luma / SuperSplat** to produce true multi-angle `.spz` splats of the entire Rain Lounge + Mezzanine + Balcony.
- Replace key hero props (curved rose sofa, bouclé chairs, Kuro & Biscuit) with **image-to-3D `.glb` meshes** from TRELLIS / Tripo3D / Meshy.

## Phase 3 — Living Sanctuary, Floor B1 Agents & World Broadcasts
- Bind live agent task state directly to physical screens on **Floor B1** and the **CH 09 OLED wall**.
- Let companions (**Maya**, **Chloe**, **Elena**) and pets (**Kuro**, **Biscuit**) pathfind along `shared/blueprint.js` (including climbing the sweeping S-curve stairs).

## Phase 4 — Standalone Headset VR Walkthrough
- Both `01` and `03` already run at exact **1:1 meter scale (`eyeHeight = 1.62m`)** and include WebXR entry hooks.
- Next step: dual controller arc-teleportation across the invisible calibrated floor mesh, spatialized HRTF rain audio, and comfort vignette snap-turns.
