import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';

function createGaussianDiscTexture() {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.42, 'rgba(255,255,255,0.92)');
  g.addColorStop(0.72, 'rgba(255,255,255,0.45)');
  g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function createContactShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(8,6,10,0.72)');
  g.addColorStop(0.55, 'rgba(10,8,13,0.34)');
  g.addColorStop(1, 'rgba(10,8,13,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function decodeFloat16(h) {
  const s = (h & 0x8000) >> 15;
  const e = (h & 0x7c00) >> 10;
  const f = h & 0x03ff;
  if (e === 0) return (s ? -1 : 1) * Math.pow(2, -14) * (f / 1024);
  if (e === 0x1f) return f ? NaN : (s ? -1 : 1) * Infinity;
  return (s ? -1 : 1) * Math.pow(2, e - 15) * (1 + f / 1024);
}

async function gunzipBuffer(arrayBuf) {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Browser does not support DecompressionStream("gzip")');
  }
  const ds = new DecompressionStream('gzip');
  const stream = new Blob([arrayBuf]).stream().pipeThrough(ds);
  return await new Response(stream).arrayBuffer();
}

const SH_C0 = 0.28209479177387814;

/**
 * Parses our compact gzipped SPZ1 format OR standard Niantic/World Labs NGSP (0x5053474e) SPZ v2.
 */
async function parseSpz(arrayBuf) {
  const raw = await gunzipBuffer(arrayBuf);
  const dv = new DataView(raw);
  const magic = dv.getUint32(0, true);

  // SPZ1 ('S','P','Z','1' = 0x315a5053)
  if (magic === 0x315a5053) {
    const count = dv.getUint32(4, true);
    const eyeY = dv.getFloat32(8, true);
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count * 2);
    const normals = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    let off = 16;
    for (let i = 0; i < count; i++) {
      positions[i * 3] = dv.getFloat32(off, true);
      positions[i * 3 + 1] = dv.getFloat32(off + 4, true);
      positions[i * 3 + 2] = dv.getFloat32(off + 8, true);
      scales[i * 2] = Math.max(0.012, decodeFloat16(dv.getUint16(off + 12, true)));
      scales[i * 2 + 1] = Math.max(0.012, decodeFloat16(dv.getUint16(off + 14, true)));
      normals[i * 3] = dv.getInt8(off + 16) / 127;
      normals[i * 3 + 1] = dv.getInt8(off + 17) / 127;
      normals[i * 3 + 2] = dv.getInt8(off + 18) / 127;
      colors[i * 3] = dv.getUint8(off + 20) / 255;
      colors[i * 3 + 1] = dv.getUint8(off + 21) / 255;
      colors[i * 3 + 2] = dv.getUint8(off + 22) / 255;
      off += 24;
    }
    return { count, eyeY, positions, scales, normals, colors };
  }

  // Standard Niantic / World Labs SPZ v2 ('N','G','S','P' = 0x5053474e)
  if (magic === 0x5053474e) {
    const version = dv.getUint32(4, true);
    const numPoints = dv.getUint32(8, true);
    const fractionalBits = dv.getUint8(13) || 12;
    const scaleFactor = 1 / (1 << fractionalBits);
    const maxRender = Math.min(numPoints, 48000);
    const stride = Math.max(1, Math.floor(numPoints / maxRender));
    const count = Math.ceil(numPoints / stride);

    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count * 2);
    const normals = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const posStart = 16;
    const alphaStart = posStart + numPoints * 9;
    const colStart = alphaStart + numPoints;
    const scaleStart = colStart + numPoints * 3;
    const read24 = (o) => {
      let v = dv.getUint8(o) | (dv.getUint8(o + 1) << 8) | (dv.getUint8(o + 2) << 16);
      if (v & 0x800000) v |= ~0xffffff;
      return v * scaleFactor;
    };
    const outIdxLimit = version >= 2 ? count : count;
    for (let j = 0; j < outIdxLimit; j++) {
      const i = j * stride;
      // OpenCV (+x left, +y down, +z forward) -> OpenGL (+x right, +y up, -z forward)
      positions[j * 3] = read24(posStart + i * 9);
      positions[j * 3 + 1] = -read24(posStart + i * 9 + 3);
      positions[j * 3 + 2] = -read24(posStart + i * 9 + 6);
      const s0 = Math.exp(dv.getUint8(scaleStart + i * 3) / 16 - 10);
      const s1 = Math.exp(dv.getUint8(scaleStart + i * 3 + 1) / 16 - 10);
      scales[j * 2] = THREE.MathUtils.clamp(s0 * 2.2, 0.018, 0.28);
      scales[j * 2 + 1] = THREE.MathUtils.clamp(s1 * 2.2, 0.018, 0.28);
      normals[j * 3] = 0;
      normals[j * 3 + 1] = 0;
      normals[j * 3 + 2] = 1;
      const cOff = colStart + i * 3;
      colors[j * 3] = THREE.MathUtils.clamp(0.5 + ((dv.getUint8(cOff) / 255 - 0.5) * 2), 0, 1);
      colors[j * 3 + 1] = THREE.MathUtils.clamp(0.5 + ((dv.getUint8(cOff + 1) / 255 - 0.5) * 2), 0, 1);
      colors[j * 3 + 2] = THREE.MathUtils.clamp(0.5 + ((dv.getUint8(cOff + 2) / 255 - 0.5) * 2), 0, 1);
    }
    return { count, eyeY: 1.62, positions, scales, normals, colors };
  }

  throw new Error('Unsupported SPZ magic header');
}

/**
 * Parses standard binary little-endian 3DGS `.ply`.
 */
function parsePly(arrayBuf) {
  const bytes = new Uint8Array(arrayBuf);
  const headerSlice = new TextDecoder().decode(bytes.subarray(0, Math.min(4096, bytes.length)));
  const endMarker = 'end_header\n';
  const endPos = headerSlice.indexOf(endMarker);
  if (endPos < 0) throw new Error('Invalid PLY header');
  const headerText = headerSlice.slice(0, endPos);
  const bodyOffset = endPos + endMarker.length;

  let vertexCount = 0;
  const props = [];
  for (const line of headerText.split('\n')) {
    const t = line.trim();
    if (t.startsWith('element vertex ')) vertexCount = parseInt(t.split(/\s+/)[2], 10);
    else if (t.startsWith('property ')) {
      const parts = t.split(/\s+/);
      props.push({ type: parts[1], name: parts[2] });
    }
  }
  const typeSize = (t) => (t === 'double' ? 8 : t === 'uchar' || t === 'uint8' ? 1 : 4);
  let stride = 0;
  const offsetMap = {};
  for (const p of props) {
    offsetMap[p.name] = { off: stride, type: p.type };
    stride += typeSize(p.type);
  }

  const maxRender = Math.min(vertexCount, 50000);
  const step = Math.max(1, Math.floor(vertexCount / maxRender));
  const count = Math.ceil(vertexCount / step);
  const dv = new DataView(arrayBuf, bodyOffset);

  const positions = new Float32Array(count * 3);
  const scales = new Float32Array(count * 2);
  const normals = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  const readProp = (vOff, name, fallback = 0) => {
    const info = offsetMap[name];
    if (!info) return fallback;
    const o = vOff + info.off;
    if (info.type === 'uchar' || info.type === 'uint8') return dv.getUint8(o) / 255;
    if (info.type === 'double') return dv.getFloat64(o, true);
    return dv.getFloat32(o, true);
  };

  for (let j = 0; j < count; j++) {
    const vOff = j * step * stride;
    positions[j * 3] = readProp(vOff, 'x');
    positions[j * 3 + 1] = readProp(vOff, 'y');
    positions[j * 3 + 2] = readProp(vOff, 'z');
    if (offsetMap.scale_0) {
      scales[j * 2] = THREE.MathUtils.clamp(Math.exp(readProp(vOff, 'scale_0', -3)), 0.012, 0.30);
      scales[j * 2 + 1] = THREE.MathUtils.clamp(Math.exp(readProp(vOff, 'scale_1', -3)), 0.012, 0.30);
    } else {
      scales[j * 2] = 0.06;
      scales[j * 2 + 1] = 0.06;
    }
    if (offsetMap.rot_0 && offsetMap.rot_1 && offsetMap.rot_2 && offsetMap.rot_3) {
      const q = new THREE.Quaternion(
        readProp(vOff, 'rot_1'),
        readProp(vOff, 'rot_2'),
        readProp(vOff, 'rot_3'),
        readProp(vOff, 'rot_0')
      ).normalize();
      const n = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
      normals[j * 3] = n.x;
      normals[j * 3 + 1] = n.y;
      normals[j * 3 + 2] = n.z;
    } else {
      normals[j * 3 + 2] = 1;
    }
    if (offsetMap.f_dc_0) {
      colors[j * 3] = THREE.MathUtils.clamp(0.5 + SH_C0 * readProp(vOff, 'f_dc_0'), 0, 1);
      colors[j * 3 + 1] = THREE.MathUtils.clamp(0.5 + SH_C0 * readProp(vOff, 'f_dc_1'), 0, 1);
      colors[j * 3 + 2] = THREE.MathUtils.clamp(0.5 + SH_C0 * readProp(vOff, 'f_dc_2'), 0, 1);
    } else {
      colors[j * 3] = readProp(vOff, 'red', 0.8);
      colors[j * 3 + 1] = readProp(vOff, 'green', 0.72);
      colors[j * 3 + 2] = readProp(vOff, 'blue', 0.72);
    }
  }
  return { count, eyeY: 1.62, positions, scales, normals, colors };
}

/**
 * Parses standard 32-byte Antimatter15 `.splat` binary format.
 */
function parseSplatBin(arrayBuf) {
  const total = Math.floor(arrayBuf.byteLength / 32);
  const maxRender = Math.min(total, 50000);
  const step = Math.max(1, Math.floor(total / maxRender));
  const count = Math.ceil(total / step);
  const dv = new DataView(arrayBuf);

  const positions = new Float32Array(count * 3);
  const scales = new Float32Array(count * 2);
  const normals = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  for (let j = 0; j < count; j++) {
    const o = j * step * 32;
    positions[j * 3] = dv.getFloat32(o, true);
    positions[j * 3 + 1] = dv.getFloat32(o + 4, true);
    positions[j * 3 + 2] = dv.getFloat32(o + 8, true);
    scales[j * 2] = THREE.MathUtils.clamp(dv.getFloat32(o + 12, true), 0.014, 0.30);
    scales[j * 2 + 1] = THREE.MathUtils.clamp(dv.getFloat32(o + 16, true), 0.014, 0.30);
    colors[j * 3] = dv.getUint8(o + 24) / 255;
    colors[j * 3 + 1] = dv.getUint8(o + 25) / 255;
    colors[j * 3 + 2] = dv.getUint8(o + 26) / 255;
    normals[j * 3] = 0;
    normals[j * 3 + 1] = 0;
    normals[j * 3 + 2] = 1;
  }
  return { count, eyeY: 1.62, positions, scales, normals, colors };
}

/**
 * Renders 3D Gaussian Splats using strictly THREE.MeshBasicMaterial on InstancedMesh
 * (100% compatible across GPUs and SwiftShader headless WebGL — ZERO ShaderMaterial).
 */
export class GaussianSplatEngine {
  constructor(scene) {
    this.scene = scene;
    this.splatGroup = new THREE.Group();
    this.propsGroup = new THREE.Group();
    this.castGroup = new THREE.Group();
    this.scene.add(this.splatGroup);
    this.scene.add(this.propsGroup);
    this.scene.add(this.castGroup);

    this.discTex = createGaussianDiscTexture();
    this.shadowTex = createContactShadowTexture();
    this.splatMesh = null;
    this.splatData = null;
    this.splatScaleMult = 1.0;

    this.gltfLoader = new GLTFLoader();
    this.objLoader = new OBJLoader();
    this.stlLoader = new STLLoader();
    this.texLoader = new THREE.TextureLoader();

    // Invisible calibrated floor grid overlay (y = 0) toggleable by user
    this.floorGrid = new THREE.GridHelper(16, 16, 0xff9eb0, 0x3b3545);
    this.floorGrid.position.y = 0.004;
    this.floorGrid.material.transparent = true;
    this.floorGrid.material.opacity = 0.25;
    this.floorGrid.visible = false;
    this.scene.add(this.floorGrid);

    this.propsMap = new Map();
    this.selectedPropId = null;
    this.selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.52, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffc080, side: THREE.DoubleSide, transparent: true, opacity: 0.85, toneMapped: false })
    );
    this.selectionRing.visible = false;
    this.scene.add(this.selectionRing);

    this.companionMesh = null;
    this.activeSplatInfo = null;
  }

  _buildInstancedSplats(data) {
    if (this.splatMesh) {
      this.splatGroup.remove(this.splatMesh);
      this.splatMesh.geometry.dispose();
      this.splatMesh.material.dispose();
      this.splatMesh = null;
    }

    this.splatData = data;
    // Opaque 8-sided elliptical disc: eliminates alpha-test discard & ~10x overdraw
    // while keeping watertight surface-normal tangent coverage at 1.0x scale.
    const geo = new THREE.CircleGeometry(0.72, 8);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      depthWrite: true,
      depthTest: true,
      side: THREE.DoubleSide,
      toneMapped: false,
    });

    const mesh = new THREE.InstancedMesh(geo, mat, data.count);
    mesh.frustumCulled = false;

    const dummy = new THREE.Object3D();
    const zAxis = new THREE.Vector3(0, 0, 1);
    const nVec = new THREE.Vector3();
    const col = new THREE.Color();

    for (let i = 0; i < data.count; i++) {
      dummy.position.set(data.positions[i * 3], data.positions[i * 3 + 1], data.positions[i * 3 + 2]);
      nVec.set(data.normals[i * 3], data.normals[i * 3 + 1], data.normals[i * 3 + 2]);
      if (nVec.lengthSq() < 0.01) nVec.set(0, 0, 1);
      else nVec.normalize();
      dummy.quaternion.setFromUnitVectors(zAxis, nVec);
      dummy.scale.set(
        data.scales[i * 2] * this.splatScaleMult,
        data.scales[i * 2 + 1] * this.splatScaleMult,
        1
      );
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      // THREE.InstancedMesh.setColorAt expects linear space when outputColorSpace = SRGBColorSpace!
      col.setRGB(data.colors[i * 3], data.colors[i * 3 + 1], data.colors[i * 3 + 2]);
      col.convertSRGBToLinear();
      mesh.setColorAt(i, col);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    this.splatMesh = mesh;
    this.splatGroup.add(mesh);
  }

  setSplatScaleMultiplier(mult) {
    this.splatScaleMult = THREE.MathUtils.clamp(mult, 0.55, 2.2);
    if (!this.splatMesh || !this.splatData) return;
    const data = this.splatData;
    const dummy = new THREE.Object3D();
    const zAxis = new THREE.Vector3(0, 0, 1);
    const nVec = new THREE.Vector3();
    for (let i = 0; i < data.count; i++) {
      dummy.position.set(data.positions[i * 3], data.positions[i * 3 + 1], data.positions[i * 3 + 2]);
      nVec.set(data.normals[i * 3], data.normals[i * 3 + 1], data.normals[i * 3 + 2]).normalize();
      dummy.quaternion.setFromUnitVectors(zAxis, nVec);
      dummy.scale.set(data.scales[i * 2] * this.splatScaleMult, data.scales[i * 2 + 1] * this.splatScaleMult, 1);
      dummy.updateMatrix();
      this.splatMesh.setMatrixAt(i, dummy.matrix);
    }
    this.splatMesh.instanceMatrix.needsUpdate = true;
  }

  setFloorGridVisible(visible) {
    this.floorGrid.visible = Boolean(visible);
  }

  async loadSplatFromUrl(url, formatHint = 'spz', label = '') {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`Failed to fetch ${url} (${resp.status})`);
    const buf = await resp.arrayBuffer();
    return this.loadSplatFromArrayBuffer(buf, formatHint, label || url);
  }

  async loadSplatFromArrayBuffer(buf, ext = 'spz', label = 'Splat') {
    const fmt = ext.toLowerCase().replace(/^\./, '');
    let data;
    if (fmt === 'spz') data = await parseSpz(buf);
    else if (fmt === 'ply') data = parsePly(buf);
    else data = parseSplatBin(buf);

    this._buildInstancedSplats(data);
    this.activeSplatInfo = { label, format: fmt, count: data.count, eyeY: data.eyeY || 1.62 };
    return this.activeSplatInfo;
  }

  async loadAndSpawnProp(url, ext = 'glb', label = '3D Prop', x = 0, z = -3.4) {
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
    const s = maxDim > 3.5 || maxDim < 0.25 ? 1.15 / maxDim : 1.0;
    norm.scale.setScalar(s);

    const id = `prop_${Date.now().toString(36)}`;
    norm.traverse((ch) => {
      if (ch.isMesh) {
        const old = Array.isArray(ch.material) ? ch.material[0] : ch.material;
        const col = old?.color ? old.color.clone() : new THREE.Color(0xceb4a8);
        ch.material = new THREE.MeshBasicMaterial({
          color: col,
          map: old?.map || null,
          side: THREE.DoubleSide,
          toneMapped: false,
        });
        ch.userData.propId = id;
      }
    });

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false })
    );
    shadow.position.y = 0.01;

    const group = new THREE.Group();
    group.add(shadow, norm);
    group.position.set(x, 0.0, z);
    group.userData.propId = id;
    this.propsGroup.add(group);

    this.propsMap.set(id, { id, label, group, x, y: 0, z, rotY: 0, scale: 1 });
    this.selectProp(id);
    return { id, label };
  }

  selectProp(id) {
    this.selectedPropId = id && this.propsMap.has(id) ? id : null;
    if (!this.selectedPropId) {
      this.selectionRing.visible = false;
      return null;
    }
    const rec = this.propsMap.get(this.selectedPropId);
    this.selectionRing.position.set(rec.x, rec.y + 0.025, rec.z);
    this.selectionRing.visible = true;
    return rec;
  }

  transformSelectedProp({ dx = 0, dy = 0, dz = 0, dRotY = 0, scaleFactor = 1 }) {
    if (!this.selectedPropId) return;
    const rec = this.propsMap.get(this.selectedPropId);
    rec.x += dx;
    rec.y += dy;
    rec.z += dz;
    rec.rotY += dRotY;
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

  async toggleCompanion(id = 'maya', show = true) {
    if (this.companionMesh) {
      this.castGroup.remove(this.companionMesh);
      this.companionMesh = null;
    }
    if (!show) return;
    const tex = await this.texLoader.loadAsync(`/shared/assets/cast/${id}.png`);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    const aspect = tex.image.width / Math.max(1, tex.image.height);
    const h = id === 'biscuit' ? 0.62 : id === 'kuro' ? 0.48 : 1.66;

    const g = new THREE.Group();
    const fig = new THREE.Mesh(
      new THREE.PlaneGeometry(h * aspect, h).translate(0, h / 2, 0),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.14, side: THREE.DoubleSide, toneMapped: false })
    );
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.max(0.55, h * aspect * 1.15), 0.55).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, opacity: 0.52, depthWrite: false, toneMapped: false })
    );
    sh.position.y = 0.015;
    g.add(sh, fig);
    g.position.set(id === 'biscuit' || id === 'kuro' ? 0.9 : 1.35, 0.0, -3.5);
    this.companionMesh = g;
    this.castGroup.add(g);
  }

  getDebugInfo() {
    return {
      activeSplat: this.activeSplatInfo,
      propsCount: this.propsMap.size,
      gridVisible: this.floorGrid.visible,
    };
  }
}
