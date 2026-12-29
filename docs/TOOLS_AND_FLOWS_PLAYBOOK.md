# Skyline Penthouse — Tools & Flows Playbook

A plain-English map of what **Google AI Studio’s image unstacking** unlocks, **8 concrete flows** you can mix and match (the ones we discussed plus new ones), a verified **tool directory with direct links**, and what we can build right away vs. plug in later.

---

## 1. Why Google AI Studio’s “Unstack” Tool Is a Big Deal

Traditional AI image generators give you one flat picture. With **Nano Banana 3** inside [Google AI Studio](https://aistudio.google.com/), you can hand it a flat Google Flow room render and ask it to **unstack (decompose)** it into **pixel-aligned transparent RGBA layers**—for example:

- `0_skyline.png` — distant rainy city skyline
- `1_window_and_walls.png` — curved glass mullions, ceiling, plaster walls
- `2_kitchen_and_stairs.png` — walnut island, coral stools, sweeping staircase
- `3_midground_chairs.png` — bouclé reading chairs & neon alcove
- `4_foreground_sofa.png` — curved dusty-rose velvet sofa & coffee table

Because all layers come from the same pass, they line up to the exact pixel—and you can **relight, recolor, or swap one layer** without touching the rest. *(There is also an open-source equivalent: [Qwen-Image-Layered on GitHub](https://github.com/QwenLM/Qwen-Image-Layered) / [Hugging Face](https://huggingface.co/Qwen/Qwen-Image-Layered).)*

### Two Instant Superpowers This Unlocks
1. **Razor-sharp layered depth & real occlusion (zero blurry halos):** Pets and AI companions can walk *between* the sofa layer and the kitchen layer with crisp edges—and animated rain or city video can run live *behind* the separated window frame.
2. **Clean furniture & character extraction:** Pull your exact curved sofa, bouclé chairs, lamps, or pets cleanly off the room background as transparent PNGs, ready to feed straight into an **image-to-3D `.glb` generator**.

---

## 2. All 8 Buildable Flows (Previous + New)

### Flow 1 (NEW ⭐) — Unstacked Multi-Plane Parallax Stage (“Disney Multiplane Penthouse”)
- **How it works:**
  1. Take a flat Flow room image and unstack it into 4–6 transparent RGBA layers in Google AI Studio (Nano Banana 3).
  2. Stack those layers at real `Z` depths inside a lightweight Three.js scene.
  3. Put **live looping rain/skyline video** behind the window frame layer.
  4. Place live 3D pets, AI companions, and the CH 09 wall TV *between* the foreground sofa and midground wall layers.
- **Compute when entering:** **Ultra-low** (effortless 60 fps on laptops and phones).
- **VR support:** Cozy monitor / tablet parallax (not full 6-DOF headset VR).
- **Why you’d pick it:** Exact Flow art quality, crisp foreground occlusion, and trivial edits—swap just the sofa color, or change rain to golden sunset behind the glass, without regenerating the room.

### Flow 2 (NEW ⭐) — Unstack → Image-to-3D Furniture Kitbash → Baked Cycles VR Shell
*Upgrades Direction 3 (`03-archviz-cycles-mesh/`)*
- **How it works:**
  1. Unstack your Flow rooms into isolated furniture PNGs (the curved sofa, bouclé chair, walnut island, glowing lamp).
  2. Drop each PNG into **Microsoft TRELLIS.2**, **Tencent Hunyuan3D 2**, **Tripo AI**, or **Meshy AI** to generate real `.glb` 3D meshes of *your actual Flow furniture*.
  3. Place those `.glb` models inside our Blender `03-archviz-cycles-mesh/` blueprint shell alongside free CC0 plants and PBR materials from **Poly Haven**.
  4. Bake denoised **2K–4K Cycles lightmaps** offline once.
- **Compute when entering:** **Low** (zero real-time raytracing; pre-baked lighting).
- **VR support:** **Full 6-DOF walking, sweeping S-ribbon stairs, VR, and editable furniture.**
- **Why you’d pick it:** Eliminates the “indie scripted 3D” look while keeping complete physical freedom to walk upstairs, move furniture, and live in VR.

### Flow 3 (NEW ⭐) — Flow “Start Frame → End Frame” Video Rails + Unstacked Rooms (“Playable Movie”)
- **How it works:**
  1. Inside each room, stand in an interactive **Flow 1** unstacked stage (live rain, live CH 09 TV, interactive pets/agents).
  2. When you click to move from the Lounge to the Balcony or Kitchen, play a smooth **2–3 second Google Flow (Veo 3.1)** glide video generated using the current room as the **start frame** and the next room as the **end frame**.
  3. Seamlessly crossfade into the destination room’s interactive layers when the clip lands.
- **Compute when entering:** **Ultra-low** (just video playback + lightweight overlays).
- **VR support:** Desktop / rail-guided cinema experience.
- **Why you’d pick it:** Feels like stepping through a movie of your apartment with zero awkward stretching or boxy geometry.

### Flow 4 (Previous — Upgraded Direction 1) — Multi-View 3D Gaussian Splats + SparkJS 2.0
- **How it works:**
  1. Generate a navigable multi-view 3D world with **World Labs Atlas** *(note: Marble retires **January 8, 2027**, so target Atlas directly)*—**or** capture a slow camera-orbit video in Google Flow and train a splat in **Jawset Postshot** or **Polycam**.
  2. Clean up floaters and level the floor in **PlayCanvas SuperSplat**.
  3. Render at full fidelity with **SparkJS 2.0** over our invisible `shared/blueprint.js` floor, layered with live 3D companions, pets, and `.glb` props.
- **Compute when entering:** **Medium-low** (WebGL/WASM accelerated).
- **VR support:** **Full 6-DOF parallax & WebXR VR.**
- **Why you’d pick it:** Maximum organic, box-free photorealism in real 3D—best if you don’t need to constantly rearrange baked walls or built-in sofas.

### Flow 5 (Previous — Fast Direction 1) — Sub-Second Single-Image Splats via Apple SHARP
- **How it works:**
  1. Feed a single Flow room image into open-source **Apple SHARP (`ml-sharp`)** on a GPU or Mac.
  2. Export a cleaner, sharper `.ply` splat in under a second than raw depth-map unprojection.
  3. Drop the `.ply` directly into `01-gaussian-splat-world/`.
- **Compute when entering:** **Low–medium**.
- **VR support:** Pocket parallax / gentle head lean (single-angle limits apply).
- **Why you’d pick it:** Fastest way to upgrade any new Flow still into a soft 3D room card.

### Flow 6 (Previous — Direction 2) — 360° Panoramic Nodes + Live Overlays
- **How it works:**
  1. Generate full 360°×180° rooms in **Blockade Labs Skybox AI** (or render equirectangular 360° panoramas straight from our Blender blueprint).
  2. Connect 8–12 standing spots with instant crossfades or short video glides.
  3. Overlay live 3D TV news, falling rain, pets, and AI companions inside each node.
- **Compute when entering:** **Ultra-low**.
- **VR support:** Great for **360° headset look-around & comfortable teleporting** (no free side-stepping between nodes).
- **Why you’d pick it:** Zero black borders anywhere you turn, ultra-fast load times, rock-solid comfort.

### Flow 7 (Previous — Unconventional) — Greybox Blueprint → Depth-Guided AI Paint → Project Back
- **How it works:**
  1. Start with one clean, geometrically accurate greybox shell from `03-archviz-cycles-mesh/` (curved bay, exact sofa shape, sweeping stairs).
  2. Render plain depth/layout snapshots from 6–8 camera spots.
  3. Paint photorealistic renders guided by those exact depth shapes so every angle agrees on where walls and furniture sit.
  4. Project those consistent renders back onto the low-poly shell (**2.5D matte projection**) or feed them into Flows 1, 3, or 4.
- **Compute when entering:** **Very low**.
- **VR support:** **Full 6-DOF** when projected back onto the 3D shell.
- **Why you’d pick it:** Permanently solves AI layout drift—the penthouse finally feels like one coherent building from every angle.

### Flow 8 (NEW — Shared Across Every Room Engine) — Embodied AI Companions, Pets, Live TV & Floor B1 Ops
- **How it works:**
  1. Turn unstacked character/pet portraits into animated 3D avatars using **TRELLIS.2 / VRoid Studio**, auto-rig and add idle/walk/wave animations with **Adobe Mixamo**, and render blinking/lip-sync via **three-vrm** (or pair with crisp 2.5D animated cutouts).
  2. Connect AI voice/chat brains to each character.
  3. Drive a live fake **CH 09 TV news broadcast** reacting to your world/tasks.
  4. Populate **Floor B1** workstations where agents physically work on tasks with visible bodies.
- **Compute when entering:** **Low**.
- **VR support:** Works seamlessly across desktop and VR.
- **Why you’d pick it:** Because it plugs into **`shared/blueprint.js`**, you build your companions, pets, TV, and B1 ops **once**, and they drop straight into *whichever* room engine you pick.

---

## 3. How the Tools & Flows Connect

```mermaid
flowchart TD
  subgraph Create["Creation & Prep Tools (Offline)"]
    A1["Google AI Studio: Nano Banana 3 (Unstack Layers)"]
    A2["Google Flow / Veo 3.1 (Loops & Rail Glides)"]
    A3["World Labs Atlas / Postshot / Polycam / SHARP"]
    A4["TRELLIS.2 / Hunyuan3D / Poly Haven (.glb Assets)"]
    A5["Blockade Labs Skybox AI (360 Equirectangular)"]
  end

  subgraph Engines["Room Visual Engines (Pick 1 or Pair 2)"]
    E1["Flow 1 & 3: Unstacked Multi-Plane Stage + Video Rails"]
    E2["Flow 2 & 7: Baked Cycles VR Shell (Upgraded Dir. 3)"]
    E3["Flow 4 & 5: Gaussian Splat World + SparkJS (Dir. 1)"]
    E4["Flow 6: 360 Panoramic Nodes (Dir. 2)"]
  end

  subgraph Core["Flow 8: Shared Living Core (Build Once)"]
    C1["shared/blueprint.js (Floor, Stairs, Anchors)"]
    C2["3D Cast & Pets (VRoid / Mixamo / three-vrm)"]
    C3["Live CH 09 TV News & Floor B1 Agent Ops"]
  end

  A1 --> E1
  A1 --> A4
  A2 --> E1
  A2 --> A3
  A3 --> E3
  A4 --> E2
  A5 --> E4
  E1 --> Core
  E2 --> Core
  E3 --> Core
  E4 --> Core
```

---

## 4. Verified Tool Directory

### Layer Unstacking & Controlled Editing
| Tool | What It Does | Link |
| :--- | :--- | :--- |
| **Google AI Studio (Nano Banana 3)** | Unstacks flat images into pixel-aligned transparent RGBA layers, swaps materials/lighting per layer, keeps characters consistent | [aistudio.google.com](https://aistudio.google.com/) |
| **Qwen-Image-Layered** | Open-source image-to-RGBA-layer decomposition model | [GitHub](https://github.com/QwenLM/Qwen-Image-Layered) · [Hugging Face](https://huggingface.co/Qwen/Qwen-Image-Layered) |

### Video Loops & Start → End Rail Glides
| Tool | What It Does | Link |
| :--- | :--- | :--- |
| **Google Flow** | Creative AI studio for consistent room images, looping clips, and start-frame-to-end-frame camera glides | [flow.google.com](https://flow.google.com/) |
| **Veo 3.1 (Google AI Studio)** | High-resolution video generation with native audio for rain loops, fake TV clips, and transitions | [aistudio.google.com/models/veo-3](https://aistudio.google.com/models/veo-3) |

### 3D Gaussian Splats & World Models
| Tool | What It Does | Link |
| :--- | :--- | :--- |
| **World Labs Atlas** | World model generating navigable Gaussian splat scenes *(note: Marble shuts down Jan 8, 2027—use Atlas directly)* | [worldlabs.ai/blog/atlas](https://worldlabs.ai/blog/atlas) |
| **SparkJS 2.0** | High-performance Three.js Gaussian splat renderer with `.spz` LOD support | [sparkjs.dev](https://sparkjs.dev/) · [GitHub](https://github.com/sparkjsdev/spark) |
| **PlayCanvas SuperSplat** | Free browser editor for trimming, leveling, optimizing, and publishing splats | [playcanvas.com/products/supersplat](https://playcanvas.com/products/supersplat) · [GitHub](https://github.com/playcanvas/supersplat) |
| **Apple SHARP (`ml-sharp`)** | Open-source single-image → 3D Gaussian splat (`.ply`) in under a second on GPU/Mac | [github.com/apple-aiml-research/ml-sharp](https://github.com/apple-aiml-research/ml-sharp) |
| **Jawset Postshot** | Desktop production tool turning videos into crisp 3D Gaussian splats | [jawset.com](https://www.jawset.com/) |
| **Polycam Gaussian Splatting** | Cloud video/photo capture to `.ply` splats | [poly.cam/tools/gaussian-splatting](https://poly.cam/tools/gaussian-splatting) |
| **PlayCanvas Splat Tools Guide** | Curated up-to-date list of splat trainers (Postshot, LichtFeld Studio, Brush, etc.) | [PlayCanvas Docs](https://developer.playcanvas.com/user-manual/gaussian-splatting/creating/recommended-tools/) |
| **Google DeepMind Genie 4** | *Future watch:* experimental real-time interactive neural world simulation | [deepmind.google blog](https://deepmind.google/blog/genie-4-a-new-generation-of-world-simulation/) |

### Image-to-3D `.glb` Furniture & Free Archviz Libraries
| Tool | What It Does | Link |
| :--- | :--- | :--- |
| **Microsoft TRELLIS.2** | Open-source image → textured `.glb` 3D mesh generator (great for unstacked furniture!) | [GitHub](https://github.com/microsoft/trellis.2) · [Hugging Face Space](https://huggingface.co/spaces/microsoft/TRELLIS.2) |
| **Tencent Hunyuan3D 2.0 / 2.1** | Open-source image/multi-view → high-res textured 3D mesh | [GitHub](https://github.com/Tencent-Hunyuan/Hunyuan3D-2) · [Hugging Face Space](https://huggingface.co/spaces/tencent/Hunyuan3D-2) |
| **Tripo AI** | Fast cloud image/text → `.glb` 3D object generator | [tripo3d.ai](https://www.tripo3d.ai/) |
| **Meshy AI** | Cloud image/text → `.glb`/`.fbx`/`.obj` generator + free online GLB viewer | [meshy.ai](https://www.meshy.ai/) |
| **Poly Haven** | **100% free CC0** high-craft furniture, plants, textures, and HDRIs (no login) | [polyhaven.com/models/furniture](https://polyhaven.com/models/furniture) |
| **Sketchfab** | Huge searchable catalog of free/paid furniture & home `.glb` models | [sketchfab.com/categories/furniture-home](https://sketchfab.com/categories/furniture-home) |

### 360° Panoramas (Direction 2)
| Tool | What It Does | Link |
| :--- | :--- | :--- |
| **Blockade Labs Skybox AI** | Generates 360°×180° equirectangular room environments from prompts or remixes | [blockadelabs.com](https://www.blockadelabs.com/) |

### 3D Companion Avatars, Auto-Rigging & Lip-Sync (Flow 8)
| Tool | What It Does | Link |
| :--- | :--- | :--- |
| **Adobe Mixamo** | Free automatic skeleton rigging + thousands of idle/walk/wave animations | [mixamo.com](https://www.mixamo.com/) |
| **VRoid Studio** | Free 3D character creator exporting `.vrm` avatars with facial expressions | [vroid.com/en](https://vroid.com/en) |
| **three-vrm** | Loads and animates VRM avatars (blinking, lip-sync, bones) directly inside Three.js | [github.com/pixiv/three-vrm](https://github.com/pixiv/three-vrm) |

---

## 5. What We Can Implement Next

### Ready to Build Right Now in This Repo (No Extra Accounts Needed)
1. **`04-unstacked-layer-stage/` (Flow 1 + Flow 3):** A new ultra-low-compute folder built for unstacked RGBA PNG layers + optional Flow video rail glides. Live rain/skyline plays behind the window layer while Maya, Biscuit, and the wall TV sit *between* furniture layers with crisp occlusion.
2. **Upgrade `03-archviz-cycles-mesh/` (Flow 2):** Swap scripted Python furniture for free **Poly Haven CC0** models and higher-res denoised Cycles lightmaps, ready to accept your custom TRELLIS.2 `.glb` pieces.
3. **Upgrade `01-gaussian-splat-world/` (Flow 4):** Wire in **SparkJS 2.0** so full multi-million-splat `.spz` files load cleanly at native fidelity alongside our calibrated floor.
4. **Build Flow 8 in `shared/`:** Reusable animated companions (`three-vrm` / Mixamo), live fake CH 09 TV news feed, and Floor B1 agent workstations shared by every direction.

### Instant Quality Jumps Whenever You Drop Files or Keys
- **Unstack 1 room (`rain_lounge`)** into 4–6 PNG layers in [Google AI Studio](https://aistudio.google.com/) (or connect a Gemini API key) → instant **Flow 1** test.
- **Export one 2–3s transition clip** (start frame → end frame) from [Google Flow](https://flow.google.com/) → instant **Flow 3** rail glide.
- **Drop isolated furniture PNGs** into the free [TRELLIS.2 Space](https://huggingface.co/spaces/microsoft/TRELLIS.2) → instant real `.glb` furniture for **Flow 2**.
- **Drop a World Labs Atlas `.spz`** → instant **Flow 4** full-room splat.
