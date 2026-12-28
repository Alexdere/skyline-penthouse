import * as THREE from 'three';
import {
  ROOMS,
  ROOM_ORDER,
  DOLLHOUSE,
  MOOD_PRESETS,
} from './rooms.js';
import {
  WORLD_EVENTS,
  createCustomWorldEvent,
  WorldBroadcastCanvas,
} from './worldSim.js';
import { DepthWorldEngine } from './depthWorld.js';
import { Cast3DManager } from './cast3d.js';
import { PenthouseAudio } from './audio.js';
import {
  RESIDENT_PROFILES,
  DEFAULT_AGENT_TASKS,
  advanceAgentTasks,
  createAgentTask,
  buildCompanionReply,
} from './companionDialogue.js';

const canvas = document.getElementById('penthouse-canvas');
const moodVeil = document.getElementById('mood-veil');
const rainCanvas = document.getElementById('rain-canvas');
const rainCtx = rainCanvas ? rainCanvas.getContext('2d') : null;
const spatialOverlay = document.getElementById('spatial-overlay');
const loadingOverlay = document.getElementById('loading-overlay');
const loadingStatus = document.getElementById('loading-status');

const currentFloorBadge = document.getElementById('current-floor-badge');
const currentZoneLabel = document.getElementById('current-zone-label');
const followerPill = document.getElementById('follower-pill');
const railSlider = document.getElementById('rail-progress-slider');

const modeWalkBtn = document.getElementById('mode-walk-btn');
const modeFreelookBtn = document.getElementById('mode-freelook-btn');
const modeTourBtn = document.getElementById('mode-tour-btn');
const modeDollhouseBtn = document.getElementById('mode-dollhouse-btn');

const zoomToggleBtn = document.getElementById('zoom-toggle-btn');
const tvToggleBtn = document.getElementById('tv-toggle-btn');
const broadcastPill = document.getElementById('broadcast-pill');
const broadcastBadge = document.getElementById('broadcast-badge');
const broadcastClock = document.getElementById('broadcast-clock');
const broadcastJumpTv = document.getElementById('broadcast-jump-tv');
const broadcastHeadline = document.getElementById('broadcast-headline');
const broadcastSummary = document.getElementById('broadcast-summary');
const broadcastTicker = document.getElementById('broadcast-ticker');

const audioToggleBtn = document.getElementById('audio-toggle-btn');
const audioLabel = document.getElementById('audio-label');
const directorToggleBtn = document.getElementById('director-toggle-btn');
const directorCloseBtn = document.getElementById('director-close-btn');
const directorPanel = document.getElementById('director-panel');

const worldEventSelect = document.getElementById('world-event-select');
const worldEventCustomOpt = document.getElementById('world-event-custom-opt');
const customWorldForm = document.getElementById('custom-world-form');
const customWorldInput = document.getElementById('custom-world-input');

const jumpB1HoloBtn = document.getElementById('jump-b1-holo-btn');
const b1TaskListEl = document.getElementById('b1-task-list');
const b1TaskForm = document.getElementById('b1-task-form');
const b1TaskInput = document.getElementById('b1-task-input');
const b1TaskAssignee = document.getElementById('b1-task-assignee');

const charCard = document.getElementById('character-card');
const charCardAvatar = document.getElementById('char-card-avatar');
const charCardName = document.getElementById('char-card-name');
const charCardRole = document.getElementById('char-card-role');
const charFollowBtn = document.getElementById('char-follow-btn');
const charChatLog = document.getElementById('char-chat-log');
const charCardLine = document.getElementById('char-card-line');
const charCardActivity = document.getElementById('char-card-activity');
const charQuickPrompts = document.getElementById('char-quick-prompts');
const charCardClose = document.getElementById('char-card-close');
const charNextLineBtn = document.getElementById('char-next-line-btn');
const charChatForm = document.getElementById('char-chat-form');
const charChatInput = document.getElementById('char-chat-input');

const hintEl = document.getElementById('controls-hint');
const hintDismissBtn = document.getElementById('hint-dismiss-btn');

const audio = new PenthouseAudio();

const FREEDOM_PRESETS = {
  guided: 0.65,
  balanced: 1.0,
  wide: 1.45,
};

let viewMode = 'walk'; // 'walk' | 'tour' | 'dollhouse'
let freeLookMode = false;
let inspectZoom = false;
let currentRoomId = 'rain_lounge';
let currentMoodKey = 'coral';
let currentWorldEventKey = 'rain_divert';
let currentFloorFilter = 'all';
let freedomScale = FREEDOM_PRESETS.wide;
let isTransitioning = false;
let activeResidentId = null;
const residentLineIndex = {};
const chatHistories = {};
const followingIds = new Set(); // Up to 1 human companion/agent + 1 pet
let agentTasks = DEFAULT_AGENT_TASKS.map((t) => ({ ...t }));
let isSliderDragging = false;
let tourTimer = 0;
let b1UiTimer = 0;

// Smooth 3D free-roam & look state inside the active depth-mesh room
const camState = {
  dolly: 0.16,
  targetDolly: 0.16,
  strafe: 0.0,
  targetStrafe: 0.0,
  yaw: 0.0,
  targetYaw: 0.0,
  pitch: 0.0,
  targetPitch: 0.0,
  fov: 43,
  targetFov: 43,
  pointerNormX: 0.0,
  pointerNormY: 0.0,
};

const keys = new Set();
let isDragging = false;
let lastX = 0;
let lastY = 0;
let downX = 0;
let downY = 0;
let movedDist = 0;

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
    43,
    window.innerWidth / window.innerHeight,
    0.1,
    45
  );
  camera.position.set(0, 0, 0);

  const world = new DepthWorldEngine(scene);
  const cast3d = new Cast3DManager(scene);
  const broadcastCanvas = new WorldBroadcastCanvas();
  world.setBroadcastCanvas(broadcastCanvas.canvas);

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  function getActiveWorldEvent() {
    return WORLD_EVENTS[currentWorldEventKey] || WORLD_EVENTS.rain_divert;
  }

  function updateBroadcastUI() {
    const ev = getActiveWorldEvent();
    broadcastBadge.textContent = ev.badge;
    broadcastBadge.style.background =
      currentWorldEventKey === 'compute_surge'
        ? '#5ea4ff'
        : currentWorldEventKey === 'solar_bloom'
          ? '#ffb46e'
          : currentWorldEventKey === 'market_flash'
            ? '#74d6b4'
            : '#ff6e86';
    broadcastHeadline.textContent = ev.title;
    if (broadcastSummary) {
      broadcastSummary.textContent = ev.summary || '';
    }
    broadcastTicker.textContent = `${ev.ticker}   ${ev.ticker}`;
    world.applyWorldEvent(ev);
    audio.setRainIntensity(ev.rainSpeed || 1.0);
    if (broadcastCanvas.update(performance.now() * 0.001, ev, agentTasks)) {
      world.notifyBroadcastUpdated();
    }
  }

  function updateClock() {
    const now = new Date();
    broadcastClock.textContent = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }
  updateClock();
  setInterval(updateClock, 30000);

  function renderB1Tasks() {
    if (!b1TaskListEl) return;
    b1TaskListEl.innerHTML = '';
    for (const t of agentTasks.slice(0, 5)) {
      const prof = RESIDENT_PROFILES[t.assignee] || { name: t.assignee };
      const pct = Math.round(t.progress || 0);
      const item = document.createElement('div');
      item.className = 'b1-task-item';
      item.innerHTML = `
        <div class="b1-task-top">
          <span>${t.title}</span>
          <span class="b1-task-owner">${prof.name} · ${pct}%</span>
        </div>
        <p class="b1-task-detail">${t.detail || t.status}</p>
        <div class="b1-bar-track">
          <div class="b1-bar-fill" style="width:${pct}%"></div>
        </div>
      `;
      b1TaskListEl.appendChild(item);
    }
  }
  renderB1Tasks();

  function syncFollowerHUD() {
    if (followingIds.size === 0) {
      followerPill.hidden = true;
      return;
    }
    const names = Array.from(followingIds)
      .map((id) => RESIDENT_PROFILES[id]?.name || id)
      .join(' & ');
    followerPill.textContent = `Walking with ${names}`;
    followerPill.hidden = false;
  }

  async function toggleFollowForResident(id) {
    const prof = RESIDENT_PROFILES[id];
    if (!prof || !prof.canFollow) return;
    if (followingIds.has(id)) {
      followingIds.delete(id);
    } else {
      // Keep at most 1 human companion/agent and 1 pet walking alongside simultaneously
      const isPet = prof.kind === 'pet';
      for (const existingId of Array.from(followingIds)) {
        const existingProf = RESIDENT_PROFILES[existingId];
        if (existingProf && (existingProf.kind === 'pet') === isPet) {
          followingIds.delete(existingId);
        }
      }
      followingIds.add(id);
      if (isPet) {
        audio.playPetCue(id);
      }
    }
    syncFollowerHUD();
    syncCharacterCardFollowBtn();
    const activeCfg = world.activeConfig;
    if (activeCfg) {
      await cast3d.syncForRoom(activeCfg, world, followingIds, RESIDENT_PROFILES);
      rebuildOverlayNodes(activeCfg);
    }
  }

  function syncModeButtons() {
    const isWalk = viewMode === 'walk' && !freeLookMode;
    const isFree = viewMode === 'walk' && freeLookMode;
    modeWalkBtn.classList.toggle('is-active', isWalk);
    modeFreelookBtn.classList.toggle('is-active', isFree);
    modeTourBtn.classList.toggle('is-active', viewMode === 'tour');
    modeDollhouseBtn.classList.toggle('is-active', viewMode === 'dollhouse');

    modeWalkBtn.setAttribute('aria-pressed', String(isWalk));
    modeFreelookBtn.setAttribute('aria-pressed', String(isFree));
    modeTourBtn.setAttribute('aria-pressed', String(viewMode === 'tour'));
    modeDollhouseBtn.setAttribute('aria-pressed', String(viewMode === 'dollhouse'));
  }

  function syncZoomButton() {
    zoomToggleBtn.setAttribute('aria-pressed', String(inspectZoom));
    const baseFov = world.activeConfig?.id === 'dollhouse' ? 35 : 43;
    camState.targetFov = inspectZoom ? 28 : baseFov;
  }

  function applyFloorFilter(filterId) {
    currentFloorFilter = filterId;
    document.querySelectorAll('.floor-tab').forEach((tab) => {
      tab.classList.toggle('is-active', tab.dataset.floorFilter === filterId);
    });
    document.querySelectorAll('.zone-pill').forEach((pill) => {
      const show = filterId === 'all' || pill.dataset.floor === filterId;
      pill.hidden = !show;
    });
    document.querySelectorAll('.nav-sep').forEach((sep) => {
      sep.hidden = filterId !== 'all';
    });
  }

  function syncRoomHUD(config) {
    currentFloorBadge.textContent = config.floor;
    currentZoneLabel.textContent = config.label;
    document.querySelectorAll('.zone-pill').forEach((btn) => {
      const active = btn.dataset.room === config.id;
      btn.classList.toggle('is-active', active);
      if (active && !btn.hidden) {
        btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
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

    // 1. Room portals (archways, spiral stairs, private bronze elevator)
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
        goToRoom(p.target, { pushDolly: 0.42, portalKind: p.kind || 'walk' });
      });
      spatialOverlay.appendChild(el);
      projectedNodes.push({
        el,
        worldPos: world.projectUvToWorld(p.u, p.v, 0.28),
      });
    }

    // 2. Baked photo resident beacons
    for (const r of config.residents || []) {
      const el = document.createElement('button');
      el.type = 'button';
      const isFol = followingIds.has(r.id);
      el.className = `spatial-node resident-node ${isFol ? 'is-follower' : ''}`;
      el.innerHTML = `
        <span class="resident-dot" aria-hidden="true"></span>
        <span class="portal-text">
          <span class="resident-name">${r.name}</span>
          <span class="resident-role">${isFol ? 'Walking with you' : r.role}</span>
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

    // 3. Floating nameplates anchored dynamically above embodied 3D characters & pets
    for (const item of cast3d.activeList) {
      const el = document.createElement('button');
      el.type = 'button';
      const classes = ['spatial-node', 'resident-node'];
      if (item.kind === 'pet') classes.push('is-pet');
      if (item.isFollower) classes.push('is-follower');
      el.className = classes.join(' ');
      el.innerHTML = `
        <span class="resident-dot" aria-hidden="true"></span>
        <span class="portal-text">
          <span class="resident-name">${item.name}</span>
          <span class="resident-role">${item.role}</span>
        </span>
      `;
      el.addEventListener('click', () => {
        if (item.kind === 'pet') {
          audio.playPetCue(item.id);
        }
        openResidentCard(item.id);
      });
      spatialOverlay.appendChild(el);
      projectedNodes.push({
        el,
        worldPos: item.headWorldPos,
      });
    }
  }

  function syncCharacterCardFollowBtn() {
    if (!activeResidentId) return;
    const profile = RESIDENT_PROFILES[activeResidentId];
    if (!profile || !profile.canFollow) {
      charFollowBtn.hidden = true;
      return;
    }
    charFollowBtn.hidden = false;
    const isFol = followingIds.has(activeResidentId);
    charFollowBtn.classList.toggle('is-following', isFol);
    charFollowBtn.textContent = isFol
      ? 'Following ✓'
      : profile.kind === 'pet'
        ? 'Come With Me'
        : 'Walk With Me';
  }

  function renderChatLogForResident(id) {
    const profile = RESIDENT_PROFILES[id];
    if (!profile) return;
    charChatLog.innerHTML = '';
    const idx = residentLineIndex[id] || 0;
    const opening = document.createElement('p');
    opening.className = 'char-card-line';
    opening.textContent =
      profile.kind === 'pet'
        ? profile.lines[idx % profile.lines.length]
        : `“${profile.lines[idx % profile.lines.length]}”`;
    charChatLog.appendChild(opening);

    const history = chatHistories[id] || [];
    for (const turn of history.slice(-6)) {
      if (turn.role === 'user') {
        const uEl = document.createElement('div');
        uEl.className = 'chat-turn-user';
        uEl.textContent = turn.text;
        charChatLog.appendChild(uEl);
      } else {
        const rEl = document.createElement('p');
        rEl.className = 'chat-turn-reply';
        rEl.textContent = profile.kind === 'pet' ? turn.text : `“${turn.text}”`;
        charChatLog.appendChild(rEl);
      }
    }
    charChatLog.scrollTop = charChatLog.scrollHeight;
  }

  function openResidentCard(id) {
    const profile = RESIDENT_PROFILES[id];
    if (!profile) return;
    activeResidentId = id;
    if (profile.kind === 'pet') {
      audio.playPetCue(id);
    }
    charCardAvatar.src = profile.avatarUrl || `/assets/cast/${id}_avatar.jpg`;
    charCardAvatar.alt = profile.name;
    charCardName.textContent = profile.name;
    charCardRole.textContent = profile.role;
    charCardActivity.textContent = profile.activity;
    syncCharacterCardFollowBtn();
    renderChatLogForResident(id);

    // Dynamic per-resident quick prompts
    charQuickPrompts.innerHTML = '';
    for (const promptText of profile.quickPrompts || []) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quick-prompt-btn';
      btn.textContent = promptText;
      btn.addEventListener('click', () => {
        const lower = promptText.toLowerCase();
        if (lower.includes('walk with me')) {
          if (!followingIds.has(id)) {
            toggleFollowForResident(id);
          }
        }
        sendCompanionChat(promptText);
      });
      charQuickPrompts.appendChild(btn);
    }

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
    const baseFov = config.id === 'dollhouse' ? 35 : 43;
    camState.targetFov = inspectZoom ? 28 : baseFov;
    camState.fov = camState.targetFov;
    camera.fov = camState.fov;
    camera.updateProjectionMatrix();
  }

  async function goToRoom(roomId, { instant = false, pushDolly = 0, portalKind = null } = {}) {
    if (isTransitioning) return;
    const config = roomId === 'dollhouse' ? DOLLHOUSE : ROOMS[roomId];
    if (!config) return;
    isTransitioning = true;

    if (roomId !== 'dollhouse') {
      currentRoomId = roomId;
    }

    if (portalKind && !instant) {
      audio.playPortalTransition(portalKind);
    }

    if (pushDolly > 0 && !instant) {
      camState.targetDolly = Math.min(1.2, camState.dolly + pushDolly);
    }

    try {
      updateCameraFovForRoom(config);
      await world.transitionTo(config, instant);
      audio.setRoomProfile(config.id);
      await cast3d.syncForRoom(config, world, followingIds, RESIDENT_PROFILES);
      syncRoomHUD(config);
      rebuildOverlayNodes(config);
      resetCameraPocket(instant ? 0.14 : -0.12);

      // Silently prefetch adjacent rooms so transitions stay instant
      if (config.id !== 'dollhouse') {
        const portalTargets = (config.portals || []).map((p) => p.target).slice(0, 3);
        const neighbors = [config.nextRoom, config.prevRoom, ...portalTargets].filter(Boolean);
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
  cast3d.prefetchAll();
  setTimeout(() => {
    loadingOverlay.classList.add('is-hidden');
  }, 200);

  // Keyboard navigation + Free-Look (F) + Inspect Zoom (Z)
  window.addEventListener('keydown', (e) => {
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (k === 'f') {
      viewMode = 'walk';
      freeLookMode = !freeLookMode;
      syncModeButtons();
      return;
    }
    if (k === 'z') {
      inspectZoom = !inspectZoom;
      syncZoomButton();
      return;
    }
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      keys.add(k);
      if (viewMode === 'tour') {
        viewMode = 'walk';
        syncModeButtons();
      }
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

  function updatePointerRay(clientX, clientY) {
    pointerNdc.x = (clientX / window.innerWidth) * 2 - 1;
    pointerNdc.y = -(clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button === 2) return;
    isDragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    downX = e.clientX;
    downY = e.clientY;
    movedDist = 0;
  });

  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    inspectZoom = !inspectZoom;
    syncZoomButton();
  });

  window.addEventListener('pointermove', (e) => {
    camState.pointerNormX = (e.clientX / window.innerWidth) * 2 - 1;
    camState.pointerNormY = (e.clientY / window.innerHeight) * 2 - 1;

    if (!isDragging) {
      if (e.target === canvas && viewMode === 'walk') {
        updatePointerRay(e.clientX, e.clientY);
        const hitCast = cast3d.pickCast(raycaster);
        if (hitCast) {
          world.hideReticle();
          canvas.style.cursor = 'pointer';
        } else {
          const floorHit = world.raycastFloor(raycaster);
          if (floorHit) {
            world.showReticle(floorHit.point, performance.now() * 0.001);
            canvas.style.cursor = 'pointer';
          } else {
            world.hideReticle();
            canvas.style.cursor = 'grab';
          }
        }
      } else {
        world.hideReticle();
      }
      return;
    }

    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    movedDist += Math.hypot(dx, dy);
    lastX = e.clientX;
    lastY = e.clientY;

    const lookMult = freeLookMode ? 1.55 : 1.0;
    const maxYaw = viewMode === 'dollhouse' ? 0.34 : Math.min(0.84, 0.44 * freedomScale * lookMult);
    const maxPitch = viewMode === 'dollhouse' ? 0.24 : Math.min(0.46, 0.24 * freedomScale * lookMult);
    camState.targetYaw = THREE.MathUtils.clamp(camState.targetYaw - dx * 0.0022, -maxYaw, maxYaw);
    camState.targetPitch = THREE.MathUtils.clamp(camState.targetPitch - dy * 0.0017, -maxPitch, maxPitch);

    if (!freeLookMode) {
      const maxStrafe = 0.78 * freedomScale;
      camState.targetStrafe = THREE.MathUtils.clamp(
        camState.targetStrafe + dx * 0.0022,
        -maxStrafe,
        maxStrafe
      );
    }
  });

  window.addEventListener('pointerup', (e) => {
    if (!isDragging) return;
    isDragging = false;
    if (e.target !== canvas || movedDist >= 7 || isTransitioning) return;

    // Single click on 3D canvas: check 3D embodied characters/pets first, then click-on-floor-to-walk
    updatePointerRay(e.clientX, e.clientY);
    const hitCastId = cast3d.pickCast(raycaster);
    if (hitCastId) {
      openResidentCard(hitCastId);
      return;
    }

    if (viewMode !== 'dollhouse') {
      const floorHit = world.raycastFloor(raycaster);
      if (floorHit) {
        if (viewMode === 'tour') {
          viewMode = 'walk';
          syncModeButtons();
        }
        const maxStrafe = 0.78 * freedomScale;
        camState.targetStrafe = THREE.MathUtils.clamp(
          floorHit.point.x * 0.64,
          -maxStrafe,
          maxStrafe
        );
        const stepForward = THREE.MathUtils.clamp((-floorHit.point.z - 1.45) * 0.34, 0.16, 0.66);
        camState.targetDolly = THREE.MathUtils.clamp(camState.dolly + stepForward, -0.45, 1.32);
        audio.playFootstep(ROOMS[currentRoomId]?.surface || 'carpet');
      }
    }
  });

  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      if (viewMode === 'dollhouse') {
        camState.targetDolly = THREE.MathUtils.clamp(camState.targetDolly + e.deltaY * -0.0014, -0.42, 0.85);
        return;
      }
      if (viewMode === 'tour') {
        viewMode = 'walk';
        syncModeButtons();
      }
      const next = camState.targetDolly + (e.deltaY < 0 ? 0.22 : -0.22);
      const room = ROOMS[currentRoomId];
      if (next > 1.28 && room.nextRoom && !isTransitioning) {
        goToRoom(room.nextRoom, { pushDolly: 0.25, portalKind: 'walk' });
      } else if (next < -0.42 && room.prevRoom && !isTransitioning) {
        goToRoom(room.prevRoom, { portalKind: 'walk' });
      } else {
        camState.targetDolly = THREE.MathUtils.clamp(next, -0.45, 1.32);
        audio.playFootstep(room?.surface || 'carpet');
      }
    },
    { passive: false }
  );

  // Mode buttons
  modeWalkBtn.addEventListener('click', () => {
    freeLookMode = false;
    if (viewMode === 'dollhouse') {
      viewMode = 'walk';
      syncModeButtons();
      goToRoom(currentRoomId);
    } else {
      viewMode = 'walk';
      syncModeButtons();
    }
  });

  modeFreelookBtn.addEventListener('click', () => {
    if (viewMode === 'dollhouse') {
      viewMode = 'walk';
      freeLookMode = true;
      syncModeButtons();
      goToRoom(currentRoomId);
    } else if (viewMode === 'walk' && freeLookMode) {
      freeLookMode = false;
      syncModeButtons();
    } else {
      viewMode = 'walk';
      freeLookMode = true;
      syncModeButtons();
    }
  });

  modeTourBtn.addEventListener('click', () => {
    viewMode = 'tour';
    freeLookMode = false;
    tourTimer = 0;
    syncModeButtons();
    if (world.activeConfig?.id === 'dollhouse') {
      goToRoom(currentRoomId);
    }
  });

  modeDollhouseBtn.addEventListener('click', () => {
    viewMode = 'dollhouse';
    freeLookMode = false;
    inspectZoom = false;
    syncModeButtons();
    syncZoomButton();
    goToRoom('dollhouse');
  });

  zoomToggleBtn.addEventListener('click', () => {
    inspectZoom = !inspectZoom;
    syncZoomButton();
  });

  // Floor filter tabs
  document.querySelectorAll('.floor-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      applyFloorFilter(tab.dataset.floorFilter || 'all');
    });
  });

  // Room pills
  document.querySelectorAll('.zone-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.room;
      if (targetId) {
        viewMode = 'walk';
        syncModeButtons();
        goToRoom(targetId, { portalKind: targetId.startsWith('b1_') || targetId === 'agent_ops' ? 'elevator' : 'walk' });
      }
    });
  });

  // Bottom scrubber slider across 16 rooms (0..15)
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

  // Top bar & Broadcast jump controls
  tvToggleBtn.addEventListener('click', () => {
    const visible = broadcastPill.hidden;
    broadcastPill.hidden = !visible;
    tvToggleBtn.setAttribute('aria-pressed', String(visible));
  });

  broadcastJumpTv.addEventListener('click', () => {
    viewMode = 'walk';
    syncModeButtons();
    goToRoom('media_wall', { portalKind: 'walk' });
  });

  jumpB1HoloBtn.addEventListener('click', () => {
    viewMode = 'walk';
    syncModeButtons();
    goToRoom('b1_holo_room', { portalKind: 'elevator' });
  });

  followerPill.addEventListener('click', () => {
    const firstId = Array.from(followingIds)[0];
    if (firstId) openResidentCard(firstId);
  });

  audioToggleBtn.addEventListener('click', async () => {
    const on = await audio.toggle();
    if (on) {
      audio.setRoomProfile(world.activeConfig?.id || currentRoomId);
      audio.setRainIntensity(getActiveWorldEvent().rainSpeed || 1.0);
    }
    audioToggleBtn.setAttribute('aria-pressed', String(on));
    audioLabel.textContent = on ? 'Ambience On' : 'Sound Off';
  });

  function setDirectorOpen(open) {
    directorPanel.hidden = !open;
    directorToggleBtn.setAttribute('aria-expanded', String(open));
    if (open) renderB1Tasks();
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
  window.__penthouseDebug = () => ({
    ...world.getDebugInfo(),
    activeCast3D: cast3d.activeList.map((a) => a.id),
    following: Array.from(followingIds),
    worldEvent: currentWorldEventKey,
    roomCount: ROOM_ORDER.length,
  });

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

  // Interior roam freedom presets
  document.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      freedomScale = FREEDOM_PRESETS[btn.dataset.freedom] ?? 1.0;
    });
  });

  // World Broadcast TV selector & Custom World Event authoring
  worldEventSelect.addEventListener('change', () => {
    currentWorldEventKey = worldEventSelect.value;
    updateBroadcastUI();
  });

  customWorldForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const prompt = String(customWorldInput.value || '').trim();
    if (!prompt) return;
    const ev = createCustomWorldEvent(prompt);
    customWorldInput.value = '';
    worldEventCustomOpt.hidden = false;
    worldEventCustomOpt.textContent = `Custom · ${ev.title}`;
    worldEventSelect.value = 'custom';
    currentWorldEventKey = 'custom';
    updateBroadcastUI();
  });

  // Floor B1 new agent task queue form
  b1TaskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = String(b1TaskInput.value || '').trim();
    if (!title) return;
    const assignee = b1TaskAssignee.value || 'vesper';
    const newTask = createAgentTask(title, assignee);
    agentTasks = [newTask, ...agentTasks.filter((t) => t.title !== newTask.title)].slice(0, 6);
    b1TaskInput.value = '';
    renderB1Tasks();
    if (broadcastCanvas.update(performance.now() * 0.001, getActiveWorldEvent(), agentTasks)) {
      world.notifyBroadcastUpdated();
    }
  });

  // Director cast focus buttons
  document.querySelectorAll('.cast-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const charId = btn.dataset.char;
      const roomId = btn.dataset.room;
      viewMode = 'walk';
      syncModeButtons();
      // If they're already following us in our current room, open immediately without teleporting away
      if (!followingIds.has(charId) && roomId && (roomId !== currentRoomId || world.activeConfig?.id === 'dollhouse')) {
        await goToRoom(roomId, {
          portalKind: roomId.startsWith('b1_') || roomId === 'agent_ops' ? 'elevator' : 'walk',
        });
      }
      openResidentCard(charId);
    });
  });

  charFollowBtn.addEventListener('click', () => {
    if (activeResidentId) {
      toggleFollowForResident(activeResidentId);
    }
  });

  // Client-side contextual resident, agent & pet conversation
  function sendCompanionChat(rawText) {
    if (!activeResidentId) return;
    const message = String(rawText || '').trim();
    if (!message) return;
    charChatInput.value = '';
    const activeRoom = ROOMS[currentRoomId] || ROOMS.rain_lounge;
    const moodName = (MOOD_PRESETS[currentMoodKey] || MOOD_PRESETS.coral).name;
    const worldEv = getActiveWorldEvent();
    const history = chatHistories[activeResidentId] || [];

    const reply = buildCompanionReply({
      characterId: activeResidentId,
      message,
      zoneName: activeRoom.label,
      mood: moodName,
      worldEvent: worldEv,
      worldEventTitle: worldEv.title,
      isFollowing: followingIds.has(activeResidentId),
      agentTasks,
      history,
    });

    history.push({ role: 'user', text: message });
    history.push({ role: 'assistant', text: reply });
    chatHistories[activeResidentId] = history.slice(-12);

    if (RESIDENT_PROFILES[activeResidentId]?.kind === 'pet') {
      audio.playPetCue(activeResidentId);
    }
    renderChatLogForResident(activeResidentId);
  }

  charChatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    sendCompanionChat(charChatInput.value);
  });

  charNextLineBtn.addEventListener('click', () => {
    if (!activeResidentId) return;
    const profile = RESIDENT_PROFILES[activeResidentId];
    if (!profile) return;
    residentLineIndex[activeResidentId] =
      ((residentLineIndex[activeResidentId] || 0) + 1) % profile.lines.length;
    if (profile.kind === 'pet') {
      audio.playPetCue(activeResidentId);
    }
    renderChatLogForResident(activeResidentId);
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
  const rainDrops = Array.from({ length: 120 }, (_, i) => ({
    x: (i * 0.6180339887) % 1,
    y: (i * 0.37123) % 1,
    len: 14 + (i % 5) * 6,
    speed: 0.22 + (i % 7) * 0.045,
    alpha: 0.14 + (i % 4) * 0.06,
  }));

  function renderWindowRain(time, dt, w, h) {
    if (!rainCtx || !rainCanvas) return;
    rainCtx.clearRect(0, 0, w, h);
    const cfg = world.activeConfig;
    if (!cfg || !cfg.rainZones || cfg.rainZones.length === 0) return;
    const ev = getActiveWorldEvent();
    const [wtR, wtG, wtB] = ev.windowTint;
    const rTint = `${Math.round(Math.min(255, 195 * wtR))}, ${Math.round(Math.min(255, 215 * wtG))}, ${Math.round(Math.min(255, 245 * wtB))}`;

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

      rainCtx.fillStyle = `rgba(${rTint}, 0.075)`;
      rainCtx.fillRect(x0, y0, rw, rh);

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

      const podCount = ev.trafficDensity > 1.3 ? 3 : 2;
      for (let t = 0; t < podCount; t++) {
        const prog = ((time * (0.045 + t * 0.018) * ev.trafficDensity + t * 0.43) % 1.2) - 0.1;
        const px = x0 + (t % 2 === 0 ? prog : 1 - prog) * rw;
        const py = y0 + (0.38 + t * 0.14 + Math.sin(time * 0.4 + t) * 0.02) * rh;
        const glow = rainCtx.createRadialGradient(px, py, 0.5, px, py, 16);
        glow.addColorStop(
          0,
          t % 2 === 0 ? 'rgba(255, 130, 152, 0.65)' : 'rgba(160, 210, 255, 0.58)'
        );
        glow.addColorStop(1, 'rgba(255, 120, 140, 0)');
        rainCtx.fillStyle = glow;
        rainCtx.fillRect(px - 16, py - 16, 32, 32);
      }

      rainCtx.restore();
    }
  }

  // Main Animation Loop
  const clock = new THREE.Clock();
  const tempVec = new THREE.Vector3();

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    // Advance autonomous Floor B1 tasks continuously in the background
    advanceAgentTasks(agentTasks, dt);
    b1UiTimer += dt;
    if (b1UiTimer > 1.1) {
      b1UiTimer = 0;
      if (!directorPanel.hidden) {
        renderB1Tasks();
      }
    }

    // Update live CH 09 640x360 broadcast canvas (drives in-world 3D Media Wall OLED TV!)
    if (broadcastCanvas.update(elapsed, getActiveWorldEvent(), agentTasks)) {
      world.notifyBroadcastUpdated();
    }

    if (viewMode === 'walk') {
      const room = ROOMS[currentRoomId];
      const maxStrafe = 0.78 * freedomScale;
      let moving = false;

      if (keys.has('w') || keys.has('arrowup')) {
        camState.targetDolly += dt * 0.72;
        moving = true;
        if (camState.targetDolly > 1.28 && room.nextRoom && !isTransitioning) {
          goToRoom(room.nextRoom, { pushDolly: 0.25, portalKind: 'walk' });
        }
      }
      if (keys.has('s') || keys.has('arrowdown')) {
        camState.targetDolly -= dt * 0.72;
        moving = true;
        if (camState.targetDolly < -0.42 && room.prevRoom && !isTransitioning) {
          goToRoom(room.prevRoom, { portalKind: 'walk' });
        }
      }
      if (keys.has('d') || keys.has('arrowright')) {
        camState.targetStrafe = Math.min(maxStrafe, camState.targetStrafe + dt * 1.15);
        moving = true;
      }
      if (keys.has('a') || keys.has('arrowleft')) {
        camState.targetStrafe = Math.max(-maxStrafe, camState.targetStrafe - dt * 1.15);
        moving = true;
      }
      if (moving) {
        audio.playFootstep(room?.surface || 'carpet');
      }
      camState.targetDolly = THREE.MathUtils.clamp(camState.targetDolly, -0.45, 1.32);

      // Gentle cursor parallax drift when not actively dragging and not in locked Free-Look mode
      if (!isDragging && !freeLookMode) {
        const driftX = camState.pointerNormX * 0.11 * Math.min(1.2, freedomScale);
        const driftY = camState.pointerNormY * 0.045 * Math.min(1.2, freedomScale);
        camState.targetYaw = THREE.MathUtils.lerp(camState.targetYaw, -driftX, 1 - Math.exp(-1.8 * dt));
        camState.targetPitch = THREE.MathUtils.lerp(camState.targetPitch, -driftY, 1 - Math.exp(-1.8 * dt));
      }
    } else if (viewMode === 'tour') {
      tourTimer += dt;
      camState.targetDolly = 0.18 + Math.sin(tourTimer * 0.35) * 0.34;
      camState.targetStrafe = Math.sin(tourTimer * 0.24) * 0.32;
      camState.targetYaw = Math.sin(tourTimer * 0.22) * 0.12;
      camState.targetPitch = Math.cos(tourTimer * 0.18) * 0.03;
      if (tourTimer > 9.0 && !isTransitioning) {
        tourTimer = 0;
        const idx = ROOM_ORDER.indexOf(currentRoomId);
        const nextId = ROOM_ORDER[(idx + 1) % ROOM_ORDER.length];
        goToRoom(nextId);
      }
    } else if (viewMode === 'dollhouse') {
      if (!isDragging) {
        const driftX = camState.pointerNormX * 0.14;
        const driftY = camState.pointerNormY * 0.08;
        camState.targetStrafe = THREE.MathUtils.lerp(camState.targetStrafe, driftX * 2.4, 1 - Math.exp(-2.5 * dt));
        camState.targetYaw = THREE.MathUtils.lerp(camState.targetYaw, -driftX, 1 - Math.exp(-2.5 * dt));
        camState.targetPitch = THREE.MathUtils.lerp(camState.targetPitch, -driftY, 1 - Math.exp(-2.5 * dt));
      }
    }

    const s = 1 - Math.exp(-5.6 * dt);
    camState.dolly = THREE.MathUtils.lerp(camState.dolly, camState.targetDolly, s);
    camState.strafe = THREE.MathUtils.lerp(camState.strafe, camState.targetStrafe, s);
    camState.yaw = THREE.MathUtils.lerp(camState.yaw, camState.targetYaw, s);
    camState.pitch = THREE.MathUtils.lerp(camState.pitch, camState.targetPitch, s);

    if (Math.abs(camState.fov - camState.targetFov) > 0.02) {
      camState.fov = THREE.MathUtils.lerp(camState.fov, camState.targetFov, s);
      camera.fov = camState.fov;
      camera.updateProjectionMatrix();
    }

    const breathY = Math.sin(elapsed * 0.9) * 0.013;
    camera.position.set(
      camState.strafe,
      breathY + (viewMode === 'dollhouse' ? -camState.pitch * 0.35 : 0),
      -camState.dolly
    );
    camera.rotation.order = 'YXZ';
    camera.rotation.y = camState.yaw;
    camera.rotation.x = camState.pitch;

    world.update(elapsed, dt);
    cast3d.update(elapsed, dt, camera);
    renderer.render(scene, camera);

    const w = window.innerWidth;
    const h = window.innerHeight;
    renderWindowRain(elapsed, dt, w, h);

    // Project 3D anchored portals, resident beacons, 3D cast nameplates & dollhouse pins into screen space
    for (const node of projectedNodes) {
      tempVec.copy(node.worldPos).project(camera);
      if (tempVec.z > 1 || tempVec.z < -1) {
        node.el.style.opacity = '0';
        node.el.style.pointerEvents = 'none';
      } else {
        const sx = (tempVec.x * 0.5 + 0.5) * w;
        const rawSy = (-tempVec.y * 0.5 + 0.5) * h;
        const inside = sx > 32 && sx < w - 32 && rawSy > 48 && rawSy < h - 76;
        const sy = THREE.MathUtils.clamp(rawSy, 82, h - 94);
        node.el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%)`;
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
