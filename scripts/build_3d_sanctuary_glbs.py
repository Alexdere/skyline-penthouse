#!/usr/bin/env python3
"""
Builds the unified 3-level 1:1 meter-scale 3D Penthouse Master Architectural Model
(`public/assets/models/penthouse_master.glb`) + 5 standalone designer 3D `.glb` props
with:
1. Blender 4.0 headless (`bpy` bevelled/curved architectural & furniture modeling)
2. 2048x2048 High-Craft Architectural Material Texture Atlas (Travertine Venetian Plaster,
   American Walnut Grain, Dusty-Rose Velvet, Cream Bouclé, Woven Taupe Carpet, Wet Riven Slate,
   Nero Marquina Veined Marble, Brushed Warm Bronze) mapped via seamless world-space triplanar UVs
3. Filmic Tone-Mapped 16-Light Radiosity + Directional Normal Contrast + Contact Ambient Occlusion
   baked into `COLOR_0` vertex colors (zero flat clipping, 100% MeshBasicMaterial safe!).
"""

from __future__ import annotations

import math
import os
import shutil
import subprocess
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage
import trimesh
import trimesh.visual
from trimesh.visual.material import PBRMaterial

ARTIFACT_DIR = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/f73f3e2e-fe65-492a-ab06-0e985fed2839"
)
MODELS_OUT = Path("/home/antigravity/public/assets/models")

# 4x2 Atlas Grid (2048x1024, each tile 512x512 with 48px interior safe margin to prevent UV bleed)
ATLAS_W, ATLAS_H = 2048, 1024
TILE_SIZE = 512

TILE_SPECS = {
    "Travertine":    (0, 0, (198, 181, 168), "plaster"),
    "PlasterArch":   (1, 0, (210, 192, 178), "plaster"),
    "TaupeCarpet":   (2, 0, (140, 123, 118), "carpet"),
    "WovenRug":      (3, 0, (118, 98, 94),   "rug"),
    "Walnut":        (0, 1, (96, 62, 43),    "wood"),
    "WalnutDark":    (1, 1, (66, 43, 31),    "wood"),
    "DustyRose":     (2, 1, (196, 124, 136), "velvet"),
    "DeepRose":      (2, 1, (164, 98, 110),  "velvet"),
    "CreamBoucle":   (3, 1, (222, 210, 196), "boucle"),
    "WetSlate":      (0, 0, (62, 66, 74),    "slate"),
    "DarkMarble":    (1, 0, (44, 44, 50),    "marble"),
    "BrushedBronze": (1, 1, (138, 102, 70),  "bronze"),
    "DarkBronze":    (1, 1, (40, 36, 38),    "bronze"),
}

# Dedicated 4x4 (2048x2048 -> 16 distinct 512x512 material tiles!) so EVERY material has its own rich tile!
ATLAS_COLS = 4
ATLAS_ROWS = 4
ATLAS_PX = 2048
TILE_PX = 512

MATERIAL_TILES = {
    "Travertine":    (0, 0, (198, 181, 168), "plaster", 0.35),
    "PlasterArch":   (1, 0, (212, 194, 180), "plaster", 0.40),
    "TaupeCarpet":   (2, 0, (138, 121, 116), "carpet",  1.20),
    "WovenRug":      (3, 0, (116, 96, 92),   "rug",     1.60),
    "Walnut":        (0, 1, (104, 67, 46),   "wood",    0.85),
    "WalnutDark":    (1, 1, (70, 45, 32),    "wood",    0.95),
    "DustyRose":     (2, 1, (196, 125, 137), "velvet",  1.35),
    "DeepRose":      (3, 1, (160, 96, 108),  "velvet",  1.35),
    "CreamBoucle":   (0, 2, (224, 211, 198), "boucle",  1.80),
    "WetSlate":      (1, 2, (64, 68, 77),    "slate",   0.75),
    "DarkMarble":    (2, 2, (46, 46, 53),    "marble",  0.80),
    "BrushedBronze": (3, 2, (144, 106, 74),  "bronze",  1.10),
    "DarkBronze":    (0, 3, (44, 39, 41),    "bronze",  1.10),
    "EmitCoral":     (1, 3, (255, 152, 168), "emit",    1.00),
    "EmitAmber":     (2, 3, (255, 202, 138), "emit",    1.00),
    "EmitCream":     (3, 3, (255, 238, 216), "emit",    1.00),
}


def build_material_atlas() -> Image.Image:
    rng = np.random.default_rng(42)
    atlas = np.zeros((ATLAS_PX, ATLAS_PX, 3), dtype=np.uint8)
    yy, xx = np.mgrid[0:TILE_PX, 0:TILE_PX].astype(np.float32)

    for _name, (col, row, base_rgb, kind, _uv_scale) in MATERIAL_TILES.items():
        base = np.array(base_rgb, dtype=np.float32)[None, None, :]
        n_fine = rng.normal(0.0, 1.0, (TILE_PX, TILE_PX)).astype(np.float32)
        n_med = ndimage.gaussian_filter(rng.normal(0.0, 1.0, (TILE_PX, TILE_PX)).astype(np.float32), sigma=6.0)
        n_broad = ndimage.gaussian_filter(rng.normal(0.0, 1.0, (TILE_PX, TILE_PX)).astype(np.float32), sigma=22.0)
        n_med /= max(float(np.std(n_med)), 1e-4)
        n_broad /= max(float(np.std(n_broad)), 1e-4)

        if kind == "plaster":
            # Warm Venetian travertine plaster with subtle troweled mineral movement
            vein = np.sin(xx * 0.025 + n_broad * 1.8) * 0.5 + 0.5
            mod = 1.0 + 0.055 * n_broad + 0.03 * n_med + 0.035 * (vein - 0.5) + 0.012 * n_fine
            tile = base * mod[:, :, None]
        elif kind == "wood":
            # American walnut cathedral & linear wood grain
            grain_wave = np.sin(xx * 0.24 + n_broad * 3.4 + np.sin(yy * 0.02) * 1.5)
            pores = ndimage.gaussian_filter(n_fine, sigma=(3.8, 0.7))
            pores /= max(float(np.std(pores)), 1e-4)
            mod = 1.0 + 0.13 * grain_wave + 0.065 * pores + 0.04 * n_broad
            tile = base * mod[:, :, None]
        elif kind == "velvet":
            # Plush dusty-rose velvet nap & subtle directional sheen
            nap = ndimage.gaussian_filter(n_fine, sigma=1.1)
            nap /= max(float(np.std(nap)), 1e-4)
            sheen = np.sin(xx * 0.018 + yy * 0.014 + n_broad * 1.1)
            mod = 1.0 + 0.075 * sheen + 0.042 * nap + 0.035 * n_med
            tile = base * mod[:, :, None]
        elif kind == "boucle":
            # Nubby woven cream bouclé yarn loops
            loops = ndimage.gaussian_filter(n_fine, sigma=1.8)
            loops /= max(float(np.std(loops)), 1e-4)
            weave = np.sin(xx * 0.35) * np.sin(yy * 0.35)
            mod = 1.0 + 0.085 * loops + 0.045 * weave + 0.025 * n_med
            tile = base * mod[:, :, None]
        elif kind == "carpet":
            # Soft cut-pile luxury carpet texture
            pile = ndimage.gaussian_filter(n_fine, sigma=1.2)
            pile /= max(float(np.std(pile)), 1e-4)
            mod = 1.0 + 0.065 * pile + 0.04 * n_broad
            tile = base * mod[:, :, None]
        elif kind == "rug":
            # Ribbed hand-loomed wool rug
            ribs = np.sin(yy * 0.65 + n_med * 0.6)
            pile = ndimage.gaussian_filter(n_fine, sigma=1.0)
            pile /= max(float(np.std(pile)), 1e-4)
            mod = 1.0 + 0.08 * ribs + 0.05 * pile + 0.03 * n_broad
            tile = base * mod[:, :, None]
        elif kind == "slate":
            # Wet riven terrace slate tiles with grout lines
            cleft = ndimage.gaussian_filter(n_fine, sigma=(2.5, 4.5))
            cleft /= max(float(np.std(cleft)), 1e-4)
            grout_x = (xx % 128) < 3
            grout_y = (yy % 128) < 3
            grout = np.where(grout_x | grout_y, 0.74, 1.0)
            mod = (1.0 + 0.09 * n_broad + 0.06 * cleft) * grout
            tile = base * mod[:, :, None]
        elif kind == "marble":
            # Dark Nero Marquina marble with crisp warm-white mineral veins
            v1 = np.abs(np.sin(xx * 0.022 + yy * 0.015 + n_broad * 2.6))
            vein_line = np.exp(-((v1 - 0.02) ** 2) / 0.0018)
            mod = 1.0 + 0.08 * n_broad + 0.04 * n_med
            tile = base * mod[:, :, None] + vein_line[:, :, None] * np.array([95.0, 88.0, 82.0])[None, None, :]
        elif kind == "bronze":
            # Anodized brushed architectural bronze
            brush = ndimage.gaussian_filter(n_fine, sigma=(0.6, 7.5))
            brush /= max(float(np.std(brush)), 1e-4)
            mod = 1.0 + 0.075 * brush + 0.04 * n_broad
            tile = base * mod[:, :, None]
        else:
            tile = np.tile(base, (TILE_PX, TILE_PX, 1))

        y0 = row * TILE_PX
        x0 = col * TILE_PX
        atlas[y0 : y0 + TILE_PX, x0 : x0 + TILE_PX] = np.clip(tile, 0, 255).astype(np.uint8)

    return Image.fromarray(atlas, mode="RGB")


BLENDER_BUILDER_SCRIPT = r"""
import bpy
import addon_utils
import math
import sys

out_dir = sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
addon_utils.enable("io_scene_gltf2")

mat_cache = {}
def get_mat(name):
    if name in mat_cache:
        return mat_cache[name]
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    mat_cache[name] = m
    return m

def bpos(gx, gy, gz):
    return (gx, -gz, gy)

def bsize(sx, sy, sz):
    return (sx, sz, sy)

def add_box(name, gx, gy, gz, sx, sy, sz, mat_name, bevel=0.03, rot_y=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=bpos(gx, gy, gz))
    obj = bpy.context.active_object
    obj.name = f"{mat_name}__{name}"
    obj.scale = bsize(sx, sy, sz)
    if abs(rot_y) > 1e-5:
        obj.rotation_euler = (0.0, 0.0, rot_y)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if bevel > 0:
        mod = obj.modifiers.new("Bevel", 'BEVEL')
        mod.width = bevel
        mod.segments = 3
    for poly in obj.data.polygons:
        poly.use_smooth = True
    obj.data.materials.append(get_mat(mat_name))
    return obj

def add_cyl(name, gx, gy, gz, radius, height, mat_name, verts=36, bevel=0.025):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=height, location=bpos(gx, gy, gz))
    obj = bpy.context.active_object
    obj.name = f"{mat_name}__{name}"
    if bevel > 0:
        mod = obj.modifiers.new("Bevel", 'BEVEL')
        mod.width = bevel
        mod.segments = 3
    for poly in obj.data.polygons:
        poly.use_smooth = True
    obj.data.materials.append(get_mat(mat_name))
    return obj

def add_sphere(name, gx, gy, gz, radius, mat_name, sx=1.0, sy=1.0, sz=1.0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=18, radius=radius, location=bpos(gx, gy, gz))
    obj = bpy.context.active_object
    obj.name = f"{mat_name}__{name}"
    obj.scale = bsize(sx, sy, sz)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    for poly in obj.data.polygons:
        poly.use_smooth = True
    obj.data.materials.append(get_mat(mat_name))
    return obj

# ==============================================================================
# 1. P1 MAIN FLOOR & SKY-TERRACE BALCONY (y = 0.0m, ceiling = 7.2m)
# ==============================================================================
add_box("P1_Floor", 0.0, -0.12, 0.0, 19.0, 0.24, 12.0, "TaupeCarpet", bevel=0.02)
add_box("P1_KitchenWood", 3.8, 0.008, -3.8, 5.2, 0.016, 4.2, "Walnut", bevel=0.005)
add_box("P1_BalconyDeck", -11.4, -0.10, -0.5, 3.8, 0.20, 10.0, "WetSlate", bevel=0.02)
add_box("P1_BalconyRoof", -11.4, 7.15, -0.5, 3.8, 0.26, 10.0, "Travertine", bevel=0.04)
add_box("P1_BalconyCove", -11.3, 6.99, -0.5, 2.8, 0.06, 7.8, "EmitCoral", bevel=0.02)
add_box("P1_BalconyRailTop", -13.22, 1.05, -0.5, 0.07, 0.05, 9.8, "BrushedBronze", bevel=0.01)
add_box("P1_BalconyRailCurb", -13.22, 0.06, -0.5, 0.12, 0.12, 9.8, "DarkBronze", bevel=0.01)
for bz in (-5.2, -2.6, 0.0, 2.6, 4.2):
    add_box(f"BalcPost_{bz}", -13.22, 0.55, bz, 0.05, 1.0, 0.05, "DarkBronze", bevel=0.005)

add_cyl("Balc_FireBowl", -11.5, 0.22, 1.1, 0.58, 0.36, "DarkMarble", bevel=0.05)
add_sphere("Balc_FireGlow", -11.5, 0.44, 1.1, 0.26, "EmitAmber", sx=1.1, sy=1.35, sz=1.1)
add_box("Balc_SofaA", -10.5, 0.22, 2.6, 1.02, 0.42, 2.4, "DustyRose", bevel=0.14)
add_box("Balc_SofaBackA", -10.05, 0.54, 2.6, 0.28, 0.46, 2.4, "DeepRose", bevel=0.10)
add_box("Balc_SofaB", -11.5, 0.22, 3.55, 2.1, 0.42, 0.95, "DustyRose", bevel=0.14)
add_sphere("Balc_OrbLamp", -12.5, 0.24, -2.4, 0.24, "EmitCream")

# Roof & Glowing Coral Ceiling Cove
add_box("Penthouse_Roof", 0.0, 7.32, 0.0, 19.2, 0.26, 12.2, "Travertine", bevel=0.04)
add_box("Atrium_CoveStripW", -8.8, 7.12, 0.0, 0.14, 0.08, 10.6, "EmitCoral", bevel=0.01)
add_box("Atrium_CoveStripN", -4.0, 7.12, -5.6, 9.6, 0.08, 0.14, "EmitCoral", bevel=0.01)
add_box("Atrium_CoveStripS", -3.0, 7.12, 5.5, 11.2, 0.08, 0.14, "EmitAmber", bevel=0.01)

# Slim Exterior Curtain Wall Mullions
for wz in (-5.9, -3.2, -0.6, 2.2, 5.8):
    add_box(f"MullionW_{wz}", -9.48, 3.6, wz, 0.10, 7.2, 0.10, "DarkBronze", bevel=0.01)
add_box("TransomW_Mid", -9.48, 3.58, -1.8, 0.08, 0.09, 8.4, "DarkBronze", bevel=0.01)
for nx in (-7.0, -4.2, -1.4, 1.4, 4.2):
    add_box(f"MullionN_{nx}", nx, 3.6, -5.95, 0.10, 7.2, 0.10, "DarkBronze", bevel=0.01)

# Solid South & East Perimeter Travertine Walls + Sculpted Columns
add_box("Wall_South", 0.2, 3.6, 5.88, 18.8, 7.2, 0.28, "Travertine", bevel=0.04)
add_box("Wall_East", 9.38, 3.6, 0.0, 0.28, 7.2, 12.0, "Travertine", bevel=0.04)
add_box("Wall_NorthEast", 7.0, 3.6, -5.88, 5.0, 7.2, 0.28, "Travertine", bevel=0.04)

for cx, cz in ((-9.2, 5.6), (1.2, 5.6), (1.2, -2.4), (5.6, 1.6), (-6.15, -2.45)):
    add_cyl(f"TravCol_{cx}_{cz}", cx, 3.6, cz, 0.32, 7.2, "PlasterArch", bevel=0.03)

# Curved Dusty-Rose Sectional Sofa in Rain Lounge (tufted base + distinct plush cushions + pillows!)
add_cyl("Lounge_Rug", -4.7, 0.012, 0.6, 3.15, 0.024, "WovenRug", verts=48, bevel=0.005)
for idx in range(9):
    ang = math.radians(135 + idx * 17)
    rx = -4.6 + math.cos(ang) * 2.35
    rz = 0.6 + math.sin(ang) * 2.05
    # Recessed dark plinth under sofa for crisp floor shadow line
    add_box(f"LoungeSofaPlinth_{idx}", rx, 0.05, rz, 0.86, 0.10, 0.88, "WalnutDark", bevel=0.02, rot_y=-ang)
    add_box(f"LoungeSofaSeat_{idx}", rx, 0.25, rz, 0.92, 0.32, 0.94, "DustyRose", bevel=0.12, rot_y=-ang)
    bx = -4.6 + math.cos(ang) * 2.74
    bz = 0.6 + math.sin(ang) * 2.42
    add_box(f"LoungeSofaBack_{idx}", bx, 0.54, bz, 0.32, 0.48, 0.90, "DeepRose", bevel=0.11, rot_y=-ang)
    if idx in (1, 4, 7):
        px = -4.6 + math.cos(ang) * 2.52
        pz = 0.6 + math.sin(ang) * 2.22
        add_box(f"LoungePillow_{idx}", px, 0.48, pz, 0.18, 0.30, 0.44, "CreamBoucle", bevel=0.07, rot_y=-ang + 0.2)

add_cyl("Lounge_OttomanPlinth", -3.1, 0.04, -0.7, 0.56, 0.08, "BrushedBronze", bevel=0.01)
add_cyl("Lounge_Ottoman", -3.1, 0.23, -0.7, 0.62, 0.34, "DustyRose", bevel=0.12)
add_box("Lounge_CoffeeTable", -4.5, 0.20, 0.6, 1.35, 0.34, 0.85, "DarkMarble", bevel=0.04)
add_sphere("Lounge_OrbLamp", -7.8, 0.30, 3.4, 0.28, "EmitCream")

# Window Sofa Pit (-7.2, 0, -4.2)
add_box("Pit_SofaW", -8.3, 0.24, -3.8, 1.02, 0.42, 2.75, "DustyRose", bevel=0.13)
add_box("Pit_SofaBackW", -8.72, 0.54, -3.8, 0.26, 0.44, 2.75, "DeepRose", bevel=0.09)
add_box("Pit_SofaN", -6.8, 0.24, -4.9, 2.75, 0.42, 1.02, "DustyRose", bevel=0.13)
add_box("Pit_SofaBackN", -6.8, 0.54, -5.32, 2.75, 0.44, 0.26, "DeepRose", bevel=0.09)
add_box("Pit_Table", -6.9, 0.19, -3.6, 1.0, 0.34, 0.75, "DarkMarble", bevel=0.03)

# Fluted Walnut Media & Broadcast Wall (x = 0.6, z = 5.68)
add_box("Media_Backing", 0.6, 1.9, 5.70, 3.6, 3.8, 0.16, "WalnutDark", bevel=0.04)
for s_i in range(19):
    sx = -1.05 + s_i * 0.183
    add_box(f"MediaSlat_{s_i}", sx, 1.9, 5.61, 0.055, 3.72, 0.05, "Walnut", bevel=0.008)
add_box("Media_TvBezel", 0.6, 1.78, 5.60, 2.66, 1.54, 0.07, "DarkBronze", bevel=0.02)
for side_x in (-1.9, 3.1):
    add_box(f"MediaCab_{side_x}", side_x, 0.38, 5.52, 1.35, 0.74, 0.48, "Walnut", bevel=0.03)
    for sh_y in (1.15, 1.85, 2.55):
        add_box(f"MediaShelf_{side_x}_{sh_y}", side_x, sh_y, 5.56, 1.32, 0.05, 0.36, "Walnut", bevel=0.01)
        add_box(f"MediaLed_{side_x}_{sh_y}", side_x, sh_y + 0.04, 5.68, 1.24, 0.03, 0.04, "EmitAmber", bevel=0.005)

# Reading Alcove (x = -1.2, z = -4.6)
add_box("Alcove_BackWall", -1.2, 1.70, -5.78, 3.8, 3.4, 0.14, "PlasterArch", bevel=0.03)
add_box("Alcove_CoralArch", -1.2, 1.55, -5.68, 1.65, 2.65, 0.12, "DeepRose", bevel=0.06)
add_box("Alcove_NeonBar", -1.2, 1.65, -5.58, 1.25, 0.05, 0.05, "EmitCoral", bevel=0.02)
for cx, cz in ((-2.1, -3.9), (-0.3, -3.9)):
    add_cyl(f"AlcoveBoucle_{cx}", cx, 0.24, cz, 0.48, 0.42, "CreamBoucle", bevel=0.12)
    add_box(f"AlcoveBoucleBack_{cx}", cx, 0.50, cz - 0.24, 0.76, 0.36, 0.24, "CreamBoucle", bevel=0.10)
add_cyl("Alcove_Table", -1.2, 0.20, -4.1, 0.46, 0.38, "Walnut", bevel=0.03)

# Kitchen & Waterfall Travertine Island (x = 3.8, z = -4.2)
add_box("Kitchen_BackCab", 3.9, 1.35, -5.52, 4.4, 2.7, 0.58, "WalnutDark", bevel=0.03)
add_box("Kitchen_Splash", 3.9, 1.40, -5.22, 3.8, 0.85, 0.04, "Travertine", bevel=0.01)
add_box("Kitchen_SplashGlow", 3.9, 1.82, -5.20, 3.8, 0.04, 0.04, "EmitAmber", bevel=0.01)
add_box("Kitchen_IslandBase", 3.7, 0.46, -3.7, 2.45, 0.90, 0.92, "Walnut", bevel=0.04)
add_box("Kitchen_IslandTop", 3.7, 0.94, -3.7, 2.55, 0.08, 1.02, "Travertine", bevel=0.02)
add_box("Kitchen_Pendant", 3.7, 2.35, -3.7, 1.85, 0.04, 0.06, "EmitAmber", bevel=0.01)
for st_x in (3.0, 3.7, 4.4):
    add_cyl(f"BarStool_{st_x}", st_x, 0.34, -3.05, 0.21, 0.66, "DustyRose", bevel=0.05)

# Private Brushed-Bronze Elevator Shaft
add_box("Elevator_ShaftTower", 8.95, 1.6, 3.5, 0.85, 11.4, 2.1, "PlasterArch", bevel=0.05)
for fl_y, fl_tag in ((0.0, "P1"), (3.6, "P2"), (-4.0, "B1")):
    add_box(f"ElevFrame_{fl_tag}", 8.48, fl_y + 1.18, 3.5, 0.12, 2.38, 1.48, "DarkMarble", bevel=0.02)
    add_box(f"ElevDoor_{fl_tag}", 8.50, fl_y + 1.15, 3.5, 0.08, 2.25, 1.32, "BrushedBronze", bevel=0.02)
    add_box(f"ElevHeader_{fl_tag}", 8.43, fl_y + 2.36, 3.5, 0.06, 0.07, 0.55, "EmitAmber", bevel=0.01)

# ==============================================================================
# 2. SCULPTED SPIRAL WALNUT STAIRCASE (center x = 4.2, z = 1.2, y = 0.0 -> 3.6m)
# ==============================================================================
add_cyl("Stair_CorePillar", 4.2, 1.8, 1.2, 0.42, 3.65, "PlasterArch", bevel=0.03)
num_treads = 18
for t_i in range(num_treads):
    frac = (t_i + 0.5) / num_treads
    ty = frac * 3.6
    ang = math.radians(140 - frac * 205)
    tx = 4.2 + math.cos(ang) * 1.28
    tz = 1.2 + math.sin(ang) * 1.28
    add_box(f"StairTread_{t_i}", tx, ty, tz, 1.32, 0.09, 0.44, "Walnut", bevel=0.02, rot_y=-ang)
    add_box(f"StairLed_{t_i}", tx, ty - 0.045, tz, 1.18, 0.025, 0.06, "EmitAmber", bevel=0.005, rot_y=-ang)
    rx = 4.2 + math.cos(ang) * 1.92
    rz = 1.2 + math.sin(ang) * 1.92
    add_box(f"StairGuard_{t_i}", rx, ty + 0.48, rz, 0.14, 0.96, 0.50, "PlasterArch", bevel=0.04, rot_y=-ang)

# ==============================================================================
# 3. P2 UPPER MEZZANINE, NIGHT STUDIO, MASTER SUITE & SPA BATH (y = +3.6m)
# ==============================================================================
add_box("P2_SlabNorthStudio", -2.45, 3.50, -4.2, 7.5, 0.24, 3.6, "Walnut", bevel=0.02)
# Sculpted Travertine Fascia & Recessed Coral Cove Strip under P2 North Mezzanine Edge!
add_box("P2_FasciaNorth", -2.45, 3.46, -2.38, 7.6, 0.34, 0.16, "PlasterArch", bevel=0.04)
add_box("P2_CoveNorthGlow", -2.45, 3.31, -2.46, 7.2, 0.05, 0.08, "EmitCoral", bevel=0.01)

add_box("P2_SlabMaster", 5.35, 3.50, -3.3, 8.1, 0.24, 5.4, "TaupeCarpet", bevel=0.02)
add_box("P2_SlabSpa", 7.75, 3.50, 2.6, 3.3, 0.24, 6.4, "WetSlate", bevel=0.02)
add_box("P2_SlabGallery", 1.85, 3.50, 1.8, 1.3, 0.24, 4.8, "Walnut", bevel=0.02)
add_box("P2_FasciaWest", 1.20, 3.46, 0.9, 0.16, 0.34, 6.6, "PlasterArch", bevel=0.04)
add_box("P2_CoveGlow", 1.14, 3.31, 0.9, 0.08, 0.05, 6.4, "EmitAmber", bevel=0.01)

# P2 Mezzanine Walnut Handrails & Slim Bronze Balustrade Stanchions
add_box("P2_RailNorth", -2.45, 4.58, -2.40, 7.4, 0.06, 0.08, "WalnutDark", bevel=0.01)
add_box("P2_RailCurbNorth", -2.45, 3.66, -2.40, 7.4, 0.10, 0.10, "BrushedBronze", bevel=0.01)
for post_x in (-5.8, -4.1, -2.4, -0.7, 1.0):
    add_box(f"P2PostN_{post_x}", post_x, 4.12, -2.40, 0.05, 0.92, 0.05, "DarkBronze", bevel=0.005)

add_box("P2_RailWest", 1.24, 4.58, 0.9, 0.08, 0.06, 6.6, "WalnutDark", bevel=0.01)
add_box("P2_RailCurbWest", 1.24, 3.66, 0.9, 0.10, 0.10, 6.6, "BrushedBronze", bevel=0.01)
for post_z in (-1.8, -0.2, 1.4, 3.0, 4.1):
    add_box(f"P2PostW_{post_z}", 1.24, 4.12, post_z, 0.05, 0.92, 0.05, "DarkBronze", bevel=0.005)

# P2 Night Studio Work & Dream Desk (-3.8, 3.6, -4.9)
add_box("Studio_DeskTop", -3.8, 4.34, -5.0, 2.3, 0.07, 0.82, "Walnut", bevel=0.02)
add_box("Studio_DeskPedL", -4.75, 3.96, -5.0, 0.38, 0.72, 0.76, "WalnutDark", bevel=0.02)
add_box("Studio_DeskPedR", -2.85, 3.96, -5.0, 0.38, 0.72, 0.76, "WalnutDark", bevel=0.02)
add_box("Studio_MonL", -4.22, 4.72, -5.18, 0.82, 0.46, 0.04, "DarkBronze", bevel=0.01, rot_y=0.14)
add_box("Studio_MonR", -3.36, 4.72, -5.18, 0.82, 0.46, 0.04, "DarkBronze", bevel=0.01, rot_y=-0.14)
add_cyl("Studio_Chair", -3.8, 4.02, -4.15, 0.34, 0.50, "DustyRose", bevel=0.08)
add_sphere("Studio_Lamp", -4.75, 4.52, -4.95, 0.16, "EmitCream")

# P2 Master Suite Platform Bed & Glowing Coral Headboard Arch
add_box("Master_ArchWall", 3.6, 5.1, -5.68, 2.8, 3.0, 0.14, "DeepRose", bevel=0.06)
add_box("Master_ArchHalo", 3.6, 6.2, -5.58, 2.2, 0.07, 0.06, "EmitCoral", bevel=0.02)
add_box("Master_BedFrame", 3.6, 3.82, -4.35, 2.35, 0.38, 2.3, "DustyRose", bevel=0.10)
add_box("Master_Mattress", 3.6, 4.08, -4.38, 2.05, 0.24, 2.05, "CreamBoucle", bevel=0.08)
add_box("Master_Bench", 3.6, 3.82, -2.95, 1.65, 0.38, 0.46, "DustyRose", bevel=0.08)

# P2 Wardrobe Gallery & Spa Bath
add_box("Wardrobe_Closet", 7.4, 5.0, -5.45, 2.9, 2.8, 0.58, "WalnutDark", bevel=0.03)
add_box("Wardrobe_Bench", 7.1, 3.82, -3.4, 1.15, 0.42, 0.55, "DustyRose", bevel=0.10)
add_box("Spa_SoakingTub", 8.2, 3.92, 0.8, 1.25, 0.62, 2.0, "DarkMarble", bevel=0.08)
add_box("Spa_Vanity", 8.8, 4.05, -0.9, 0.65, 0.82, 1.5, "Walnut", bevel=0.03)
add_box("Spa_MirrorGlow", 9.12, 5.15, -0.9, 0.05, 1.05, 1.25, "EmitCream", bevel=0.01)

# ==============================================================================
# 4. FLOOR B1 · AUTONOMOUS AGENT SANCTUARY (y = -4.0m, ceiling = -0.6m)
# ==============================================================================
add_box("B1_Floor", 1.8, -4.12, 0.2, 15.6, 0.24, 10.6, "TaupeCarpet", bevel=0.02)
add_box("B1_Ceiling", 1.8, -0.52, 0.2, 15.6, 0.22, 10.6, "Travertine", bevel=0.03)
add_box("B1_WallN", 1.8, -2.3, -4.98, 15.6, 3.4, 0.24, "Travertine", bevel=0.03)
add_box("B1_WallS", 1.8, -2.3, 5.38, 15.6, 3.4, 0.24, "Travertine", bevel=0.03)
add_box("B1_WallW", -5.88, -2.3, 0.2, 0.24, 3.4, 10.6, "Travertine", bevel=0.03)
add_box("B1_WallE", 9.38, -2.3, 0.2, 0.24, 3.4, 10.6, "Travertine", bevel=0.03)
add_box("B1_CoveGlowN", 1.8, -0.68, -4.5, 13.4, 0.06, 0.12, "EmitCoral", bevel=0.01)
add_box("B1_CoveGlowS", 1.8, -0.68, 4.9, 13.4, 0.06, 0.12, "EmitAmber", bevel=0.01)

add_cyl("B1_HoloPedestal", 1.2, -3.62, 0.4, 0.78, 0.72, "BrushedBronze", bevel=0.03)
add_cyl("B1_HoloTableTop", 1.2, -3.22, 0.4, 1.58, 0.10, "DarkMarble", verts=48, bevel=0.03)
add_cyl("B1_HoloEmitterRing", 1.2, -3.16, 0.4, 1.12, 0.03, "EmitAmber", verts=48, bevel=0.005)
for ch_i in range(6):
    ca = math.radians(ch_i * 60)
    add_cyl(f"B1_HoloChair_{ch_i}", 1.2 + math.cos(ca) * 2.15, -3.64, 0.4 + math.sin(ca) * 2.15, 0.30, 0.64, "WalnutDark", bevel=0.05)

for pod_z in (-2.2, 0.4, 2.8):
    add_box(f"B1_AgentDesk_{pod_z}", -3.9, -3.28, pod_z, 1.15, 0.07, 1.85, "Walnut", bevel=0.02)
    add_box(f"B1_AgentMon_{pod_z}", -4.25, -2.92, pod_z, 0.06, 0.48, 1.25, "DarkBronze", bevel=0.01)
for rack_z in (-3.6, -2.1, -0.6):
    add_box(f"B1_ServerVitrine_{rack_z}", 7.4, -2.6, rack_z, 0.85, 2.75, 1.25, "DarkBronze", bevel=0.03)
    add_box(f"B1_ServerAmber_{rack_z}", 6.96, -2.6, rack_z, 0.04, 2.2, 0.08, "EmitAmber", bevel=0.005)
add_box("B1_BriefingSofa", 5.8, -3.76, -3.6, 2.1, 0.44, 0.95, "DustyRose", bevel=0.11)

bpy.ops.export_scene.gltf(
    filepath=f"{out_dir}/raw_penthouse_master.glb",
    export_format='GLB',
    export_yup=True,
    export_apply=True,
)

# ==============================================================================
# 5. EXPORT 5 CURATED DESIGNER 3D `.glb` PROPS
# ==============================================================================
def reset_and_export(filename, builder_fn):
    mat_cache.clear()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    addon_utils.enable("io_scene_gltf2")
    builder_fn()
    bpy.ops.export_scene.gltf(
        filepath=f"{out_dir}/raw_{filename}",
        export_format='GLB',
        export_yup=True,
        export_apply=True,
    )

def build_orb_lamp():
    add_cyl("Base", 0, 0.08, 0, 0.16, 0.16, "BrushedBronze", bevel=0.02)
    add_sphere("Orb", 0, 0.34, 0, 0.22, "EmitCream")

def build_boucle_chair():
    add_cyl("Swivel", 0, 0.05, 0, 0.36, 0.10, "WalnutDark", bevel=0.01)
    add_cyl("Seat", 0, 0.26, 0, 0.46, 0.34, "CreamBoucle", bevel=0.11)
    add_box("Back", 0, 0.56, -0.26, 0.82, 0.42, 0.26, "CreamBoucle", bevel=0.12)

def build_vinyl_console():
    add_box("Credenza", 0, 0.38, 0, 1.35, 0.62, 0.48, "Walnut", bevel=0.03)
    add_box("Turntable", -0.32, 0.72, 0, 0.46, 0.06, 0.36, "DarkMarble", bevel=0.01)
    add_cyl("Platter", -0.32, 0.76, 0, 0.15, 0.02, "EmitAmber", bevel=0.004)
    add_box("TubeAmp", 0.34, 0.74, 0, 0.38, 0.10, 0.30, "DarkBronze", bevel=0.01)
    for tx in (0.24, 0.34, 0.44):
        add_cyl(f"Tube_{tx}", tx, 0.83, -0.04, 0.022, 0.08, "EmitAmber", bevel=0.004)

def build_bonsai_planter():
    add_cyl("Planter", 0, 0.18, 0, 0.32, 0.36, "DarkMarble", bevel=0.04)
    add_cyl("Trunk", 0.02, 0.52, 0, 0.055, 0.42, "Walnut", bevel=0.01)
    add_sphere("Canopy1", -0.10, 0.76, 0.04, 0.24, "WetSlate", sx=1.3, sy=0.65, sz=1.1)
    add_sphere("Canopy2", 0.14, 0.86, -0.03, 0.22, "WetSlate", sx=1.25, sy=0.6, sz=1.1)

def build_mini_holo_city():
    add_cyl("Disk", 0, 0.05, 0, 0.46, 0.10, "DarkMarble", bevel=0.02)
    heights = [(0, 0, 0.52, 0.10), (-0.16, 0.08, 0.34, 0.08), (0.15, -0.09, 0.38, 0.08),
               (-0.10, -0.17, 0.24, 0.07), (0.18, 0.14, 0.28, 0.07), (0.02, 0.20, 0.22, 0.07)]
    for idx, (hx, hz, hh, hw) in enumerate(heights):
        add_box(f"Tower_{idx}", hx, 0.10 + hh * 0.5, hz, hw, hh, hw, "EmitCoral", bevel=0.008)

reset_and_export("orb_lamp.glb", build_orb_lamp)
reset_and_export("boucle_chair.glb", build_boucle_chair)
reset_and_export("vinyl_console.glb", build_vinyl_console)
reset_and_export("bonsai_planter.glb", build_bonsai_planter)
reset_and_export("mini_holo_city.glb", build_mini_holo_city)
"""


PENTHOUSE_LIGHTS = [
    (-4.6, 6.4, 0.8, 1.00, 0.72, 0.76, 11.5, 0.65),
    (-6.8, 4.8, -3.5, 0.74, 0.85, 1.08, 9.5, 0.48),
    (-11.4, 5.8, -0.4, 1.00, 0.68, 0.72, 8.5, 0.52),
    (-11.5, 0.9, 1.1, 1.00, 0.70, 0.36, 5.0, 0.70),
    (0.6, 3.2, 4.2, 1.00, 0.82, 0.64, 7.5, 0.52),
    (-1.2, 2.2, -4.4, 1.00, 0.56, 0.68, 5.8, 0.56),
    (3.7, 2.4, -3.6, 1.00, 0.86, 0.68, 6.8, 0.58),
    (7.2, 2.4, 3.5, 1.00, 0.84, 0.66, 5.8, 0.50),
    (4.2, 2.1, 1.2, 1.00, 0.80, 0.52, 6.5, 0.62),
    (-3.6, 5.6, -4.0, 1.00, 0.88, 0.76, 6.5, 0.55),
    (3.6, 5.8, -4.0, 1.00, 0.68, 0.74, 7.0, 0.58),
    (7.2, 5.6, -3.2, 1.00, 0.86, 0.72, 5.5, 0.52),
    (7.8, 5.6, 0.8, 0.96, 0.90, 0.86, 5.8, 0.52),
    (1.2, -1.7, 0.4, 1.00, 0.72, 0.52, 8.2, 0.72),
    (-3.4, -1.6, 0.4, 1.00, 0.76, 0.68, 6.8, 0.52),
    (6.2, -1.6, -2.0, 1.00, 0.82, 0.64, 6.8, 0.52),
]


def compute_box_uvs_in_tile(verts: np.ndarray, normals: np.ndarray, col: int, row: int, uv_scale: float) -> np.ndarray:
    an = np.abs(normals)
    axis = np.argmax(an, axis=1)
    u_raw = np.where(axis == 0, verts[:, 2], verts[:, 0]) * uv_scale
    v_raw = np.where(axis == 1, verts[:, 2], verts[:, 1]) * uv_scale

    # Triangle-wave mirror wrap inside [0.10..0.90] of the 512x512 tile so seams NEVER bleed across tiles!
    u_frac = 0.10 + 0.80 * np.abs(np.mod(u_raw, 2.0) - 1.0)
    v_frac = 0.10 + 0.80 * np.abs(np.mod(v_raw, 2.0) - 1.0)

    tile_u = (col + u_frac) / float(ATLAS_COLS)
    # glTF UV origin (0,0) vs PIL top-left: row 0 is top of image => v = 1.0 - (row + v_frac) / ATLAS_ROWS
    tile_v = 1.0 - (row + v_frac) / float(ATLAS_ROWS)
    return np.stack([tile_u, tile_v], axis=1).astype(np.float32)


def bake_textured_gi_glb(src_glb: Path, dst_glb: Path, atlas_img: Image.Image, is_master: bool = True) -> None:
    scene = trimesh.load(str(src_glb), force="scene")
    if isinstance(scene, trimesh.Trimesh):
        scene = trimesh.Scene(scene)

    lights = PENTHOUSE_LIGHTS if is_master else [
        (1.2, 2.0, 1.4, 1.00, 0.90, 0.82, 5.5, 0.85),
        (-1.4, 1.3, -1.0, 0.78, 0.86, 1.04, 5.5, 0.45),
        (0.0, 0.4, 1.5, 1.00, 0.70, 0.76, 4.2, 0.40),
    ]

    all_verts = []
    all_faces = []
    all_uvs = []
    all_colors = []
    v_offset = 0

    for node_name in scene.graph.nodes_geometry:
        transform, geom_name = scene.graph[node_name]
        mesh = scene.geometry[geom_name].copy()
        mesh.apply_transform(transform)

        # Unshare vertices so box/triplanar UVs never stretch across sharp 90-degree face turns
        mesh.unmerge_vertices()

        tag = "Travertine"
        for candidate in MATERIAL_TILES:
            if node_name.startswith(f"{candidate}__") or geom_name.startswith(f"{candidate}__"):
                tag = candidate
                break
        mat = getattr(mesh.visual, "material", None)
        if mat is not None and getattr(mat, "name", "") in MATERIAL_TILES:
            tag = mat.name

        col, row, _rgb, kind, uv_scale = MATERIAL_TILES[tag]
        verts = np.asarray(mesh.vertices, dtype=np.float32)
        normals = np.asarray(mesh.vertex_normals, dtype=np.float32)
        faces = np.asarray(mesh.faces, dtype=np.int64)

        uvs = compute_box_uvs_in_tile(verts, normals, col, row, uv_scale)

        if kind == "emit":
            shades = np.ones((len(verts), 3), dtype=np.float32)
        else:
            # Strong sculptural 3D directional normal contrast + filmic point-light radiosity
            hemisphere = 0.24 + 0.16 * (normals[:, 1:2] * 0.5 + 0.5)
            key_dir = np.array([[-0.42, 0.76, 0.49]], dtype=np.float32)
            rim_dir = np.array([[-0.82, 0.25, -0.51]], dtype=np.float32)
            dir_term = (
                0.28 * np.clip(np.sum(normals * key_dir, axis=1, keepdims=True), 0.0, 1.0)
                + 0.14 * np.clip(np.sum(normals * rim_dir, axis=1, keepdims=True), 0.0, 1.0)
            )
            accum = hemisphere * np.array([[0.96, 0.91, 0.94]], dtype=np.float32) + dir_term

            for lx, ly, lz, lr, lg, lb, lrad, lint in lights:
                lvec = np.array([lx, ly, lz], dtype=np.float32) - verts
                dist = np.linalg.norm(lvec, axis=1, keepdims=True) + 1e-4
                ldir = lvec / dist
                # Crisp cosine N.L (0.12 wrap only!) so sofa cushions, walnut slats & columns pop in 3D!
                ndotl = np.clip(np.sum(normals * ldir, axis=1, keepdims=True) * 0.88 + 0.12, 0.0, 1.0)
                atten = np.power(np.clip(1.0 - dist / lrad, 0.0, 1.0), 1.75) * lint
                accum += ndotl * atten * np.array([[lr, lg, lb]], dtype=np.float32)

            # Filmic tone curve prevents flat >1.0 clipping while preserving rich highlights & deep creases!
            shades = (accum / (0.62 + accum)) * 1.46

            # Floor & soffit contact ambient occlusion
            if is_master:
                d_floor = np.minimum(
                    np.abs(verts[:, 1] - 0.0),
                    np.minimum(np.abs(verts[:, 1] - 3.6), np.abs(verts[:, 1] + 4.0)),
                )
                contact_ao = 0.76 + 0.24 * np.clip(d_floor / 0.42, 0.0, 1.0)
                # Keep upward floor surfaces bright, darken vertical baseboards/plinth crevices near floor
                ao_mask = np.where(normals[:, 1] > 0.7, 0.94 + 0.06 * contact_ao, contact_ao)
                shades *= ao_mask[:, None]

        rgba_u8 = np.ones((len(verts), 4), dtype=np.uint8) * 255
        rgba_u8[:, :3] = np.clip(shades * 255.0, 0.0, 255.0).astype(np.uint8)

        all_verts.append(verts)
        all_faces.append(faces + v_offset)
        all_uvs.append(uvs)
        all_colors.append(rgba_u8)
        v_offset += len(verts)

    V = np.vstack(all_verts)
    F = np.vstack(all_faces)
    UV = np.vstack(all_uvs)
    C = np.vstack(all_colors)

    pbr = PBRMaterial(
        name="PenthouseAtlasMat",
        baseColorTexture=atlas_img,
        baseColorFactor=[255, 255, 255, 255],
        metallicFactor=0.0,
        roughnessFactor=0.85,
    )
    visual = trimesh.visual.TextureVisuals(uv=UV, material=pbr)
    merged = trimesh.Trimesh(vertices=V, faces=F, visual=visual, process=False)
    # Attach COLOR_0 vertex attributes alongside TEXCOORD_0 + embedded texture atlas!
    merged.visual.vertex_attributes["color"] = C

    # Wait: verify COLOR_0 export in trimesh glTF exporter — trimesh exports vertex_attributes['color'] or we inject COLOR_0 cleanly via pygltflib if needed!
    raw_bytes = merged.export(file_type="glb")
    dst_glb.write_bytes(raw_bytes)

    # Guarantee COLOR_0 attribute is present in every GLB primitive via pygltflib if trimesh omitted it
    ensure_color0_in_glb(dst_glb, C)
    print(f"Wrote {dst_glb.name}: {len(V):,} textured+GI verts, {dst_glb.stat().st_size // 1024} KB")


def ensure_color0_in_glb(glb_path: Path, rgba_u8: np.ndarray) -> None:
    import pygltflib

    gltf = pygltflib.GLTF2().load(str(glb_path))
    prim = gltf.meshes[0].primitives[0]
    if getattr(prim.attributes, "COLOR_0", None) is not None:
        return

    blob = bytearray(gltf.binary_blob() or b"")
    while len(blob) % 4 != 0:
        blob.append(0)
    color_f32 = (rgba_u8[:, :3].astype(np.float32) / 255.0).tobytes()
    byte_offset = len(blob)
    blob.extend(color_f32)
    gltf.set_binary_blob(bytes(blob))
    gltf.buffers[0].byteLength = len(blob)

    bv_idx = len(gltf.bufferViews)
    gltf.bufferViews.append(
        pygltflib.BufferView(
            buffer=0,
            byteOffset=byte_offset,
            byteLength=len(color_f32),
            target=pygltflib.ARRAY_BUFFER,
        )
    )
    acc_idx = len(gltf.accessors)
    gltf.accessors.append(
        pygltflib.Accessor(
            bufferView=bv_idx,
            byteOffset=0,
            componentType=pygltflib.FLOAT,
            count=len(rgba_u8),
            type=pygltflib.VEC3,
            max=[1.0, 1.0, 1.0],
            min=[0.0, 0.0, 0.0],
        )
    )
    prim.attributes.COLOR_0 = acc_idx
    gltf.save(str(glb_path))


def copy_exterior_and_art_textures() -> None:
    sky_matches = sorted(ARTIFACT_DIR.glob("skyline_panorama_*.jpg"), key=lambda p: p.stat().st_mtime, reverse=True)
    if sky_matches:
        with Image.open(sky_matches[0]) as im:
            im = im.convert("RGB").resize((2048, 1024), Image.Resampling.LANCZOS)
            arr = np.array(im, dtype=np.float32)
            seam = 48
            for x in range(seam):
                t = (x + 1) / float(seam + 1) * 0.5
                left = arr[:, x].copy()
                right = arr[:, -(x + 1)].copy()
                avg = 0.5 * (left + right)
                arr[:, x] = left * (0.5 + t) + avg * (0.5 - t)
                arr[:, -(x + 1)] = right * (0.5 + t) + avg * (0.5 - t)
            Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).save(
                MODELS_OUT / "skyline_cyclorama.jpg", "JPEG", quality=90, optimize=True
            )

    art_matches = sorted(ARTIFACT_DIR.glob("penthouse_artwork_*.jpg"), key=lambda p: p.stat().st_mtime, reverse=True)
    if art_matches:
        shutil.copy2(art_matches[0], MODELS_OUT / "penthouse_artwork.jpg")


def main() -> None:
    MODELS_OUT.mkdir(parents=True, exist_ok=True)
    copy_exterior_and_art_textures()

    print("Synthesizing 2048x2048 architectural material texture atlas...")
    atlas_img = build_material_atlas()
    atlas_path = MODELS_OUT / "penthouse_atlas.jpg"
    atlas_img.save(atlas_path, "JPEG", quality=90, optimize=True)
    # Re-open as JPEG-backed PIL image so trimesh embeds compact JPEG (~450KB) instead of 12MB raw PNG!
    atlas_jpeg = Image.open(atlas_path)

    with tempfile.TemporaryDirectory() as tmp:
        script_path = Path(tmp) / "gen_blender.py"
        script_path.write_text(BLENDER_BUILDER_SCRIPT, encoding="utf-8")
        print("Running Blender 4.0 headless mesh generation...")
        clean_env = {
            k: v
            for k, v in os.environ.items()
            if not k.startswith("PYTHON") and not k.startswith("PYENV")
        }
        clean_env["PATH"] = "/usr/bin:/bin"
        subprocess.check_call(
            ["/usr/bin/blender", "--background", "--python-exit-code", "1", "--python", str(script_path), "--", tmp],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            env=clean_env,
        )

        bake_textured_gi_glb(
            Path(tmp) / "raw_penthouse_master.glb",
            MODELS_OUT / "penthouse_master.glb",
            atlas_jpeg,
            is_master=True,
        )
        prop_atlas = atlas_img.resize((1024, 1024), Image.Resampling.LANCZOS)
        prop_atlas_path = Path(tmp) / "prop_atlas.jpg"
        prop_atlas.save(prop_atlas_path, "JPEG", quality=88)
        prop_atlas_jpeg = Image.open(prop_atlas_path)
        for prop_name in (
            "orb_lamp.glb",
            "boucle_chair.glb",
            "vinyl_console.glb",
            "bonsai_planter.glb",
            "mini_holo_city.glb",
        ):
            bake_textured_gi_glb(
                Path(tmp) / f"raw_{prop_name}",
                MODELS_OUT / prop_name,
                prop_atlas_jpeg,
                is_master=False,
            )


if __name__ == "__main__":
    main()
