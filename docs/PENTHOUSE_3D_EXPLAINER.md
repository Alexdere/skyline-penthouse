# Skyline Penthouse — Plain-English Guide to What We Tried, Why It’s Hard, and Your Best Options

This document steps back and explains—without jargon—everything we have tried on the penthouse so far, why it still hasn’t completely clicked, the three unbreakable rules behind 3D spaces, and the full menu of **low-compute, pre-rendered, dynamic, and hybrid** ways people solve this (both the standard routes and the clever, lesser-known ones).

---

## 1. What We Have Tried So Far (Honest Timeline: v1 → Now)

Every version taught us something specific about the tradeoff between **looking like your Google Flow renders** and **moving freely in real 3D**.

| Stage | What We Built | What Worked | Why It Didn’t Solve It |
| :--- | :--- | :--- | :--- |
| **v1 — Scripted Three.js Boxes** | Coded walls, floors, and furniture directly out of primitive cubes and dark exterior blocks in JavaScript. | Fast to prototype and freely walkable. | Flat programmer boxes, ugly black skyline blocks, nothing like the warm, curved Flow mood. |
| **v2 & v3 — 2.5D Depth-Displaced Flow Dioramas** | Ran Depth Anything V2 on each Flow image to bend it into a 3D parallax shell, added `rembg` cutout cast/pets, CH 09 wall TV, and B1 ops rooms. | Instant Flow-quality visuals and very low runtime GPU cost. | Only **one camera angle** per room. Step too far sideways or turn 90° and pixels stretch. Rooms aren’t one connected space. |
| **v4 — Hybrid 3-Level GLB Shell + Asset Studio** | Added a Python (`trimesh`) 3-level `P1/P2/B1` walkable shell alongside the Flow views plus a drag-and-drop Asset Studio menu. | Gave a home for importing 3D objects/images and unified floor levels conceptually. | The general 3D shell was still primitive boxes with guessed floor and stair heights that didn’t match the Flow visuals. |
| **Direction 1 — `01-gaussian-splat-world/` (Port `8081`)** | Built a real `.spz`/`.ply`/`.splat` viewer with a calibrated `y=0` floor, contact shadow layer, `.glb` prop importer, and 9 rooms converted to ~31k splats each. | Completely **box-free**, rich warm photographic mood, ready to load true multi-angle splats from external tools. | Built from **1 image per room** (no GPU on this VM and no orbit videos yet). Up close, splat discs feel painterly/edge-y and still can’t reveal hidden angles behind furniture. |
| **Direction 3 — `03-archviz-cycles-mesh/` (Port `8083`)** | Traced a 1:1 floorplan (`BLUEPRINT_FLOORPLAN.json`), built curved glass, sweeping S-ribbon stairs, curved sofa, and walnut island in Blender 4.0, and **pre-rendered (baked)** real Cycles raytraced lighting onto 3 lightmap textures (`1024×1024`). | True continuous walking across floors & stairs with real bounced soft shadows at **near-zero runtime GPU cost**. | Furniture and plaster sculpted via Python script still read like stylized indie 3D rather than film-grade Flow art, and CPU 1K lightmaps show slight mottling up close. |
| **Direction 2 — `02-panoramic-360-nodes/`** | Staged specification and template manifest for 360° spherical nodes. | Cleanly parked for later with zero wasted effort. | Not yet built or fed full 360°×180° renders. |

**Bottom line so far:** We got *looks great* in single-view dioramas and splats, and we got *moves continuously* in the baked Cycles mesh—but we haven’t yet combined **both** film-level detail and seamless movement without compromise.

---

## 2. Why It Still Feels Unsolved — The 3 Invariants

No engine, framework, or clever code can bypass these three laws. Every 3D app in the world is just choosing *where* to pay the cost.

### Invariant 1: The Missing-Information (Occlusion) Law
A single Flow photo literally does not contain what is behind the sofa, underneath the island overhang, or around the back of the sweeping stairs. You cannot walk freely around a room unless the missing angles come from one of three places:
1. A **real 3D model** (which defines every angle by construction).
2. **Multiple photos / a 360° image / a video sweep** capturing the hidden sides.
3. An **offline AI world generator** inventing those hidden sides ahead of time.

### Invariant 2: The Static vs. Dynamic Compute Law
What makes an interior look breathtaking is mostly **bounced light** (soft warm wall glow), **soft shadows**, and **rich surface imperfections**. Calculating that live at 60–90 frames per second takes a heavy GPU. **Pre-rendering (baking)** that lighting offline makes entering the room ultra-cheap—it runs smoothly on laptops, phones, and standalone VR headsets.

The catch: things that *move* (pets, AI companions, newly placed props) cannot be baked into the room’s static photo or lightmap, so they need lightweight tricks (soft contact shadows, depth occlusion masks, and simple light matching) so they don’t look pasted on.

### Invariant 3: The Golden Split of Your Penthouse (95% Static / 5% Dynamic)
Look at what actually changes inside your sanctuary:
- **~95% Static:** Walls, curved glass bay, sweeping staircase, ceiling, dusty-rose sofa, kitchen island, neon alcove, overall lighting mood.
- **~5% Dynamic:** *You*, your pets, AI companions with bodies, the fake live TV news feed, rain streaks, and props you drop in over time.

Exploiting that **95 / 5 split** is the secret to getting near-movie visuals at tiny runtime compute.

```mermaid
flowchart LR
  S["95% Static World (Pre-Rendered Offline: Flow Stills, Loops, 360, Baked Lightmaps, or Splats)"]
  D["5% Dynamic Layer (Live at Runtime: Pets, AI Agents, TV News, Rain, Imported Props)"]
  F["Shared Blueprint Layer (Invisible Floor, Stairs, Depth Mask & Contact Shadows)"]
  Out["Final Frame (Low Compute, Laptop & VR Friendly)"]

  S --> F
  D --> F
  F --> Out
```

---

## 3. The Full Spectrum of Approaches (Normal & Unconventional)

Here is every realistic way to build that 95/5 split, ordered roughly from **lowest runtime compute / highest instant image fidelity** to **highest freedom / highest compute**.

### A. Pre-Rendered Background + Z-Depth Mask + Live 3D Foreground
*Classic trick — Resident Evil, Final Fantasy VII, Disco Elysium (hugely underrated for AI worlds)*
- **How it works:** Each camera angle is a razor-sharp **Google Flow still or seamless looping Flow video** (rain dripping on glass, soft city lights glowing). Behind it sits an invisible calibrated 3D floor + a **Z-depth cutout mask**. That lets live 3D pets, AI companions, and props walk **behind** the sofa, disappear realistically behind the kitchen island, and cast soft shadows onto the rug.
- **Compute when entering:** Ultra-low (practically playing a video/image plus 2–4 lightweight 3D characters and a TV canvas).
- **VR readiness:** Desktop / tablet / cozy monitor first — **not** 6-DOF headset VR (fixed or smoothly gliding rail cameras).

### B. 360° Panoramic Nodes + Pre-Rendered Rail/Video Transitions *(Direction 2)*
*Standard tour trick — Matterport, Myst IV, architectural walkthroughs*
- **How it works:** 8–12 standing spots across P1, P2, and B1, each backed by a full 360°×180° render. When you click to move from the sofa to the balcony, the app either crossfades or plays a short pre-rendered **Flow video glide** along the rail. Live 3D TV news, rain, pets, and companions sit inside each node.
- **Compute when entering:** Ultra-low (just one equirectangular texture per room plus lightweight dynamic overlays).
- **VR readiness:** Great for **360° look-around and comfortable teleport VR**, without free side-stepping between nodes.

### C. Multi-Angle Camera Projection (“2.5D Matte Painting”)
*Hollywood VFX / Ian Hubert trick — less common on the web, surprisingly clever*
- **How it works:** Start with a simple, accurately shaped low-poly room shell (~2k triangles — no heavy sculpted detail needed). Project 3–6 geometrically consistent photorealistic renders straight onto the shell like movie projectors. As you move, the renderer blends cleanly from the angle closest to your camera.
- **Compute when entering:** Very low (tiny triangle count, simple texture blending).
- **VR readiness:** **Yes — real 6-DOF walking and VR**, as long as the projected views agree geometrically.

### D. Pre-Baked Lightmap 3D Archviz with Real Curated `.glb` Assets *(Upgraded Direction 3)*
*Industry standard for interactive VR homes — Half-Life: Alyx, Meta Quest Home, Shapespark*
- **How it works:** Keep the ultra-cheap runtime we already proved in `03-archviz-cycles-mesh/` (`MeshBasicMaterial` + pre-baked lightmaps), **but stop building furniture out of Python scripts**. Swap in real, high-craft `.glb` furniture/plants/lamps (from PolyHaven, Sketchfab, BlenderKit, or AI 3D mesh generators), add crisp PBR textures, bake denoised **2K–4K Cycles lightmaps** once, and drop in simple reflection probes for glass/metal.
- **Compute when entering:** Low (zero live raytracing; runs at 60–90 fps on laptops and Quest-class VR).
- **VR readiness:** **Yes — best option for continuous walking, sweeping stairs, VR, and editing the room over time.**

### E. True Multi-View 3D Gaussian Splatting (`.spz` / `.ply`) *(Upgraded Direction 1)*
*Cutting-edge capture/world-gen route — World Labs Marble/Atlas, PostShot, Polycam*
- **How it works:** An **offline GPU** processes either an AI world generator output or a smooth camera-orbit video sweep from Google Flow into hundreds of thousands / millions of tiny 3D Gaussians. At runtime, you layer our invisible calibrated floor + live 3D characters, TV, and props right inside the splat cloud.
- **Compute when entering:** Medium-low (much cheaper than live raytracing, slightly heavier than baked low-poly meshes on huge rooms).
- **VR readiness:** **Yes — true 6-DOF parallax and organic photorealism.** Hardest to rearrange walls, move baked furniture, or dramatically relight later.

### F. Real-Time Dynamic 3D / Cloud Pixel Streaming
*Unreal Engine 5 Lumen / CloudXR*
- **How it works:** Live global illumination calculated every frame either on your own strong RTX PC or streamed as video from a cloud GPU server.
- **Compute when entering:** Very high locally, or ongoing `$/hour` server cost + stream latency remotely. Usually overkill unless you want destructible physics or completely dynamic day/night relighting.

### G. Bonus Unconventional Workflow: “Greybox → AI Render → Project Back”
*Solves the AI layout-drift problem completely*
- **How it works:** Build **one** exact, super-simple greybox 3D floorplan first (the accurate walls, curved bay, sofa shape, and sweeping stairs). Render plain **depth / line-art snapshots** from 6–10 room viewpoints. Feed those depth-locked guides into an image AI (e.g. ControlNet / guided Flow style) so every single camera angle looks photorealistic **and agrees on exact wall/furniture positions**. Then feed those matching renders straight into **A, B, C, or E**.
- **Why it’s clever:** You get Flow-level beauty *without* the rooms contradicting each other every time you turn around.

---

## 4. Quick Side-by-Side Comparison

| Approach | Visual Quality | Walk / VR Freedom | Compute When Entering | Live Agents / Pets / TV | Main Catch |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **A. Pre-Rendered Still/Loop + Depth Mask** | **10/10** (exact Flow look) | Fixed / rail cameras | **Ultra-low** | Easy (depth occlusion hides them behind sofa) | Not 6-DOF VR; desktop/rail experience |
| **B. 360° Nodes + Video Glides** *(Dir. 2)* | **9/10** | Look 360° + teleport | **Ultra-low** | Good inside each node | No free walking between nodes |
| **C. Multi-Angle Camera Projection** | **8.5–9/10** | Full 6-DOF / VR | **Very low** | Good (uses real shell depth) | Needs multiple renders that match exact geometry |
| **D. Baked Lightmaps + Real `.glb` Assets** *(Upgraded Dir. 3)* | **8–9/10** | **Full 6-DOF / VR + stairs** | **Low** | **Best** (native 3D physics & shadows) | Requires curating/placing real 3D furniture assets |
| **E. Multi-View Gaussian Splats** *(Upgraded Dir. 1)* | **9–10/10** | Full 6-DOF / VR | **Medium-low** | Good on invisible floor | Hard to edit baked sofa/walls; needs offline GPU |
| **F. Real-Time UE5 / Cloud Streaming** | **9.5/10** | Full 6-DOF / VR | **Very high** (or `$/hr`) | Best | Heavy hardware or ongoing hosting bills & lag |
| **G. Greybox → AI Render → Project Back** | **9–10/10** | Depends on target (A/B/C/E) | Matches target | Matches target | Extra offline step to align depth passes |

---

## 5. What People Normally vs. Less Normally Do

- **What people normally do:**
  - **Game & VR studios** pick **D** (*Baked Lightmaps + Real 3D Assets*) — it’s proven, editable, and runs fast everywhere.
  - **Real estate & archviz tours** pick **B** (*360° Nodes*) — cheapest path to spotless photography.
  - **Modern AI 3D startups** pick **E** (*Multi-View Gaussian Splats*) — instant organic worlds from video/world models.
- **What people less normally do (but fits your penthouse surprisingly well):**
  - **A** (*Pre-rendered looping Flow video + Z-depth mask + live 3D cast & TV*): Almost nobody remembers how jaw-dropping fixed-camera pre-rendered environments look when paired with modern crisp video loops and live 3D characters—for a cozy, finite desktop home where you talk to AIs and watch fake TV news, it beats mediocre 3D every single time.
  - **G** (*Greybox-locked AI painting projected back onto geometry*): Turns AI from a chaotic slot machine into a disciplined rendering engine that obeys your one true floorplan.

---

## 6. Three Clear Next-Step Paths

You don’t have to gamble everything on one format. Every path can keep sharing **`shared/blueprint.js`**, your **cast & pets**, the **live TV news feed**, and the **B1 agents room** so nothing gets thrown away.

1. **Path 1 — “Cinema Hybrid” (Desktop-First, 100% Flow Look, Lowest Compute)**
   Combine **A + subtle Flow video transitions**. Each room is a crisp looping Flow scene (rain moving outside, lights humming) with a depth mask so live 3D pets, AI companions, and props tuck naturally behind furniture, plus smooth video glides when you move between rooms.
2. **Path 2 — “Upgraded Baked VR Home” (Upgrades Direction 3)**
   Keep the ultra-cheap baked runtime and continuous stair/floor walking, and fix the “indie 3D” look by swapping scripted Python furniture for real curated `.glb` models, crisp PBR materials, and denoised 2K–4K Cycles lightmaps. Best long-term home if **VR walking + rearranging furniture** matters most.
3. **Path 3 — “True Multi-View Splat Sanctuary” (Upgrades Direction 1)**
   Keep `01-gaussian-splat-world/` and replace the single-image starter `.spz` files with real multi-view `.spz`/`.ply` captures from World Labs Atlas/Marble or Flow camera-orbit videos trained on a cloud GPU, layered over our invisible floor for live agents, pets, and props.

*(And a strong long-term combo is **Path 1 for everyday cozy desktop mood** + **Path 2 for editable VR & Floor B1 agents**, both powered by the same floorplan and AI state.)*
