# Direction 1 — True 3D Gaussian Splatting World (`.spz` / `.ply` / `.splat`)

**Zero polygon boxes.** Every room is rendered as **~32,000 surface-oriented anisotropic 3D Gaussian splats** with silhouette discontinuity pruning and calibrated `y = 0.0` floors, ready to accept external `.spz` (World Labs Atlas / Niantic SPZ v2), `.ply` (standard 3DGS), `.splat` (Antimatter15), `.glb`/`.obj`/`.stl` furniture, or Google Flow `.jpg`/`.png` room renders.

## One-Button Run
- **Windows:** `run.bat`
- **macOS:** `run.command`
- **Linux:** `./run.sh` (starts on `http://localhost:8081`)

## Scripts
- `scripts/generate_penthouse_splats.py` — Converts Flow renders + Depth Anything V2 maps into binary 3DGS `.ply` + compact `.spz`.
- `scripts/video_or_api_to_splat.py` — Extracts keyframes from Google Flow `.mp4` clips & checks cloud 3DGS API keys (`WORLD_LABS_API_KEY`, `FAL_KEY`, `REPLICATE_API_TOKEN`).
