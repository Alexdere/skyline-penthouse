import * as THREE from 'three';
import {
  ROOMS,
  ROOM_ORDER,
  DOLLHOUSE,
  MOOD_PRESETS,
  WORLD_EVENTS,
} from './rooms.js';
import { DepthWorldEngine } from './depthWorld.js';
import { PenthouseAudio } from './audio.js';
import { RESIDENT_PROFILES, buildCompanionReply } from './companionDialogue.js';

const canvas = document.getElementById('penthouse-canvas');
const moodVeil = document.getElementById('mood-veil');
const rainCanvas = document.getElementById('rain-canvas');
const rainCtx = rainCanvas ? rainCanvas.getContext('2d') : null;
const spatialOverlay = document.getElementById('spatial-overlay');
const loadingOverlay = document.getElementById('loading-overlay');
const loadingStatus = document.getElementById('loading-status');

const currentFloorBadge = document.getElementById('current-floor-badge');
const currentZoneLabel = document.getElementById('current-zone-label');
const railSlider = document.getElementById('rail-progress-slider');

const modeWalkBtn = document.getElementById('mode-walk-btn');
const modeTourBtn = document.getElementById('mode-tour-btn');
const modeDollhouseBtn = document.getElementById('mode-dollhouse-btn');

const tvToggleBtn = document.getElementById('tv-toggle-btn');
const broadcastPill = document.getElementById('broadcast-pill');
const broadcastBadge = document.getElementById('broadcast-badge');
const broadcastClock = document.getElementById('broadcast-clock');
const broadcastHeadline = document.getElementById('broadcast-headline');
const broadcastTicker = document.getElementById('broadcast-ticker');

const audioToggleBtn = document.getElementById('audio-toggle-btn');
const audioLabel = document.getElementById('audio-label');
const directorToggleBtn = document.getElementById('director-toggle-btn');
const directorCloseBtn = document.getElementById('director-close-btn');
const directorPanel = document.getElementById('director-panel');
const worldEventSelect = document.getElementById('world-event-select');

const charCard = document.getElementById('character-card');
const charCardName = document.getElementById('char-card-name');
const charCardRole = document.getElementById('char-card-role');
const charCardLine = document.getElementById('char-card-line');
const charCardActivity = document.getElementById('char-card-activity');
const charCardClose = document.getElementById('char-card-close');
const charNextLineBtn = document.getElementById('char-next-line-btn');
const charChatForm = document.getElementById('char-chat-form');
const charChatInput = document.getElementById('char-chat-input');
const charChatSend = document.getElementById('char-chat-send');

const hintEl = document.getElementById('controls-hint');
const hintDismissBtn = document.getElementById('hint-dismiss-btn');

const audio = new PenthouseAudio();

const FREEDOM_PRESETS = {
  guided: 0.55,
  balanced: 1.0,
  wide: 1.55,
};

let viewMode = 'walk'; // 'walk' | 'tour' | 'dollhouse'
let currentRoomId = 'rain_lounge';
let currentMoodKey = 'coral';
let currentWorldEventKey = 'rain_divert';
let freedomScale = FREEDOM_PRESETS.balanced;
let isTransitioning = false;
let activeResidentId = null;
const residentLineIndex = {};
let isSliderDragging = false;
let tourTimer = 0;

// Smooth 3D pocket roam & look state inside the active depth-mesh room
const camState = {
  dolly: 0.16,
  targetDolly: 0.16,
  strafe: 0.0,
  targetStrafe: 0.0,
  yaw: 0.0,
  targetYaw: 0.0,
  pitch: 0.0,
  targetPitch: 0.0,
  pointerNormX: 0.0,
  pointerNormY: 0.0,
};

const keys = new Set();
let isDragging = false;
let lastX = 0;
let lastY = 0;

// Projected 3D overlay DOM anchors
let projectedNodes = [];

async function init() {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.debug.onShaderError = (gl, program, vs, fs) => {
    console.error(
      'SHADER ERROR:',
      gl.getShaderInfoLog(vs),
      gl.getShaderInfoLog(fs),
      gl.getProgramInfoLog(program)
    );
  };

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0d14);

  const camera = new THREE.PerspectiveCamera(
    44,
    window.innerWidth / window.innerHeight,
    0.1,
    40
  );
  camera.position.set(0, 0, 0);

  const world = new DepthWorldEngine(scene);

  function updateBroadcastUI() {
    const ev = WORLD_EVENTS[currentWorldEventKey] || WORLD_EVENTS.rain_divert;
    broadcastBadge.textContent = ev.badge;
    broadcastBadge.style.background =
      currentWorldEventKey === 'compute_surge' ? '#5ea4ff' : currentWorldEventKey === 'solar_bloom' ? '#ffb46e' : '#ff6e86';
    broadcastHeadline.textContent = ev.title;
    broadcastTicker.textContent = `${ev.ticker}   ${ev.ticker}`;
    world.applyWorldEvent(ev);
  }

  function updateClock() {
    const now = new Date();
    broadcastClock.textContent = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }
  updateClock();
  setInterval(updateClock, 30000);

  function syncModeButtons() {
    modeWalkBtn.classList.toggle('is-active', viewMode === 'walk');
    modeTourBtn.classList.toggle('is-active', viewMode === 'tour');
    modeDollhouseBtn.classList.toggle('is-active', viewMode === 'dollhouse');
    modeWalkBtn.setAttribute('aria-pressed', String(viewMode === 'walk'));
    modeTourBtn.setAttribute('aria-pressed', String(viewMode === 'tour'));
    modeDollhouseBtn.setAttribute('aria-pressed', String(viewMode === 'dollhouse'));
  }

  function syncRoomHUD(config) {
    currentFloorBadge.textContent = config.floor;
    currentZoneLabel.textContent = config.label;
    document.querySelectorAll('.zone-pill').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.room === config.id);
    });
    const orderIdx = ROOM_ORDER.indexOf(config.id);
    if (orderIdx >= 0 && !isSliderDragging) {
      railSlider.value = String(orderIdx);
    }
  }

  function clearOverlayNodes() {
    spatialOverlay.innerHTML = '';
    projectedNodes = [];
  }

  function rebuildOverlayNodes(config) {
    clearOverlayNodes();

    if (config.id === 'dollhouse') {
      for (const pin of config.pins) {
        const el = document.createElement('button');
        el.type = 'button';
        el.className = 'spatial-node dollhouse-node';
        el.innerHTML = `
          <span class="dollhouse-floor ${pin.floor === 'B1' ? 'floor-b1' : ''}">${pin.floor}</span>
          <span class="portal-label">${pin.label}</span>
        `;
        el.addEventListener('click', () => {
          viewMode = 'walk';
          syncModeButtons();
          goToRoom(pin.target);
        });
        spatialOverlay.appendChild(el);
        projectedNodes.push({
          el,
          worldPos: world.projectUvToWorld(pin.u, pin.v, 0.25),
        });
      }
      return;
    }

    // Room portals (archways, spiral stairs, private bronze elevator)
    for (const p of config.portals || []) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = `spatial-node portal-node kind-${p.kind || 'walk'}`;
      const glyph = p.kind === 'elevator' ? '↕' : p.kind === 'stairs' ? '↗' : '→';
      el.innerHTML = `
        <span class="portal-ring" aria-hidden="true">${glyph}</span>
        <span class="portal-text">
          <span class="portal-label">${p.label}</span>
          <span class="portal-hint">${p.hint}</span>
        </span>
      `;
      el.addEventListener('click', () => {
        if (viewMode === 'tour') {
          viewMode = 'walk';
          syncModeButtons();
        }
        goToRoom(p.target, { pushDolly: 0.45 });
      });
      spatialOverlay.appendChild(el);
      projectedNodes.push({
        el,
        worldPos: world.projectUvToWorld(p.u, p.v, 0.28),
      });
    }

    // Resident & B1 Agent interaction beacons
    for (const r of config.residents || []) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'spatial-node resident-node';
      el.innerHTML = `
        <span class="resident-dot" aria-hidden="true"></span>
        <span class="portal-text">
          <span class="resident-name">${r.name}</span>
          <span class="resident-role">${r.role}</span>
        </span>
      `;
      el.addEventListener('click', () => {
        openResidentCard(r.id);
      });
      spatialOverlay.appendChild(el);
      projectedNodes.push({
        el,
        worldPos: world.projectUvToWorld(r.u, r.v, 0.26),
      });
    }
  }

  function openResidentCard(id) {
    const profile = RESIDENT_PROFILES[id];
    if (!profile) return;
    activeResidentId = id;
    const idx = residentLineIndex[id] || 0;
    charCardName.textContent = profile.name;
    charCardRole.textContent = profile.role;
    charCardActivity.textContent = profile.activity;
    charCardLine.textContent = `“${profile.lines[idx % profile.lines.length]}”`;
    charCard.hidden = false;
  }

  function resetCameraPocket(startDolly = 0.08) {
    camState.dolly = startDolly;
    camState.targetDolly = 0.16;
    camState.strafe = 0.0;
    camState.targetStrafe = 0.0;
    camState.yaw = 0.0;
    camState.targetYaw = 0.0;
    camState.pitch = 0.0;
    camState.targetPitch = 0.0;
  }

  function updateCameraFovForRoom(config) {
    // Slightly tighter render FOV than photo FOV gives seamless edge coverage while leaning/dollying
    const marginFov = config.id === 'dollhouse' ? 35 : 41;
    camera.fov = marginFov;
    camera.updateProjectionMatrix();
  }

  async function goToRoom(roomId, { instant = false, pushDolly = 0 } = {}) {
    if (isTransitioning) return;
    const config = roomId === 'dollhouse' ? DOLLHOUSE : ROOMS[roomId];
    if (!config) return;
    isTransitioning = true;

    if (roomId !== 'dollhouse') {
      currentRoomId = roomId;
    }

    if (pushDolly > 0 && !instant) {
      camState.targetDolly = Math.min(0.65, camState.dolly + pushDolly);
    }

    try {
      updateCameraFovForRoom(config);
      await world.transitionTo(config, instant);
      syncRoomHUD(config);
      rebuildOverlayNodes(config);
      resetCameraPocket(instant ? 0.14 : -0.1);

      // Silently prefetch adjacent rooms so transitions stay instant
      if (config.id !== 'dollhouse') {
        const neighbors = [config.nextRoom, config.prevRoom].filter(Boolean);
        neighbors.forEach((nId) => {
          if (ROOMS[nId]) world.loadRoomAssets(ROOMS[nId]).catch(() => {});
        });
      }
    } finally {
      isTransitioning = false;
    }
  }

  // Initial load
  loadingStatus.textContent = 'Projecting Rain Lounge in 3D…';
  world.applyMood(MOOD_PRESETS[currentMoodKey]);
  updateBroadcastUI();
  await goToRoom('rain_lounge', { instant: true });
  setTimeout(() => {
    loadingOverlay.classList.add('is-hidden');
  }, 220);

  // Input Handling
  window.addEventListener('keydown', (e) => {
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      keys.add(k);
      if (viewMode === 'tour') {
        viewMode = 'walk';
        syncModeButtons();
      }
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

  canvas.addEventListener('pointerdown', (e) => {
    isDragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
  });

  window.addEventListener('pointermove', (e) => {
    camState.pointerNormX = (e.clientX / window.innerWidth) * 2 - 1;
    camState.pointerNormY = (e.clientY / window.innerHeight) * 2 - 1;
    if (!isDragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    const maxYaw = viewMode === 'dollhouse' ? 0.24 : 0.17 * freedomScale;
    const maxPitch = viewMode === 'dollhouse' ? 0.18 : 0.11 * freedomScale;
    camState.targetYaw = THREE.MathUtils.clamp(camState.targetYaw - dx * 0.0018, -maxYaw, maxYaw);
    camState.targetPitch = THREE.MathUtils.clamp(camState.targetPitch - dy * 0.0014, -maxPitch, maxPitch);
    camState.targetStrafe = THREE.MathUtils.clamp(
      camState.targetStrafe + dx * 0.0016,
      -0.42 * freedomScale,
      0.42 * freedomScale
    );
  });

  window.addEventListener('pointerup', () => {
    isDragging = false;
  });

  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      if (viewMode === 'dollhouse') {
        camState.targetDolly = THREE.MathUtils.clamp(camState.targetDolly + e.deltaY * -0.0012, -0.35, 0.72);
        return;
      }
      if (viewMode === 'tour') {
        viewMode = 'walk';
        syncModeButtons();
      }
      const next = camState.targetDolly + (e.deltaY < 0 ? 0.16 : -0.16);
      const room = ROOMS[currentRoomId];
      if (next > 0.78 && room.nextRoom && !isTransitioning) {
        goToRoom(room.nextRoom, { pushDolly: 0.25 });
      } else if (next < -0.25 && room.prevRoom && !isTransitioning) {
        goToRoom(room.prevRoom);
      } else {
        camState.targetDolly = THREE.MathUtils.clamp(next, -0.28, 0.82);
      }
    },
    { passive: false }
  );

  // Mode buttons
  modeWalkBtn.addEventListener('click', () => {
    if (viewMode === 'dollhouse') {
      viewMode = 'walk';
      syncModeButtons();
      goToRoom(currentRoomId);
    } else {
      viewMode = 'walk';
      syncModeButtons();
    }
  });

  modeTourBtn.addEventListener('click', () => {
    viewMode = 'tour';
    tourTimer = 0;
    syncModeButtons();
    if (world.activeConfig?.id === 'dollhouse') {
      goToRoom(currentRoomId);
    }
  });

  modeDollhouseBtn.addEventListener('click', () => {
    viewMode = 'dollhouse';
    syncModeButtons();
    goToRoom('dollhouse');
  });

  // Room pills
  document.querySelectorAll('.zone-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.room;
      if (targetId) {
        viewMode = 'walk';
        syncModeButtons();
        goToRoom(targetId);
      }
    });
  });

  // Bottom scrubber slider across rooms 0..9
  railSlider.addEventListener('pointerdown', () => (isSliderDragging = true));
  railSlider.addEventListener('pointerup', () => (isSliderDragging = false));
  railSlider.addEventListener('change', () => {
    isSliderDragging = false;
    const idx = Math.round(Number(railSlider.value));
    const roomId = ROOM_ORDER[THREE.MathUtils.clamp(idx, 0, ROOM_ORDER.length - 1)];
    if (roomId) {
      viewMode = 'walk';
      syncModeButtons();
      goToRoom(roomId);
    }
  });

  // Top bar controls
  tvToggleBtn.addEventListener('click', () => {
    const visible = broadcastPill.hidden;
    broadcastPill.hidden = !visible;
    tvToggleBtn.setAttribute('aria-pressed', String(visible));
  });

  audioToggleBtn.addEventListener('click', async () => {
    const on = await audio.toggle();
    audioToggleBtn.setAttribute('aria-pressed', String(on));
    audioLabel.textContent = on ? 'Rain On' : 'Sound Off';
  });

  function setDirectorOpen(open) {
    directorPanel.hidden = !open;
    directorToggleBtn.setAttribute('aria-expanded', String(open));
  }
  directorToggleBtn.addEventListener('click', () => setDirectorOpen(directorPanel.hidden));
  directorCloseBtn.addEventListener('click', () => setDirectorOpen(false));

  const MOOD_VISUALS = {
    coral: {
      filter: 'brightness(1.02) contrast(1.03) saturate(1.05)',
      veil: 'radial-gradient(circle at 30% 40%, rgba(255, 118, 148, 0.16), rgba(18, 18, 32, 0.08))',
    },
    amber: {
      filter: 'brightness(1.05) contrast(1.02) saturate(1.12) sepia(0.18)',
      veil: 'radial-gradient(circle at 50% 45%, rgba(255, 184, 108, 0.28), rgba(64, 34, 14, 0.18))',
    },
    midnight: {
      filter: 'brightness(0.92) contrast(1.06) saturate(0.96)',
      veil: 'radial-gradient(circle at 25% 35%, rgba(86, 152, 255, 0.28), rgba(8, 18, 48, 0.34))',
    },
    dawn: {
      filter: 'brightness(1.1) contrast(0.98) saturate(1.04)',
      veil: 'radial-gradient(circle at 40% 25%, rgba(250, 206, 198, 0.26), rgba(128, 142, 184, 0.14))',
    },
  };

  function applyMoodVisuals(moodKey) {
    const v = MOOD_VISUALS[moodKey] || MOOD_VISUALS.coral;
    canvas.style.filter = v.filter;
    if (moodVeil) moodVeil.style.background = v.veil;
  }
  applyMoodVisuals(currentMoodKey);
  window.__penthouseDebug = () => world.getDebugInfo();

  // Mood presets
  document.querySelectorAll('.mood-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mood-btn').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      currentMoodKey = btn.dataset.mood;
      world.applyMood(MOOD_PRESETS[currentMoodKey] || MOOD_PRESETS.coral);
      applyMoodVisuals(currentMoodKey);
    });
  });

  // Pocket freedom presets
  document.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      freedomScale = FREEDOM_PRESETS[btn.dataset.freedom] ?? 1.0;
    });
  });

  // World Broadcast TV selector
  worldEventSelect.addEventListener('change', () => {
    currentWorldEventKey = worldEventSelect.value;
    updateBroadcastUI();
  });

  // Director cast focus buttons
  document.querySelectorAll('.cast-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const charId = btn.dataset.char;
      const roomId = btn.dataset.room;
      viewMode = 'walk';
      syncModeButtons();
      if (roomId && (roomId !== currentRoomId || world.activeConfig?.id === 'dollhouse')) {
        await goToRoom(roomId);
      }
      openResidentCard(charId);
    });
  });

  // Companion & Agent Chat (client-side instant contextual engine — zero 403 errors!)
  function sendCompanionChat(rawText) {
    if (!activeResidentId) return;
    const message = String(rawText || '').trim();
    if (!message) return;
    charChatInput.value = '';
    const activeRoom = ROOMS[currentRoomId] || ROOMS.rain_lounge;
    const moodName = (MOOD_PRESETS[currentMoodKey] || MOOD_PRESETS.coral).name;
    const worldEv = WORLD_EVENTS[currentWorldEventKey] || WORLD_EVENTS.rain_divert;
    const reply = buildCompanionReply({
      characterId: activeResidentId,
      message,
      zoneName: activeRoom.label,
      mood: moodName,
      worldEventTitle: worldEv.title,
    });
    charCardLine.textContent = `“${reply}”`;
  }

  charChatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    sendCompanionChat(charChatInput.value);
  });

  document.querySelectorAll('.quick-prompt-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      sendCompanionChat(btn.dataset.prompt || btn.textContent);
    });
  });

  charNextLineBtn.addEventListener('click', () => {
    if (!activeResidentId) return;
    const profile = RESIDENT_PROFILES[activeResidentId];
    if (!profile) return;
    residentLineIndex[activeResidentId] =
      ((residentLineIndex[activeResidentId] || 0) + 1) % profile.lines.length;
    charCardLine.textContent = `“${profile.lines[residentLineIndex[activeResidentId]]}”`;
  });

  charCardClose.addEventListener('click', () => {
    charCard.hidden = true;
    activeResidentId = null;
  });

  hintDismissBtn.addEventListener('click', () => {
    hintEl.hidden = true;
  });

  function resizeRainCanvas() {
    if (!rainCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    rainCanvas.width = Math.round(window.innerWidth * dpr);
    rainCanvas.height = Math.round(window.innerHeight * dpr);
    if (rainCtx) rainCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeRainCanvas();

  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    resizeRainCanvas();
  });

  // Deterministic falling rain streaks pool
  const rainDrops = Array.from({ length: 110 }, (_, i) => ({
    x: (i * 0.6180339887) % 1,
    y: ((i * 0.37123) % 1),
    len: 14 + (i % 5) * 6,
    speed: 0.22 + (i % 7) * 0.045,
    alpha: 0.14 + (i % 4) * 0.06,
  }));

  function renderWindowRain(time, dt, w, h) {
    if (!rainCtx || !rainCanvas) return;
    rainCtx.clearRect(0, 0, w, h);
    const cfg = world.activeConfig;
    if (!cfg || !cfg.rainZones || cfg.rainZones.length === 0) return;
    const ev = WORLD_EVENTS[currentWorldEventKey] || WORLD_EVENTS.rain_divert;
    const [wtR, wtG, wtB] = ev.windowTint;
    const rTint = `${Math.round(Math.min(255, 195 * wtR))}, ${Math.round(Math.min(255, 215 * wtG))}, ${Math.round(Math.min(255, 245 * wtB))}`;

    // Advance rain drops once per frame
    const speedMult = ev.rainSpeed;
    for (const d of rainDrops) {
      d.y = (d.y + dt * d.speed * speedMult) % 1.15;
    }

    const p0 = new THREE.Vector3();
    const p1 = new THREE.Vector3();
    for (const rz of cfg.rainZones) {
      p0.copy(world.projectUvToWorld(rz.u0, rz.v1, 0.05)).project(camera);
      p1.copy(world.projectUvToWorld(rz.u1, rz.v0, 0.05)).project(camera);
      const x0 = Math.max(0, (p0.x * 0.5 + 0.5) * w);
      const y0 = Math.max(0, (-p0.y * 0.5 + 0.5) * h);
      const x1 = Math.min(w, (p1.x * 0.5 + 0.5) * w);
      const y1 = Math.min(h, (-p1.y * 0.5 + 0.5) * h);
      const rw = x1 - x0;
      const rh = y1 - y0;
      if (rw < 8 || rh < 8) continue;

      rainCtx.save();
      rainCtx.beginPath();
      rainCtx.rect(x0, y0, rw, rh);
      rainCtx.clip();

      // Subtle atmospheric tint wash synced to World Broadcast
      rainCtx.fillStyle = `rgba(${rTint}, 0.075)`;
      rainCtx.fillRect(x0, y0, rw, rh);

      // Animated rain streaks down wet glass
      rainCtx.lineWidth = 1.05;
      for (const d of rainDrops) {
        const dx = x0 + d.x * rw;
        const dy = y0 + (d.y - 0.1) * rh;
        rainCtx.strokeStyle = `rgba(${rTint}, ${d.alpha.toFixed(2)})`;
        rainCtx.beginPath();
        rainCtx.moveTo(dx, dy);
        rainCtx.lineTo(dx - 1.4, dy + d.len);
        rainCtx.stroke();
      }

      // Subtle distant gliding sky-traffic light pods across window mist
      for (let t = 0; t < 2; t++) {
        const prog = ((time * (0.045 + t * 0.018) * ev.trafficDensity + t * 0.53) % 1.2) - 0.1;
        const px = x0 + (t === 0 ? prog : 1 - prog) * rw;
        const py = y0 + (0.42 + t * 0.16 + Math.sin(time * 0.4 + t) * 0.02) * rh;
        const glow = rainCtx.createRadialGradient(px, py, 0.5, px, py, 16);
        glow.addColorStop(0, t === 0 ? 'rgba(255, 130, 152, 0.65)' : 'rgba(160, 210, 255, 0.58)');
        glow.addColorStop(1, 'rgba(255, 120, 140, 0)');
        rainCtx.fillStyle = glow;
        rainCtx.fillRect(px - 16, py - 16, 32, 32);
      }

      rainCtx.restore();
    }
  }

  // Main Animation Loop (silky 3D depth parallax + projected overlay pins)
  const clock = new THREE.Clock();
  const tempVec = new THREE.Vector3();

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    if (viewMode === 'walk') {
      const room = ROOMS[currentRoomId];
      const maxStrafe = 0.42 * freedomScale;
      if (keys.has('w') || keys.has('arrowup')) {
        camState.targetDolly += dt * 0.46;
        if (camState.targetDolly > 0.78 && room.nextRoom && !isTransitioning) {
          goToRoom(room.nextRoom, { pushDolly: 0.25 });
        }
      }
      if (keys.has('s') || keys.has('arrowdown')) {
        camState.targetDolly -= dt * 0.46;
        if (camState.targetDolly < -0.26 && room.prevRoom && !isTransitioning) {
          goToRoom(room.prevRoom);
        }
      }
      if (keys.has('d') || keys.has('arrowright')) {
        camState.targetStrafe = Math.min(maxStrafe, camState.targetStrafe + dt * 0.85);
      }
      if (keys.has('a') || keys.has('arrowleft')) {
        camState.targetStrafe = Math.max(-maxStrafe, camState.targetStrafe - dt * 0.85);
      }
      camState.targetDolly = THREE.MathUtils.clamp(camState.targetDolly, -0.28, 0.82);

      // Gentle cursor parallax drift when not actively dragging
      if (!isDragging) {
        const driftX = camState.pointerNormX * 0.08 * freedomScale;
        const driftY = camState.pointerNormY * 0.035 * freedomScale;
        camState.targetYaw = THREE.MathUtils.lerp(camState.targetYaw, -driftX, 1 - Math.exp(-2.2 * dt));
        camState.targetPitch = THREE.MathUtils.lerp(camState.targetPitch, -driftY, 1 - Math.exp(-2.2 * dt));
      }
    } else if (viewMode === 'tour') {
      tourTimer += dt;
      camState.targetDolly = 0.12 + Math.sin(tourTimer * 0.35) * 0.26;
      camState.targetStrafe = Math.sin(tourTimer * 0.24) * 0.22;
      camState.targetYaw = Math.sin(tourTimer * 0.22) * 0.06;
      camState.targetPitch = Math.cos(tourTimer * 0.18) * 0.02;
      if (tourTimer > 9.5 && !isTransitioning) {
        tourTimer = 0;
        const idx = ROOM_ORDER.indexOf(currentRoomId);
        const nextId = ROOM_ORDER[(idx + 1) % ROOM_ORDER.length];
        goToRoom(nextId);
      }
    } else if (viewMode === 'dollhouse') {
      // Gentle living diorama float
      if (!isDragging) {
        const driftX = camState.pointerNormX * 0.12;
        const driftY = camState.pointerNormY * 0.07;
        camState.targetStrafe = THREE.MathUtils.lerp(camState.targetStrafe, driftX * 2.2, 1 - Math.exp(-2.5 * dt));
        camState.targetYaw = THREE.MathUtils.lerp(camState.targetYaw, -driftX, 1 - Math.exp(-2.5 * dt));
        camState.targetPitch = THREE.MathUtils.lerp(camState.targetPitch, -driftY, 1 - Math.exp(-2.5 * dt));
      }
    }

    const s = 1 - Math.exp(-5.4 * dt);
    camState.dolly = THREE.MathUtils.lerp(camState.dolly, camState.targetDolly, s);
    camState.strafe = THREE.MathUtils.lerp(camState.strafe, camState.targetStrafe, s);
    camState.yaw = THREE.MathUtils.lerp(camState.yaw, camState.targetYaw, s);
    camState.pitch = THREE.MathUtils.lerp(camState.pitch, camState.targetPitch, s);

    // Apply real 3D camera dolly + lateral parallax + gentle breath
    const breathY = Math.sin(elapsed * 0.9) * 0.014;
    camera.position.set(
      camState.strafe,
      breathY + (viewMode === 'dollhouse' ? -camState.pitch * 0.35 : 0),
      -camState.dolly
    );
    camera.rotation.order = 'YXZ';
    camera.rotation.y = camState.yaw;
    camera.rotation.x = camState.pitch;

    world.update(elapsed, dt);
    renderer.render(scene, camera);

    const w = window.innerWidth;
    const h = window.innerHeight;
    renderWindowRain(elapsed, dt, w, h);

    // Project 3D anchored portals, resident beacons & dollhouse pins into screen space
    for (const node of projectedNodes) {
      tempVec.copy(node.worldPos).project(camera);
      if (tempVec.z > 1 || tempVec.z < -1) {
        node.el.style.opacity = '0';
        node.el.style.pointerEvents = 'none';
      } else {
        const sx = (tempVec.x * 0.5 + 0.5) * w;
        const sy = (-tempVec.y * 0.5 + 0.5) * h;
        node.el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%)`;
        const inside = sx > 24 && sx < w - 24 && sy > 60 && sy < h - 78;
        node.el.style.opacity = inside ? '1' : '0';
        node.el.style.pointerEvents = inside ? 'auto' : 'none';
      }
    }
  }

  animate();
}

init().catch((err) => {
  console.error('Penthouse init failed:', err);
  loadingStatus.textContent = `Unable to load 3D scene: ${err.message}`;
});
