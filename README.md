# Skyline Penthouse — Hybrid 3D Sanctuary & Asset Studio (v4)

A personal, walkable **"home away from home"** uniting a **continuous 3-level 1:1 meter-scale 3D architectural `.glb` model** (`P1 Main & Sky Terrace`, `P2 Mezzanine Suite & Night Studio`, and `Floor B1 Agent Ops`) with **16+ photorealistic 3D depth-projected Flow lenses**, a live **Sanctuary Main Menu & 3D/Image Importer Studio**, **Work & Dream Desk** focus workspace, embodied 3D companions/agents/pets with **"Walk With Me"** follow locomotion, and **WebXR / VR** walking.

## One-Button Local Run

- **Windows:** Double-click `run.bat`
- **macOS:** Double-click `run.command`
- **Linux / Terminal:** Run `./run.sh`

*(Requires Node.js 20+. Dependencies install automatically on first run. When Python 3 + `trimesh` / `onnxruntime` / `rembg` / `blender` are installed locally, `/api/studio/*` runs full native ONNX depth, cutout, and `.glb` mesh compilation; otherwise the browser Studio automatically runs instant client-side WebGL/Canvas ingestion persisted to `IndexedDB`.)*

## Architecture: "The Best of Both Worlds"

1. **Unified 3-Level 3D Penthouse Shell (`3D Penthouse` Mode — `penthouse_master.glb`)**
   - Walk continuously in 6-DOF 1:1 meter scale across **P1**, climb the **18-tread spiral walnut staircase** to **P2 Mezzanine & Night Studio**, step outside onto the **Sky-Terrace Balcony**, and ride the **private bronze elevator** down to **Floor B1**.
   - Baked with a `2048×2048` 16-material architectural texture atlas (Venetian travertine, American walnut, dusty-rose velvet, cream bouclé, Nero Marquina marble, wet slate, brushed bronze) and 16-light filmic global-illumination radiosity.
   - Surrounded by a seamless **360° rainy 60th-floor skyline cyclorama**, **1,100 physical 3D falling rain streaks**, **volumetric warm cove light curtains**, and a **live rotating 3D holographic skyscraper city table** on Floor B1.
2. **Photorealistic Flow Photo Lenses (`Photo Lenses` Mode & `E` Key Bridge)**
   - Every room anchor inside the 3D Penthouse connects directly to its high-resolution `Depth Anything V2` 3D depth-mesh projection with an 18-ring curved peripheral wrap. Press **`E`** (or click **`Enter Photo Lens`**) at any floor ring to dissolve seamlessly between the continuous 3D model and the photorealistic Flow lens.
3. **Sanctuary Main Menu & 3D / Image Asset Studio (`Esc` / `Menu` / `+ Import`)**
   - **Import 3D Models (`.glb`, `.gltf`, `.obj`, `.stl`, `.ply`, `.fbx`, `.blend`):** Auto-normalizes scale and floor pivot, bakes warm penthouse GI shading, spawns in 3D with an in-world **Move / Lift / Rotate / Scale / Duplicate / Delete Gizmo**, and saves to your layout. Includes 5 one-click `.glb` designer objects.
   - **Import Room Images / Google Flow Renders (`.jpg`, `.png`, `.webp`):** Runs `Depth Anything V2` to create a new walkable 3D depth room + floor anchor ring inside the penthouse.
   - **Import Companions, B1 Agents & Pets (`.jpg`, `.png`, `.webp`):** Runs `BRIA RMBG-2.0` cutout + 2.5D sculptural relief + `192×192` portrait avatar and spawns them live in 3D.
4. **Work & Dream Desk (`Work` Button — P2 Night Studio) & WebXR VR (`VR` Button)**
   - Focus (`25m`) / Dream (`10m`) session timer + auto-saved Sanctuary Scratchpad at your rainy 60th-floor studio desk.
   - Native **WebXR (`immersive-vr`)** headset session support with laser floor teleport & thumbstick smooth walk, plus a **1:1 Desktop VR Scale Rig** preview.
