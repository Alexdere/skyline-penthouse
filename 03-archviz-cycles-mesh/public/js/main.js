import * as THREE from 'three';
import { BLUEPRINT, EYE_HEIGHT, resolveBlueprintWalk } from '/shared/blueprint.js';
import { CyclesArchvizEngine } from './archvizEngine.js';

const canvas = document.getElementById('archviz-canvas');
const statusLbl = document.getElementById('status-lbl');
const toggleCastBtn = document.getElementById('toggle-cast-btn');
const vrBtn = document.getElementById('vr-btn');
const importBtn = document.getElementById('import-btn');
const fileIn = document.getElementById('file-in');
const gizmoBar = document.getElementById('gizmo-bar');
const gizmoName = document.getElementById('gizmo-name');

const player = { x: 1.6, y: 0.0, z: 4.5, tx: 1.6, ty: 0.0, tz: 4.5, yaw: 0.56, tyaw: 0.56, pitch: -0.04, tpitch: -0.04, eyeOffset: EYE_HEIGHT, tEyeOffset: EYE_HEIGHT };
const keys = new Set();
let dragging = false, lx = 0, ly = 0, moved = 0, vrOn = false;

async function init() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0c12);
  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 90);
  const engine = new CyclesArchvizEngine(scene);
  const raycaster = new THREE.Raycaster();

  await engine.init();
  statusLbl.textContent = '3× Cycles raytraced lightmaps · 1:1 blueprint scale';

  function jumpToCamera(key) {
    document.querySelectorAll('.cam-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.cam === key));
    if (key === 'cutaway') {
      player.tx = -11.5; player.ty = 7.2; player.tz = 12.8;
      player.tEyeOffset = 0.0;
      player.tyaw = -0.78; player.tpitch = -0.34;
      return;
    }
    const r = BLUEPRINT.rooms[key];
    if (!r) return;
    player.tx = r.x; player.ty = r.y; player.tz = r.z;
    player.tEyeOffset = EYE_HEIGHT;
    player.tyaw = r.yaw || 0;
    player.tpitch = -0.04;
    if (key === 'rain_lounge') {
      player.tx = 1.6; player.tz = 4.5; player.tyaw = 0.56; player.tpitch = -0.04;
    }
  }

  document.querySelectorAll('.cam-btn').forEach((b) => b.addEventListener('click', () => jumpToCamera(b.dataset.cam)));

  toggleCastBtn.addEventListener('click', () => {
    const next = !engine.castGroup.visible;
    engine.castGroup.visible = next;
    toggleCastBtn.classList.toggle('active', next);
  });

  vrBtn.addEventListener('click', () => {
    vrOn = !vrOn;
    vrBtn.classList.toggle('active', vrOn);
    camera.fov = vrOn ? 70 : 56;
    camera.updateProjectionMatrix();
  });

  importBtn.addEventListener('click', () => fileIn.click());
  fileIn.addEventListener('change', async () => {
    const f = fileIn.files?.[0];
    if (!f) return;
    const ext = (f.name.split('.').pop() || '').toLowerCase();
    const url = URL.createObjectURL(f);
    const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
    const prop = await engine.loadAndSpawnProp(url, ext, f.name.replace(/\.[^.]+$/, ''), player.x + fx * 2.0, player.y, player.z + fz * 2.0);
    gizmoName.textContent = prop.label;
    gizmoBar.hidden = false;
  });

  document.querySelectorAll('[data-mv]').forEach((b) => b.addEventListener('click', () => {
    const [dx, dy, dz] = b.dataset.mv.split(',').map(Number);
    engine.transformSelectedProp({ dx, dy, dz });
  }));
  document.querySelectorAll('[data-rot]').forEach((b) => b.addEventListener('click', () => engine.transformSelectedProp({ dRotY: Number(b.dataset.rot) })));
  document.querySelectorAll('[data-sc]').forEach((b) => b.addEventListener('click', () => engine.transformSelectedProp({ scaleFactor: Number(b.dataset.sc) })));
  document.getElementById('gizmo-del').addEventListener('click', () => { engine.deleteSelectedProp(); gizmoBar.hidden = true; });
  document.getElementById('gizmo-done').addEventListener('click', () => { engine.selectProp(null); gizmoBar.hidden = true; });

  window.addEventListener('keydown', (e) => keys.add(e.key.toLowerCase()));
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('pointerdown', (e) => { dragging = true; lx = e.clientX; ly = e.clientY; moved = 0; });
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lx, dy = e.clientY - ly;
    lx = e.clientX; ly = e.clientY;
    moved += Math.hypot(dx, dy);
    player.tyaw += dx * 0.003;
    player.tpitch = THREE.MathUtils.clamp(player.tpitch + dy * 0.0022, -0.75, 0.7);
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
      }
    }
  });
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  });

  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    let fwd = 0, side = 0;
    if (keys.has('w') || keys.has('arrowup')) fwd += 1;
    if (keys.has('s') || keys.has('arrowdown')) fwd -= 1;
    if (keys.has('d') || keys.has('arrowright')) side += 1;
    if (keys.has('a') || keys.has('arrowleft')) side -= 1;
    if (fwd !== 0 || side !== 0) {
      player.tEyeOffset = EYE_HEIGHT;
      const spd = 3.2 * dt;
      const len = Math.hypot(fwd, side);
      fwd /= len; side /= len;
      const nx = player.tx + (-Math.sin(player.yaw) * fwd + Math.cos(player.yaw) * side) * spd;
      const nz = player.tz + (-Math.cos(player.yaw) * fwd - Math.sin(player.yaw) * side) * spd;
      const res = resolveBlueprintWalk({ x: player.tx, y: player.ty, z: player.tz }, { x: nx, y: player.ty, z: nz });
      player.tx = res.x; player.ty = res.y; player.tz = res.z;
    }

    const k = 1 - Math.exp(-6 * dt);
    player.x = THREE.MathUtils.lerp(player.x, player.tx, k);
    player.y = THREE.MathUtils.lerp(player.y, player.ty, k);
    player.z = THREE.MathUtils.lerp(player.z, player.tz, k);
    player.eyeOffset = THREE.MathUtils.lerp(player.eyeOffset, player.tEyeOffset, k);
    player.yaw = THREE.MathUtils.lerp(player.yaw, player.tyaw, k);
    player.pitch = THREE.MathUtils.lerp(player.pitch, player.tpitch, k);

    camera.position.set(player.x, player.y + player.eyeOffset, player.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch;

    engine.update(dt, camera);
    renderer.render(scene, camera);
  });
}

init().catch((err) => { statusLbl.textContent = `Error: ${err.message}`; console.error(err); });
