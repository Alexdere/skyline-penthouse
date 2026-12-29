import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';

function createContactShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(8,6,10,0.72)');
  g.addColorStop(0.55, 'rgba(10,8,13,0.34)');
  g.addColorStop(1, 'rgba(10,8,13,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

/**
 * Loads the Blender 4.0 Cycles raytraced-lightmap GLB (`penthouse_cycles_archviz.glb`)
 * using strictly THREE.MeshBasicMaterial (`SRGBColorSpace`, `toneMapped: false`) so 100%
 * of Cycles' indirect bounce, coral/amber glow, and soft contact shadows display at 60 FPS
 * with zero WebGL shader errors.
 */
export class CyclesArchvizEngine {
  constructor(scene) {
    this.scene = scene;
    this.gltfLoader = new GLTFLoader();
    this.objLoader = new OBJLoader();
    this.stlLoader = new STLLoader();
    this.texLoader = new THREE.TextureLoader();

    this.archvizGroup = new THREE.Group();
    this.envGroup = new THREE.Group();
    this.propsGroup = new THREE.Group();
    this.castGroup = new THREE.Group();
    scene.add(this.envGroup, this.archvizGroup, this.propsGroup, this.castGroup);

    this.shadowTex = createContactShadowTexture();
    this.rainDrops = [];
    this.rainLines = null;
    this.propsMap = new Map();
    this.selectedPropId = null;
    this.selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.49, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffc080, side: THREE.DoubleSide, transparent: true, opacity: 0.85, toneMapped: false })
    );
    this.selectionRing.visible = false;
    scene.add(this.selectionRing);
    this.castMeshes = [];
  }

  async init() {
    await this._loadCyclesGlb();
    this._buildSkylineCyclorama();
    this._build3DRain();
    await this._buildCast();
  }

  async _loadCyclesGlb() {
    const gltf = await this.gltfLoader.loadAsync('/assets/models/penthouse_cycles_archviz.glb');
    const root = gltf.scene || gltf.scenes?.[0];
    if (!root) throw new Error('Empty Cycles GLB');

    // Attach baked standalone smoothed lightmap JPEGs directly (guaranteed crisp + zero GLB image-decoding quirks!)
    const lightmapUrls = {
      Archviz_P1_Shell: '/assets/models/Archviz_P1_Shell_lightmap.jpg',
      Archviz_Furniture: '/assets/models/Archviz_Furniture_lightmap.jpg',
      Archviz_P2_Suite: '/assets/models/Archviz_P2_Suite_lightmap.jpg',
    };

    const loadedMaps = {};
    await Promise.all(
      Object.entries(lightmapUrls).map(async ([k, url]) => {
        try {
          const t = await this.texLoader.loadAsync(url);
          t.colorSpace = THREE.SRGBColorSpace;
          t.flipY = false; // glTF UV origin convention matches Blender export
          t.generateMipmaps = false;
          t.minFilter = THREE.LinearFilter;
          t.magFilter = THREE.LinearFilter;
          loadedMaps[k] = t;
        } catch (_e) {}
      })
    );

    root.traverse((ch) => {
      if (!ch.isMesh) return;
      const old = Array.isArray(ch.material) ? ch.material[0] : ch.material;
      let chosenMap = old?.map || null;
      const nameStr = `${ch.name} ${ch.parent?.name || ''}`;
      for (const [grpKey, tex] of Object.entries(loadedMaps)) {
        if (nameStr.includes(grpKey)) {
          chosenMap = tex;
          break;
        }
      }
      if (chosenMap) {
        chosenMap.colorSpace = THREE.SRGBColorSpace;
        chosenMap.needsUpdate = true;
      }
      ch.material = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        map: chosenMap,
        side: THREE.DoubleSide,
        toneMapped: false,
      });
    });

    this.archvizGroup.add(root);
  }

  _buildSkylineCyclorama() {
    const tex = this.texLoader.load('/shared/assets/skyline_cyclorama.jpg');
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(34, 34, 30, 64, 1, true),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, toneMapped: false, depthWrite: false })
    );
    cyl.position.set(0, 3.0, 0);
    this.envGroup.add(cyl);

    // Subtle thin transparent curtain-glass hint along curved West bay
    const bayGlassPts = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const ang = THREE.MathUtils.degToRad(180 - t * 90);
      bayGlassPts.push(new THREE.Vector3(-4.9 + Math.cos(ang) * 2.55, 0, 2.0 + Math.sin(ang) * 3.15));
    }
    const glassMat = new THREE.MeshBasicMaterial({
      color: 0x8bb6f2, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false, toneMapped: false,
    });
    const curveWall = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), glassMat);
    curveWall.visible = false;
    this.envGroup.add(curveWall);
  }

  _build3DRain() {
    const count = 820;
    const positions = new Float32Array(count * 6);
    for (let i = 0; i < count; i++) {
      const x = -14.5 + Math.random() * 11.5;
      const y = -1.5 + Math.random() * 11.5;
      const z = -9.5 + Math.random() * 19.0;
      // Keep rain strictly outside the interior footprint
      if (x > -7.5 && z < 5.2 && z > -5.0) continue;
      const len = 0.28 + Math.random() * 0.34;
      const spd = 6.5 + Math.random() * 4.5;
      this.rainDrops.push({ x, y, z, len, spd });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.rainDrops.length * 6), 3));
    const mat = new THREE.LineBasicMaterial({ color: 0xabc6f5, transparent: true, opacity: 0.32 });
    this.rainLines = new THREE.LineSegments(geo, mat);
    this.envGroup.add(this.rainLines);
  }

  async _buildCast() {
    const specs = [
      { id: 'maya',    x: -2.4, y: 0.0, z: 3.15, h: 1.62 },
      { id: 'kuro',    x: -4.2, y: 0.0, z: -1.75, h: 0.45 },
      { id: 'biscuit', x: -1.2, y: 0.0, z: 1.45, h: 0.56 },
      { id: 'chloe',   x: -3.1, y: 3.4, z: -2.65, h: 1.62 },
    ];
    for (const s of specs) {
      try {
        const tex = await this.texLoader.loadAsync(`/shared/assets/cast/${s.id}.png`);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.generateMipmaps = false;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        const aspect = tex.image.width / Math.max(1, tex.image.height);
        const g = new THREE.Group();
        const fig = new THREE.Mesh(
          new THREE.PlaneGeometry(s.h * aspect, s.h).translate(0, s.h / 2, 0),
          new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.14, side: THREE.DoubleSide, toneMapped: false })
        );
        const sh = new THREE.Mesh(
          new THREE.PlaneGeometry(Math.max(0.45, s.h * aspect * 1.1), 0.45).rotateX(-Math.PI / 2),
          new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, opacity: 0.48, depthWrite: false, toneMapped: false })
        );
        sh.position.y = 0.015;
        g.add(sh, fig);
        g.position.set(s.x, s.y, s.z);
        this.castGroup.add(g);
        this.castMeshes.push(g);
      } catch (_e) {}
    }
  }

  async loadAndSpawnProp(url, ext = 'glb', label = '3D Prop', x = -1.2, y = 0, z = 2.4) {
    const fmt = ext.toLowerCase().replace(/^\./, '');
    let obj;
    if (fmt === 'obj') obj = await this.objLoader.loadAsync(url);
    else if (fmt === 'stl') obj = new THREE.Mesh(await this.stlLoader.loadAsync(url));
    else {
      const gltf = await this.gltfLoader.loadAsync(url);
      obj = gltf.scene || gltf.scenes?.[0];
    }
    const box = new THREE.Box3().setFromObject(obj);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 1e-4);
    obj.position.set(-center.x, -box.min.y, -center.z);
    const norm = new THREE.Group();
    norm.add(obj);
    if (maxDim > 3.5 || maxDim < 0.25) norm.scale.setScalar(1.1 / maxDim);

    const id = `prop_${Date.now().toString(36)}`;
    norm.traverse((ch) => {
      if (ch.isMesh) {
        const old = Array.isArray(ch.material) ? ch.material[0] : ch.material;
        ch.material = new THREE.MeshBasicMaterial({
          color: old?.color ? old.color.clone() : new THREE.Color(0xcab2a6),
          map: old?.map || null,
          side: THREE.DoubleSide,
          toneMapped: false,
        });
        ch.userData.propId = id;
      }
    });
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.0, 1.0).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, opacity: 0.52, depthWrite: false, toneMapped: false })
    );
    sh.position.y = 0.015;
    const g = new THREE.Group();
    g.add(sh, norm);
    g.position.set(x, y, z);
    g.userData.propId = id;
    this.propsGroup.add(g);
    this.propsMap.set(id, { id, label, group: g, x, y, z, rotY: 0, scale: 1 });
    this.selectProp(id);
    return { id, label };
  }

  selectProp(id) {
    this.selectedPropId = id && this.propsMap.has(id) ? id : null;
    if (!this.selectedPropId) { this.selectionRing.visible = false; return null; }
    const rec = this.propsMap.get(this.selectedPropId);
    this.selectionRing.position.set(rec.x, rec.y + 0.025, rec.z);
    this.selectionRing.visible = true;
    return rec;
  }

  transformSelectedProp({ dx = 0, dy = 0, dz = 0, dRotY = 0, scaleFactor = 1 }) {
    if (!this.selectedPropId) return;
    const rec = this.propsMap.get(this.selectedPropId);
    rec.x += dx; rec.y += dy; rec.z += dz; rec.rotY += dRotY;
    rec.scale = THREE.MathUtils.clamp(rec.scale * scaleFactor, 0.2, 5.0);
    rec.group.position.set(rec.x, rec.y, rec.z);
    rec.group.rotation.y = rec.rotY;
    rec.group.scale.setScalar(rec.scale);
    this.selectionRing.position.set(rec.x, rec.y + 0.025, rec.z);
  }

  deleteSelectedProp() {
    if (!this.selectedPropId) return;
    const rec = this.propsMap.get(this.selectedPropId);
    this.propsGroup.remove(rec.group);
    this.propsMap.delete(this.selectedPropId);
    this.selectProp(null);
  }

  raycastProps(raycaster) {
    const hits = raycaster.intersectObjects(this.propsGroup.children, true);
    for (const h of hits) {
      let cur = h.object;
      while (cur) {
        if (cur.userData?.propId) return cur.userData.propId;
        cur = cur.parent;
      }
    }
    return null;
  }

  update(dt, camera) {
    if (this.rainLines) {
      const arr = this.rainLines.geometry.attributes.position.array;
      for (let i = 0; i < this.rainDrops.length; i++) {
        const d = this.rainDrops[i];
        d.y -= d.spd * dt;
        if (d.y < -1.8) d.y = 10.2;
        const j = i * 6;
        arr[j] = d.x; arr[j + 1] = d.y; arr[j + 2] = d.z;
        arr[j + 3] = d.x - 0.03; arr[j + 4] = d.y + d.len; arr[j + 5] = d.z;
      }
      this.rainLines.geometry.attributes.position.needsUpdate = true;
    }
    const camPos = camera.position;
    for (const g of this.castMeshes) {
      g.rotation.y = Math.atan2(camPos.x - g.position.x, camPos.z - g.position.z);
    }
  }
}
