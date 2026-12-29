import * as THREE from 'three';
import { GaussianSplatEngine } from './splatEngine.js';

const canvas = document.getElementById('splat-canvas');
const statsEl = document.getElementById('splat-stats');
const roomRail = document.getElementById('room-rail');
const scaleSlider = document.getElementById('splat-scale-slider');
const scaleVal = document.getElementById('splat-scale-val');
const toggleGridBtn = document.getElementById('toggle-grid-btn');
const toggleMayaBtn = document.getElementById('toggle-maya-btn');
const togglePetBtn = document.getElementById('toggle-pet-btn');
const vrBtn = document.getElementById('vr-btn');
const gizmoBar = document.getElementById('gizmo-bar');
const gizmoName = document.getElementById('gizmo-name');

const importOpenBtn = document.getElementById('import-open-btn');
const importCloseBtn = document.getElementById('import-close-btn');
const importModal = document.getElementById('import-modal');
const dropzone = document.getElementById('dropzone');
const dropLabel = document.getElementById('drop-label');
const fileInput = document.getElementById('file-input');
const importLabel = document.getElementById('import-label');
const importGoBtn = document.getElementById('import-go-btn');
const importStatus = document.getElementById('import-status');

let splatsList = [];
let activeId = null;
let chosenFile = null;
let gridOn = false;
let mayaOn = false;
let petOn = false;
let vrOn = false;

const camState = { x: 0, y: 2.3, z: 0.25, tx: 0, ty: 2.3, tz: 0.25, yaw: 0, tyaw: 0, pitch: -0.02, tpitch: -0.02 };
const keys = new Set();
let dragging = false, lx = 0, ly = 0, moved = 0;

async function init() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0c12);
  const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 80);
  const engine = new GaussianSplatEngine(scene);
  const raycaster = new THREE.Raycaster();

  async function selectSplatRoom(entry) {
    activeId = entry.id;
    statsEl.textContent = `Loading ${entry.label}…`;
    document.querySelectorAll('.room-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.id === entry.id));
    const url = entry.spzUrl || entry.plyUrl || entry.splatUrl || entry.url;
    const fmt = entry.format || (entry.spzUrl ? 'spz' : entry.plyUrl ? 'ply' : 'splat');
    const info = await engine.loadSplatFromUrl(url, fmt, entry.label);
    const eyeY = info.eyeY || 1.62;
    camState.x = camState.tx = 0;
    camState.y = camState.ty = eyeY;
    camState.z = camState.tz = -0.12;
    camState.yaw = camState.tyaw = 0;
    camState.pitch = camState.tpitch = 0.0;
    statsEl.textContent = `${info.count.toLocaleString()} splats · floor y=0.0m · ${fmt.toUpperCase()}`;
  }

  function renderRoomRail() {
    roomRail.innerHTML = '';
    for (const s of splatsList) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `room-btn ${s.id === activeId ? 'is-active' : ''}`;
      b.dataset.id = s.id;
      b.textContent = s.label;
      b.addEventListener('click', () => selectSplatRoom(s));
      roomRail.appendChild(b);
    }
  }

  // Load manifest directly as static file so preview proxies NEVER block it with 403!
  const manResp = await fetch('/assets/splats/splats_manifest.json');
  splatsList = await manResp.json();
  renderRoomRail();
  if (splatsList.length > 0) {
    await selectSplatRoom(splatsList[0]);
  }

  window.__splatDebug = () => engine.getDebugInfo();

  let needsRender = true;
  const markDirty = () => { needsRender = true; };

  scaleSlider.addEventListener('input', () => {
    const v = Number(scaleSlider.value);
    scaleVal.textContent = `${v.toFixed(2)}×`;
    engine.setSplatScaleMultiplier(v);
    markDirty();
  });

  toggleGridBtn.addEventListener('click', () => {
    gridOn = !gridOn;
    toggleGridBtn.classList.toggle('active', gridOn);
    engine.setFloorGridVisible(gridOn);
    markDirty();
  });

  toggleMayaBtn.addEventListener('click', async () => {
    mayaOn = !mayaOn;
    if (mayaOn) petOn = false;
    toggleMayaBtn.classList.toggle('active', mayaOn);
    togglePetBtn.classList.toggle('active', petOn);
    await engine.toggleCompanion('maya', mayaOn);
    markDirty();
  });

  togglePetBtn.addEventListener('click', async () => {
    petOn = !petOn;
    if (petOn) mayaOn = false;
    togglePetBtn.classList.toggle('active', petOn);
    toggleMayaBtn.classList.toggle('active', mayaOn);
    await engine.toggleCompanion('biscuit', petOn);
    markDirty();
  });

  vrBtn.addEventListener('click', () => {
    vrOn = !vrOn;
    vrBtn.classList.toggle('active', vrOn);
    camera.fov = vrOn ? 68 : 48;
    camera.updateProjectionMatrix();
    markDirty();
  });

  // Gizmo controls
  document.querySelectorAll('[data-mv]').forEach((b) => {
    b.addEventListener('click', () => {
      const [dx, dy, dz] = b.dataset.mv.split(',').map(Number);
      engine.transformSelectedProp({ dx, dy, dz });
      markDirty();
    });
  });
  document.querySelectorAll('[data-rot]').forEach((b) => b.addEventListener('click', () => { engine.transformSelectedProp({ dRotY: Number(b.dataset.rot) }); markDirty(); }));
  document.querySelectorAll('[data-sc]').forEach((b) => b.addEventListener('click', () => { engine.transformSelectedProp({ scaleFactor: Number(b.dataset.sc) }); markDirty(); }));
  document.getElementById('gizmo-del').addEventListener('click', () => { engine.deleteSelectedProp(); gizmoBar.hidden = true; markDirty(); });
  document.getElementById('gizmo-done').addEventListener('click', () => { engine.selectProp(null); gizmoBar.hidden = true; markDirty(); });

  // Importer Modal (client-side ArrayBuffer fallback works even if /api/import is proxy-blocked)
  importOpenBtn.addEventListener('click', () => { importModal.hidden = false; });
  importCloseBtn.addEventListener('click', () => { importModal.hidden = true; });
  const pickFile = (f) => {
    if (!f) return;
    chosenFile = f;
    dropLabel.textContent = `${f.name} (${Math.max(1, Math.round(f.size / 1024))} KB)`;
    if (!importLabel.value) importLabel.value = f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
  };
  fileInput.addEventListener('change', () => pickFile(fileInput.files?.[0]));
  dropzone.addEventListener('dragover', (e) => e.preventDefault());
  dropzone.addEventListener('drop', (e) => { e.preventDefault(); pickFile(e.dataTransfer?.files?.[0]); });

  importGoBtn.addEventListener('click', async () => {
    if (!chosenFile) { importStatus.textContent = 'Select a file first.'; return; }
    const ext = (chosenFile.name.split('.').pop() || '').toLowerCase();
    const label = importLabel.value.trim() || chosenFile.name;
    importStatus.textContent = 'Loading into 3D scene…';
    try {
      if (['spz', 'ply', 'splat'].includes(ext)) {
        const buf = await chosenFile.arrayBuffer();
        const info = await engine.loadSplatFromArrayBuffer(buf, ext, label);
        statsEl.textContent = `${info.count.toLocaleString()} splats · ${label} · ${ext.toUpperCase()}`;
        markDirty();
        importModal.hidden = true;
      } else if (['glb', 'gltf', 'obj', 'stl'].includes(ext)) {
        const blobUrl = URL.createObjectURL(chosenFile);
        const prop = await engine.loadAndSpawnProp(blobUrl, ext, label, 0, -3.2);
        gizmoName.textContent = prop.label;
        gizmoBar.hidden = false;
        markDirty();
        importModal.hidden = true;
      } else {
        // Flow image -> send to server Depth-Anything-V2 -> .spz compiler
        const dataUrl = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(chosenFile); });
        const resp = await fetch('/api/import', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: chosenFile.name, dataBase64: dataUrl, label }),
        });
        const out = await resp.json();
        if (!out.ok) throw new Error(out.error || 'Import failed');
        splatsList.push(out.splat);
        renderRoomRail();
        await selectSplatRoom(out.splat);
        markDirty();
        importModal.hidden = true;
      }
      importStatus.textContent = 'Loaded!';
    } catch (err) {
      importStatus.textContent = `Error: ${err.message}`;
    }
  });

  // Camera input (orbit/look + WASD pocket walk)
  window.addEventListener('keydown', (e) => { keys.add(e.key.toLowerCase()); markDirty(); });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('pointerdown', (e) => { dragging = true; lx = e.clientX; ly = e.clientY; moved = 0; });
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lx, dy = e.clientY - ly;
    lx = e.clientX; ly = e.clientY;
    moved += Math.hypot(dx, dy);
    camState.tyaw = THREE.MathUtils.clamp(camState.tyaw - dx * 0.0024, -0.58, 0.58);
    camState.tpitch = THREE.MathUtils.clamp(camState.tpitch - dy * 0.0018, -0.35, 0.35);
    camState.tx = THREE.MathUtils.clamp(camState.tx + dx * 0.002, -0.95, 0.95);
    markDirty();
  });
  window.addEventListener('pointerup', (e) => {
    if (!dragging) return;
    dragging = false;
    if (e.target === canvas && moved < 6) {
      const ndc = new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const pid = engine.raycastProps(raycaster);
      if (pid) {
        const rec = engine.selectProp(pid);
        gizmoName.textContent = rec.label;
        gizmoBar.hidden = false;
        markDirty();
      }
    }
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    camState.tz = THREE.MathUtils.clamp(camState.tz + e.deltaY * 0.0022, -1.65, 1.15);
    markDirty();
  }, { passive: false });
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    markDirty();
  });

  // Also ensure room switch triggers render
  const origSelect = selectSplatRoom;
  window.__selectSplatAndRender = async (entry) => {
    await origSelect(entry);
    markDirty();
  };
  roomRail.addEventListener('click', () => { setTimeout(markDirty, 50); setTimeout(markDirty, 400); setTimeout(markDirty, 1200); });

  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    let moving = false;
    if (keys.has('w') || keys.has('arrowup')) { camState.tz = Math.max(-1.65, camState.tz - dt * 1.4); moving = true; }
    if (keys.has('s') || keys.has('arrowdown')) { camState.tz = Math.min(1.15, camState.tz + dt * 1.4); moving = true; }
    if (keys.has('a') || keys.has('arrowleft')) { camState.tx = Math.max(-0.95, camState.tx - dt * 1.4); moving = true; }
    if (keys.has('d') || keys.has('arrowright')) { camState.tx = Math.min(0.95, camState.tx + dt * 1.4); moving = true; }

    const k = 1 - Math.exp(-8 * dt);
    const diff =
      Math.abs(camState.x - camState.tx) +
      Math.abs(camState.y - camState.ty) +
      Math.abs(camState.z - camState.tz) +
      Math.abs(camState.yaw - camState.tyaw) +
      Math.abs(camState.pitch - camState.tpitch);

    if (diff > 0.0008 || moving) {
      camState.x = THREE.MathUtils.lerp(camState.x, camState.tx, k);
      camState.y = THREE.MathUtils.lerp(camState.y, camState.ty, k);
      camState.z = THREE.MathUtils.lerp(camState.z, camState.tz, k);
      camState.yaw = THREE.MathUtils.lerp(camState.yaw, camState.tyaw, k);
      camState.pitch = THREE.MathUtils.lerp(camState.pitch, camState.tpitch, k);
      needsRender = true;
    }

    if (!needsRender) return;
    needsRender = false;

    camera.position.set(camState.x, camState.y, camState.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = camState.yaw;
    camera.rotation.x = camState.pitch;

    renderer.render(scene, camera);
  });
}

init().catch((err) => { statsEl.textContent = `Error: ${err.message}`; console.error(err); });
