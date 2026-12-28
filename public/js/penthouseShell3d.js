import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { PLYLoader } from 'three/addons/loaders/PLYLoader.js';

export const EYE_HEIGHT = 1.62;

export const MASTER_ROOM_ANCHORS = {
  elevator_foyer: {
    x: 6.8,
    y: 0.0,
    z: 3.5,
    yaw: -1.45,
    floor: 'p1',
    label: 'Elevator Foyer',
  },
  rain_lounge: {
    x: -1.8,
    y: 0.0,
    z: 2.2,
    yaw: 0.72,
    floor: 'p1',
    label: 'Rain Lounge',
  },
  sofa_pit: {
    x: -6.6,
    y: 0.0,
    z: -3.2,
    yaw: 0.65,
    floor: 'p1',
    label: 'Window Sofa Pit',
  },
  glass_balcony: {
    x: -11.0,
    y: 0.0,
    z: -0.4,
    yaw: 1.15,
    floor: 'p1',
    label: 'Sky-Terrace Balcony',
  },
  media_wall: {
    x: 0.6,
    y: 0.0,
    z: 2.3,
    yaw: Math.PI,
    floor: 'p1',
    label: 'Cinema & Broadcast Wall',
  },
  reading_alcove: {
    x: -1.2,
    y: 0.0,
    z: -3.1,
    yaw: 0.12,
    floor: 'p1',
    label: 'Reading Alcove',
  },
  kitchen_bar: {
    x: 3.0,
    y: 0.0,
    z: -1.8,
    yaw: -0.22,
    floor: 'p1',
    label: 'Kitchen & Bar',
  },
  spiral_stair_landing: {
    x: 4.3,
    y: 1.8,
    z: 2.7,
    yaw: 0.85,
    floor: 'p2',
    label: 'Spiral Walnut Staircase',
  },
  mezzanine_balcony: {
    x: 1.7,
    y: 3.6,
    z: 0.4,
    yaw: 1.15,
    floor: 'p2',
    label: 'Mezzanine Overlook',
  },
  night_studio: {
    x: -3.4,
    y: 3.6,
    z: -3.3,
    yaw: 0.35,
    floor: 'p2',
    label: 'Night Studio',
  },
  master_suite: {
    x: 3.5,
    y: 3.6,
    z: -2.3,
    yaw: 0.10,
    floor: 'p2',
    label: 'Master Suite',
  },
  dressing_lounge: {
    x: 6.9,
    y: 3.6,
    z: -2.5,
    yaw: -0.28,
    floor: 'p2',
    label: 'Wardrobe Gallery',
  },
  spa_bath: {
    x: 6.8,
    y: 3.6,
    z: 0.9,
    yaw: -1.25,
    floor: 'p2',
    label: 'Spa Bath',
  },
  agent_ops: {
    x: -3.0,
    y: -4.0,
    z: 0.8,
    yaw: 0.35,
    floor: 'b1',
    label: 'Agent Ops Consoles',
  },
  b1_holo_room: {
    x: 1.2,
    y: -4.0,
    z: 3.1,
    yaw: 0.0,
    floor: 'b1',
    label: 'B1 World Sim & Holo Room',
  },
  b1_server_lounge: {
    x: 5.8,
    y: -4.0,
    z: -1.4,
    yaw: 0.2,
    floor: 'b1',
    label: 'B1 Compute Lounge',
  },
};

export const SHELL_CAST_POSITIONS = {
  maya: { x: -3.7, y: 0.0, z: 0.9, height: 1.66, floor: 'p1' },
  elena: { x: -0.8, y: 0.0, z: 4.2, height: 1.08, floor: 'p1' },
  kuro: { x: -1.5, y: 0.0, z: -4.2, height: 0.46, floor: 'p1' },
  biscuit: { x: -10.8, y: 0.0, z: 0.8, height: 0.56, floor: 'p1' },
  chloe: { x: -2.5, y: 3.6, z: -4.1, height: 1.68, floor: 'p2' },
  atlas: { x: 2.6, y: -4.0, z: 0.3, height: 1.72, floor: 'b1' },
  vesper: { x: 5.2, y: -4.0, z: -2.4, height: 1.68, floor: 'b1' },
};

export const BUILTIN_PROP_CATALOG = [
  {
    assetId: 'orb_lamp',
    label: 'Warm Travertine Orb Lamp',
    url: '/assets/models/orb_lamp.glb',
    defaultScale: 1.0,
  },
  {
    assetId: 'boucle_chair',
    label: 'Curved Bouclé Lounge Chair',
    url: '/assets/models/boucle_chair.glb',
    defaultScale: 1.0,
  },
  {
    assetId: 'vinyl_console',
    label: 'Walnut Tube Hi-Fi & Vinyl Rack',
    url: '/assets/models/vinyl_console.glb',
    defaultScale: 1.0,
  },
  {
    assetId: 'bonsai_planter',
    label: 'Sculptural Bonsai Planter',
    url: '/assets/models/bonsai_planter.glb',
    defaultScale: 1.0,
  },
  {
    assetId: 'mini_holo_city',
    label: 'Mini City Hologram Projector',
    url: '/assets/models/mini_holo_city.glb',
    defaultScale: 1.0,
  },
];

const GI_DIR_1 = new THREE.Vector3(0.25, 0.88, 0.35).normalize();
const GI_DIR_2 = new THREE.Vector3(-0.85, 0.3, -0.45).normalize();
const GI_DIR_3 = new THREE.Vector3(0.4, -0.3, -0.7).normalize();

const GI_COL_1 = [1.05, 0.94, 0.88]; // Upper-interior coral/amber ceiling coves
const GI_COL_2 = [0.76, 0.86, 1.04]; // West/North rainy cyberpunk skyline glass
const GI_COL_3 = [0.98, 0.76, 0.80]; // Warm coral bounce

function convertSingleToBasicMaterial(srcMat, opts = {}) {
  let origColor = null;
  if (opts.color !== undefined) {
    origColor = new THREE.Color(opts.color);
  } else if (srcMat && srcMat.color && srcMat.color.isColor) {
    origColor = srcMat.color.clone();
  } else {
    origColor = new THREE.Color(0xffffff);
  }

  // Preserve glow on PBR materials that stored their color in emissive rather than base color
  if (srcMat && srcMat.emissive && srcMat.emissive.isColor) {
    const emIntensity = srcMat.emissiveIntensity ?? 1.0;
    const er = srcMat.emissive.r * emIntensity;
    const eg = srcMat.emissive.g * emIntensity;
    const eb = srcMat.emissive.b * emIntensity;
    if (er + eg + eb > 0.03) {
      origColor.setRGB(
        Math.min(1.0, origColor.r + er),
        Math.min(1.0, origColor.g + eg),
        Math.min(1.0, origColor.b + eb)
      );
    }
  }

  const origMap = opts.map !== undefined ? opts.map : (srcMat?.map || srcMat?.emissiveMap || null);
  if (origMap) {
    origMap.colorSpace = THREE.SRGBColorSpace;
  }

  const hasTransmission =
    typeof srcMat?.transmission === 'number' && srcMat.transmission > 0.2;
  const rawOpacity =
    opts.opacity !== undefined
      ? opts.opacity
      : hasTransmission && (srcMat?.opacity ?? 1.0) >= 0.95
        ? Math.max(0.2, 1.0 - srcMat.transmission * 0.75)
        : (srcMat?.opacity ?? 1.0);
  const origTransparent =
    opts.transparent !== undefined
      ? Boolean(opts.transparent)
      : Boolean(srcMat?.transparent || hasTransmission || rawOpacity < 0.995);
  const origOpacity = rawOpacity ?? 1.0;

  return new THREE.MeshBasicMaterial({
    color: origColor || 0xffffff,
    map: origMap || null,
    vertexColors: true,
    transparent: Boolean(origTransparent),
    opacity: origOpacity,
    side: THREE.DoubleSide,
    toneMapped: false,
    depthWrite: !(origTransparent && origOpacity < 0.85),
  });
}

/**
 * Converts any loaded GLTF / OBJ / STL / PLY mesh to a pure WebGL-safe MeshBasicMaterial
 * with smooth, warm 3-point global-illumination vertex colors (strictly no ShaderMaterial
 * or unlit MeshStandardMaterial so Chromium/SwiftShader never renders black).
 */
export function bakePenthouseMaterial(mesh, opts = {}) {
  if (!mesh || !mesh.isMesh || !mesh.geometry) return mesh;

  const geo = mesh.geometry;
  const posAttr = geo.attributes.position;
  if (!posAttr) return mesh;

  if (!geo.attributes.normal) {
    geo.computeVertexNormals();
  }

  if (!geo.attributes.color) {
    if (!geo.boundingBox) {
      geo.computeBoundingBox();
    }
    const minY = geo.boundingBox ? geo.boundingBox.min.y : 0;
    const maxY = geo.boundingBox ? geo.boundingBox.max.y : 1;
    const spanY = Math.max(0.3, maxY - minY);

    const normAttr = geo.attributes.normal;
    const count = posAttr.count;
    const colors = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const nx = normAttr ? normAttr.getX(i) : 0;
      const ny = normAttr ? normAttr.getY(i) : 1;
      const nz = normAttr ? normAttr.getZ(i) : 0;
      const y = posAttr.getY(i);

      const dot1 = nx * GI_DIR_1.x + ny * GI_DIR_1.y + nz * GI_DIR_1.z;
      const dot2 = nx * GI_DIR_2.x + ny * GI_DIR_2.y + nz * GI_DIR_2.z;
      const dot3 = nx * GI_DIR_3.x + ny * GI_DIR_3.y + nz * GI_DIR_3.z;

      const w1 = Math.max(0.0, dot1) * 0.48 + 0.20;
      const w2 = Math.max(0.0, dot2) * 0.36 + 0.14;
      const w3 = Math.max(0.0, dot3) * 0.30 + 0.12;

      const ao =
        0.76 +
        0.24 * THREE.MathUtils.clamp((y - minY) / spanY, 0.0, 1.0);

      const r = (w1 * GI_COL_1[0] + w2 * GI_COL_2[0] + w3 * GI_COL_3[0]) * ao;
      const g = (w1 * GI_COL_1[1] + w2 * GI_COL_2[1] + w3 * GI_COL_3[1]) * ao;
      const b = (w1 * GI_COL_1[2] + w2 * GI_COL_2[2] + w3 * GI_COL_3[2]) * ao;

      colors[i * 3] = THREE.MathUtils.clamp(r, 0.0, 1.0);
      colors[i * 3 + 1] = THREE.MathUtils.clamp(g, 0.0, 1.0);
      colors[i * 3 + 2] = THREE.MathUtils.clamp(b, 0.0, 1.0);
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }

  if (Array.isArray(mesh.material)) {
    mesh.material = mesh.material.map((m) => convertSingleToBasicMaterial(m, opts));
  } else {
    mesh.material = convertSingleToBasicMaterial(mesh.material, opts);
  }

  return mesh;
}

function createRadialGlowTexture(innerRgba, midRgba, outerRgba = 'rgba(0,0,0,0)') {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0.0, innerRgba);
  g.addColorStop(0.42, midRgba);
  g.addColorStop(1.0, outerRgba);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function createLightShaftTexture(topAlpha = 0.85, bottomAlpha = 0.0) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(64, 128);
  const data = img.data;

  for (let y = 0; y < 128; y++) {
    const v = y / 127; // 0 at top, 1 at bottom
    const edgeFadeV = Math.sin(Math.min(1.0, v * 5.0) * (Math.PI * 0.5));
    const vertProfile = THREE.MathUtils.lerp(topAlpha, bottomAlpha, Math.pow(v, 0.82)) * edgeFadeV;

    for (let x = 0; x < 64; x++) {
      const u = x / 63;
      const horizBell = Math.pow(Math.sin(u * Math.PI), 1.45);
      const a = THREE.MathUtils.clamp(vertProfile * horizBell, 0.0, 1.0);

      const idx = (y * 64 + x) * 4;
      // Warm coral-amber shaft tint
      data[idx] = 255;
      data[idx + 1] = Math.round(188 + 30 * (1.0 - v));
      data[idx + 2] = Math.round(148 + 36 * v);
      data[idx + 3] = Math.round(a * 255);
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function createMistCapTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 64);
  g.addColorStop(0.0, 'rgba(9, 11, 18, 0.98)');
  g.addColorStop(0.65, 'rgba(11, 13, 22, 0.90)');
  g.addColorStop(1.0, 'rgba(11, 13, 22, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function createFallbackCycloramaTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d');

  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0.0, '#090b14');
  sky.addColorStop(0.36, '#151b2e');
  sky.addColorStop(0.58, '#262139');
  sky.addColorStop(0.76, '#181c2b');
  sky.addColorStop(1.0, '#090b12');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 512);

  // Soft horizon glow bands (no opaque black blocks)
  const glow = ctx.createLinearGradient(0, 210, 0, 355);
  glow.addColorStop(0.0, 'rgba(255, 132, 152, 0.0)');
  glow.addColorStop(0.45, 'rgba(255, 146, 132, 0.22)');
  glow.addColorStop(0.75, 'rgba(122, 168, 255, 0.20)');
  glow.addColorStop(1.0, 'rgba(12, 16, 28, 0.0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 200, 1024, 170);

  // Distant luminous window bokeh streaks in rain mist
  for (let i = 0; i < 420; i++) {
    const x = (i * 73) % 1024;
    const y = 185 + ((i * 47) % 185);
    const w = 2 + (i % 6);
    const h = 1 + (i % 3);
    const palette = [
      'rgba(255, 188, 134, 0.42)',
      'rgba(138, 196, 255, 0.38)',
      'rgba(255, 128, 158, 0.36)',
      'rgba(255, 232, 196, 0.46)',
    ];
    ctx.fillStyle = palette[i % palette.length];
    ctx.fillRect(x, y, w, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createFallbackArtworkTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 340;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 512, 340);
  g.addColorStop(0.0, '#2a1d28');
  g.addColorStop(0.48, '#8d4c5b');
  g.addColorStop(0.78, '#d98a6c');
  g.addColorStop(1.0, '#1d2233');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 340);

  ctx.fillStyle = 'rgba(255, 224, 186, 0.24)';
  ctx.beginPath();
  ctx.arc(330, 136, 78, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildFallbackPropGeometry(assetId) {
  const group = new THREE.Group();
  if (assetId === 'orb_lamp') {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.2, 0.16, 24),
      new THREE.MeshBasicMaterial({ color: 0xc8b49c, toneMapped: false })
    );
    base.position.y = 0.08;
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 24, 18),
      new THREE.MeshBasicMaterial({ color: 0xffe4c4, toneMapped: false })
    );
    orb.position.y = 0.34;
    group.add(base, orb);
  } else if (assetId === 'boucle_chair') {
    const seat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.44, 0.42, 0.38, 28),
      new THREE.MeshBasicMaterial({ color: 0xefe3d5, toneMapped: false })
    );
    seat.position.y = 0.19;
    const back = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.12, 14, 28, Math.PI * 1.15),
      new THREE.MeshBasicMaterial({ color: 0xf4eadf, toneMapped: false })
    );
    back.rotation.x = Math.PI * 0.5;
    back.rotation.z = -Math.PI * 0.08;
    back.position.y = 0.52;
    group.add(seat, back);
  } else if (assetId === 'vinyl_console') {
    const cab = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.62, 0.44),
      new THREE.MeshBasicMaterial({ color: 0x6b4634, toneMapped: false })
    );
    cab.position.y = 0.36;
    group.add(cab);
  } else if (assetId === 'bonsai_planter') {
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.2, 0.26, 22),
      new THREE.MeshBasicMaterial({ color: 0x8c7b70, toneMapped: false })
    );
    pot.position.y = 0.13;
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 18, 14),
      new THREE.MeshBasicMaterial({ color: 0x5c8a68, toneMapped: false })
    );
    crown.scale.set(1.25, 0.68, 1.0);
    crown.position.set(0.05, 0.52, 0);
    group.add(pot, crown);
  } else {
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.32, 0.14, 24),
      new THREE.MeshBasicMaterial({ color: 0x3b3544, toneMapped: false })
    );
    ped.position.y = 0.07;
    const spire = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.46, 0.18),
      new THREE.MeshBasicMaterial({
        color: 0xffa67e,
        transparent: true,
        opacity: 0.75,
        toneMapped: false,
      })
    );
    spire.position.y = 0.37;
    group.add(ped, spire);
  }
  group.traverse((c) => {
    if (c.isMesh) bakePenthouseMaterial(c);
  });
  return group;
}

export class PenthouseShell3D {
  constructor(scene) {
    this.scene = scene;

    this.root = new THREE.Group();
    this.root.name = 'PenthouseShell3D';
    this.root.visible = false;

    this.shellGroup = new THREE.Group();
    this.shellGroup.name = 'PenthouseArchitecture';

    this.effectsGroup = new THREE.Group();
    this.effectsGroup.name = 'PenthouseAtmosphere';

    this.anchorsGroup = new THREE.Group();
    this.anchorsGroup.name = 'PenthouseFlowLensAnchors';

    this.propsGroup = new THREE.Group();
    this.propsGroup.name = 'PenthousePlacedProps';

    this.root.add(
      this.shellGroup,
      this.effectsGroup,
      this.anchorsGroup,
      this.propsGroup
    );
    if (this.scene) {
      this.scene.add(this.root);
    }

    // Glowing amber floor selection ring around currently selected 3D prop
    this.selectionRing = this._createSelectionRing();
    this.selectionRing.visible = false;
    this.root.add(this.selectionRing);

    this.gltfLoader = new GLTFLoader();
    this.objLoader = new OBJLoader();
    this.stlLoader = new STLLoader();
    this.plyLoader = new PLYLoader();
    this.texLoader = new THREE.TextureLoader();

    this.roomAnchors = {};
    for (const [id, anchor] of Object.entries(MASTER_ROOM_ANCHORS)) {
      this.roomAnchors[id] = { ...anchor };
    }
    this.anchorEntries = new Map();

    this.propsMap = new Map();
    this.selectedPropId = null;
    this._propCounter = 1;

    this.rainSpeed = 1.05;
    this.trafficDensity = 1.2;
    this.windowTint = [0.76, 0.86, 1.04];

    this.rainLines = null;
    this.rainDrops = [];
    this.skywayPods = [];
    this.holoCityGroup = null;
    this.holoRadarRingInner = null;
    this.holoRadarRingOuter = null;
    this.lightShaftMeshes = [];

    this.tvTex = null;
    this.tvScreens = [];
    this.artworkMesh = null;
    this.cycloramaMesh = null;

    this._normalMatrix = new THREE.Matrix3();
    this._worldNormal = new THREE.Vector3();
    this.initialized = false;
  }

  _createSelectionRing() {
    const group = new THREE.Group();
    const outerGeo = new THREE.RingGeometry(0.44, 0.52, 44);
    outerGeo.rotateX(-Math.PI / 2);
    const outerMat = new THREE.MeshBasicMaterial({
      color: 0xffb86c,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    const outerRing = new THREE.Mesh(outerGeo, outerMat);

    const innerGeo = new THREE.CircleGeometry(0.43, 36);
    innerGeo.rotateX(-Math.PI / 2);
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0xff9e68,
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    const innerDisc = new THREE.Mesh(innerGeo, innerMat);

    group.add(innerDisc, outerRing);
    group.userData.outerRing = outerRing;
    group.userData.innerDisc = innerDisc;
    return group;
  }

  async init(broadcastCanvasEl) {
    if (this.initialized) {
      if (broadcastCanvasEl) {
        this.setBroadcastCanvas(broadcastCanvasEl);
      }
      return;
    }
    this.initialized = true;

    await this._loadMasterShell();
    this._buildSkylineCyclorama();
    this._buildVolumetricRainAndSkyways();
    this._buildVolumetricLightShafts();
    this._buildB1HologramCity();
    this._buildBroadcastScreens(broadcastCanvasEl);
    this._buildFramedArtwork();
    this._rebuildAllRoomAnchorRings();
  }

  async _loadMasterShell() {
    try {
      const gltf = await this.gltfLoader.loadAsync('/assets/models/penthouse_master.glb');
      const rootModel = gltf.scene || gltf.scenes?.[0];
      if (!rootModel) {
        throw new Error('Empty penthouse_master.glb scene');
      }
      rootModel.traverse((child) => {
        if (child.isMesh) {
          bakePenthouseMaterial(child);
          child.userData.isWalkableShell = true;
        }
      });
      this.shellGroup.add(rootModel);
    } catch (_err) {
      this._buildProceduralFallbackShell();
    }
  }

  _buildProceduralFallbackShell() {
    const fallback = new THREE.Group();
    const addSlab = (w, h, d, x, y, z, color) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshBasicMaterial({ color, toneMapped: false })
      );
      m.position.set(x, y, z);
      bakePenthouseMaterial(m);
      m.userData.isWalkableShell = true;
      fallback.add(m);
      return m;
    };

    // P1 Main floor + Sky-Terrace Balcony
    addSlab(18.6, 0.24, 11.4, -0.1, -0.12, -0.1, 0x7c6558);
    addSlab(3.8, 0.2, 9.6, -11.2, -0.1, -0.5, 0x5c606c);

    // P2 L-shaped Upper Mezzanine (East wing + North Studio wing)
    addSlab(7.9, 0.22, 11.0, 5.1, 3.49, -0.25, 0x856c5d);
    addSlab(7.1, 0.22, 3.35, -2.3, 3.49, -4.08, 0x856c5d);

    // Spiral Walnut Staircase steps around (4.2, 1.2)
    for (let i = 0; i < 18; i++) {
      const t = i / 17;
      const angle = -0.25 + t * 3.51;
      const sx = 4.2 + Math.cos(angle) * 1.42;
      const sz = 1.2 + Math.sin(angle) * 1.42;
      const step = addSlab(0.85, 0.1, 0.46, sx, t * 3.55, sz, 0x6e4a38);
      step.rotation.y = -angle;
    }

    // Floor B1 Private Sanctuary
    addSlab(14.4, 0.24, 9.6, 1.8, -4.12, 0.15, 0x3f4352);

    // South Media Wall & Ceiling
    addSlab(18.6, 7.2, 0.25, -0.1, 3.5, 5.72, 0x4f4345);
    addSlab(18.6, 0.22, 11.4, -0.1, 7.1, -0.1, 0x5e504c);

    // Translucent West & North Curtain Glass
    const westGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(11.4, 7.1),
      new THREE.MeshBasicMaterial({
        color: 0x99b8e6,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      })
    );
    westGlass.rotation.y = Math.PI * 0.5;
    westGlass.position.set(-9.35, 3.55, -0.1);
    fallback.add(westGlass);

    const northGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(18.6, 7.1),
      westGlass.material.clone()
    );
    northGlass.position.set(-0.1, 3.55, -5.75);
    fallback.add(northGlass);

    this.shellGroup.add(fallback);
  }

  _buildSkylineCyclorama() {
    // 360° Rainy Cyberpunk Skyline Cyclorama centered at (0, 3, 0) — zero black skyscraper blocks
    const cylGeo = new THREE.CylinderGeometry(36, 36, 34, 64, 1, true);
    const fallbackTex = createFallbackCycloramaTexture();

    const cylMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: fallbackTex,
      side: THREE.BackSide,
      toneMapped: false,
      depthWrite: false,
    });

    const cyclorama = new THREE.Mesh(cylGeo, cylMat);
    cyclorama.position.set(0, 3, 0);
    cyclorama.renderOrder = -10;
    this.cycloramaMesh = cyclorama;
    this.effectsGroup.add(cyclorama);

    this.texLoader
      .loadAsync('/assets/models/skyline_cyclorama.jpg')
      .then((tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        cylMat.map = tex;
        cylMat.needsUpdate = true;
      })
      .catch(() => {
        // Keeps rich procedural rainy skyline cyclorama fallback
      });

    // Soft dark top & bottom mist fade rings + atmospheric horizon caps
    const buildMistBand = (yCenter, fadeAtTop) => {
      const bandGeo = new THREE.CylinderGeometry(35.6, 35.6, 7.5, 64, 1, true);
      const pos = bandGeo.attributes.position;
      const cols = new Float32Array(pos.count * 3);
      const c = document.createElement('canvas');
      c.width = 16;
      c.height = 64;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 0, 64);
      if (fadeAtTop) {
        g.addColorStop(0.0, 'rgba(9, 11, 18, 0.96)');
        g.addColorStop(0.45, 'rgba(11, 13, 22, 0.58)');
        g.addColorStop(1.0, 'rgba(11, 13, 22, 0.0)');
      } else {
        g.addColorStop(0.0, 'rgba(11, 13, 22, 0.0)');
        g.addColorStop(0.55, 'rgba(11, 13, 22, 0.62)');
        g.addColorStop(1.0, 'rgba(9, 11, 18, 0.97)');
      }
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 16, 64);
      const alphaMapTex = new THREE.CanvasTexture(c);
      alphaMapTex.colorSpace = THREE.SRGBColorSpace;

      for (let i = 0; i < pos.count; i++) {
        cols[i * 3] = 1;
        cols[i * 3 + 1] = 1;
        cols[i * 3 + 2] = 1;
      }
      bandGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));

      const bandMat = new THREE.MeshBasicMaterial({
        map: alphaMapTex,
        transparent: true,
        side: THREE.BackSide,
        depthWrite: false,
        toneMapped: false,
      });
      const mesh = new THREE.Mesh(bandGeo, bandMat);
      mesh.position.set(0, yCenter, 0);
      mesh.renderOrder = -9;
      return mesh;
    };

    const topMistRing = buildMistBand(16.25, true);
    const bottomMistRing = buildMistBand(-10.25, false);
    this.effectsGroup.add(topMistRing, bottomMistRing);

    const capTex = createMistCapTexture();
    const capMat = new THREE.MeshBasicMaterial({
      map: capTex,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    const topCap = new THREE.Mesh(new THREE.CircleGeometry(36.5, 48), capMat);
    topCap.rotation.x = Math.PI * 0.5;
    topCap.position.set(0, 19.9, 0);
    topCap.renderOrder = -9;

    const botCap = new THREE.Mesh(new THREE.CircleGeometry(36.5, 48), capMat);
    botCap.rotation.x = -Math.PI * 0.5;
    botCap.position.set(0, -13.9, 0);
    botCap.renderOrder = -9;

    this.effectsGroup.add(topCap, botCap);
  }

  _buildVolumetricRainAndSkyways() {
    // 1100 falling 3D rain streak segments outside West & North glass and Sky Balcony
    const streakCount = 1100;
    const positions = new Float32Array(streakCount * 6);
    this.rainDrops = [];

    for (let i = 0; i < streakCount; i++) {
      const westZone = i < streakCount * 0.54;
      const x = westZone
        ? THREE.MathUtils.lerp(-18.0, -9.6, Math.random())
        : THREE.MathUtils.lerp(-15.5, 11.0, Math.random());
      const z = westZone
        ? THREE.MathUtils.lerp(-13.5, 7.5, Math.random())
        : THREE.MathUtils.lerp(-14.0, -6.1, Math.random());
      const y = THREE.MathUtils.lerp(-2.0, 11.0, Math.random());
      const len = 0.42 + Math.random() * 0.46;
      const speed = 8.4 + Math.random() * 5.6;
      const slantX = 0.055 * len;
      const slantZ = 0.035 * len;

      this.rainDrops.push({ x, y, z, len, speed, slantX, slantZ });

      const base = i * 6;
      positions[base] = x;
      positions[base + 1] = y;
      positions[base + 2] = z;
      positions[base + 3] = x + slantX;
      positions[base + 4] = y + len;
      positions[base + 5] = z + slantZ;
    }

    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0xaec8f8,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      toneMapped: false,
    });

    this.rainLines = new THREE.LineSegments(rainGeo, rainMat);
    this.rainLines.frustumCulled = false;
    this.effectsGroup.add(this.rainLines);

    // 10 gliding distant glowing skyway spinner light pods
    const warmPodTex = createRadialGlowTexture(
      'rgba(255, 240, 214, 0.96)',
      'rgba(255, 150, 116, 0.48)'
    );
    const coolPodTex = createRadialGlowTexture(
      'rgba(220, 242, 255, 0.96)',
      'rgba(116, 178, 255, 0.46)'
    );

    this.skywayPods = [];
    for (let i = 0; i < 10; i++) {
      const isWestCorridor = i < 5;
      const isWarm = i % 2 === 0;
      const dir = i % 2 === 0 ? 1 : -1;

      const podGroup = new THREE.Group();
      const coreMat = new THREE.MeshBasicMaterial({
        map: isWarm ? warmPodTex : coolPodTex,
        color: isWarm ? 0xffbe94 : 0x9ad0ff,
        transparent: true,
        opacity: 0.86,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      });

      const core = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.52), coreMat);
      const trail = new THREE.Mesh(
        new THREE.PlaneGeometry(3.4, 0.24),
        coreMat.clone()
      );
      trail.material.opacity = 0.44;
      trail.position.x = -dir * 1.35;

      podGroup.add(trail, core);
      if (isWestCorridor) {
        podGroup.rotation.y = Math.PI * 0.5;
      }

      const laneDepth = isWestCorridor
        ? -18.5 - (i % 5) * 2.6
        : -16.5 - (i % 5) * 2.5;
      const baseY = -0.8 + (i % 5) * 1.85 + (isWestCorridor ? 0.4 : 0.0);
      const travel = -24.0 + i * 5.1;
      const speed = 2.4 + (i % 4) * 0.75;

      this.effectsGroup.add(podGroup);
      this.skywayPods.push({
        group: podGroup,
        isWestCorridor,
        dir,
        laneDepth,
        baseY,
        travel,
        speed,
        phase: i * 1.13,
      });
    }
  }

  _buildVolumetricLightShafts() {
    const downShaftTex = createLightShaftTexture(0.82, 0.0);
    const upShaftTex = createLightShaftTexture(0.0, 0.88);

    const makeCurtain = (w, h, tex, color, opacity) => {
      const geo = new THREE.PlaneGeometry(w, h);
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        color,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      });
      return new THREE.Mesh(geo, mat);
    };

    // 1. Rain Lounge warm coral/amber ceiling cove curtains descending from y = 6.9
    const coveA = makeCurtain(6.2, 3.3, downShaftTex, 0xffaa84, 0.14);
    coveA.position.set(-1.8, 6.9 - 1.65, 1.4);
    coveA.rotation.y = 0.25;

    const coveB = makeCurtain(5.6, 3.1, downShaftTex, 0xff9488, 0.12);
    coveB.position.set(-1.8, 6.9 - 1.55, 1.4);
    coveB.rotation.y = -1.15;

    // 2. Spiral Staircase vertical warm skylight shaft at (x = 4.2, z = 1.2)
    const stairA = makeCurtain(2.9, 6.2, downShaftTex, 0xffbe86, 0.15);
    stairA.position.set(4.2, 3.35, 1.2);
    stairA.rotation.y = 0.4;

    const stairB = makeCurtain(2.9, 6.2, downShaftTex, 0xffa67e, 0.14);
    stairB.position.set(4.2, 3.35, 1.2);
    stairB.rotation.y = 0.4 + Math.PI * 0.5;

    // 3. Floor B1 Hologram Table rising volumetric projection shaft at (1.2, -3.1, 0.4)
    const holoBeamA = makeCurtain(2.35, 2.25, upShaftTex, 0xff9e7c, 0.2);
    holoBeamA.position.set(1.2, -3.1 + 1.12, 0.4);

    const holoBeamB = makeCurtain(2.35, 2.25, upShaftTex, 0xff7f96, 0.18);
    holoBeamB.position.set(1.2, -3.1 + 1.12, 0.4);
    holoBeamB.rotation.y = Math.PI * 0.5;

    this.lightShaftMeshes = [
      { mesh: coveA, baseOpacity: 0.14, phase: 0.0 },
      { mesh: coveB, baseOpacity: 0.12, phase: 1.2 },
      { mesh: stairA, baseOpacity: 0.15, phase: 2.1 },
      { mesh: stairB, baseOpacity: 0.14, phase: 2.9 },
      { mesh: holoBeamA, baseOpacity: 0.20, phase: 0.6 },
      { mesh: holoBeamB, baseOpacity: 0.18, phase: 1.9 },
    ];

    for (const item of this.lightShaftMeshes) {
      this.effectsGroup.add(item.mesh);
    }
  }

  _buildB1HologramCity() {
    // Live rotating 3D Holographic City Mesh on Floor B1 at (1.2, -3.16, 0.4)
    this.holoCityGroup = new THREE.Group();
    this.holoCityGroup.position.set(1.2, -3.16, 0.4);

    const towerSpecs = [
      { x: 0.0, z: 0.0, w: 0.18, d: 0.18, h: 0.76, coral: false },
      { x: -0.24, z: 0.12, w: 0.15, d: 0.14, h: 0.58, coral: true },
      { x: 0.22, z: -0.14, w: 0.16, d: 0.15, h: 0.64, coral: false },
      { x: -0.14, z: -0.25, w: 0.14, d: 0.16, h: 0.51, coral: true },
      { x: 0.16, z: 0.24, w: 0.15, d: 0.13, h: 0.48, coral: false },
      { x: -0.44, z: -0.08, w: 0.13, d: 0.15, h: 0.44, coral: false },
      { x: 0.42, z: 0.09, w: 0.14, d: 0.14, h: 0.46, coral: true },
      { x: 0.04, z: -0.45, w: 0.16, d: 0.12, h: 0.41, coral: false },
      { x: -0.05, z: 0.44, w: 0.14, d: 0.14, h: 0.39, coral: true },
      { x: -0.38, z: 0.34, w: 0.12, d: 0.13, h: 0.34, coral: false },
      { x: 0.37, z: -0.35, w: 0.13, d: 0.12, h: 0.37, coral: true },
      { x: -0.35, z: -0.37, w: 0.12, d: 0.12, h: 0.32, coral: false },
      { x: 0.35, z: 0.36, w: 0.13, d: 0.13, h: 0.33, coral: false },
      { x: -0.64, z: 0.14, w: 0.11, d: 0.12, h: 0.27, coral: true },
      { x: 0.63, z: -0.15, w: 0.11, d: 0.13, h: 0.29, coral: false },
      { x: 0.18, z: -0.65, w: 0.12, d: 0.11, h: 0.26, coral: true },
      { x: -0.19, z: 0.64, w: 0.12, d: 0.11, h: 0.25, coral: false },
      { x: -0.58, z: -0.34, w: 0.11, d: 0.11, h: 0.22, coral: false },
      { x: 0.57, z: 0.34, w: 0.10, d: 0.11, h: 0.24, coral: true },
      { x: -0.54, z: 0.48, w: 0.10, d: 0.10, h: 0.19, coral: true },
      { x: 0.52, z: -0.49, w: 0.10, d: 0.10, h: 0.21, coral: false },
      { x: 0.0, z: 0.76, w: 0.13, d: 0.10, h: 0.18, coral: true },
    ];

    const amberPrismMat = new THREE.MeshBasicMaterial({
      color: 0xffb86c,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    const coralPrismMat = new THREE.MeshBasicMaterial({
      color: 0xff7b94,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    const amberEdgeMat = new THREE.LineBasicMaterial({
      color: 0xffd296,
      transparent: true,
      opacity: 0.76,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const coralEdgeMat = new THREE.LineBasicMaterial({
      color: 0xffa4b8,
      transparent: true,
      opacity: 0.76,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });

    for (const s of towerSpecs) {
      const boxGeo = new THREE.BoxGeometry(s.w, s.h, s.d);
      boxGeo.translate(0, s.h * 0.5, 0);

      const prism = new THREE.Mesh(boxGeo, s.coral ? coralPrismMat : amberPrismMat);
      prism.position.set(s.x, 0.01, s.z);

      const edges = new THREE.EdgesGeometry(boxGeo);
      const wire = new THREE.LineSegments(edges, s.coral ? coralEdgeMat : amberEdgeMat);
      prism.add(wire);

      this.holoCityGroup.add(prism);
    }

    // 2 rotating radar rings
    const buildRadarRing = (innerR, outerR, color, dashCount) => {
      const group = new THREE.Group();
      const ringGeo = new THREE.RingGeometry(innerR, outerR, 56);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      });
      group.add(new THREE.Mesh(ringGeo, ringMat));

      const pts = [];
      for (let i = 0; i < dashCount; i++) {
        const a0 = (i / dashCount) * Math.PI * 2;
        const a1 = a0 + (Math.PI / dashCount) * 1.1;
        const r = outerR + 0.035;
        pts.push(
          new THREE.Vector3(Math.cos(a0) * r, 0.006, Math.sin(a0) * r),
          new THREE.Vector3(Math.cos(a1) * r, 0.006, Math.sin(a1) * r)
        );
      }
      const tickGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const tickMat = new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      group.add(new THREE.LineSegments(tickGeo, tickMat));
      return group;
    };

    this.holoRadarRingInner = buildRadarRing(0.84, 0.87, 0xffbe78, 12);
    this.holoRadarRingInner.position.y = 0.015;

    this.holoRadarRingOuter = buildRadarRing(1.06, 1.09, 0xff829c, 18);
    this.holoRadarRingOuter.position.y = 0.03;

    this.holoCityGroup.add(this.holoRadarRingInner, this.holoRadarRingOuter);
    this.effectsGroup.add(this.holoCityGroup);
  }

  _buildBroadcastScreens(broadcastCanvasEl) {
    if (broadcastCanvasEl) {
      this.tvTex = new THREE.CanvasTexture(broadcastCanvasEl);
      this.tvTex.colorSpace = THREE.SRGBColorSpace;
      this.tvTex.generateMipmaps = false;
      this.tvTex.minFilter = THREE.LinearFilter;
      this.tvTex.magFilter = THREE.LinearFilter;
    }

    const screenMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: this.tvTex || null,
      side: THREE.FrontSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      toneMapped: false,
    });

    const bezelMat = new THREE.MeshBasicMaterial({
      color: 0x0e1017,
      side: THREE.DoubleSide,
      toneMapped: false,
    });

    // 1. Primary P1 Media Wall CH 09 OLED TV flush on front of Media_TvBezel (z = 5.565..5.635) facing North
    const p1Tv = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 1.44), screenMat);
    p1Tv.position.set(0.6, 1.78, 5.556);
    p1Tv.rotation.y = Math.PI;

    // 2. Secondary B1 Holo Room telemetry monitor at (1.2, -2.1, -2.35)
    const b1Bezel = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.67, 0.05), bezelMat);
    b1Bezel.position.set(1.2, -2.1, -2.382);

    const b1Tv = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.58), screenMat);
    b1Tv.position.set(1.2, -2.1, -2.35);

    this.tvScreens = [p1Tv, b1Tv];
    this.effectsGroup.add(p1Tv, b1Bezel, b1Tv);
  }

  setBroadcastCanvas(broadcastCanvasEl) {
    if (!broadcastCanvasEl) return;
    this.tvTex = new THREE.CanvasTexture(broadcastCanvasEl);
    this.tvTex.colorSpace = THREE.SRGBColorSpace;
    this.tvTex.generateMipmaps = false;
    this.tvTex.minFilter = THREE.LinearFilter;
    this.tvTex.magFilter = THREE.LinearFilter;
    for (const tv of this.tvScreens) {
      tv.material.map = this.tvTex;
      tv.material.needsUpdate = true;
    }
  }

  setTvVisible(visible) {
    for (const tv of this.tvScreens) {
      tv.visible = Boolean(visible);
    }
  }

  _buildFramedArtwork() {
    // Framed Wall Artwork at (5.5, 1.85, 5.58) facing North, mounted flush against Wall_South (z = 5.74)
    const frameMat = new THREE.MeshBasicMaterial({
      color: 0x3b2a22,
      toneMapped: false,
    });
    const matBoardMat = new THREE.MeshBasicMaterial({
      color: 0x1b161a,
      side: THREE.FrontSide,
      toneMapped: false,
    });

    const frameMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.84, 1.29, 0.14),
      frameMat
    );
    frameMesh.position.set(5.5, 1.85, 5.665);
    bakePenthouseMaterial(frameMesh, { color: 0x523b2e });

    const matBoard = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.20), matBoardMat);
    matBoard.position.set(5.5, 1.85, 5.588);
    matBoard.rotation.y = Math.PI;

    const artMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: createFallbackArtworkTexture(),
      side: THREE.FrontSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      toneMapped: false,
    });
    this.artworkMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.15), artMat);
    this.artworkMesh.position.set(5.5, 1.85, 5.58);
    this.artworkMesh.rotation.y = Math.PI;

    this.effectsGroup.add(frameMesh, matBoard, this.artworkMesh);
    this.setArtworkUrl('/assets/models/penthouse_artwork.jpg');
  }

  async setArtworkUrl(url) {
    if (!url || !this.artworkMesh) return false;
    try {
      const tex = await this.texLoader.loadAsync(url);
      tex.colorSpace = THREE.SRGBColorSpace;
      this.artworkMesh.material.map = tex;
      this.artworkMesh.material.needsUpdate = true;
      return true;
    } catch (_err) {
      return false;
    }
  }

  _rebuildAllRoomAnchorRings() {
    while (this.anchorsGroup.children.length > 0) {
      this.anchorsGroup.remove(this.anchorsGroup.children[0]);
    }
    this.anchorEntries.clear();

    for (const [id, anchor] of Object.entries(this.roomAnchors)) {
      this._createOrUpdateAnchorRing(id, anchor);
    }
  }

  _createOrUpdateAnchorRing(id, anchor) {
    if (!anchor || !Number.isFinite(anchor.x) || !Number.isFinite(anchor.z)) {
      return;
    }
    const existing = this.anchorEntries.get(id);
    if (existing) {
      this.anchorsGroup.remove(existing.group);
      this.anchorEntries.delete(id);
    }

    const group = new THREE.Group();
    const yPos = (anchor.y ?? 0) + 0.025;
    group.position.set(anchor.x, yPos, anchor.z);
    group.userData.lensRoomId = id;

    const discGeo = new THREE.CircleGeometry(0.35, 32);
    discGeo.rotateX(-Math.PI / 2);
    const discMat = new THREE.MeshBasicMaterial({
      color: 0xff8da1,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    const disc = new THREE.Mesh(discGeo, discMat);
    disc.userData.lensRoomId = id;

    const ringGeo = new THREE.RingGeometry(0.38, 0.45, 36);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffb685,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.userData.lensRoomId = id;

    group.add(disc, ring);
    this.anchorsGroup.add(group);
    this.anchorEntries.set(id, {
      id,
      group,
      disc,
      ring,
      phase: (this.anchorEntries.size * 0.67) % (Math.PI * 2),
    });
  }

  registerRoomAnchor(id, anchor) {
    if (!id || !anchor) return;
    const normalized = {
      x: Number(anchor.x ?? 0),
      y: Number(anchor.y ?? 0),
      z: Number(anchor.z ?? 0),
      yaw: Number(anchor.yaw ?? 0),
      floor:
        anchor.floor ||
        ((anchor.y ?? 0) < -1.8 ? 'b1' : (anchor.y ?? 0) > 2.1 ? 'p2' : 'p1'),
      label: anchor.label || id,
    };
    this.roomAnchors[id] = normalized;
    if (this.initialized) {
      this._createOrUpdateAnchorRing(id, normalized);
    }
  }

  setVisible(visible) {
    this.root.visible = Boolean(visible);
  }

  applyWorldEvent(ev) {
    if (!ev) return;
    if (typeof ev.rainSpeed === 'number') {
      this.rainSpeed = Math.max(0.15, ev.rainSpeed);
    }
    if (typeof ev.trafficDensity === 'number') {
      this.trafficDensity = Math.max(0.2, ev.trafficDensity);
    }
    if (Array.isArray(ev.windowTint) && ev.windowTint.length >= 3) {
      this.windowTint = ev.windowTint.slice(0, 3);
      if (this.rainLines && this.rainLines.material) {
        const r = THREE.MathUtils.clamp(0.68 * this.windowTint[0], 0.35, 1.0);
        const g = THREE.MathUtils.clamp(0.78 * this.windowTint[1], 0.40, 1.0);
        const b = THREE.MathUtils.clamp(0.95 * this.windowTint[2], 0.45, 1.0);
        this.rainLines.material.color.setRGB(r, g, b);
      }
      if (this.cycloramaMesh && this.cycloramaMesh.material) {
        const cr = THREE.MathUtils.clamp(0.78 + 0.22 * this.windowTint[0], 0.55, 1.0);
        const cg = THREE.MathUtils.clamp(0.78 + 0.22 * this.windowTint[1], 0.55, 1.0);
        const cb = THREE.MathUtils.clamp(0.78 + 0.22 * this.windowTint[2], 0.55, 1.0);
        this.cycloramaMesh.material.color.setRGB(cr, cg, cb);
      }
    }
  }

  notifyBroadcastUpdated() {
    if (this.root.visible && this.tvTex) {
      this.tvTex.needsUpdate = true;
    }
  }

  resolveWalkPosition(prevPos, nextPos) {
    const px = Number.isFinite(prevPos?.x) ? prevPos.x : -1.8;
    const py = Number.isFinite(prevPos?.y) ? prevPos.y : 0.0;
    const pz = Number.isFinite(prevPos?.z) ? prevPos.z : 2.2;

    let x = Number.isFinite(nextPos?.x) ? nextPos.x : px;
    let y = Number.isFinite(nextPos?.y) ? nextPos.y : py;
    let z = Number.isFinite(nextPos?.z) ? nextPos.z : pz;

    // Direct floor jump support (e.g. elevator to B1 or jump to room anchor)
    const explicitJump =
      Number.isFinite(nextPos?.y) && Math.abs(nextPos.y - py) > 1.45;
    const refY = explicitJump ? nextPos.y : py;

    // 1. Floor B1 Private Agent Ops & Holo Room
    if (refY < -1.8) {
      x = THREE.MathUtils.clamp(x, -5.2, 8.8);
      z = THREE.MathUtils.clamp(z, -4.5, 4.8);
      y = -4.0;
      return { x, y, z, floor: 'b1' };
    }

    // Explicit teleport directly onto mid-stair landing anchor (4.3, 1.8, 2.7)
    if (explicitJump && nextPos.y > 0.45 && nextPos.y < 3.15) {
      return {
        x,
        y: nextPos.y,
        z,
        floor: nextPos.y >= 1.75 ? 'p2' : 'p1',
      };
    }

    // 2. Spiral Walnut Staircase solver around (4.2, 1.2)
    // Matches penthouse_master.glb treads: SW base (140 deg -> y=0.0) sweeping through S & E up to NE top (-65 deg -> y=3.6)
    const stairCx = 4.2;
    const stairCz = 1.2;
    const sdx = x - stairCx;
    const sdz = z - stairCz;
    const stairDist = Math.hypot(sdx, sdz);
    const wasOnStairs = !explicitJump && py > 0.06 && py < 3.54;

    if (stairDist < 2.15 || wasOnStairs) {
      const deg = THREE.MathUtils.radToDeg(Math.atan2(sdz, sdx));
      const uwDeg = deg < -118 ? deg + 360 : deg;
      const stairFrac = THREE.MathUtils.clamp((140.0 - uwDeg) / 205.0, 0.0, 1.0);
      const rampY = stairFrac * 3.6;

      if (wasOnStairs || Math.abs(rampY - refY) < 1.38) {
        if (wasOnStairs) {
          const stepHoriz = Math.hypot(x - px, z - pz);
          const blend = THREE.MathUtils.clamp(stepHoriz * 2.6, 0.0, 1.0);
          y = THREE.MathUtils.lerp(py, rampY, blend);
          if (stairFrac <= 0.01 && stairDist >= 1.75 && stepHoriz > 1e-4) y = 0.0;
          if (stairFrac >= 0.99 && z <= -0.45 && stepHoriz > 1e-4) y = 3.6;
        } else {
          y = rampY;
        }

        // Keep walker safely inside the curved stair balustrade while mid-climb
        if (y > 0.42 && y < 3.18 && stairDist > 1.95) {
          const clampScale = 1.95 / Math.max(stairDist, 1e-5);
          x = stairCx + sdx * clampScale;
          z = stairCz + sdz * clampScale;
        }
        // Prevent walking into central stair core column (radius 0.42m)
        if (stairDist < 0.54 && stairDist > 1e-5) {
          const pushScale = 0.54 / stairDist;
          x = stairCx + sdx * pushScale;
          z = stairCz + sdz * pushScale;
        }
        return {
          x,
          y,
          z,
          floor: y > 2.1 ? 'p2' : 'p1',
        };
      }
    }

    // 3. P2 Upper Mezzanine (L-shaped deck: East Wing x ∈ [1.2, 9.0], z ∈ [-5.7, 5.2] + North Studio x ∈ [-5.8, 1.2], z ∈ [-5.7, -2.45])
    if (refY > 2.4) {
      y = 3.6;
      x = THREE.MathUtils.clamp(x, -5.8, 9.0);
      z = THREE.MathUtils.clamp(z, -5.7, 5.2);

      // Clamp cleanly against the double-height Rain Lounge atrium glass railing
      if (x < 1.2 && z > -2.45) {
        if (px >= 1.18 && pz > -2.45) {
          x = 1.2;
        } else if (pz <= -2.43 && px < 1.2) {
          z = -2.45;
        } else {
          const distToEastRail = 1.2 - x;
          const distToNorthRail = z - -2.45;
          if (distToEastRail <= distToNorthRail) {
            x = 1.2;
          } else {
            z = -2.45;
          }
        }
      }

      // Guard P2 stairwell opening on South/West edges where lower stair treads sit far below P2
      if (stairDist < 1.88 && z > 0.35) {
        const push = 1.88 / Math.max(stairDist, 1e-5);
        x = stairCx + sdx * push;
        z = stairCz + sdz * push;
      }

      return { x, y, z, floor: 'p2' };
    }

    // 4. P1 Main Floor + Sky-Terrace Balcony
    y = 0.0;
    x = THREE.MathUtils.clamp(x, -13.0, 9.0);
    if (x < -9.3) {
      if (px >= -9.3 && (pz < -5.2 || pz > 4.2)) {
        x = -9.3;
        z = THREE.MathUtils.clamp(z, -5.7, 5.5);
      } else {
        z = THREE.MathUtils.clamp(z, -5.2, 4.2);
      }
    } else {
      z = THREE.MathUtils.clamp(z, -5.7, 5.5);
    }

    return { x, y, z, floor: 'p1' };
  }

  findNearestRoomAnchor(pos, maxDist = 3.2) {
    if (!pos) return null;
    const px = pos.x ?? 0;
    const py = pos.y ?? 0;
    const pz = pos.z ?? 0;
    const posFloor =
      pos.floor || (py < -1.8 ? 'b1' : py > 2.1 ? 'p2' : 'p1');

    let best = null;
    let bestDist = maxDist;

    for (const [id, anchor] of Object.entries(this.roomAnchors)) {
      const ay = anchor.y ?? 0;
      const sameFloor =
        anchor.floor === posFloor || Math.abs(py - ay) <= 1.25;
      if (!sameFloor) continue;

      const d = Math.hypot(px - anchor.x, (py - ay) * 0.65, pz - anchor.z);
      if (d <= bestDist) {
        bestDist = d;
        best = { id, anchor, dist: d };
      }
    }

    return best;
  }

  _detectFormat(spec) {
    if (spec.format) {
      return String(spec.format).toLowerCase().replace(/^\./, '');
    }
    const candidate = String(spec.fileName || spec.url || '')
      .split('?')[0]
      .split('#')[0]
      .toLowerCase();
    const match = candidate.match(/\.([a-z0-9]+)$/);
    return match ? match[1] : 'glb';
  }

  _syncSelectionRing(rec) {
    if (!rec) {
      this.selectionRing.visible = false;
      return;
    }
    this.selectionRing.visible = true;
    this.selectionRing.position.set(rec.x, rec.y + 0.028, rec.z);
    const ringScale = Math.max(0.55, (rec.baseRadius || 0.5) * rec.scale * 1.85);
    this.selectionRing.scale.set(ringScale, 1, ringScale);
  }

  _serializeProp(rec) {
    if (!rec) return null;
    return {
      id: rec.id,
      assetId: rec.assetId,
      label: rec.label,
      url: rec.url,
      format: rec.format,
      x: rec.x,
      y: rec.y,
      z: rec.z,
      rotY: rec.rotY,
      scale: rec.scale,
      floor: rec.floor,
    };
  }

  async loadAndSpawnProp(spec = {}) {
    const id =
      spec.id ||
      `prop_${spec.assetId || 'custom'}_${Date.now().toString(36)}_${this._propCounter++}`;
    const format = this._detectFormat(spec);
    const assetId = spec.assetId || id;
    const label = spec.label || assetId.replace(/_/g, ' ');
    const url = spec.url || '';

    if (this.propsMap.has(id)) {
      const prev = this.propsMap.get(id);
      this.propsGroup.remove(prev.group);
      this.propsMap.delete(id);
    }

    let loadedObject = null;
    try {
      if (!url) {
        throw new Error('Missing model URL');
      }
      if (format === 'obj') {
        loadedObject = await this.objLoader.loadAsync(url);
      } else if (format === 'stl') {
        const geo = await this.stlLoader.loadAsync(url);
        loadedObject = new THREE.Mesh(geo);
      } else if (format === 'ply') {
        const geo = await this.plyLoader.loadAsync(url);
        loadedObject = new THREE.Mesh(geo);
      } else {
        const gltf = await this.gltfLoader.loadAsync(url);
        loadedObject = gltf.scene || gltf.scenes?.[0];
      }
      if (!loadedObject) {
        throw new Error('Empty 3D model');
      }
    } catch (_err) {
      loadedObject = buildFallbackPropGeometry(assetId);
    }

    // Center X/Z, anchor bottom cleanly at y = 0, and optionally normalize max dimension to 1.25m
    loadedObject.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(loadedObject);
    const normGroup = new THREE.Group();
    normGroup.add(loadedObject);

    let baseRadius = 0.5;
    if (!box.isEmpty()) {
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z, 1e-4);

      loadedObject.position.x -= center.x;
      loadedObject.position.y -= box.min.y;
      loadedObject.position.z -= center.z;

      let normScale = 1.0;
      if (spec.autoNormalize || maxDim > 18.0 || maxDim < 0.05) {
        normScale = 1.25 / maxDim;
        normGroup.scale.setScalar(normScale);
      }
      baseRadius = THREE.MathUtils.clamp(
        Math.hypot(size.x * normScale, size.z * normScale) * 0.5,
        0.28,
        2.2
      );
    }

    normGroup.traverse((child) => {
      if (child.isMesh) {
        bakePenthouseMaterial(child);
        child.userData.propId = id;
      }
    });

    const x = Number.isFinite(spec.x) ? Number(spec.x) : -2.0;
    const y = Number.isFinite(spec.y) ? Number(spec.y) : 0.0;
    const z = Number.isFinite(spec.z) ? Number(spec.z) : 1.2;
    const rotY = Number.isFinite(spec.rotY) ? Number(spec.rotY) : 0.0;
    const scale =
      Number.isFinite(spec.scale) && Number(spec.scale) > 0
        ? Number(spec.scale)
        : Number(spec.defaultScale || 1.0);
    const floor = spec.floor || (y < -1.8 ? 'b1' : y > 2.1 ? 'p2' : 'p1');

    const propGroup = new THREE.Group();
    propGroup.add(normGroup);
    propGroup.position.set(x, y, z);
    propGroup.rotation.y = rotY;
    propGroup.scale.setScalar(scale);
    propGroup.userData.propId = id;

    this.propsGroup.add(propGroup);

    const rec = {
      id,
      assetId,
      label,
      url,
      format,
      x,
      y,
      z,
      rotY,
      scale,
      floor,
      baseRadius,
      normGroup,
      group: propGroup,
    };
    this.propsMap.set(id, rec);

    if (this.selectedPropId === id) {
      this._syncSelectionRing(rec);
    }

    return this._serializeProp(rec);
  }

  selectProp(propId) {
    if (!propId || !this.propsMap.has(propId)) {
      this.selectedPropId = null;
      this.selectionRing.visible = false;
      return null;
    }
    this.selectedPropId = propId;
    const rec = this.propsMap.get(propId);
    this._syncSelectionRing(rec);
    return this._serializeProp(rec);
  }

  getSelectedProp() {
    if (!this.selectedPropId || !this.propsMap.has(this.selectedPropId)) {
      return null;
    }
    return this._serializeProp(this.propsMap.get(this.selectedPropId));
  }

  transformSelectedProp({
    dx = 0,
    dy = 0,
    dz = 0,
    dRotY = 0,
    scaleFactor = 1,
  } = {}) {
    if (!this.selectedPropId || !this.propsMap.has(this.selectedPropId)) {
      return null;
    }
    const rec = this.propsMap.get(this.selectedPropId);
    rec.x += Number(dx) || 0;
    rec.y += Number(dy) || 0;
    rec.z += Number(dz) || 0;
    rec.rotY += Number(dRotY) || 0;
    if (Number.isFinite(scaleFactor) && scaleFactor > 0) {
      rec.scale = THREE.MathUtils.clamp(rec.scale * scaleFactor, 0.12, 8.0);
    }
    rec.floor = rec.y < -1.8 ? 'b1' : rec.y > 2.1 ? 'p2' : 'p1';

    rec.group.position.set(rec.x, rec.y, rec.z);
    rec.group.rotation.y = rec.rotY;
    rec.group.scale.setScalar(rec.scale);
    this._syncSelectionRing(rec);

    return this._serializeProp(rec);
  }

  duplicateSelectedProp() {
    if (!this.selectedPropId || !this.propsMap.has(this.selectedPropId)) {
      return null;
    }
    const src = this.propsMap.get(this.selectedPropId);
    const newId = `prop_${src.assetId}_${Date.now().toString(36)}_${this._propCounter++}`;

    const clonedNorm = src.normGroup.clone(true);
    clonedNorm.traverse((child) => {
      if (child.isMesh) {
        child.userData = { ...child.userData, propId: newId };
      }
    });

    const resolved = this.resolveWalkPosition(
      { x: src.x, y: src.y, z: src.z },
      { x: src.x + 0.65, y: src.y, z: src.z + 0.35 }
    );

    const propGroup = new THREE.Group();
    propGroup.add(clonedNorm);
    propGroup.position.set(resolved.x, src.y, resolved.z);
    propGroup.rotation.y = src.rotY;
    propGroup.scale.setScalar(src.scale);
    propGroup.userData.propId = newId;

    this.propsGroup.add(propGroup);

    const rec = {
      id: newId,
      assetId: src.assetId,
      label: src.label,
      url: src.url,
      format: src.format,
      x: resolved.x,
      y: src.y,
      z: resolved.z,
      rotY: src.rotY,
      scale: src.scale,
      floor: src.floor,
      baseRadius: src.baseRadius,
      normGroup: clonedNorm,
      group: propGroup,
    };
    this.propsMap.set(newId, rec);
    return this.selectProp(newId);
  }

  deleteSelectedProp() {
    if (!this.selectedPropId || !this.propsMap.has(this.selectedPropId)) {
      return null;
    }
    const deletedId = this.selectedPropId;
    const rec = this.propsMap.get(deletedId);
    this.propsGroup.remove(rec.group);
    this.propsMap.delete(deletedId);
    this.selectedPropId = null;
    this.selectionRing.visible = false;
    return deletedId;
  }

  exportProps() {
    const list = [];
    for (const rec of this.propsMap.values()) {
      list.push({
        id: rec.id,
        assetId: rec.assetId,
        label: rec.label,
        url: rec.url,
        format: rec.format,
        x: Number(rec.x.toFixed(3)),
        y: Number(rec.y.toFixed(3)),
        z: Number(rec.z.toFixed(3)),
        rotY: Number(rec.rotY.toFixed(4)),
        scale: Number(rec.scale.toFixed(3)),
        floor: rec.floor,
      });
    }
    return list;
  }

  raycastProps(raycaster) {
    if (!this.root.visible || !raycaster || this.propsGroup.children.length === 0) {
      return null;
    }
    const hits = raycaster.intersectObjects(this.propsGroup.children, true);
    for (const hit of hits) {
      let cur = hit.object;
      while (cur) {
        if (cur.userData && cur.userData.propId) {
          return cur.userData.propId;
        }
        cur = cur.parent;
      }
    }
    return null;
  }

  raycastLensAnchors(raycaster) {
    if (!this.root.visible || !raycaster || this.anchorsGroup.children.length === 0) {
      return null;
    }
    const hits = raycaster.intersectObjects(this.anchorsGroup.children, true);
    for (const hit of hits) {
      let cur = hit.object;
      while (cur) {
        if (cur.userData && cur.userData.lensRoomId) {
          return cur.userData.lensRoomId;
        }
        cur = cur.parent;
      }
    }
    return null;
  }

  raycastWalkable(raycaster) {
    if (!this.root.visible || !raycaster || this.shellGroup.children.length === 0) {
      return null;
    }
    const hits = raycaster.intersectObjects(this.shellGroup.children, true);
    let fallbackPt = null;

    for (const hit of hits) {
      if (!hit.face || !hit.object) continue;
      this._normalMatrix.getNormalMatrix(hit.object.matrixWorld);
      this._worldNormal
        .copy(hit.face.normal)
        .applyMatrix3(this._normalMatrix)
        .normalize();

      if (this._worldNormal.y > 0.55) {
        const hy = hit.point.y;
        // Skip roof slabs and B1 ceiling slab top face
        if (hy > 5.8 || (hy > -0.7 && hy < -0.25)) continue;

        const isP1Floor = hy >= -0.16 && hy <= 0.14;
        const isP2Floor = hy >= 3.42 && hy <= 3.74;
        const isB1Floor = hy >= -4.18 && hy <= -3.84;
        const isStairTread =
          Math.hypot(hit.point.x - 4.2, hit.point.z - 1.2) < 2.15 &&
          hy >= -0.1 &&
          hy <= 3.74;

        const pt = hit.point.clone();
        pt.point = pt;
        pt.normal = this._worldNormal.clone();
        pt.distance = hit.distance;
        pt.floor = pt.y < -1.8 ? 'b1' : pt.y > 2.1 ? 'p2' : 'p1';

        if (isP1Floor || isP2Floor || isB1Floor || isStairTread) {
          return pt;
        }
        if (!fallbackPt) {
          fallbackPt = pt;
        }
      }
    }
    return fallbackPt;
  }

  update(time, dt) {
    if (!this.root.visible) return;
    const safeDt = Math.min(Math.max(dt || 0.016, 0.0), 0.1);

    // 1. Falling 3D rain streaks outside West & North glass and Sky Balcony
    if (this.rainLines) {
      const posAttr = this.rainLines.geometry.attributes.position;
      const arr = posAttr.array;
      const rainVelScale = this.rainSpeed;

      for (let i = 0; i < this.rainDrops.length; i++) {
        const drop = this.rainDrops[i];
        drop.y -= drop.speed * rainVelScale * safeDt;
        if (drop.y < -2.3) {
          drop.y = 11.0 + Math.random() * 1.4;
        }
        const base = i * 6;
        arr[base] = drop.x;
        arr[base + 1] = drop.y;
        arr[base + 2] = drop.z;
        arr[base + 3] = drop.x + drop.slantX;
        arr[base + 4] = drop.y + drop.len;
        arr[base + 5] = drop.z + drop.slantZ;
      }
      posAttr.needsUpdate = true;
    }

    // 2. Gliding exterior skyway spinner light pods
    const podSpeedScale = 0.45 + 0.65 * this.trafficDensity;
    for (const pod of this.skywayPods) {
      pod.travel += pod.dir * pod.speed * podSpeedScale * safeDt;
      if (pod.travel > 28.0) pod.travel = -28.0;
      if (pod.travel < -28.0) pod.travel = 28.0;

      const bobY = pod.baseY + Math.sin(time * 0.9 + pod.phase) * 0.14;
      if (pod.isWestCorridor) {
        pod.group.position.set(pod.laneDepth, bobY, pod.travel);
      } else {
        pod.group.position.set(pod.travel, bobY, pod.laneDepth);
      }
    }

    // 3. Gently rotating B1 3D Hologram City + counter-rotating radar rings
    if (this.holoCityGroup) {
      this.holoCityGroup.rotation.y = time * 0.22;
      if (this.holoRadarRingInner) {
        this.holoRadarRingInner.rotation.y = time * 0.55;
      }
      if (this.holoRadarRingOuter) {
        this.holoRadarRingOuter.rotation.y = -time * 0.85;
      }
    }

    // 4. Subtle volumetric light shaft breathing
    for (const item of this.lightShaftMeshes) {
      item.mesh.material.opacity =
        item.baseOpacity * (0.9 + 0.1 * Math.sin(time * 1.2 + item.phase));
    }

    // 5. Pulsing Flow Lens anchor rings
    for (const entry of this.anchorEntries.values()) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 2.1 + entry.phase);
      entry.ring.material.opacity = 0.42 + 0.26 * pulse;
      entry.disc.material.opacity = 0.11 + 0.10 * pulse;
      const s = 0.96 + 0.06 * pulse;
      entry.ring.scale.set(s, s, s);
    }

    // 6. Pulsing amber prop selection ring
    if (this.selectionRing.visible) {
      const p = 0.5 + 0.5 * Math.sin(time * 3.4);
      this.selectionRing.userData.outerRing.material.opacity = 0.68 + 0.28 * p;
      this.selectionRing.userData.innerDisc.material.opacity = 0.14 + 0.12 * p;
    }
  }
}
