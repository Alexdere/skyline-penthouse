/**
 * Skyline Penthouse v4 — Client-Side Studio Asset Ingestion, Persistence & Work Desk Layer.
 *
 * Operates seamlessly against `/api/studio/*` (Depth Anything V2 ONNX + BRIA RMBG-2.0 +
 * Trimesh + Blender 4.0) with automatic zero-error client-side fallback (`localStorage` +
 * `IndexedDB` binary blobs + HTML5 `<canvas>` depth/cutout synthesis) when running inside
 * a restricted preview proxy.
 */

const STORAGE_KEY = 'skyline_sanctuary_v4';
const IDB_NAME = 'skyline_studio_blobs';
const IDB_STORE = 'blobs';
const IDB_VERSION = 1;

export const DEFAULT_WORK_NOTES =
  '### Night Studio Scratchpad\n- Welcome home. Sketch ideas, world events, or B1 agent directives here.\n';

const MODEL_EXTS = new Set(['.glb', '.gltf', '.obj', '.stl', '.ply', '.fbx', '.blend', '.dae']);
const CLIENT_WEBGL_MODEL_EXTS = new Set(['.glb', '.gltf', '.obj', '.stl', '.ply']);

const MODEL_MIME_BY_EXT = {
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.obj': 'text/plain',
  '.stl': 'application/octet-stream',
  '.ply': 'application/octet-stream',
};

export const CLIENT_FALLBACK_TOOLS = {
  depthAnythingV2: {
    ready: true,
    mode: 'client',
    label: 'Canvas Architectural Depth Synth (Client)',
  },
  briaRmbg2: {
    ready: true,
    mode: 'client',
    label: 'Canvas Chroma-Flood Cutout & 2.5D Relief (Client)',
  },
  trimeshGlb: {
    ready: true,
    mode: 'client',
    label: 'WebGL GLTF / OBJ / STL / PLY Loader (Client)',
  },
  blenderHeadless: {
    ready: false,
    mode: 'client',
    label: 'Blender 4.0 (.fbx/.blend requires local server)',
  },
};

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function slugify(raw, fallback = 'custom_asset') {
  const s = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  return s || fallback;
}

function getExtension(filename = '') {
  const clean = String(filename || '').trim();
  const idx = clean.lastIndexOf('.');
  return idx >= 0 ? clean.slice(idx).toLowerCase() : '';
}

function humanizeFilename(filename = '') {
  const ext = getExtension(filename);
  const stem = ext ? filename.slice(0, -ext.length) : filename;
  const spaced = stem.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!spaced) return 'Custom Asset';
  return spaced.replace(/\b[a-z]/g, (ch) => ch.toUpperCase()).slice(0, 48);
}

function createDefaultState() {
  return {
    customRooms: [],
    customCast: [],
    placedProps: [],
    customArtworkUrl: null,
    customArtworkBlobKey: null,
    workNotes: DEFAULT_WORK_NOTES,
  };
}

function normalizeState(raw) {
  const base = createDefaultState();
  if (!raw || typeof raw !== 'object') return base;
  return {
    ...base,
    customRooms: Array.isArray(raw.customRooms) ? raw.customRooms.map((r) => enrichRoomSchema(r)) : [],
    customCast: Array.isArray(raw.customCast) ? raw.customCast.map((c) => enrichCastSchema(c)) : [],
    placedProps: Array.isArray(raw.placedProps) ? raw.placedProps.map((p) => ({ ...p })) : [],
    customArtworkUrl:
      raw.customArtworkUrl === null || typeof raw.customArtworkUrl === 'string'
        ? raw.customArtworkUrl
        : null,
    customArtworkBlobKey:
      typeof raw.customArtworkBlobKey === 'string' ? raw.customArtworkBlobKey : null,
    workNotes: typeof raw.workNotes === 'string' ? raw.workNotes : DEFAULT_WORK_NOTES,
  };
}

function defaultReturnPortalForFloor(floorGroup = 'p1', anchor = {}) {
  const explicitTarget = typeof anchor?.returnRoom === 'string' ? anchor.returnRoom : null;
  if (floorGroup === 'p2') {
    return {
      target: explicitTarget || 'night_studio',
      label: 'Return to Night Studio',
      hint: 'P2 Mezzanine Suite',
      u: 0.16,
      v: 0.24,
      kind: 'walk',
    };
  }
  if (floorGroup === 'b1') {
    return {
      target: explicitTarget || 'agent_ops',
      label: 'Return to B1 Agent Ops',
      hint: 'Floor B1 Sub-Level',
      u: 0.16,
      v: 0.24,
      kind: 'elevator',
    };
  }
  return {
    target: explicitTarget || 'rain_lounge',
    label: 'Return to Rain Lounge',
    hint: 'Main P1 Sanctuary',
    u: 0.16,
    v: 0.24,
    kind: 'walk',
  };
}

function enrichRoomSchema(room) {
  if (!room || typeof room !== 'object') return room;
  const floorGroup = ['p1', 'p2', 'b1'].includes(room.floorGroup) ? room.floorGroup : 'p1';
  const floorLabels = { p1: 'P1 · Custom', p2: 'P2 · Custom', b1: 'B1 · Custom' };
  const returnPortal = defaultReturnPortalForFloor(floorGroup, room.anchor);
  return {
    id: room.id,
    label: room.label || 'Custom Room',
    shortLabel: room.shortLabel || String(room.label || room.id || 'Custom').slice(0, 16),
    floor: room.floor || floorLabels[floorGroup],
    floorGroup,
    surface: room.surface || 'carpet',
    subtitle: room.subtitle || 'Custom imported sanctuary view',
    colorUrl: room.colorUrl,
    depthUrl: room.depthUrl,
    fov: Number.isFinite(room.fov) ? room.fov : 60,
    nearDist: Number.isFinite(room.nearDist) ? room.nearDist : 1.5,
    farDist: Number.isFinite(room.farDist) ? room.farDist : 8.2,
    depthGamma: Number.isFinite(room.depthGamma) ? room.depthGamma : 1.05,
    gridW: Number.isFinite(room.gridW) ? room.gridW : 48,
    gridH: Number.isFinite(room.gridH) ? room.gridH : 27,
    grid: Array.isArray(room.grid) ? room.grid : null,
    anchor: room.anchor && typeof room.anchor === 'object' ? room.anchor : {},
    nextRoom: room.nextRoom ?? returnPortal.target,
    prevRoom: room.prevRoom ?? returnPortal.target,
    rainZones: Array.isArray(room.rainZones) ? room.rainZones : [],
    portals:
      Array.isArray(room.portals) && room.portals.length > 0 ? room.portals : [returnPortal],
    residents: Array.isArray(room.residents) ? room.residents : [],
    castPlacements: Array.isArray(room.castPlacements) ? room.castPlacements : [],
    followSlots: room.followSlots || {
      companion: { footU: 0.56, footV: 0.11, worldHeight: 1.48, forwardPull: 0.28 },
      pet: { footU: 0.42, footV: 0.13, worldHeight: 0.48, forwardPull: 0.25 },
    },
    ...(room.colorBlobKey ? { colorBlobKey: room.colorBlobKey } : {}),
    ...(room.depthBlobKey ? { depthBlobKey: room.depthBlobKey } : {}),
  };
}

function enrichCastSchema(cast) {
  if (!cast || typeof cast !== 'object') return cast;
  const kind = ['companion', 'assistant', 'agent', 'pet'].includes(cast.kind)
    ? cast.kind
    : 'companion';
  const avatarUrl = cast.avatarUrl || cast.avatar || cast.image || '';
  return {
    ...cast,
    id: cast.id,
    name: cast.name || 'Companion',
    role: cast.role || (kind === 'pet' ? 'Penthouse Pet' : 'Companion'),
    kind,
    defaultRoom: cast.defaultRoom || 'rain_lounge',
    canFollow: cast.canFollow !== false,
    image: cast.image,
    depth: cast.depth,
    avatarUrl,
    avatar: avatarUrl,
    aspect: Number.isFinite(cast.aspect) ? cast.aspect : 0.42,
    shellPos: cast.shellPos && typeof cast.shellPos === 'object' ? cast.shellPos : {},
  };
}

/**
 * Lightweight IndexedDB blob store with automatic in-memory fallback if storage is restricted.
 */
class StudioBlobStore {
  constructor() {
    this.dbPromise = null;
    this.memoryFallback = new Map();
    this.objectUrlCache = new Map();
  }

  _openDb() {
    if (this.dbPromise) return this.dbPromise;
    if (typeof indexedDB === 'undefined') {
      this.dbPromise = Promise.resolve(null);
      return this.dbPromise;
    }
    this.dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(IDB_NAME, IDB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
        req.onblocked = () => resolve(null);
      } catch (_err) {
        resolve(null);
      }
    });
    return this.dbPromise;
  }

  async putBlob(key, data, mimeType = 'application/octet-stream') {
    const blob =
      data instanceof Blob ? data : new Blob([data], { type: mimeType || 'application/octet-stream' });

    const prevUrl = this.objectUrlCache.get(key);
    if (prevUrl) {
      try {
        URL.revokeObjectURL(prevUrl);
      } catch (_e) {
        // Ignore revoke errors
      }
      this.objectUrlCache.delete(key);
    }

    this.memoryFallback.set(key, blob);
    const db = await this._openDb();
    if (!db) return blob;

    await new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put({ blob, mimeType: blob.type || mimeType, ts: Date.now() }, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
        tx.onabort = () => resolve(false);
      } catch (_err) {
        resolve(false);
      }
    });
    return blob;
  }

  async getBlob(key) {
    if (!key) return null;
    if (this.memoryFallback.has(key)) {
      return this.memoryFallback.get(key);
    }
    const db = await this._openDb();
    if (!db) return null;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = () => {
          const val = req.result;
          if (!val) {
            resolve(null);
            return;
          }
          let blob = null;
          if (val instanceof Blob) {
            blob = val;
          } else if (val.blob instanceof Blob) {
            blob = val.blob;
          } else if (val.blob instanceof ArrayBuffer || ArrayBuffer.isView(val.blob)) {
            blob = new Blob([val.blob], { type: val.mimeType || 'application/octet-stream' });
          } else if (val instanceof ArrayBuffer || ArrayBuffer.isView(val)) {
            blob = new Blob([val], { type: 'application/octet-stream' });
          }
          if (blob) {
            this.memoryFallback.set(key, blob);
          }
          resolve(blob);
        };
        req.onerror = () => resolve(null);
      } catch (_err) {
        resolve(null);
      }
    });
  }

  async getObjectUrl(key) {
    if (!key) return null;
    if (this.objectUrlCache.has(key)) {
      return this.objectUrlCache.get(key);
    }
    const blob = await this.getBlob(key);
    if (!blob || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
      return null;
    }
    const url = URL.createObjectURL(blob);
    this.objectUrlCache.set(key, url);
    return url;
  }

  async deleteBlob(key) {
    if (!key) return;
    const prevUrl = this.objectUrlCache.get(key);
    if (prevUrl) {
      try {
        URL.revokeObjectURL(prevUrl);
      } catch (_e) {
        // Ignore
      }
      this.objectUrlCache.delete(key);
    }
    this.memoryFallback.delete(key);
    const db = await this._openDb();
    if (!db) return;
    await new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_err) {
        resolve(false);
      }
    });
  }
}

// ---------------------------------------------------------------------------
// File reading & HTML5 <canvas> image processing utilities
// ---------------------------------------------------------------------------

function readBlobAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('Failed to read file as DataURL'));
    reader.readAsDataURL(file);
  });
}

function loadImageFromFile(fileOrBlob) {
  return new Promise((resolve, reject) => {
    const tempUrl = URL.createObjectURL(fileOrBlob);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      URL.revokeObjectURL(tempUrl);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(tempUrl);
      reject(err || new Error('Failed to decode uploaded image'));
    };
    img.src = tempUrl;
  });
}

function canvasToBlob(canvas, mimeType = 'image/jpeg', quality = 0.92) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
          return;
        }
        try {
          const dataUrl = canvas.toDataURL(mimeType, quality);
          fetch(dataUrl)
            .then((r) => r.blob())
            .then(resolve)
            .catch(reject);
        } catch (err) {
          reject(err);
        }
      },
      mimeType,
      quality
    );
  });
}

function createCoverCanvas(img, targetW, targetH) {
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const srcW = Math.max(1, img.naturalWidth || img.width);
  const srcH = Math.max(1, img.naturalHeight || img.height);
  const srcRatio = srcW / srcH;
  const dstRatio = targetW / targetH;

  let drawW;
  let drawH;
  if (srcRatio > dstRatio) {
    drawH = targetH;
    drawW = drawH * srcRatio;
  } else {
    drawW = targetW;
    drawH = drawW / srcRatio;
  }
  const offsetX = (targetW - drawW) * 0.5;
  const offsetY = (targetH - drawH) * 0.5;
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  return { canvas, ctx };
}

/**
 * Multi-pass separable O(W*H) sliding-window box blur approximating a true 2D Gaussian kernel.
 */
function separableBoxBlur(field, w, h, radius, passes = 3) {
  if (radius <= 0 || w <= 1 || h <= 1) return field;
  let src = new Float32Array(field);
  let tmp = new Float32Array(field.length);
  const invWindow = 1.0 / (radius * 2 + 1);

  for (let p = 0; p < passes; p++) {
    // Horizontal pass
    for (let y = 0; y < h; y++) {
      const rowOffset = y * w;
      let sum = 0;
      for (let k = -radius; k <= radius; k++) {
        sum += src[rowOffset + clamp(k, 0, w - 1)];
      }
      for (let x = 0; x < w; x++) {
        tmp[rowOffset + x] = sum * invWindow;
        const leftIdx = clamp(x - radius, 0, w - 1);
        const rightIdx = clamp(x + radius + 1, 0, w - 1);
        sum += src[rowOffset + rightIdx] - src[rowOffset + leftIdx];
      }
    }

    // Vertical pass
    for (let x = 0; x < w; x++) {
      let sum = 0;
      for (let k = -radius; k <= radius; k++) {
        sum += tmp[clamp(k, 0, h - 1) * w + x];
      }
      for (let y = 0; y < h; y++) {
        src[y * w + x] = sum * invWindow;
        const topIdx = clamp(y - radius, 0, h - 1);
        const botIdx = clamp(y + radius + 1, 0, h - 1);
        sum += tmp[botIdx * w + x] - tmp[topIdx * w + x];
      }
    }
  }
  return src;
}

/**
 * Synthesizes an architectural perspective + luminance 3D depth map (`768x432` PNG + `48x27` float grid).
 * Depth convention in `depthWorld.js`: `1.0` = `nearDist` (foreground floor/walls), `0.0` = `farDist` (windows/recess).
 */
async function synthesizeRoomClient(img) {
  const OUT_W = 1600;
  const OUT_H = 900;
  const DEPTH_W = 768;
  const DEPTH_H = 432;
  const WORK_W = 384;
  const WORK_H = 216;
  const GRID_W = 48;
  const GRID_H = 27;

  const { canvas: colorCanvas } = createCoverCanvas(img, OUT_W, OUT_H);
  const colorBlob = await canvasToBlob(colorCanvas, 'image/jpeg', 0.92);

  // Downsample color onto working buffer to extract smooth architectural luminance & window cues
  const workColorCanvas = document.createElement('canvas');
  workColorCanvas.width = WORK_W;
  workColorCanvas.height = WORK_H;
  const wCtx = workColorCanvas.getContext('2d', { willReadFrequently: true });
  wCtx.imageSmoothingEnabled = true;
  wCtx.imageSmoothingQuality = 'high';
  wCtx.drawImage(colorCanvas, 0, 0, WORK_W, WORK_H);
  const rgba = wCtx.getImageData(0, 0, WORK_W, WORK_H).data;

  const rawDepth = new Float32Array(WORK_W * WORK_H);
  for (let y = 0; y < WORK_H; y++) {
    const ny = y / (WORK_H - 1); // 0 = top ceiling, 1 = bottom foreground floor
    const floorRamp = ny > 0.42 ? Math.pow((ny - 0.42) / 0.58, 1.22) : 0.0;
    const ceilingRamp = ny < 0.24 ? 0.28 * Math.pow((0.24 - ny) / 0.24, 1.45) : 0.0;
    const windowBand = Math.exp(-Math.pow((ny - 0.38) / 0.22, 2));

    for (let x = 0; x < WORK_W; x++) {
      const nx = x / (WORK_W - 1);
      const idx = y * WORK_W + x;
      const p = idx * 4;
      const r = rgba[p] / 255.0;
      const g = rgba[p + 1] / 255.0;
      const b = rgba[p + 2] / 255.0;

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const coolGlassCue = clamp((b - r) * 0.65 + lum * 0.45, 0.0, 1.0) * windowBand;
      const warmForegroundCue = clamp((r - b) * 0.45 + (0.65 - Math.abs(lum - 0.42)) * 0.3, 0.0, 1.0);

      // Gentle side-wall architectural corridor wrap
      const sideDist = Math.abs(nx * 2.0 - 1.0);
      const sideWall = 0.21 * Math.pow(sideDist, 1.75) * (1.0 - 0.35 * floorRamp);

      let d =
        0.18 +
        0.72 * floorRamp +
        ceilingRamp +
        sideWall +
        0.13 * warmForegroundCue * (0.35 + 0.65 * ny) -
        0.22 * coolGlassCue;

      rawDepth[idx] = clamp(d, 0.0, 1.0);
    }
  }

  // Gaussian-like multi-pass separable box blur to eliminate sharp silhouette cliffs
  const blurred = separableBoxBlur(rawDepth, WORK_W, WORK_H, 7, 3);

  let minD = Infinity;
  let maxD = -Infinity;
  for (let i = 0; i < blurred.length; i++) {
    if (blurred[i] < minD) minD = blurred[i];
    if (blurred[i] > maxD) maxD = blurred[i];
  }
  const span = Math.max(maxD - minD, 1e-4);

  const workDepthCanvas = document.createElement('canvas');
  workDepthCanvas.width = WORK_W;
  workDepthCanvas.height = WORK_H;
  const wdCtx = workDepthCanvas.getContext('2d');
  const wdImg = wdCtx.createImageData(WORK_W, WORK_H);
  const wdData = wdImg.data;

  for (let i = 0; i < blurred.length; i++) {
    const norm = clamp(0.04 + 0.92 * ((blurred[i] - minD) / span), 0.0, 1.0);
    blurred[i] = norm;
    const u8 = Math.round(norm * 255);
    const p = i * 4;
    wdData[p] = u8;
    wdData[p + 1] = u8;
    wdData[p + 2] = u8;
    wdData[p + 3] = 255;
  }
  wdCtx.putImageData(wdImg, 0, 0);

  // Upscale smoothly to 768x432 depth PNG
  const depthCanvas = document.createElement('canvas');
  depthCanvas.width = DEPTH_W;
  depthCanvas.height = DEPTH_H;
  const dCtx = depthCanvas.getContext('2d');
  dCtx.imageSmoothingEnabled = true;
  dCtx.imageSmoothingQuality = 'high';
  dCtx.drawImage(workDepthCanvas, 0, 0, DEPTH_W, DEPTH_H);
  const depthBlob = await canvasToBlob(depthCanvas, 'image/png');

  // Downsample smoothly to 48x27 float grid
  const gridCanvas = document.createElement('canvas');
  gridCanvas.width = GRID_W;
  gridCanvas.height = GRID_H;
  const gCtx = gridCanvas.getContext('2d', { willReadFrequently: true });
  gCtx.imageSmoothingEnabled = true;
  gCtx.imageSmoothingQuality = 'high';
  gCtx.drawImage(workDepthCanvas, 0, 0, GRID_W, GRID_H);
  const gData = gCtx.getImageData(0, 0, GRID_W, GRID_H).data;
  const grid = new Array(GRID_W * GRID_H);
  for (let i = 0; i < GRID_W * GRID_H; i++) {
    grid[i] = Number((gData[i * 4] / 255.0).toFixed(3));
  }

  return { colorBlob, depthBlob, grid, gridW: GRID_W, gridH: GRID_H };
}

/**
 * Fast 2-pass Chamfer Euclidean-approximation 2D distance transform for foreground mask (`mask > 0`).
 */
function computeDistanceField(alphaField, w, h) {
  const INF = 1e6;
  const dist = new Float32Array(w * h);
  for (let i = 0; i < dist.length; i++) {
    dist[i] = alphaField[i] > 32.0 ? INF : 0.0;
  }

  const D1 = 1.0;
  const D2 = 1.4142;

  // Forward pass (top-left -> bottom-right)
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const idx = row + x;
      let d = dist[idx];
      if (d === 0.0) continue;
      if (x > 0) d = Math.min(d, dist[idx - 1] + D1);
      if (y > 0) {
        d = Math.min(d, dist[idx - w] + D1);
        if (x > 0) d = Math.min(d, dist[idx - w - 1] + D2);
        if (x < w - 1) d = Math.min(d, dist[idx - w + 1] + D2);
      }
      dist[idx] = d;
    }
  }

  // Backward pass (bottom-right -> top-left)
  let maxDist = 0.0;
  for (let y = h - 1; y >= 0; y--) {
    const row = y * w;
    for (let x = w - 1; x >= 0; x--) {
      const idx = row + x;
      let d = dist[idx];
      if (d > 0.0) {
        if (x < w - 1) d = Math.min(d, dist[idx + 1] + D1);
        if (y < h - 1) {
          d = Math.min(d, dist[idx + w] + D1);
          if (x < w - 1) d = Math.min(d, dist[idx + w + 1] + D2);
          if (x > 0) d = Math.min(d, dist[idx + w - 1] + D2);
        }
        dist[idx] = d;
        if (d < INF && d > maxDist) maxDist = d;
      }
    }
  }

  const invMax = 1.0 / Math.max(maxDist, 1.0);
  for (let i = 0; i < dist.length; i++) {
    dist[i] = dist[i] >= INF ? 1.0 : Math.pow(clamp(dist[i] * invMax, 0.0, 1.0), 0.72);
  }
  return dist;
}

/**
 * Removes solid/gradient corner backdrop via border-seeded chroma flood-fill & soft feathering,
 * generates smooth distance-field 2.5D relief map + 192x192 portrait avatar.
 */
async function synthesizeCastClient(img, castKind = 'companion') {
  const maxH = castKind === 'pet' ? 680 : 920;
  const maxW = 920;
  let w = Math.max(1, img.naturalWidth || img.width);
  let h = Math.max(1, img.naturalHeight || img.height);

  const scale = Math.min(1.0, maxH / h, maxW / w);
  w = Math.max(16, Math.round(w * scale));
  h = Math.max(16, Math.round(h * scale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = w;
  workCanvas.height = h;
  const ctx = workCanvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Check whether uploaded PNG/WebP already has a transparent cutout background
  const samplePatchAlpha = (sx, sy) => {
    const px = clamp(Math.round(sx), 0, w - 1);
    const py = clamp(Math.round(sy), 0, h - 1);
    return data[(py * w + px) * 4 + 3];
  };
  const cornerAlphaMean =
    (samplePatchAlpha(2, 2) +
      samplePatchAlpha(w - 3, 2) +
      samplePatchAlpha(2, h * 0.35) +
      samplePatchAlpha(w - 3, h * 0.35)) *
    0.25;

  if (cornerAlphaMean >= 230) {
    // Sample corner/upper-edge clusters to model solid or softly lit studio backdrop colors
    const samplePatchColor = (cx, cy) => {
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let count = 0;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const px = clamp(Math.round(cx + dx), 0, w - 1);
          const py = clamp(Math.round(cy + dy), 0, h - 1);
          const p = (py * w + px) * 4;
          sr += data[p];
          sg += data[p + 1];
          sb += data[p + 2];
          count++;
        }
      }
      return [sr / count, sg / count, sb / count];
    };

    const bgRefs = [
      samplePatchColor(3, 3),
      samplePatchColor(w - 4, 3),
      samplePatchColor(3, h * 0.45),
      samplePatchColor(w - 4, h * 0.45),
      samplePatchColor(w * 0.5, 3),
    ];

    const minColorDist = (r, g, b) => {
      let best = Infinity;
      for (let i = 0; i < bgRefs.length; i++) {
        const ref = bgRefs[i];
        const dr = r - ref[0];
        const dg = g - ref[1];
        const db = b - ref[2];
        const d2 = dr * dr + dg * dg + db * db;
        if (d2 < best) best = d2;
      }
      return Math.sqrt(best);
    };

    const total = w * h;
    const visited = new Uint8Array(total);
    const bgMask = new Uint8Array(total);
    const queue = new Int32Array(total);
    let qHead = 0;
    let qTail = 0;

    const HARD_TOL = 44.0;
    const STEP_TOL = 22.0;

    const trySeed = (x, y) => {
      const idx = y * w + x;
      if (visited[idx]) return;
      const p = idx * 4;
      if (minColorDist(data[p], data[p + 1], data[p + 2]) <= HARD_TOL) {
        visited[idx] = 1;
        bgMask[idx] = 1;
        queue[qTail++] = idx;
      }
    };

    // Seed from top, left, right edges and outer bottom corners (avoiding center-bottom shoes/paws)
    for (let x = 0; x < w; x++) {
      trySeed(x, 0);
      if (x < w * 0.2 || x > w * 0.8) {
        trySeed(x, h - 1);
      }
    }
    for (let y = 0; y < h; y++) {
      trySeed(0, y);
      trySeed(w - 1, y);
    }

    while (qHead < qTail) {
      const curr = queue[qHead++];
      const cx = curr % w;
      const cy = (curr - cx) / w;
      const cp = curr * 4;
      const cr = data[cp];
      const cg = data[cp + 1];
      const cb = data[cp + 2];

      const neighbors = [
        cx > 0 ? curr - 1 : -1,
        cx < w - 1 ? curr + 1 : -1,
        cy > 0 ? curr - w : -1,
        cy < h - 1 ? curr + w : -1,
      ];

      for (let i = 0; i < 4; i++) {
        const nb = neighbors[i];
        if (nb < 0 || visited[nb]) continue;
        const np = nb * 4;
        const nr = data[np];
        const ng = data[np + 1];
        const nbCol = data[np + 2];

        const stepDist = Math.hypot(nr - cr, ng - cg, nbCol - cb);
        const refDist = minColorDist(nr, ng, nbCol);
        if (refDist <= HARD_TOL && stepDist <= STEP_TOL) {
          visited[nb] = 1;
          bgMask[nb] = 1;
          queue[qTail++] = nb;
        }
      }
    }

    const removedFrac = qTail / total;
    if (removedFrac >= 0.02 && removedFrac <= 0.95) {
      const alphaFloat = new Float32Array(total);
      for (let i = 0; i < total; i++) {
        if (bgMask[i]) {
          alphaFloat[i] = 0.0;
        } else {
          const p = i * 4;
          const dist = minColorDist(data[p], data[p + 1], data[p + 2]);
          // Smooth chroma-distance feather along exterior silhouette boundary
          const x = i % w;
          const y = (i - x) / w;
          const touchesBg =
            (x > 0 && bgMask[i - 1]) ||
            (x < w - 1 && bgMask[i + 1]) ||
            (y > 0 && bgMask[i - w]) ||
            (y < h - 1 && bgMask[i + w]);
          if (touchesBg && dist < HARD_TOL + 28.0) {
            alphaFloat[i] = clamp(((dist - 18.0) / 54.0) * 255.0, 24.0, 255.0);
          } else {
            alphaFloat[i] = 255.0;
          }
        }
      }

      // Soft 1-pixel anti-aliased edge pass
      const smoothAlpha = separableBoxBlur(alphaFloat, w, h, 1, 1);
      for (let i = 0; i < total; i++) {
        const a = bgMask[i] ? Math.min(alphaFloat[i], smoothAlpha[i] * 0.35) : smoothAlpha[i];
        data[i * 4 + 3] = a < 18.0 ? 0 : Math.round(clamp(a, 0, 255));
      }
    }
  } else {
    for (let i = 0; i < w * h; i++) {
      if (data[i * 4 + 3] < 18) data[i * 4 + 3] = 0;
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // Tight bounding box crop matching studio_pipeline.py
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  let x0 = 0;
  let y0 = 0;
  let cw = w;
  let ch = h;
  if (maxX >= minX && maxY >= minY) {
    x0 = Math.max(0, minX - 8);
    y0 = Math.max(0, minY - 8);
    const x1 = Math.min(w, maxX + 9);
    const y1 = Math.min(h, maxY + 1);
    cw = Math.max(16, x1 - x0);
    ch = Math.max(16, y1 - y0);
  }

  const cropCanvas = document.createElement('canvas');
  cropCanvas.width = cw;
  cropCanvas.height = ch;
  const cropCtx = cropCanvas.getContext('2d', { willReadFrequently: true });
  cropCtx.drawImage(workCanvas, x0, y0, cw, ch, 0, 0, cw, ch);
  const cropData = cropCtx.getImageData(0, 0, cw, ch).data;

  // Build distance-field 2.5D relief map
  const cAlpha = new Float32Array(cw * ch);
  const cLum = new Float32Array(cw * ch);
  for (let i = 0; i < cw * ch; i++) {
    const p = i * 4;
    cAlpha[i] = cropData[p + 3];
    cLum[i] = (0.299 * cropData[p] + 0.587 * cropData[p + 1] + 0.114 * cropData[p + 2]) / 255.0;
  }

  const distField = computeDistanceField(cAlpha, cw, ch);
  const distSmooth = separableBoxBlur(distField, cw, ch, 6, 3);
  const lumSmooth = separableBoxBlur(cLum, cw, ch, 3, 2);

  const reliefCanvas = document.createElement('canvas');
  reliefCanvas.width = cw;
  reliefCanvas.height = ch;
  const rCtx = reliefCanvas.getContext('2d');
  const rImg = rCtx.createImageData(cw, ch);
  const rData = rImg.data;

  for (let i = 0; i < cw * ch; i++) {
    const maskWeight = clamp((cAlpha[i] - 20.0) / 140.0, 0.0, 1.0);
    const relief = clamp((0.72 * distSmooth[i] + 0.28 * lumSmooth[i]) * maskWeight, 0.0, 1.0);
    const u8 = Math.round(relief * 255);
    const p = i * 4;
    rData[p] = u8;
    rData[p + 1] = u8;
    rData[p + 2] = u8;
    rData[p + 3] = 255;
  }
  rCtx.putImageData(rImg, 0, 0);

  // Build 192x192 portrait avatar composited over warm obsidian rgb(34, 25, 31)
  const avatarCanvas = document.createElement('canvas');
  avatarCanvas.width = 192;
  avatarCanvas.height = 192;
  const avCtx = avatarCanvas.getContext('2d');
  avCtx.imageSmoothingEnabled = true;
  avCtx.imageSmoothingQuality = 'high';
  avCtx.fillStyle = 'rgb(34, 25, 31)';
  avCtx.fillRect(0, 0, 192, 192);

  const side = Math.min(cw, Math.round(ch * (castKind === 'pet' ? 0.58 : 0.36)));
  const cropSide = Math.max(32, side);
  const ax0 = clamp(Math.round(cw * 0.5 - cropSide * 0.5), 0, Math.max(0, cw - cropSide));
  const srcSquareW = Math.min(cw - ax0, Math.max(64, cropSide));
  const srcSquareH = Math.min(ch, srcSquareW);
  avCtx.drawImage(cropCanvas, ax0, 0, srcSquareW, srcSquareH, 0, 0, 192, 192);

  const [imageBlob, depthBlob, avatarBlob] = await Promise.all([
    canvasToBlob(cropCanvas, 'image/png'),
    canvasToBlob(reliefCanvas, 'image/png'),
    canvasToBlob(avatarCanvas, 'image/jpeg', 0.9),
  ]);

  return {
    imageBlob,
    depthBlob,
    avatarBlob,
    width: cw,
    height: ch,
    aspect: Number((cw / Math.max(1, ch)).toFixed(4)),
  };
}

// ---------------------------------------------------------------------------
// Export 1: SanctuaryStudioClient
// ---------------------------------------------------------------------------

export class SanctuaryStudioClient {
  constructor() {
    this.blobStore = new StudioBlobStore();
    this.state = createDefaultState();
    this.tools = { ...CLIENT_FALLBACK_TOOLS };
    this.serverConnected = false;
  }

  getState() {
    return this.state;
  }

  getTools() {
    return this.tools;
  }

  isServerConnected() {
    return Boolean(this.serverConnected);
  }

  detectAssetKind(fileOrName, options = {}) {
    const requested = String(options.kind || 'auto').toLowerCase();
    if (requested && requested !== 'auto') {
      return requested === 'model' ? 'model3d' : requested;
    }
    const name = typeof fileOrName === 'string' ? fileOrName : fileOrName?.name || '';
    const ext = getExtension(name);
    if (MODEL_EXTS.has(ext)) {
      return 'model3d';
    }
    const fallbackImageRole = String(options.imageRole || 'room').toLowerCase();
    if (['room', 'cast', 'artwork'].includes(fallbackImageRole)) {
      return fallbackImageRole;
    }
    return 'room';
  }

  _readLocalStorageState() {
    if (typeof localStorage === 'undefined') {
      return createDefaultState();
    }
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      return normalizeState(JSON.parse(raw));
    } catch (_err) {
      return createDefaultState();
    }
  }

  _writeLocalStorageState(state = this.state) {
    this.state = normalizeState(state);
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (_err) {
      // Never throw if quota or private browsing blocks localStorage
    }
  }

  async _rehydrateClientBlobs(state) {
    const next = normalizeState(state);

    // Rehydrate 3D placed props backed by IndexedDB
    const hydratedProps = [];
    for (const prop of next.placedProps) {
      if (prop.blobKey) {
        const freshUrl = await this.blobStore.getObjectUrl(prop.blobKey);
        if (freshUrl) {
          hydratedProps.push({ ...prop, url: freshUrl });
        }
      } else if (typeof prop.url === 'string' && !prop.url.startsWith('blob:')) {
        hydratedProps.push(prop);
      }
    }
    next.placedProps = hydratedProps;

    // Rehydrate custom rooms backed by IndexedDB
    const hydratedRooms = [];
    for (const room of next.customRooms) {
      if (room.colorBlobKey || room.depthBlobKey) {
        const [colorUrl, depthUrl] = await Promise.all([
          room.colorBlobKey ? this.blobStore.getObjectUrl(room.colorBlobKey) : room.colorUrl,
          room.depthBlobKey ? this.blobStore.getObjectUrl(room.depthBlobKey) : room.depthUrl,
        ]);
        if (colorUrl && depthUrl) {
          hydratedRooms.push(enrichRoomSchema({ ...room, colorUrl, depthUrl }));
        }
      } else if (
        typeof room.colorUrl === 'string' &&
        !room.colorUrl.startsWith('blob:') &&
        typeof room.depthUrl === 'string' &&
        !room.depthUrl.startsWith('blob:')
      ) {
        hydratedRooms.push(enrichRoomSchema(room));
      }
    }
    next.customRooms = hydratedRooms;

    // Rehydrate custom cast backed by IndexedDB
    const hydratedCast = [];
    for (const cast of next.customCast) {
      if (cast.imageBlobKey || cast.depthBlobKey || cast.avatarBlobKey) {
        const [image, depth, avatarUrl] = await Promise.all([
          cast.imageBlobKey ? this.blobStore.getObjectUrl(cast.imageBlobKey) : cast.image,
          cast.depthBlobKey ? this.blobStore.getObjectUrl(cast.depthBlobKey) : cast.depth,
          cast.avatarBlobKey ? this.blobStore.getObjectUrl(cast.avatarBlobKey) : cast.avatarUrl,
        ]);
        if (image && depth) {
          hydratedCast.push(
            enrichCastSchema({
              ...cast,
              image,
              depth,
              avatarUrl: avatarUrl || image,
              avatar: avatarUrl || image,
            })
          );
        }
      } else if (
        typeof cast.image === 'string' &&
        !cast.image.startsWith('blob:') &&
        typeof cast.depth === 'string' &&
        !cast.depth.startsWith('blob:')
      ) {
        hydratedCast.push(enrichCastSchema(cast));
      }
    }
    next.customCast = hydratedCast;

    // Rehydrate custom artwork backed by IndexedDB
    if (next.customArtworkBlobKey) {
      const artUrl = await this.blobStore.getObjectUrl(next.customArtworkBlobKey);
      if (artUrl) {
        next.customArtworkUrl = artUrl;
      } else if (typeof next.customArtworkUrl === 'string' && next.customArtworkUrl.startsWith('blob:')) {
        next.customArtworkUrl = null;
        next.customArtworkBlobKey = null;
      }
    } else if (typeof next.customArtworkUrl === 'string' && next.customArtworkUrl.startsWith('blob:')) {
      next.customArtworkUrl = null;
    }

    return next;
  }

  _mergeServerAndLocalStates(serverRaw, localRaw) {
    const server = normalizeState(serverRaw);
    const local = normalizeState(localRaw);

    const mergeList = (serverItems, localItems, hasClientBlobFn) => {
      const byId = new Map();
      for (const item of serverItems) {
        if (item && item.id) byId.set(item.id, item);
      }
      for (const item of localItems) {
        if (item && item.id && !byId.has(item.id) && hasClientBlobFn(item)) {
          byId.set(item.id, item);
        }
      }
      return Array.from(byId.values());
    };

    const customRooms = mergeList(
      server.customRooms,
      local.customRooms,
      (r) => Boolean(r.colorBlobKey || r.depthBlobKey)
    );
    const customCast = mergeList(
      server.customCast,
      local.customCast,
      (c) => Boolean(c.imageBlobKey || c.depthBlobKey)
    );
    const placedProps = mergeList(server.placedProps, local.placedProps, (p) => Boolean(p.blobKey));

    const customArtworkUrl = server.customArtworkUrl || local.customArtworkUrl || null;
    const customArtworkBlobKey = server.customArtworkUrl ? null : local.customArtworkBlobKey;

    const workNotes =
      server.workNotes && server.workNotes !== DEFAULT_WORK_NOTES
        ? server.workNotes
        : local.workNotes || server.workNotes || DEFAULT_WORK_NOTES;

    return {
      customRooms,
      customCast,
      placedProps,
      customArtworkUrl,
      customArtworkBlobKey,
      workNotes,
    };
  }

  async _fetchJsonQuiet(url, fetchOptions = {}, timeoutMs = 6000) {
    if (typeof fetch !== 'function') return null;
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      const resp = await fetch(url, {
        ...fetchOptions,
        signal: controller ? controller.signal : undefined,
      });
      if (!resp.ok) {
        return null;
      }
      const contentType = resp.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        return null;
      }
      return await resp.json();
    } catch (_err) {
      return null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async loadInitialState() {
    const localState = this._readLocalStorageState();
    const serverPayload = await this._fetchJsonQuiet(
      '/api/studio/state',
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      },
      6000
    );

    let merged;
    if (serverPayload && serverPayload.ok) {
      this.serverConnected = true;
      this.tools = serverPayload.tools || { ...CLIENT_FALLBACK_TOOLS };
      merged = this._mergeServerAndLocalStates(serverPayload.state, localState);
    } else {
      this.serverConnected = false;
      this.tools = { ...CLIENT_FALLBACK_TOOLS };
      merged = localState;
    }

    const hydrated = await this._rehydrateClientBlobs(merged);
    this._writeLocalStorageState(hydrated);

    return {
      tools: this.tools,
      state: this.state,
      serverConnected: this.serverConnected,
    };
  }

  async importFile(file, options = {}) {
    if (!file || typeof file.name !== 'string') {
      return { ok: false, error: 'Please select a valid file to import.' };
    }

    const ext = getExtension(file.name);
    const kind = this.detectAssetKind(file, options);
    const label = String(options.label || options.name || humanizeFilename(file.name)).trim();
    const floor = ['p1', 'p2', 'b1'].includes(options.floor)
      ? options.floor
      : ['p1', 'p2', 'b1'].includes(options.placement?.floor)
        ? options.placement.floor
        : 'p1';
    const castKind = ['companion', 'assistant', 'agent', 'pet'].includes(options.castKind)
      ? options.castKind
      : 'companion';
    const role = String(
      options.role || (castKind === 'pet' ? 'Penthouse Pet' : 'Companion')
    ).trim();
    const room = slugify(options.room || options.defaultRoom || 'rain_lounge', 'rain_lounge');
    const placement = {
      x: Number.isFinite(Number(options.placement?.x)) ? Number(options.placement.x) : -2.2,
      y: Number.isFinite(Number(options.placement?.y)) ? Number(options.placement.y) : 0.0,
      z: Number.isFinite(Number(options.placement?.z)) ? Number(options.placement.z) : 1.2,
      rotY: Number.isFinite(Number(options.placement?.rotY)) ? Number(options.placement.rotY) : 0.0,
      scale: Number.isFinite(Number(options.placement?.scale)) ? Number(options.placement.scale) : 1.0,
      floor,
      ...(options.placement && typeof options.placement === 'object' ? options.placement : {}),
    };
    placement.floor = floor;
    const anchor = options.anchor && typeof options.anchor === 'object' ? options.anchor : {};
    const pos = options.pos || options.shellPos || {};
    const assetId = slugify(
      options.id || options.assetId || label || humanizeFilename(file.name),
      `${kind}_${Date.now().toString(36)}`
    );

    const [dataUrl, arrayBuffer] = await Promise.all([
      readBlobAsDataUrl(file),
      file.arrayBuffer(),
    ]);

    // 1. Attempt server pipeline first (/api/studio/import)
    const serverResult = await this._fetchJsonQuiet(
      '/api/studio/import',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          kind,
          filename: file.name,
          dataBase64: dataUrl,
          meta: {
            id: assetId,
            label,
            name: label,
            floor,
            role,
            castKind,
            room,
            placement,
            anchor,
            pos,
          },
        }),
      },
      120_000
    );

    if (serverResult && serverResult.ok) {
      this.serverConnected = true;
      const out = { ...serverResult };

      if (out.room) {
        out.room = enrichRoomSchema(out.room);
        this.state.customRooms = [
          ...this.state.customRooms.filter((r) => r.id !== out.room.id),
          out.room,
        ];
      }
      if (out.cast) {
        out.cast = enrichCastSchema(out.cast);
        this.state.customCast = [
          ...this.state.customCast.filter((c) => c.id !== out.cast.id),
          out.cast,
        ];
      }
      if (out.prop) {
        this.state.placedProps = [
          ...this.state.placedProps.filter((p) => p.id !== out.prop.id),
          out.prop,
        ];
      }
      if (out.artworkUrl) {
        this.state.customArtworkUrl = out.artworkUrl;
        this.state.customArtworkBlobKey = null;
      }

      this._writeLocalStorageState(this.state);
      return { ok: true, mode: 'server', ...out };
    }

    // 2. Seamless Client-Side Sandbox Fallback (IndexedDB + Blob URLs + Canvas Synthesis)
    this.serverConnected = false;
    if (this.tools.blenderHeadless?.mode !== 'client') {
      this.tools = { ...CLIENT_FALLBACK_TOOLS };
    }

    if (kind === 'model3d') {
      if (!CLIENT_WEBGL_MODEL_EXTS.has(ext)) {
        return {
          ok: false,
          mode: 'client',
          error: `Format "${ext || 'unknown'}" requires Blender headless on the local server. In browser preview mode, upload .glb, .gltf, .obj, .stl, or .ply.`,
        };
      }

      const uniquePropId = `prop_${assetId}_${Date.now().toString(36)}`;
      const blobKey = `model_${uniquePropId}`;
      const mimeType = MODEL_MIME_BY_EXT[ext] || file.type || 'application/octet-stream';

      await this.blobStore.putBlob(blobKey, arrayBuffer, mimeType);
      const blobUrl = await this.blobStore.getObjectUrl(blobKey);

      const prop = {
        id: uniquePropId,
        assetId,
        label,
        url: blobUrl,
        format: ext.slice(1),
        autoNormalize: true,
        ...placement,
        blobKey,
        mimeType,
      };

      this.state.placedProps = [...this.state.placedProps, prop];
      this._writeLocalStorageState(this.state);
      return { ok: true, mode: 'client', prop };
    }

    // Decode image for client room / cast / artwork synthesis
    let decodedImg;
    try {
      decodedImg = await loadImageFromFile(file);
    } catch (_err) {
      return {
        ok: false,
        mode: 'client',
        error: 'Could not decode image file. Please upload a .jpg, .png, or .webp image.',
      };
    }

    if (kind === 'room') {
      const { colorBlob, depthBlob, grid, gridW, gridH } = await synthesizeRoomClient(decodedImg);
      const colorBlobKey = `room_color_${assetId}`;
      const depthBlobKey = `room_depth_${assetId}`;

      await Promise.all([
        this.blobStore.putBlob(colorBlobKey, colorBlob, 'image/jpeg'),
        this.blobStore.putBlob(depthBlobKey, depthBlob, 'image/png'),
      ]);

      const [colorUrl, depthUrl] = await Promise.all([
        this.blobStore.getObjectUrl(colorBlobKey),
        this.blobStore.getObjectUrl(depthBlobKey),
      ]);

      const floorLabels = { p1: 'P1 · Custom', p2: 'P2 · Custom', b1: 'B1 · Custom' };
      const roomEntry = enrichRoomSchema({
        id: assetId,
        label,
        shortLabel: label.slice(0, 16),
        floor: floorLabels[floor] || 'P1 · Custom',
        floorGroup: floor,
        surface: 'carpet',
        subtitle: 'Custom imported sanctuary view projected with Client Architectural Depth Synth',
        colorUrl,
        depthUrl,
        fov: 60,
        nearDist: 1.5,
        farDist: 8.2,
        depthGamma: 1.05,
        gridW,
        gridH,
        grid,
        anchor,
        colorBlobKey,
        depthBlobKey,
      });

      this.state.customRooms = [
        ...this.state.customRooms.filter((r) => r.id !== assetId),
        roomEntry,
      ];
      this._writeLocalStorageState(this.state);
      return { ok: true, mode: 'client', room: roomEntry };
    }

    if (kind === 'cast') {
      const synth = await synthesizeCastClient(decodedImg, castKind);
      const imageBlobKey = `cast_img_${assetId}`;
      const depthBlobKey = `cast_depth_${assetId}`;
      const avatarBlobKey = `cast_avatar_${assetId}`;

      await Promise.all([
        this.blobStore.putBlob(imageBlobKey, synth.imageBlob, 'image/png'),
        this.blobStore.putBlob(depthBlobKey, synth.depthBlob, 'image/png'),
        this.blobStore.putBlob(avatarBlobKey, synth.avatarBlob, 'image/jpeg'),
      ]);

      const [imageUrl, depthUrl, avatarUrl] = await Promise.all([
        this.blobStore.getObjectUrl(imageBlobKey),
        this.blobStore.getObjectUrl(depthBlobKey),
        this.blobStore.getObjectUrl(avatarBlobKey),
      ]);

      const castEntry = enrichCastSchema({
        id: assetId,
        name: label,
        role,
        kind: castKind,
        defaultRoom: room,
        canFollow: true,
        image: imageUrl,
        depth: depthUrl,
        avatarUrl,
        avatar: avatarUrl,
        width: synth.width,
        height: synth.height,
        aspect: synth.aspect,
        shellPos: pos && typeof pos === 'object' ? pos : {},
        imageBlobKey,
        depthBlobKey,
        avatarBlobKey,
      });

      this.state.customCast = [
        ...this.state.customCast.filter((c) => c.id !== assetId),
        castEntry,
      ];
      this._writeLocalStorageState(this.state);
      return { ok: true, mode: 'client', cast: castEntry };
    }

    if (kind === 'artwork') {
      const { canvas } = createCoverCanvas(decodedImg, 1200, 800);
      const artBlob = await canvasToBlob(canvas, 'image/jpeg', 0.92);
      const blobKey = `artwork_${assetId}`;
      await this.blobStore.putBlob(blobKey, artBlob, 'image/jpeg');
      const artworkUrl = await this.blobStore.getObjectUrl(blobKey);

      this.state.customArtworkUrl = artworkUrl;
      this.state.customArtworkBlobKey = blobKey;
      this._writeLocalStorageState(this.state);
      return { ok: true, mode: 'client', artworkUrl };
    }

    return { ok: false, error: `Unsupported import kind "${kind}".` };
  }

  async saveLayout(partialState = {}) {
    if (!partialState || typeof partialState !== 'object') {
      return { ok: false, error: 'Invalid layout state patch.' };
    }

    const next = { ...this.state };
    const serverPatch = {};

    if (Array.isArray(partialState.placedProps)) {
      next.placedProps = partialState.placedProps;
      serverPatch.placedProps = partialState.placedProps.filter(
        (p) => !(typeof p?.url === 'string' && p.url.startsWith('blob:'))
      );
    }
    if (Array.isArray(partialState.customRooms)) {
      next.customRooms = partialState.customRooms.map((r) => enrichRoomSchema(r));
      serverPatch.customRooms = next.customRooms.filter(
        (r) => !(typeof r?.colorUrl === 'string' && r.colorUrl.startsWith('blob:'))
      );
    }
    if (Array.isArray(partialState.customCast)) {
      next.customCast = partialState.customCast.map((c) => enrichCastSchema(c));
      serverPatch.customCast = next.customCast.filter(
        (c) => !(typeof c?.image === 'string' && c.image.startsWith('blob:'))
      );
    }
    if (
      partialState.customArtworkUrl === null ||
      typeof partialState.customArtworkUrl === 'string'
    ) {
      next.customArtworkUrl = partialState.customArtworkUrl;
      if (!partialState.customArtworkUrl) {
        next.customArtworkBlobKey = null;
        serverPatch.customArtworkUrl = null;
      } else if (!partialState.customArtworkUrl.startsWith('blob:')) {
        next.customArtworkBlobKey = null;
        serverPatch.customArtworkUrl = partialState.customArtworkUrl;
      }
    }
    if (typeof partialState.workNotes === 'string') {
      next.workNotes = partialState.workNotes;
      serverPatch.workNotes = partialState.workNotes;
    }

    // Immediate local persistence
    this._writeLocalStorageState(next);

    // Quiet background server sync
    if (Object.keys(serverPatch).length > 0) {
      void this._fetchJsonQuiet(
        '/api/studio/layout',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(serverPatch),
        },
        8000
      ).then((res) => {
        if (res && res.ok) {
          this.serverConnected = true;
        }
      });
    }

    return { ok: true, state: this.state };
  }

  async updateProp(propId, patch = {}) {
    const idx = this.state.placedProps.findIndex((p) => p.id === propId);
    if (idx < 0) return null;
    const updated = { ...this.state.placedProps[idx], ...patch };
    const placedProps = [...this.state.placedProps];
    placedProps[idx] = updated;
    await this.saveLayout({ placedProps });
    return updated;
  }

  async removeProp(propId) {
    const target = this.state.placedProps.find((p) => p.id === propId);
    if (target?.blobKey) {
      await this.blobStore.deleteBlob(target.blobKey);
    }
    const placedProps = this.state.placedProps.filter((p) => p.id !== propId);
    return this.saveLayout({ placedProps });
  }
}

// ---------------------------------------------------------------------------
// Export 2: WorkDeskController ("Work & Dream Desk" for Night Studio)
// ---------------------------------------------------------------------------

const MODE_DURATIONS_SEC = {
  focus: 25 * 60,
  dream: 5 * 60,
};

export class WorkDeskController {
  constructor(studioClient = null, options = {}) {
    if (
      studioClient &&
      typeof studioClient === 'object' &&
      typeof studioClient.saveLayout !== 'function'
    ) {
      options = studioClient;
      studioClient = options.studioClient || null;
    }

    this.studioClient = studioClient;
    this.durations = {
      focus: Number(options.focusSeconds) > 0 ? Number(options.focusSeconds) : MODE_DURATIONS_SEC.focus,
      dream: Number(options.dreamSeconds) > 0 ? Number(options.dreamSeconds) : MODE_DURATIONS_SEC.dream,
    };

    this.mode = 'focus';
    this.running = false;
    this.totalSeconds = this.durations.focus;
    this.remainingSeconds = this.durations.focus;
    this.completedSessions = 0;

    this.debounceMs = Number.isFinite(options.debounceMs) ? options.debounceMs : 450;
    this.onComplete = typeof options.onComplete === 'function' ? options.onComplete : null;
    this.onTick = typeof options.onTick === 'function' ? options.onTick : null;

    this._hasLocalEdits = false;
    this._saveTimer = null;
    this.notes =
      typeof options.initialNotes === 'string'
        ? options.initialNotes
        : typeof studioClient?.state?.workNotes === 'string'
          ? studioClient.state.workNotes
          : DEFAULT_WORK_NOTES;
  }

  formatTime(seconds = this.remainingSeconds) {
    const clamped = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
    const whole = this.running ? Math.ceil(clamped) : Math.round(clamped);
    const mins = Math.floor(whole / 60);
    const secs = whole % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  getProgress() {
    return 1.0 - clamp(this.remainingSeconds / Math.max(1, this.totalSeconds), 0.0, 1.0);
  }

  start() {
    if (this.remainingSeconds <= 0) {
      this.remainingSeconds = this.totalSeconds;
    }
    this.running = true;
    return this.formatTime();
  }

  pause() {
    this.running = false;
    return this.formatTime();
  }

  toggle() {
    return this.running ? this.pause() : this.start();
  }

  reset() {
    this.running = false;
    this.totalSeconds = this.durations[this.mode] || MODE_DURATIONS_SEC.focus;
    this.remainingSeconds = this.totalSeconds;
    return this.formatTime();
  }

  setMode(mode) {
    const normalized =
      mode === 'dream' || mode === 'rest' || mode === 'break' ? 'dream' : 'focus';
    this.mode = normalized;
    this.running = false;
    this.totalSeconds = this.durations[normalized];
    this.remainingSeconds = this.totalSeconds;
    return this.formatTime();
  }

  tick(dt = 0) {
    if (this.running && Number.isFinite(dt) && dt > 0) {
      this.remainingSeconds = Math.max(0, this.remainingSeconds - dt);
      if (this.remainingSeconds <= 0) {
        this.remainingSeconds = 0;
        this.running = false;
        if (this.mode === 'focus') {
          this.completedSessions += 1;
        }
        if (this.onComplete) {
          this.onComplete({
            completedMode: this.mode,
            completedSessions: this.completedSessions,
          });
        }
      }
    }
    const formatted = this.formatTime();
    if (this.onTick) {
      this.onTick(formatted, this);
    }
    return formatted;
  }

  syncFromState(state = this.studioClient?.state) {
    if (!this._hasLocalEdits && typeof state?.workNotes === 'string') {
      this.notes = state.workNotes;
    }
    return this.notes;
  }

  getNotes() {
    if (!this._hasLocalEdits && typeof this.studioClient?.state?.workNotes === 'string') {
      this.notes = this.studioClient.state.workNotes;
    }
    return this.notes;
  }

  setNotes(text, { immediate = false } = {}) {
    this._hasLocalEdits = true;
    this.notes = String(text ?? '');

    if (this.studioClient?.state) {
      this.studioClient.state.workNotes = this.notes;
    }

    if (this._saveTimer) {
      clearTimeout(this._saveTimer);
      this._saveTimer = null;
    }

    if (immediate) {
      this.flushNotes();
      return this.notes;
    }

    if (this.studioClient && typeof this.studioClient.saveLayout === 'function') {
      const snapshot = this.notes;
      this._saveTimer = setTimeout(() => {
        this._saveTimer = null;
        void this.studioClient.saveLayout({ workNotes: snapshot });
      }, this.debounceMs);
    }

    return this.notes;
  }

  flushNotes() {
    if (this._saveTimer) {
      clearTimeout(this._saveTimer);
      this._saveTimer = null;
    }
    if (this.studioClient && typeof this.studioClient.saveLayout === 'function') {
      return this.studioClient.saveLayout({ workNotes: this.notes });
    }
    return Promise.resolve({ ok: true });
  }
}
