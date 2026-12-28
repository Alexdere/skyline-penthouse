import * as THREE from 'three';

function createLayerMesh(initialGeo) {
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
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

function buildDepthGeometry(config, depthImage) {
  const segX = 160;
  const segY = 90;
  const cw = segX + 1;
  const ch = segY + 1;

  const off = document.createElement('canvas');
  off.width = cw;
  off.height = ch;
  const ctx = off.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(depthImage, 0, 0, cw, ch);
  const data = ctx.getImageData(0, 0, cw, ch).data;

  const geo = new THREE.PlaneGeometry(2, 2, segX, segY);
  const posAttr = geo.attributes.position;
  const uvAttr = geo.attributes.uv;
  const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(config.fov) / 2);
  const aspect = 16 / 9;

  for (let i = 0; i < posAttr.count; i++) {
    const u = uvAttr.getX(i);
    const v = uvAttr.getY(i);
    const px = Math.min(cw - 1, Math.max(0, Math.round(u * segX)));
    const py = Math.min(ch - 1, Math.max(0, Math.round((1.0 - v) * segY)));
    const d = data[(py * cw + px) * 4] / 255.0;
    const curvedD = Math.pow(Math.max(d, 0.0001), config.depthGamma);
    const zDist = THREE.MathUtils.lerp(config.farDist, config.nearDist, curvedD);
    const ndcX = u * 2.0 - 1.0;
    const ndcY = v * 2.0 - 1.0;
    posAttr.setXYZ(
      i,
      ndcX * tanHalfFov * aspect * zDist,
      ndcY * tanHalfFov * zDist,
      -zDist
    );
  }
  posAttr.needsUpdate = true;
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Photorealistic 3D Depth-Projected Spatial Engine using Three.js MeshBasicMaterial
 * on CPU-baked 3D perspective geometry, silky cross-dissolves, and UV->3D pins.
 */
export class DepthWorldEngine {
  constructor(scene) {
    this.scene = scene;
    this.texLoader = new THREE.TextureLoader();
    this.cache = new Map();
    this.meta = null;

    this.fallbackGeo = new THREE.PlaneGeometry(2, 2, 1, 1);
    this.frontMesh = createLayerMesh(this.fallbackGeo);
    this.backMesh = createLayerMesh(this.fallbackGeo);
    this.frontMesh.renderOrder = 2;
    this.backMesh.renderOrder = 1;
    scene.add(this.backMesh);
    scene.add(this.frontMesh);

    // Subtle floating foreground warm ambient dust motes for tactile 3D parallax
    const moteCount = 55;
    const mPos = new Float32Array(moteCount * 3);
    this.moteSeeds = [];
    for (let i = 0; i < moteCount; i++) {
      const x = (Math.random() - 0.5) * 6.5;
      const y = (Math.random() - 0.5) * 3.2;
      const z = -1.6 - Math.random() * 4.5;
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
        size: 0.038,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      })
    );
    this.motes.renderOrder = 3;
    scene.add(this.motes);

    this.activeConfig = null;
    this.crossfade = 1.0;
    this.transitionSpeed = 2.1;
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
    return asset;
  }

  applyMood(_mood) {
    // Lighting mood grading is applied cleanly via #mood-veil + CSS filter in main.js
  }

  applyWorldEvent(_ev) {
    // Window rain speed, sky tint & traffic pods are driven on #rain-canvas in main.js
  }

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

  getDebugInfo() {
    const img = this.frontMesh.material.map && this.frontMesh.material.map.image;
    const pos = this.frontMesh.geometry && this.frontMesh.geometry.attributes.position;
    return {
      activeRoom: this.activeConfig ? this.activeConfig.id : null,
      frontVisible: this.frontMesh.visible,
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
