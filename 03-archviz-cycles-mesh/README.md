# Direction 3 — Blueprint-Traced Sculpted Archviz + Blender 4.0 Cycles Raytraced Lightmaps

Built strictly from `../docs/BLUEPRINT_FLOORPLAN.json` (traced from `dollhouse.jpg` & `rain_lounge.jpg`):
- Curved West-to-SW panoramic double-height glass bay + curved walnut bay bench
- Continuous lofted `bmesh` **sweeping S-curve travertine-ribbon staircase** (`P1 y=0.0m → P2 y=3.4m`)
- Smooth semicircular arched plaster openings (Reading Alcove & Elevator Foyer)
- Catmull-Clark `SUBSURF` organic hero furniture + **3 real Blender 4.0 Cycles CPU raytraced lightmap atlases** (`Archviz_P1_Shell`, `Archviz_Furniture`, `Archviz_P2_Suite`) rendered at 60 FPS in Three.js

## One-Button Run
- **Windows:** `run.bat`
- **macOS:** `run.command`
- **Linux:** `./run.sh` (starts on `http://localhost:8083`)
