import * as THREE from 'three';

function createFallbackPlane() {
  const geo = new THREE.PlaneGeometry(2, 2, 1, 1);
  const count = geo.attributes.position.count;
  const colors = new Float32Array(count * 3).fill(1.0);
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

function createLayerMesh(initialGeo) {
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    vertexColors: true,
    transparent: true,
    opacity: 1.0,
    depthWrite: true,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(initialGeo, mat);
  mesh.frustumCulled = false;
  mesh.visible = false;
  return mesh;
}

function loadImageElement(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

/**
 * Softens extreme single-pixel silhouette cliffs in the depth map so lateral free-roam
 * walking never stretches ugly "rubber-sheet" triangles across foreground furniture edges.
 */
function relaxSilhouetteCliffs(grid, w, h) {
  const tmp = new Float32Array(grid.length);
  for (let pass = 0; pass < 2; pass++) {
    tmp.set(grid);
    for (let y = 1; y < h - 1; y++) {
      const row = y * w;
      for (let x = 1; x < w - 1; x++) {
        const idx = row + x;
        const c = tmp[idx];
        const l = tmp[idx - 1];
        const r = tmp[idx + 1];
        const u = tmp[idx - w];
        const d = tmp[idx + w];
        const maxDiff = Math.max(
          Math.abs(c - l),
          Math.abs(c - r),
          Math.abs(c - u),
          Math.abs(c - d)
        );
        if (maxDiff > 0.14) {
          const avg = (l + r + u + d) * 0.25;
          grid[idx] = c * 0.56 + avg * 0.44;
        }
      }
    }
  }
}

/**
 * Builds a high-density 3D perspective depth mesh with an 18-ring seamless peripheral
 * architectural wrap dome so wide free-look and lateral room roaming never expose black borders.
 */
function buildDepthGeometry(config, depthImage) {
  const innerSegX = 168;
  const innerSegY = 96;
  const pad = config.id === 'dollhouse' ? 10 : 18;
  const segX = innerSegX + pad * 2;
  const segY = innerSegY + pad * 2;

  const cw = innerSegX + 1;
  const ch = innerSegY + 1;

  const off = document.createElement('canvas');
  off.width = cw;
  off.height = ch;
  const ctx = off.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(depthImage, 0, 0, cw, ch);
  const rgba = ctx.getImageData(0, 0, cw, ch).data;

  const dGrid = new Float32Array(cw * ch);
  for (let i = 0; i < cw * ch; i++) {
    dGrid[i] = rgba[i * 4] / 255.0;
  }
  relaxSilhouetteCliffs(dGrid, cw, ch);

  const geo = new THREE.PlaneGeometry(2, 2, segX, segY);
  const posAttr = geo.attributes.position;
  const uvAttr = geo.attributes.uv;
  const colors = new Float32Array(posAttr.count * 3);

  const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(config.fov) / 2);
  const aspect = 16 / 9;
  const cols = segX + 1;

  for (let iy = 0; iy <= segY; iy++) {
    const fy = 1.0 - (iy - pad) / innerSegY;
    const overY =
      fy < 0
        ? Math.min(1.0, (-fy * innerSegY) / pad)
        : fy > 1
          ? Math.min(1.0, ((fy - 1.0) * innerSegY) / pad)
          : 0.0;
    const spanY = overY * 0.26 + overY * overY * 0.24;
    const extV = fy < 0 ? -spanY : fy > 1 ? 1.0 + spanY : fy;
    const texV =
      fy < 0
        ? Math.min(0.38, spanY * 0.62)
        : fy > 1
          ? Math.max(0.62, 1.0 - spanY * 0.62)
          : fy;
    const py = Math.min(ch - 1, Math.max(0, Math.round((1.0 - THREE.MathUtils.clamp(fy, 0, 1)) * innerSegY)));

    for (let ix = 0; ix <= segX; ix++) {
      const i = iy * cols + ix;
      const fx = (ix - pad) / innerSegX;
      const overX =
        fx < 0
          ? Math.min(1.0, (-fx * innerSegX) / pad)
          : fx > 1
            ? Math.min(1.0, ((fx - 1.0) * innerSegX) / pad)
            : 0.0;
      const spanX = overX * 0.30 + overX * overX * 0.28;
      const extU = fx < 0 ? -spanX : fx > 1 ? 1.0 + spanX : fx;
      const texU =
        fx < 0
          ? Math.min(0.42, spanX * 0.66)
          : fx > 1
            ? Math.max(0.58, 1.0 - spanX * 0.66)
            : fx;

      const px = Math.min(cw - 1, Math.max(0, Math.round(THREE.MathUtils.clamp(fx, 0, 1) * innerSegX)));
      const d = dGrid[py * cw + px];
      const curvedD = Math.pow(Math.max(d, 0.0001), config.depthGamma);
      const baseZDist = THREE.MathUtils.lerp(config.farDist, config.nearDist, curvedD);

      // Gentle inward architectural dome curvature on outer peripheral wrap rings only
      const over = Math.max(overX, overY);
      const zDist = baseZDist * (1.0 - 0.14 * over * over);
      const shellPull = (overX * overX * 0.36 + overY * overY * 0.24) * zDist;

      const ndcX = extU * 2.0 - 1.0;
      const ndcY = extV * 2.0 - 1.0;

      posAttr.setXYZ(
        i,
        ndcX * tanHalfFov * aspect * zDist,
        ndcY * tanHalfFov * zDist,
        -zDist + shellPull
      );
      uvAttr.setXY(i, texU, texV);

      // Pure 1.0 inside core photo; warm obsidian vignette across outer peripheral dome
      const smoothOver = over * over * (3.0 - 2.0 * over);
      const shade = 1.0 - 0.72 * smoothOver;
      colors[i * 3] = Math.min(1.0, shade * (1.0 + 0.04 * smoothOver));
      colors[i * 3 + 1] = shade * (1.0 - 0.04 * smoothOver);
      colors[i * 3 + 2] = shade * (1.0 - 0.02 * smoothOver);
    }
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  posAttr.needsUpdate = true;
  uvAttr.needsUpdate = true;
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Photorealistic 3D Depth-Projected Spatial Engine (v3)
 * Pure MeshBasicMaterial + PointsMaterial pipeline for 100% WebGL compatibility,
 * featuring wide peripheral wrap geometry, in-world 3D OLED broadcast TV, and 3D floor reticle.
 */
export class DepthWorldEngine {
  constructor(scene) {
    this.scene = scene;
    this.texLoader = new THREE.TextureLoader();
    this.cache = new Map();
    this.meta = null;

    this.fallbackGeo = createFallbackPlane();
    this.frontMesh = createLayerMesh(this.fallbackGeo);
    this.backMesh = createLayerMesh(this.fallbackGeo);
    this.frontMesh.renderOrder = 2;
    this.backMesh.renderOrder = 1;
    scene.add(this.backMesh);
    scene.add(this.frontMesh);

    // Live in-world 3D OLED TV screen mounted flush onto Media Wall
    const tvGeo = new THREE.PlaneGeometry(1, 1, 1, 1);
    const tvMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 1.0,
      side: THREE.DoubleSide,
      depthWrite: true,
      toneMapped: false,
    });
    this.tvMesh = new THREE.Mesh(tvGeo, tvMat);
    this.tvMesh.frustumCulled = false;
    this.tvMesh.visible = false;
    this.tvMesh.renderOrder = 3;
    this.broadcastTex = null;
    scene.add(this.tvMesh);

    // Interactive 3D floor click-to-walk reticle
    this.reticle = new THREE.Group();
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffa6b6,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    const ringMesh = new THREE.Mesh(new THREE.RingGeometry(0.10, 0.135, 36), ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    const dotMesh = new THREE.Mesh(new THREE.CircleGeometry(0.028, 20), ringMat);
    dotMesh.rotation.x = -Math.PI / 2;
    this.reticle.add(ringMesh);
    this.reticle.add(dotMesh);
    this.reticle.visible = false;
    this.reticle.renderOrder = 7;
    this.reticleMat = ringMat;
    scene.add(this.reticle);

    // Subtle floating foreground warm ambient dust motes for tactile 3D parallax
    const moteCount = 60;
    const mPos = new Float32Array(moteCount * 3);
    this.moteSeeds = [];
    for (let i = 0; i < moteCount; i++) {
      const x = (Math.random() - 0.5) * 7.2;
      const y = (Math.random() - 0.5) * 3.4;
      const z = -1.4 - Math.random() * 4.8;
      mPos[i * 3] = x;
      mPos[i * 3 + 1] = y;
      mPos[i * 3 + 2] = z;
      this.moteSeeds.push({ x, y, z, phase: Math.random() * 20, speed: 0.25 + Math.random() * 0.45 });
    }
    const mGeo = new THREE.BufferGeometry();
    mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
    const sprite = document.createElement('canvas');
    sprite.width = 32;
    sprite.height = 32;
    const sCtx = sprite.getContext('2d');
    const sg = sCtx.createRadialGradient(16, 16, 1, 16, 16, 15);
    sg.addColorStop(0, 'rgba(255,228,214,0.85)');
    sg.addColorStop(1, 'rgba(255,210,200,0)');
    sCtx.fillStyle = sg;
    sCtx.fillRect(0, 0, 32, 32);

    this.motes = new THREE.Points(
      mGeo,
      new THREE.PointsMaterial({
        map: new THREE.CanvasTexture(sprite),
        size: 0.036,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      })
    );
    this.motes.renderOrder = 6;
    scene.add(this.motes);

    this.activeConfig = null;
    this.crossfade = 1.0;
    this.transitionSpeed = 2.2;
    this.enabled = true;
  }

  setVisible(visible) {
    this.enabled = Boolean(visible);
    if (!this.enabled) {
      this.frontMesh.visible = false;
      this.backMesh.visible = false;
      this.tvMesh.visible = false;
      this.motes.visible = false;
      this.hideReticle();
    } else if (this.activeConfig) {
      this.frontMesh.visible = true;
      this.motes.visible = true;
      this.tvMesh.visible = Boolean(this.activeConfig.tvMount);
    }
  }

  setBroadcastCanvas(canvasEl) {
    if (!canvasEl) return;
    const tex = new THREE.CanvasTexture(canvasEl);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    this.broadcastTex = tex;
    this.tvMesh.material.map = tex;
    this.tvMesh.material.needsUpdate = true;
  }

  notifyBroadcastUpdated() {
    if (this.broadcastTex && this.tvMesh.visible) {
      this.broadcastTex.needsUpdate = true;
    }
  }

  async loadMeta() {
    if (this.meta) return;
    try {
      const resp = await fetch('/assets/rooms/depth_meta.json');
      if (resp.ok) {
        this.meta = await resp.json();
      }
    } catch (_e) {
      this.meta = null;
    }
  }

  registerCustomRoomMeta(roomConfig) {
    if (!roomConfig || !roomConfig.id) return;
    if (!this.meta) this.meta = {};
    if (roomConfig.grid) {
      this.meta[roomConfig.id] = {
        gridW: roomConfig.gridW || 48,
        gridH: roomConfig.gridH || 27,
        grid: roomConfig.grid,
      };
    }
    this.cache.delete(roomConfig.id);
  }

  async loadRoomAssets(config) {
    await this.loadMeta();
    if (this.cache.has(config.id)) {
      return this.cache.get(config.id);
    }
    const [colorTex, depthImg] = await Promise.all([
      this.texLoader.loadAsync(config.colorUrl),
      loadImageElement(config.depthUrl),
    ]);
    colorTex.colorSpace = THREE.SRGBColorSpace;
    colorTex.generateMipmaps = false;
    colorTex.wrapS = THREE.ClampToEdgeWrapping;
    colorTex.wrapT = THREE.ClampToEdgeWrapping;
    colorTex.minFilter = THREE.LinearFilter;
    colorTex.magFilter = THREE.LinearFilter;
    colorTex.needsUpdate = true;

    const geometry = buildDepthGeometry(config, depthImg);
    const entryMeta = this.meta && this.meta[config.id];
    const asset = {
      colorTex,
      geometry,
      gridW: entryMeta ? entryMeta.gridW : 0,
      gridH: entryMeta ? entryMeta.gridH : 0,
      grid: entryMeta ? entryMeta.grid : null,
    };
    this.cache.set(config.id, asset);
    return asset;
  }

  _configureMesh(mesh, asset) {
    mesh.geometry = asset.geometry;
    mesh.material.map = asset.colorTex;
    mesh.material.needsUpdate = true;
  }

  _syncTvMount(config) {
    if (!config.tvMount) {
      this.tvMesh.visible = false;
      return;
    }
    const { u0, v0, u1, v1 } = config.tvMount;
    // Sample mean depth across the flat OLED screen panel so the quad stays crisp & planar
    let dSum = 0;
    const samples = [
      [0.5 * (u0 + u1), 0.5 * (v0 + v1)],
      [u0 + 0.03, v0 + 0.03],
      [u1 - 0.03, v0 + 0.03],
      [u0 + 0.03, v1 - 0.03],
      [u1 - 0.03, v1 - 0.03],
    ];
    for (const [su, sv] of samples) {
      dSum += this.sampleDepthAtUv(su, sv);
    }
    const meanD = dSum / samples.length;
    const curvedD = Math.pow(THREE.MathUtils.clamp(meanD, 0, 1), config.depthGamma);
    const zDist = Math.max(1.2, THREE.MathUtils.lerp(config.farDist, config.nearDist, curvedD) - 0.055);
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(config.fov) / 2);
    const aspect = 16 / 9;

    const projectFlat = (u, v) => [
      (u * 2.0 - 1.0) * tanHalfFov * aspect * zDist,
      (v * 2.0 - 1.0) * tanHalfFov * zDist,
      -zDist,
    ];

    const tl = projectFlat(u0, v1);
    const tr = projectFlat(u1, v1);
    const bl = projectFlat(u0, v0);
    const br = projectFlat(u1, v0);

    const pos = this.tvMesh.geometry.attributes.position;
    pos.setXYZ(0, tl[0], tl[1], tl[2]);
    pos.setXYZ(1, tr[0], tr[1], tr[2]);
    pos.setXYZ(2, bl[0], bl[1], bl[2]);
    pos.setXYZ(3, br[0], br[1], br[2]);
    pos.needsUpdate = true;
    this.tvMesh.geometry.computeBoundingSphere();

    this.tvMesh.material.opacity = this.crossfade;
    this.tvMesh.visible = true;
    if (this.broadcastTex) {
      this.broadcastTex.needsUpdate = true;
    }
  }

  async transitionTo(config, instant = false) {
    const asset = await this.loadRoomAssets(config);
    if (instant || !this.activeConfig) {
      this._configureMesh(this.frontMesh, asset);
      this.frontMesh.material.opacity = 1.0;
      this.frontMesh.material.depthWrite = true;
      this.frontMesh.visible = true;
      this.backMesh.visible = false;
      this.crossfade = 1.0;
    } else {
      this.backMesh.geometry = this.frontMesh.geometry;
      this.backMesh.material.map = this.frontMesh.material.map;
      this.backMesh.material.opacity = 1.0;
      this.backMesh.material.depthWrite = true;
      this.backMesh.material.needsUpdate = true;
      this.backMesh.visible = true;

      this._configureMesh(this.frontMesh, asset);
      this.frontMesh.material.opacity = 0.0;
      this.frontMesh.material.depthWrite = false;
      this.frontMesh.visible = true;
      this.crossfade = 0.0;
    }
    this.activeConfig = config;
    this.hideReticle();
    this._syncTvMount(config);
    return asset;
  }

  applyMood(_mood) {}

  applyWorldEvent(_ev) {}

  sampleDepthAtUv(u, v) {
    if (!this.activeConfig) return 0.45;
    const asset = this.cache.get(this.activeConfig.id);
    if (!asset || !asset.grid) return 0.45;
    const gx = THREE.MathUtils.clamp(Math.round(u * (asset.gridW - 1)), 0, asset.gridW - 1);
    const gy = THREE.MathUtils.clamp(Math.round((1.0 - v) * (asset.gridH - 1)), 0, asset.gridH - 1);
    return asset.grid[gy * asset.gridW + gx];
  }

  projectUvToWorld(u, v, forwardPull = 0.22) {
    if (!this.activeConfig) return new THREE.Vector3(0, 0, -3);
    const c = this.activeConfig;
    const d = this.sampleDepthAtUv(u, v);
    const curvedD = Math.pow(THREE.MathUtils.clamp(d, 0, 1), c.depthGamma);
    const zDist = Math.max(0.95, THREE.MathUtils.lerp(c.farDist, c.nearDist, curvedD) - forwardPull);
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(c.fov) / 2);
    const ndcX = u * 2.0 - 1.0;
    const ndcY = v * 2.0 - 1.0;
    return new THREE.Vector3(
      ndcX * tanHalfFov * (16 / 9) * zDist,
      ndcY * tanHalfFov * zDist,
      -zDist
    );
  }

  raycastFloor(raycaster) {
    if (!this.activeConfig || this.activeConfig.id === 'dollhouse' || !this.frontMesh.visible) {
      return null;
    }
    const hits = raycaster.intersectObject(this.frontMesh, false);
    if (!hits || hits.length === 0) return null;
    const hit = hits[0];
    if (!hit.uv) return null;
    // Lower visual region corresponds to walkable carpet, travertine, slate, and herringbone wood floors
    if (hit.uv.y < 0.01 || hit.uv.y > 0.43 || hit.point.z > -0.9) {
      return null;
    }
    return { point: hit.point, uv: hit.uv };
  }

  showReticle(point, time = 0) {
    this.reticle.position.set(point.x, point.y + 0.02, point.z + 0.04);
    const pulse = 1.0 + Math.sin(time * 3.8) * 0.08;
    this.reticle.scale.setScalar(pulse);
    this.reticleMat.opacity = 0.62 + Math.sin(time * 3.8) * 0.14;
    this.reticle.visible = true;
  }

  hideReticle() {
    this.reticle.visible = false;
  }

  getDebugInfo() {
    const img = this.frontMesh.material.map && this.frontMesh.material.map.image;
    const pos = this.frontMesh.geometry && this.frontMesh.geometry.attributes.position;
    return {
      activeRoom: this.activeConfig ? this.activeConfig.id : null,
      frontVisible: this.frontMesh.visible,
      tvVisible: this.tvMesh.visible,
      vertexCount: pos ? pos.count : 0,
      texWidth: img ? img.width : 0,
      texHeight: img ? img.height : 0,
      opacity: this.frontMesh.material.opacity,
    };
  }

  update(time, dt) {
    if (this.crossfade < 1.0) {
      this.crossfade = Math.min(1.0, this.crossfade + dt * this.transitionSpeed);
      const ease = this.crossfade * this.crossfade * (3 - 2 * this.crossfade);
      this.frontMesh.material.opacity = ease;
      if (this.tvMesh.visible) {
        this.tvMesh.material.opacity = ease;
      }
      if (this.crossfade >= 1.0) {
        this.frontMesh.material.depthWrite = true;
        this.backMesh.visible = false;
      }
    }

    const attr = this.motes.geometry.attributes.position;
    for (let i = 0; i < this.moteSeeds.length; i++) {
      const s = this.moteSeeds[i];
      attr.setXYZ(
        i,
        s.x + Math.sin(time * s.speed * 0.45 + s.phase) * 0.22,
        s.y + Math.cos(time * s.speed * 0.35 + s.phase) * 0.14,
        s.z
      );
    }
    attr.needsUpdate = true;
  }
}
