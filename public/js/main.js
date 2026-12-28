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
  EYE_HEIGHT,
  MASTER_ROOM_ANCHORS,
  SHELL_CAST_POSITIONS,
  BUILTIN_PROP_CATALOG,
  PenthouseShell3D,
} from './penthouseShell3d.js';
import { PenthouseXRController } from './webxrController.js';
import {
  SanctuaryStudioClient,
  WorkDeskController,
} from './studioClient.js';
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

const menuOpenBtn = document.getElementById('menu-open-btn');
const studioQuickBtn = document.getElementById('studio-quick-btn');
const mainMenuOverlay = document.getElementById('main-menu-overlay');
const menuCloseBtn = document.getElementById('menu-close-btn');

const hubEnterHybrid = document.getElementById('hub-enter-hybrid');
const hubEnterLenses = document.getElementById('hub-enter-lenses');
const hubEnterWork = document.getElementById('hub-enter-work');
const hubEnterVr = document.getElementById('hub-enter-vr');

const studioDropzone = document.getElementById('studio-dropzone');
const studioDropTitle = document.getElementById('studio-drop-title');
const studioFileInput = document.getElementById('studio-file-input');
const studioImportForm = document.getElementById('studio-import-form');
const studioImportKind = document.getElementById('studio-import-kind');
const studioTargetZone = document.getElementById('studio-target-zone');
const studioAssetLabel = document.getElementById('studio-asset-label');
const studioCastKind = document.getElementById('studio-cast-kind');
const studioImportStatus = document.getElementById('studio-import-status');
const builtinPropsGrid = document.getElementById('builtin-props-grid');
const studioToolsGrid = document.getElementById('studio-tools-grid');
const studioSceneList = document.getElementById('studio-scene-list');

const lensBridgePill = document.getElementById('lens-bridge-pill');
const lensBridgeLabel = document.getElementById('lens-bridge-label');
const lensBridgeBtn = document.getElementById('lens-bridge-btn');

const propGizmoBar = document.getElementById('prop-gizmo-bar');
const gizmoPropName = document.getElementById('gizmo-prop-name');
const gizmoDupBtn = document.getElementById('gizmo-dup-btn');
const gizmoDelBtn = document.getElementById('gizmo-del-btn');
const gizmoCloseBtn = document.getElementById('gizmo-close-btn');

const workDeskBtn = document.getElementById('work-desk-btn');
const workDeskPanel = document.getElementById('work-desk-panel');
const workDeskClose = document.getElementById('work-desk-close');
const workTimerDisplay = document.getElementById('work-timer-display');
const workTimerToggle = document.getElementById('work-timer-toggle');
const workTimerReset = document.getElementById('work-timer-reset');
const workJumpStudio = document.getElementById('work-jump-studio');
const workNotesInput = document.getElementById('work-notes-input');
const workSaveHint = document.getElementById('work-save-hint');

const vrToggleBtn = document.getElementById('vr-toggle-btn');

const currentFloorBadge = document.getElementById('current-floor-badge');
const currentZoneLabel = document.getElementById('current-zone-label');
const followerPill = document.getElementById('follower-pill');
const railSlider = document.getElementById('rail-progress-slider');
const zoneNav = document.getElementById('zone-nav');

const modeHybridBtn = document.getElementById('mode-hybrid-btn');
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
const directorCastList = document.getElementById('director-cast-list');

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
const charCardActivity = document.getElementById('char-card-activity');
const charQuickPrompts = document.getElementById('char-quick-prompts');
const charCardClose = document.getElementById('char-card-close');
const charNextLineBtn = document.getElementById('char-next-line-btn');
const charChatForm = document.getElementById('char-chat-form');
const charChatInput = document.getElementById('char-chat-input');

const hintEl = document.getElementById('controls-hint');
const hintDismissBtn = document.getElementById('hint-dismiss-btn');

const audio = new PenthouseAudio();
const studioClient = new SanctuaryStudioClient();
const workDesk = new WorkDeskController(studioClient);

const FREEDOM_PRESETS = {
  guided: 0.65,
  balanced: 1.0,
  wide: 1.45,
};

let viewMode = 'hybrid'; // 'hybrid' | 'walk' | 'tour' | 'dollhouse'
let freeLookMode = false;
let inspectZoom = false;
let currentRoomId = 'rain_lounge';
let nearestAnchorRoomId = 'rain_lounge';
let currentMoodKey = 'coral';
let currentWorldEventKey = 'rain_divert';
let currentFloorFilter = 'all';
let freedomScale = FREEDOM_PRESETS.wide;
let isTransitioning = false;
let activeResidentId = null;
let selectedUploadFile = null;

const residentLineIndex = {};
const chatHistories = {};
const followingIds = new Set();
let agentTasks = DEFAULT_AGENT_TASKS.map((t) => ({ ...t }));
let isSliderDragging = false;
let tourTimer = 0;
let b1UiTimer = 0;

// 6-DOF 1:1 Meter-Scale Player State in Unified 3D Penthouse Shell
const shellPlayer = {
  x: MASTER_ROOM_ANCHORS.rain_lounge.x,
  y: MASTER_ROOM_ANCHORS.rain_lounge.y,
  z: MASTER_ROOM_ANCHORS.rain_lounge.z,
  targetX: MASTER_ROOM_ANCHORS.rain_lounge.x,
  targetY: MASTER_ROOM_ANCHORS.rain_lounge.y,
  targetZ: MASTER_ROOM_ANCHORS.rain_lounge.z,
  yaw: MASTER_ROOM_ANCHORS.rain_lounge.yaw,
  targetYaw: MASTER_ROOM_ANCHORS.rain_lounge.yaw,
  pitch: -0.04,
  targetPitch: -0.04,
  floor: 'p1',
};

// Photo Lens Pocket Roam State
const camState = {
  dolly: 0.16,
  targetDolly: 0.16,
  strafe: 0.0,
  targetStrafe: 0.0,
  yaw: 0.0,
  targetYaw: 0.0,
  pitch: 0.0,
  targetPitch: 0.0,
  fov: 54,
  targetFov: 54,
  pointerNormX: 0.0,
  pointerNormY: 0.0,
};

const keys = new Set();
let isDragging = false;
let lastX = 0;
let lastY = 0;
let movedDist = 0;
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

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0d14);

  const camera = new THREE.PerspectiveCamera(
    54,
    window.innerWidth / window.innerHeight,
    0.1,
    90
  );

  const world = new DepthWorldEngine(scene);
  const shell3d = new PenthouseShell3D(scene);
  const cast3d = new Cast3DManager(scene);
  const broadcastCanvas = new WorldBroadcastCanvas();

  world.setBroadcastCanvas(broadcastCanvas.canvas);
  await shell3d.init(broadcastCanvas.canvas);

  const xrController = new PenthouseXRController({
    renderer,
    scene,
    camera,
    shell3d,
    onTeleport: (pt) => {
      shellPlayer.x = shellPlayer.targetX = pt.x;
      shellPlayer.y = shellPlayer.targetY = pt.y;
      shellPlayer.z = shellPlayer.targetZ = pt.z;
      shellPlayer.floor = pt.floor || 'p1';
      audio.playFootstep('carpet');
    },
    onSessionChange: (active) => {
      vrToggleBtn.setAttribute('aria-pressed', String(active));
      syncBaseFov();
    },
  });

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  function getActiveWorldEvent() {
    return WORLD_EVENTS[currentWorldEventKey] || WORLD_EVENTS.rain_divert;
  }

  function syncBaseFov() {
    let base = 43;
    if (viewMode === 'dollhouse') base = 35;
    else if (viewMode === 'hybrid') base = xrController.isDesktopVRPreview() ? 68 : 56;
    camState.targetFov = inspectZoom ? 28 : base;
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
    if (broadcastSummary) broadcastSummary.textContent = ev.summary || '';
    broadcastTicker.textContent = `${ev.ticker}   ${ev.ticker}`;
    world.applyWorldEvent(ev);
    shell3d.applyWorldEvent(ev);
    audio.setRainIntensity(ev.rainSpeed || 1.0);
    if (broadcastCanvas.update(performance.now() * 0.001, ev, agentTasks)) {
      world.notifyBroadcastUpdated();
      shell3d.notifyBroadcastUpdated();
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

  async function refreshActiveCast() {
    if (viewMode === 'hybrid') {
      await cast3d.syncForShell3D(
        SHELL_CAST_POSITIONS,
        shellPlayer,
        shellPlayer.yaw,
        followingIds,
        RESIDENT_PROFILES
      );
      rebuildOverlayNodesForHybrid();
    } else if (world.activeConfig) {
      await cast3d.syncForRoom(world.activeConfig, world, followingIds, RESIDENT_PROFILES);
      rebuildOverlayNodesForLens(world.activeConfig);
    }
  }

  async function toggleFollowForResident(id) {
    const prof = RESIDENT_PROFILES[id];
    if (!prof || !prof.canFollow) return;
    if (followingIds.has(id)) {
      followingIds.delete(id);
    } else {
      const isPet = prof.kind === 'pet';
      for (const existingId of Array.from(followingIds)) {
        const existingProf = RESIDENT_PROFILES[existingId];
        if (existingProf && (existingProf.kind === 'pet') === isPet) {
          followingIds.delete(existingId);
        }
      }
      followingIds.add(id);
      if (isPet) audio.playPetCue(id);
    }
    syncFollowerHUD();
    syncCharacterCardFollowBtn();
    await refreshActiveCast();
  }

  function syncModeButtons() {
    const isHybrid = viewMode === 'hybrid';
    const isWalk = viewMode === 'walk' && !freeLookMode;
    const isFree = viewMode === 'walk' && freeLookMode;

    modeHybridBtn.classList.toggle('is-active', isHybrid);
    modeWalkBtn.classList.toggle('is-active', isWalk);
    modeFreelookBtn.classList.toggle('is-active', isFree);
    modeTourBtn.classList.toggle('is-active', viewMode === 'tour');
    modeDollhouseBtn.classList.toggle('is-active', viewMode === 'dollhouse');

    modeHybridBtn.setAttribute('aria-pressed', String(isHybrid));
    modeWalkBtn.setAttribute('aria-pressed', String(isWalk));
    modeFreelookBtn.setAttribute('aria-pressed', String(isFree));
    modeTourBtn.setAttribute('aria-pressed', String(viewMode === 'tour'));
    modeDollhouseBtn.setAttribute('aria-pressed', String(viewMode === 'dollhouse'));

    syncBaseFov();
    syncLensBridgeUI();
  }

  function syncLensBridgeUI() {
    if (viewMode === 'hybrid') {
      const rCfg = ROOMS[nearestAnchorRoomId];
      if (rCfg) {
        lensBridgeLabel.textContent = `${rCfg.label} · Flow Lens`;
        lensBridgeBtn.textContent = 'Enter Photo Lens (E)';
        lensBridgePill.hidden = false;
      } else {
        lensBridgePill.hidden = true;
      }
    } else if (viewMode === 'walk') {
      const rCfg = ROOMS[currentRoomId];
      lensBridgeLabel.textContent = `${rCfg ? rCfg.label : 'Room'} · Photo Lens`;
      lensBridgeBtn.textContent = 'Step Out to 3D Penthouse (E)';
      lensBridgePill.hidden = false;
      propGizmoBar.hidden = true;
      shell3d.selectProp(null);
    } else {
      lensBridgePill.hidden = true;
      propGizmoBar.hidden = true;
      shell3d.selectProp(null);
    }
  }

  function syncPropGizmoUI() {
    const sel = shell3d.getSelectedProp();
    if (!sel || viewMode !== 'hybrid') {
      propGizmoBar.hidden = true;
      return;
    }
    gizmoPropName.textContent = sel.label;
    propGizmoBar.hidden = false;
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
    if (!config) return;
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
      railSlider.max = String(Math.max(15, ROOM_ORDER.length - 1));
      railSlider.value = String(orderIdx);
    }
  }

  function clearOverlayNodes() {
    spatialOverlay.innerHTML = '';
    projectedNodes = [];
  }

  function rebuildOverlayNodesForHybrid() {
    clearOverlayNodes();

    // 1. Floating nameplates above all 3D characters & pets inside the 3-level 3D shell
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
        if (item.kind === 'pet') audio.playPetCue(item.id);
        openResidentCard(item.id);
      });
      spatialOverlay.appendChild(el);
      projectedNodes.push({
        el,
        worldPos: item.headWorldPos,
        maxDist: 14.5,
      });
    }

    // 2. Elevator floor-switch spatial beacons near the bronze elevator doors on P1, P2 & B1
    const elevPrompts = [
      { label: 'Lift to Floor B1 · Agent Ops', targetRoom: 'b1_holo_room', pos: new THREE.Vector3(8.35, 1.35, 3.5) },
      { label: 'Lift to P2 · Master & Studio', targetRoom: 'mezzanine_balcony', pos: new THREE.Vector3(8.35, 1.95, 3.5) },
      { label: 'Lift to P1 · Main Sanctuary', targetRoom: 'elevator_foyer', pos: new THREE.Vector3(8.35, -2.55, 3.5) },
      { label: 'Lift Down to P1 / B1', targetRoom: 'elevator_foyer', pos: new THREE.Vector3(8.35, 4.95, 3.5) },
    ];
    for (const ep of elevPrompts) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'spatial-node portal-node kind-elevator';
      el.innerHTML = `
        <span class="portal-ring" aria-hidden="true">↕</span>
        <span class="portal-text">
          <span class="portal-label">${ep.label}</span>
          <span class="portal-hint">Private bronze elevator</span>
        </span>
      `;
      el.addEventListener('click', () => {
        moveHybridPlayerToRoom(ep.targetRoom, { playElevator: true });
      });
      spatialOverlay.appendChild(el);
      projectedNodes.push({
        el,
        worldPos: ep.pos,
        maxDist: 9.0,
      });
    }
  }

  function rebuildOverlayNodesForLens(config) {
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
          enterHybridMode(pin.target);
        });
        spatialOverlay.appendChild(el);
        projectedNodes.push({
          el,
          worldPos: world.projectUvToWorld(pin.u, pin.v, 0.25),
        });
      }
      return;
    }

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
        goToPhotoLensRoom(p.target, { pushDolly: 0.42, portalKind: p.kind || 'walk' });
      });
      spatialOverlay.appendChild(el);
      projectedNodes.push({
        el,
        worldPos: world.projectUvToWorld(p.u, p.v, 0.28),
      });
    }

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
      el.addEventListener('click', () => openResidentCard(r.id));
      spatialOverlay.appendChild(el);
      projectedNodes.push({
        el,
        worldPos: world.projectUvToWorld(r.u, r.v, 0.26),
      });
    }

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
        if (item.kind === 'pet') audio.playPetCue(item.id);
        openResidentCard(item.id);
      });
      spatialOverlay.appendChild(el);
      projectedNodes.push({
        el,
        worldPos: item.headWorldPos,
      });
    }
  }

  async function enterHybridMode(targetRoomId = null) {
    viewMode = 'hybrid';
    freeLookMode = false;
    world.setVisible(false);
    shell3d.setVisible(true);

    const anchorId = targetRoomId || currentRoomId || 'rain_lounge';
    moveHybridPlayerToRoom(anchorId, { instant: true });
    syncModeButtons();
    await cast3d.syncForShell3D(
      SHELL_CAST_POSITIONS,
      shellPlayer,
      shellPlayer.yaw,
      followingIds,
      RESIDENT_PROFILES
    );
    rebuildOverlayNodesForHybrid();
  }

  function moveHybridPlayerToRoom(roomId, { instant = false, playElevator = false } = {}) {
    const anchor = shell3d.roomAnchors[roomId] || MASTER_ROOM_ANCHORS[roomId];
    if (!anchor) return;
    const prevFloor = shellPlayer.floor;
    currentRoomId = roomId;
    nearestAnchorRoomId = roomId;

    shellPlayer.targetX = anchor.x;
    shellPlayer.targetY = anchor.y;
    shellPlayer.targetZ = anchor.z;
    shellPlayer.targetYaw = anchor.yaw ?? 0;
    shellPlayer.targetPitch = -0.04;
    shellPlayer.floor = anchor.floor || 'p1';

    if (instant || Math.abs(anchor.y - shellPlayer.y) > 1.5) {
      shellPlayer.x = anchor.x;
      shellPlayer.y = anchor.y;
      shellPlayer.z = anchor.z;
      shellPlayer.yaw = anchor.yaw ?? 0;
      shellPlayer.pitch = -0.04;
    }

    if (playElevator || prevFloor !== shellPlayer.floor) {
      audio.playPortalTransition(shellPlayer.floor === 'b1' || prevFloor === 'b1' ? 'elevator' : 'stairs');
    } else if (!instant) {
      audio.playPortalTransition('walk');
    }

    const rCfg = ROOMS[roomId];
    if (rCfg) {
      syncRoomHUD(rCfg);
      audio.setRoomProfile(roomId);
    }
    syncLensBridgeUI();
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

  async function goToPhotoLensRoom(roomId, { instant = false, pushDolly = 0, portalKind = null } = {}) {
    if (isTransitioning) return;
    const config = roomId === 'dollhouse' ? DOLLHOUSE : ROOMS[roomId];
    if (!config) return;
    isTransitioning = true;

    shell3d.setVisible(false);
    world.setVisible(true);

    if (roomId !== 'dollhouse') {
      currentRoomId = roomId;
      nearestAnchorRoomId = roomId;
      const anchor = shell3d.roomAnchors[roomId] || MASTER_ROOM_ANCHORS[roomId];
      if (anchor) {
        shellPlayer.x = shellPlayer.targetX = anchor.x;
        shellPlayer.y = shellPlayer.targetY = anchor.y;
        shellPlayer.z = shellPlayer.targetZ = anchor.z;
        shellPlayer.yaw = shellPlayer.targetYaw = anchor.yaw ?? 0;
        shellPlayer.floor = anchor.floor || 'p1';
      }
    }

    if (portalKind && !instant) {
      audio.playPortalTransition(portalKind);
    }
    if (pushDolly > 0 && !instant) {
      camState.targetDolly = Math.min(1.2, camState.dolly + pushDolly);
    }

    try {
      syncBaseFov();
      camState.fov = camState.targetFov;
      camera.fov = camState.fov;
      camera.updateProjectionMatrix();

      await world.transitionTo(config, instant);
      world.setVisible(true);
      audio.setRoomProfile(config.id);
      await cast3d.syncForRoom(config, world, followingIds, RESIDENT_PROFILES);
      syncRoomHUD(config);
      rebuildOverlayNodesForLens(config);
      resetCameraPocket(instant ? 0.14 : -0.12);
      syncLensBridgeUI();

      if (config.id !== 'dollhouse') {
        const portalTargets = (config.portals || []).map((p) => p.target).slice(0, 3);
        [config.nextRoom, config.prevRoom, ...portalTargets].filter(Boolean).forEach((nId) => {
          if (ROOMS[nId]) world.loadRoomAssets(ROOMS[nId]).catch(() => {});
        });
      }
    } finally {
      isTransitioning = false;
    }
  }

  // ============================================================================
  // SANCTUARY STUDIO HYDRATION, ASSET IMPORTER & MAIN MENU
  // ============================================================================
  function registerCustomRoomInDOM(room) {
    ROOMS[room.id] = room;
    if (!ROOM_ORDER.includes(room.id)) {
      ROOM_ORDER.push(room.id);
    }
    world.registerCustomRoomMeta(room);
    if (room.anchor) {
      shell3d.registerRoomAnchor(room.id, { ...room.anchor, label: room.label });
    }
    if (!document.getElementById(`room-btn-${room.id}`)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `zone-pill ${room.floorGroup === 'b1' ? 'zone-pill-b1' : ''}`;
      btn.dataset.floor = room.floorGroup || 'p1';
      btn.dataset.room = room.id;
      btn.id = `room-btn-${room.id}`;
      btn.textContent = room.shortLabel || room.label;
      btn.addEventListener('click', () => {
        if (viewMode === 'hybrid') {
          moveHybridPlayerToRoom(room.id);
        } else {
          viewMode = 'walk';
          syncModeButtons();
          goToPhotoLensRoom(room.id, { portalKind: 'walk' });
        }
      });
      zoneNav.appendChild(btn);
    }
  }

  async function registerCustomCastInWorld(c) {
    RESIDENT_PROFILES[c.id] = {
      id: c.id,
      name: c.name,
      role: c.role || 'Companion',
      kind: c.kind || 'companion',
      defaultRoom: c.defaultRoom || 'rain_lounge',
      canFollow: true,
      avatarUrl: c.avatarUrl,
      bio: `Custom resident added to your Skyline Penthouse sanctuary.`,
      activity: `At home in your Skyline Penthouse`,
      quickPrompts:
        c.kind === 'pet'
          ? ['Pet gently', 'Give a treat', 'Come walk with me']
          : ['How does this room feel?', 'React to the broadcast', 'Walk with me'],
      lines:
        c.kind === 'pet'
          ? [
              `*Settles happily onto the warm penthouse floor and looks up at you with bright eyes.*`,
              `*Trots closer as rain streaks shimmer across the 60th-floor glass.*`,
            ]
          : [
              `Feels good being up here above the rain—your sanctuary is coming together beautifully.`,
              `Tell me whenever you want company walking between the terrace, studio, or Floor B1.`,
            ],
    };

    SHELL_CAST_POSITIONS[c.id] = c.shellPos || {
      x: -2.4,
      y: 0.0,
      z: 1.4,
      height: c.kind === 'pet' ? 0.52 : 1.66,
      floor: 'p1',
    };

    const homeRoom = ROOMS[c.defaultRoom || 'rain_lounge'];
    if (homeRoom) {
      homeRoom.castPlacements = (homeRoom.castPlacements || []).filter((p) => p.id !== c.id);
      homeRoom.castPlacements.push({
        id: c.id,
        name: c.name,
        role: c.role,
        footU: 0.52,
        footV: 0.12,
        heightFrac: c.kind === 'pet' ? 0.21 : 0.48,
      });
    }

    await cast3d.registerCustomCast(c);

    if (!document.getElementById(`focus-char-${c.id}`)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cast-btn';
      btn.id = `focus-char-${c.id}`;
      btn.dataset.char = c.id;
      btn.dataset.room = c.defaultRoom || 'rain_lounge';
      btn.innerHTML = `
        <img src="${c.avatarUrl}" alt="" class="cast-mini-avatar" />
        <span class="cast-info">
          <span class="cast-name">${c.name}</span>
          <span class="cast-meta">${c.role} · Custom</span>
        </span>
      `;
      btn.addEventListener('click', async () => {
        if (viewMode === 'hybrid') {
          const sp = SHELL_CAST_POSITIONS[c.id];
          if (sp && !followingIds.has(c.id)) {
            shellPlayer.targetX = sp.x;
            shellPlayer.targetY = sp.y;
            shellPlayer.targetZ = sp.z + 1.8;
            shellPlayer.floor = sp.floor || 'p1';
          }
        } else if (!followingIds.has(c.id)) {
          await goToPhotoLensRoom(c.defaultRoom || 'rain_lounge');
        }
        openResidentCard(c.id);
      });
      directorCastList.appendChild(btn);
    }
  }

  function renderStudioPipelineTab(toolsObj) {
    if (studioToolsGrid) {
      studioToolsGrid.innerHTML = '';
      const entries = Object.values(toolsObj || {});
      entries.push({
        ready: true,
        label: xrController.immersiveSupported
          ? 'WebXR Headset Session Ready'
          : 'WebXR + 1:1 Desktop VR Rig Ready',
      });
      for (const t of entries) {
        const card = document.createElement('div');
        card.className = 'tool-status-card';
        card.innerHTML = `
          <span>${t.label}</span>
          <span class="tool-badge-ok">${t.ready ? 'Connected' : 'Standby'}</span>
        `;
        studioToolsGrid.appendChild(card);
      }
    }

    if (studioSceneList) {
      studioSceneList.innerHTML = '';
      const props = shell3d.exportProps();
      const st = studioClient.getState();
      const customRooms = st.customRooms || [];
      const customCast = st.customCast || [];

      if (props.length === 0 && customRooms.length === 0 && customCast.length === 0) {
        studioSceneList.innerHTML = `<p class="section-hint">No custom 3D props or imported rooms yet. Use "Add Images & 3D Models" to drop any .glb, .obj, or image into your penthouse.</p>`;
        return;
      }

      for (const p of props) {
        const row = document.createElement('div');
        row.className = 'scene-item-row';
        row.innerHTML = `
          <span><strong>3D</strong> · ${p.label} (${(p.floor || 'p1').toUpperCase()})</span>
          <span class="scene-item-actions">
            <button type="button" class="mini-link-btn" data-focus-prop="${p.id}">Select</button>
            <button type="button" class="mini-link-btn" data-del-prop="${p.id}">Remove</button>
          </span>
        `;
        row.querySelector('[data-focus-prop]').addEventListener('click', async () => {
          setMainMenuOpen(false);
          if (viewMode !== 'hybrid') await enterHybridMode();
          shellPlayer.x = shellPlayer.targetX = p.x;
          shellPlayer.y = shellPlayer.targetY = p.y;
          shellPlayer.z = shellPlayer.targetZ = p.z + 1.85;
          shellPlayer.yaw = shellPlayer.targetYaw = 0;
          shell3d.selectProp(p.id);
          syncPropGizmoUI();
        });
        row.querySelector('[data-del-prop]').addEventListener('click', () => {
          shell3d.selectProp(p.id);
          shell3d.deleteSelectedProp();
          syncPropGizmoUI();
          studioClient.saveLayout({ placedProps: shell3d.exportProps() });
          renderStudioPipelineTab(studioClient.getTools());
        });
        studioSceneList.appendChild(row);
      }

      for (const r of customRooms) {
        const row = document.createElement('div');
        row.className = 'scene-item-row';
        row.innerHTML = `
          <span><strong>Room</strong> · ${r.label}</span>
          <button type="button" class="mini-link-btn">Visit Lens</button>
        `;
        row.querySelector('button').addEventListener('click', () => {
          setMainMenuOpen(false);
          viewMode = 'walk';
          syncModeButtons();
          goToPhotoLensRoom(r.id);
        });
        studioSceneList.appendChild(row);
      }

      for (const c of customCast) {
        const row = document.createElement('div');
        row.className = 'scene-item-row';
        row.innerHTML = `
          <span><strong>Cast</strong> · ${c.name} (${c.role})</span>
          <button type="button" class="mini-link-btn">Talk</button>
        `;
        row.querySelector('button').addEventListener('click', () => {
          setMainMenuOpen(false);
          openResidentCard(c.id);
        });
        studioSceneList.appendChild(row);
      }
    }
  }

  function computeSpawnPlacement(zoneChoice) {
    if (zoneChoice && zoneChoice !== 'current' && MASTER_ROOM_ANCHORS[zoneChoice]) {
      const a = MASTER_ROOM_ANCHORS[zoneChoice];
      const fwdX = -Math.sin(a.yaw || 0);
      const fwdZ = -Math.cos(a.yaw || 0);
      return {
        x: Number((a.x + fwdX * 1.65).toFixed(2)),
        y: a.y,
        z: Number((a.z + fwdZ * 1.65).toFixed(2)),
        rotY: 0,
        scale: 1.0,
        floor: a.floor || 'p1',
      };
    }
    const fwdX = -Math.sin(shellPlayer.yaw);
    const fwdZ = -Math.cos(shellPlayer.yaw);
    const resolved = shell3d.resolveWalkPosition(shellPlayer, {
      x: shellPlayer.x + fwdX * 1.7,
      y: shellPlayer.y,
      z: shellPlayer.z + fwdZ * 1.7,
    });
    return {
      x: Number(resolved.x.toFixed(2)),
      y: resolved.y,
      z: Number(resolved.z.toFixed(2)),
      rotY: shellPlayer.yaw + Math.PI,
      scale: 1.0,
      floor: resolved.floor,
    };
  }

  // Build Curated One-Click 3D `.glb` Prop Buttons
  if (builtinPropsGrid) {
    for (const item of BUILTIN_PROP_CATALOG) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'builtin-prop-btn';
      btn.innerHTML = `
        <span>${item.label}</span>
        <span class="builtin-prop-tag">+ Spawn 3D .GLB</span>
      `;
      btn.addEventListener('click', async () => {
        setMainMenuOpen(false);
        if (viewMode !== 'hybrid') {
          await enterHybridMode();
        }
        const spot = computeSpawnPlacement(studioTargetZone.value);
        const spawned = await shell3d.loadAndSpawnProp({
          assetId: item.assetId,
          label: item.label,
          url: item.url,
          format: 'glb',
          ...spot,
          scale: item.defaultScale || 1.0,
        });
        shell3d.selectProp(spawned.id);
        syncPropGizmoUI();
        studioClient.saveLayout({ placedProps: shell3d.exportProps() });
      });
      builtinPropsGrid.appendChild(btn);
    }
  }

  // Hydrate persisted Sanctuary Studio state (custom rooms, custom cast, 3D GLB props, artwork, Work notes)
  await xrController.checkSupport();
  const initialStudio = await studioClient.loadInitialState();
  workDesk.syncFromState();
  if (workNotesInput) {
    workNotesInput.value = workDesk.getNotes();
  }

  if (initialStudio.state.customArtworkUrl) {
    shell3d.setArtworkUrl(initialStudio.state.customArtworkUrl);
  }
  for (const r of initialStudio.state.customRooms || []) {
    registerCustomRoomInDOM(r);
  }
  for (const c of initialStudio.state.customCast || []) {
    await registerCustomCastInWorld(c);
  }
  for (const p of initialStudio.state.placedProps || []) {
    await shell3d.loadAndSpawnProp(p);
  }
  renderStudioPipelineTab(initialStudio.tools);

  // Start in Hybrid 3D Penthouse mode ("Best of Both Worlds") behind the welcoming Sanctuary Main Menu
  loadingStatus.textContent = 'Opening 3-Level Penthouse Sanctuary…';
  world.applyMood(MOOD_PRESETS[currentMoodKey]);
  updateBroadcastUI();
  await enterHybridMode('rain_lounge');
  // Prefetch Rain Lounge photo lens in background so pressing E is instantaneous
  world.loadRoomAssets(ROOMS.rain_lounge).catch(() => {});
  cast3d.prefetchAll();

  setTimeout(() => {
    loadingOverlay.classList.add('is-hidden');
  }, 180);

  // ============================================================================
  // MAIN MENU, ASSET IMPORTER, GIZMO & WORK DESK EVENTS
  // ============================================================================
  function switchMenuTab(tabId) {
    document.querySelectorAll('.menu-tab').forEach((t) => {
      const active = t.dataset.menuTab === tabId;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
    });
    document.getElementById('menu-pane-home').hidden = tabId !== 'home';
    document.getElementById('menu-pane-import').hidden = tabId !== 'import';
    document.getElementById('menu-pane-pipeline').hidden = tabId !== 'pipeline';
    if (tabId === 'pipeline') {
      renderStudioPipelineTab(studioClient.getTools());
    }
  }

  function setMainMenuOpen(open, tabId = null) {
    mainMenuOverlay.hidden = !open;
    if (open && tabId) {
      switchMenuTab(tabId);
    }
  }

  document.querySelectorAll('.menu-tab').forEach((tab) => {
    tab.addEventListener('click', () => switchMenuTab(tab.dataset.menuTab));
  });

  menuOpenBtn.addEventListener('click', () => setMainMenuOpen(mainMenuOverlay.hidden, 'home'));
  studioQuickBtn.addEventListener('click', () => setMainMenuOpen(true, 'import'));
  menuCloseBtn.addEventListener('click', () => setMainMenuOpen(false));

  hubEnterHybrid.addEventListener('click', async () => {
    setMainMenuOpen(false);
    await enterHybridMode(currentRoomId);
  });

  hubEnterLenses.addEventListener('click', async () => {
    setMainMenuOpen(false);
    viewMode = 'walk';
    freeLookMode = false;
    syncModeButtons();
    await goToPhotoLensRoom(currentRoomId, { instant: true });
  });

  hubEnterWork.addEventListener('click', async () => {
    setMainMenuOpen(false);
    await enterHybridMode('night_studio');
    workDeskPanel.hidden = false;
    workDeskBtn.setAttribute('aria-expanded', 'true');
  });

  hubEnterVr.addEventListener('click', async () => {
    setMainMenuOpen(false);
    if (viewMode !== 'hybrid') {
      await enterHybridMode(currentRoomId);
    }
    await xrController.toggleVR({
      onStatus: () => syncBaseFov(),
    });
    vrToggleBtn.setAttribute(
      'aria-pressed',
      String(xrController.isActive() || xrController.isDesktopVRPreview())
    );
    syncBaseFov();
  });

  vrToggleBtn.addEventListener('click', async () => {
    if (viewMode !== 'hybrid') {
      await enterHybridMode(currentRoomId);
    }
    await xrController.toggleVR({
      onStatus: () => syncBaseFov(),
    });
    vrToggleBtn.setAttribute(
      'aria-pressed',
      String(xrController.isActive() || xrController.isDesktopVRPreview())
    );
    syncBaseFov();
  });

  // File Drag-and-Drop & Picker in Asset Importer Studio
  function handleChosenStudioFile(file) {
    if (!file) return;
    selectedUploadFile = file;
    studioDropTitle.textContent = `Selected: ${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)`;
    if (!studioAssetLabel.value.trim()) {
      studioAssetLabel.value = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
    }
    const detected = studioClient.detectAssetKind(file.name);
    studioImportStatus.textContent =
      detected === 'model3d'
        ? 'Detected 3D model — ready to normalize and place in 3D space.'
        : 'Detected image — choose Walkable 3D Room, 3D Character Cutout, or Wall Artwork.';
  }

  studioFileInput.addEventListener('change', () => {
    if (studioFileInput.files && studioFileInput.files[0]) {
      handleChosenStudioFile(studioFileInput.files[0]);
    }
  });

  studioDropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    studioDropzone.classList.add('is-dragover');
  });
  studioDropzone.addEventListener('dragleave', () => {
    studioDropzone.classList.remove('is-dragover');
  });
  studioDropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    studioDropzone.classList.remove('is-dragover');
    if (e.dataTransfer?.files?.[0]) {
      handleChosenStudioFile(e.dataTransfer.files[0]);
    }
  });

  studioImportForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!selectedUploadFile) {
      studioImportStatus.textContent = 'Select or drop a 3D file (.glb, .obj, .stl) or image first.';
      return;
    }

    const chosenZone = studioTargetZone.value;
    const spot = computeSpawnPlacement(chosenZone);
    const label = studioAssetLabel.value.trim() || selectedUploadFile.name.replace(/\.[^.]+$/, '');
    const kindChoice = studioImportKind.value;

    studioImportStatus.textContent = 'Compiling & lighting asset for your penthouse…';
    try {
      const result = await studioClient.importFile(selectedUploadFile, {
        kind: kindChoice,
        imageRole: kindChoice === 'auto' ? 'room' : kindChoice,
        label,
        floor: spot.floor,
        castKind: studioCastKind.value,
        role:
          studioCastKind.value === 'pet'
            ? 'Penthouse Pet'
            : studioCastKind.value === 'agent'
              ? 'Floor B1 Agent'
              : studioCastKind.value === 'assistant'
                ? 'AI Assistant'
                : 'Companion',
        roomId: chosenZone === 'current' ? currentRoomId : chosenZone,
        placement: spot,
        anchor: {
          x: spot.x,
          y: spot.y,
          z: spot.z,
          yaw: shellPlayer.yaw,
          floor: spot.floor,
        },
      });

      if (result.prop) {
        setMainMenuOpen(false);
        if (viewMode !== 'hybrid') await enterHybridMode();
        const spawned = await shell3d.loadAndSpawnProp(result.prop);
        shell3d.selectProp(spawned.id);
        syncPropGizmoUI();
        studioClient.saveLayout({ placedProps: shell3d.exportProps() });
        studioImportStatus.textContent = `Added 3D object "${spawned.label}" to penthouse.`;
      } else if (result.room) {
        registerCustomRoomInDOM(result.room);
        setMainMenuOpen(false);
        viewMode = 'walk';
        syncModeButtons();
        await goToPhotoLensRoom(result.room.id);
        studioImportStatus.textContent = `Projected new 3D room "${result.room.label}".`;
      } else if (result.cast) {
        await registerCustomCastInWorld(result.cast);
        setMainMenuOpen(false);
        await refreshActiveCast();
        openResidentCard(result.cast.id);
        studioImportStatus.textContent = `Added "${result.cast.name}" in 3D.`;
      } else if (result.artworkUrl) {
        shell3d.setArtworkUrl(result.artworkUrl);
        setMainMenuOpen(false);
        if (viewMode !== 'hybrid') await enterHybridMode('elevator_foyer');
        studioImportStatus.textContent = 'Updated framed sanctuary wall artwork.';
      }
      renderStudioPipelineTab(studioClient.getTools());
    } catch (err) {
      studioImportStatus.textContent = `Import error: ${err.message}`;
    }
  });

  // 3D Prop Gizmo Controls
  document.querySelectorAll('[data-gizmo-move]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dir = btn.dataset.gizmoMove;
      const step = 0.28;
      const delta = {
        left: { dx: -step },
        right: { dx: step },
        forward: { dz: -step },
        back: { dz: step },
        up: { dy: 0.16 },
        down: { dy: -0.16 },
      }[dir];
      if (delta) {
        shell3d.transformSelectedProp(delta);
        studioClient.saveLayout({ placedProps: shell3d.exportProps() });
      }
    });
  });

  document.querySelectorAll('[data-gizmo-rot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const deg = Number(btn.dataset.gizmoRot) || 0;
      shell3d.transformSelectedProp({ dRotY: THREE.MathUtils.degToRad(deg) });
      studioClient.saveLayout({ placedProps: shell3d.exportProps() });
    });
  });

  document.querySelectorAll('[data-gizmo-scale]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mult = Number(btn.dataset.gizmoScale) || 1;
      shell3d.transformSelectedProp({ scaleFactor: mult });
      studioClient.saveLayout({ placedProps: shell3d.exportProps() });
    });
  });

  gizmoDupBtn.addEventListener('click', () => {
    const dup = shell3d.duplicateSelectedProp();
    if (dup) {
      syncPropGizmoUI();
      studioClient.saveLayout({ placedProps: shell3d.exportProps() });
    }
  });

  gizmoDelBtn.addEventListener('click', () => {
    shell3d.deleteSelectedProp();
    syncPropGizmoUI();
    studioClient.saveLayout({ placedProps: shell3d.exportProps() });
  });

  gizmoCloseBtn.addEventListener('click', () => {
    shell3d.selectProp(null);
    syncPropGizmoUI();
  });

  // Hybrid 3D <-> Flow Photo Lens Bridge ("E" key or Pill Button)
  async function toggleHybridPhotoLensBridge() {
    if (viewMode === 'hybrid') {
      const targetId = nearestAnchorRoomId || currentRoomId || 'rain_lounge';
      viewMode = 'walk';
      freeLookMode = false;
      syncModeButtons();
      await goToPhotoLensRoom(targetId, { portalKind: 'walk' });
    } else if (viewMode === 'walk') {
      await enterHybridMode(currentRoomId);
    }
  }
  lensBridgeBtn.addEventListener('click', toggleHybridPhotoLensBridge);

  // Night Studio Work & Dream Desk
  function setWorkDeskOpen(open) {
    workDeskPanel.hidden = !open;
    workDeskBtn.setAttribute('aria-expanded', String(open));
    if (open) directorPanel.hidden = true;
  }
  workDeskBtn.addEventListener('click', () => setWorkDeskOpen(workDeskPanel.hidden));
  workDeskClose.addEventListener('click', () => setWorkDeskOpen(false));

  document.querySelectorAll('.work-mode-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.work-mode-tab').forEach((b) => b.classList.remove('is-active'));
      tab.classList.add('is-active');
      workDesk.setMode(tab.dataset.workMode);
      workTimerDisplay.textContent = workDesk.formatTime();
      workTimerToggle.textContent = 'Start Session';
    });
  });

  workTimerToggle.addEventListener('click', () => {
    const running = workDesk.toggle();
    workTimerToggle.textContent = running ? 'Pause' : 'Resume';
  });

  workTimerReset.addEventListener('click', () => {
    workDesk.reset();
    workTimerDisplay.textContent = workDesk.formatTime();
    workTimerToggle.textContent = 'Start Session';
  });

  workJumpStudio.addEventListener('click', async () => {
    if (viewMode === 'hybrid') {
      moveHybridPlayerToRoom('night_studio');
    } else {
      viewMode = 'walk';
      syncModeButtons();
      await goToPhotoLensRoom('night_studio');
    }
  });

  workNotesInput.addEventListener('input', () => {
    workDesk.setNotes(workNotesInput.value);
    if (workSaveHint) workSaveHint.textContent = 'Saving…';
    setTimeout(() => {
      if (workSaveHint) workSaveHint.textContent = 'Saved to your penthouse';
    }, 450);
  });

  // ============================================================================
  // KEYBOARD, POINTER & ROOM NAVIGATION
  // ============================================================================
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      setMainMenuOpen(mainMenuOverlay.hidden, 'home');
      return;
    }
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (k === 'e' && mainMenuOverlay.hidden) {
      toggleHybridPhotoLensBridge();
      return;
    }
    if (k === 'f' && mainMenuOverlay.hidden) {
      if (viewMode === 'hybrid') {
        viewMode = 'walk';
      }
      freeLookMode = !freeLookMode;
      syncModeButtons();
      if (viewMode === 'walk' && !world.enabled) {
        goToPhotoLensRoom(currentRoomId, { instant: true });
      }
      return;
    }
    if (k === 'z' && mainMenuOverlay.hidden) {
      inspectZoom = !inspectZoom;
      zoomToggleBtn.setAttribute('aria-pressed', String(inspectZoom));
      syncBaseFov();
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
    movedDist = 0;
  });

  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    inspectZoom = !inspectZoom;
    zoomToggleBtn.setAttribute('aria-pressed', String(inspectZoom));
    syncBaseFov();
  });

  window.addEventListener('pointermove', (e) => {
    camState.pointerNormX = (e.clientX / window.innerWidth) * 2 - 1;
    camState.pointerNormY = (e.clientY / window.innerHeight) * 2 - 1;

    if (!isDragging) {
      if (e.target === canvas && mainMenuOverlay.hidden) {
        updatePointerRay(e.clientX, e.clientY);
        const hitCast = cast3d.pickCast(raycaster);
        if (hitCast) {
          world.hideReticle();
          canvas.style.cursor = 'pointer';
          return;
        }
        if (viewMode === 'hybrid') {
          const hitProp = shell3d.raycastProps(raycaster);
          const hitAnchor = shell3d.raycastLensAnchors(raycaster);
          const hitWalk = shell3d.raycastWalkable(raycaster);
          canvas.style.cursor = hitProp || hitAnchor || hitWalk ? 'pointer' : 'grab';
        } else if (viewMode === 'walk') {
          const floorHit = world.raycastFloor(raycaster);
          if (floorHit) {
            world.showReticle(floorHit.point, performance.now() * 0.001);
            canvas.style.cursor = 'pointer';
          } else {
            world.hideReticle();
            canvas.style.cursor = 'grab';
          }
        }
      }
      return;
    }

    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    movedDist += Math.hypot(dx, dy);
    lastX = e.clientX;
    lastY = e.clientY;

    if (viewMode === 'hybrid') {
      shellPlayer.targetYaw += dx * 0.0032;
      shellPlayer.targetPitch = THREE.MathUtils.clamp(
        shellPlayer.targetPitch + dy * 0.0022,
        -0.72,
        0.68
      );
      return;
    }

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

  window.addEventListener('pointerup', async (e) => {
    if (!isDragging) return;
    isDragging = false;
    if (e.target !== canvas || movedDist >= 7 || isTransitioning || !mainMenuOverlay.hidden) return;

    updatePointerRay(e.clientX, e.clientY);

    // 1. Check 3D characters & pets
    const hitCastId = cast3d.pickCast(raycaster);
    if (hitCastId) {
      openResidentCard(hitCastId);
      return;
    }

    // 2. Hybrid 3D Penthouse interactions: 3D Props -> Lens Floor Rings -> Walkable 3D Floors/Stairs
    if (viewMode === 'hybrid') {
      const hitPropId = shell3d.raycastProps(raycaster);
      if (hitPropId) {
        shell3d.selectProp(hitPropId);
        syncPropGizmoUI();
        return;
      }

      const hitLensRoomId = shell3d.raycastLensAnchors(raycaster);
      if (hitLensRoomId) {
        viewMode = 'walk';
        freeLookMode = false;
        syncModeButtons();
        await goToPhotoLensRoom(hitLensRoomId, { portalKind: 'walk' });
        return;
      }

      shell3d.selectProp(null);
      syncPropGizmoUI();

      const walkPt = shell3d.raycastWalkable(raycaster);
      if (walkPt) {
        const resolved = shell3d.resolveWalkPosition(shellPlayer, walkPt);
        shellPlayer.targetX = resolved.x;
        shellPlayer.targetY = resolved.y;
        shellPlayer.targetZ = resolved.z;
        shellPlayer.floor = resolved.floor;
        audio.playFootstep('carpet');
      }
      return;
    }

    // 3. Photo Lens click-on-floor-to-walk
    if (viewMode !== 'dollhouse') {
      const floorHit = world.raycastFloor(raycaster);
      if (floorHit) {
        if (viewMode === 'tour') {
          viewMode = 'walk';
          syncModeButtons();
        }
        const maxStrafe = 0.78 * freedomScale;
        camState.targetStrafe = THREE.MathUtils.clamp(floorHit.point.x * 0.64, -maxStrafe, maxStrafe);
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
      if (viewMode === 'hybrid') {
        const step = e.deltaY < 0 ? 0.95 : -0.95;
        const fwdX = -Math.sin(shellPlayer.yaw);
        const fwdZ = -Math.cos(shellPlayer.yaw);
        const resolved = shell3d.resolveWalkPosition(shellPlayer, {
          x: shellPlayer.targetX + fwdX * step,
          y: shellPlayer.targetY,
          z: shellPlayer.targetZ + fwdZ * step,
        });
        shellPlayer.targetX = resolved.x;
        shellPlayer.targetY = resolved.y;
        shellPlayer.targetZ = resolved.z;
        shellPlayer.floor = resolved.floor;
        audio.playFootstep('carpet');
        return;
      }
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
      if (next > 1.28 && room?.nextRoom && !isTransitioning) {
        goToPhotoLensRoom(room.nextRoom, { pushDolly: 0.25, portalKind: 'walk' });
      } else if (next < -0.42 && room?.prevRoom && !isTransitioning) {
        goToPhotoLensRoom(room.prevRoom, { portalKind: 'walk' });
      } else {
        camState.targetDolly = THREE.MathUtils.clamp(next, -0.45, 1.32);
        audio.playFootstep(room?.surface || 'carpet');
      }
    },
    { passive: false }
  );

  // Top mode switch buttons
  modeHybridBtn.addEventListener('click', () => enterHybridMode(currentRoomId));

  modeWalkBtn.addEventListener('click', () => {
    freeLookMode = false;
    viewMode = 'walk';
    syncModeButtons();
    goToPhotoLensRoom(currentRoomId, { instant: !world.activeConfig });
  });

  modeFreelookBtn.addEventListener('click', () => {
    viewMode = 'walk';
    freeLookMode = !freeLookMode;
    syncModeButtons();
    if (!world.enabled || world.activeConfig?.id === 'dollhouse') {
      goToPhotoLensRoom(currentRoomId);
    }
  });

  modeTourBtn.addEventListener('click', () => {
    viewMode = 'tour';
    freeLookMode = false;
    tourTimer = 0;
    syncModeButtons();
    if (!world.enabled || world.activeConfig?.id === 'dollhouse') {
      goToPhotoLensRoom(currentRoomId);
    }
  });

  modeDollhouseBtn.addEventListener('click', () => {
    viewMode = 'dollhouse';
    freeLookMode = false;
    inspectZoom = false;
    zoomToggleBtn.setAttribute('aria-pressed', 'false');
    syncModeButtons();
    goToPhotoLensRoom('dollhouse');
  });

  zoomToggleBtn.addEventListener('click', () => {
    inspectZoom = !inspectZoom;
    zoomToggleBtn.setAttribute('aria-pressed', String(inspectZoom));
    syncBaseFov();
  });

  document.querySelectorAll('.floor-tab').forEach((tab) => {
    tab.addEventListener('click', () => applyFloorFilter(tab.dataset.floorFilter || 'all'));
  });

  document.querySelectorAll('.zone-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.room;
      if (!targetId) return;
      if (viewMode === 'hybrid') {
        moveHybridPlayerToRoom(targetId);
      } else {
        viewMode = 'walk';
        syncModeButtons();
        goToPhotoLensRoom(targetId, {
          portalKind: targetId.startsWith('b1_') || targetId === 'agent_ops' ? 'elevator' : 'walk',
        });
      }
    });
  });

  railSlider.addEventListener('pointerdown', () => (isSliderDragging = true));
  railSlider.addEventListener('pointerup', () => (isSliderDragging = false));
  railSlider.addEventListener('change', () => {
    isSliderDragging = false;
    const idx = Math.round(Number(railSlider.value));
    const roomId = ROOM_ORDER[THREE.MathUtils.clamp(idx, 0, ROOM_ORDER.length - 1)];
    if (!roomId) return;
    if (viewMode === 'hybrid') {
      moveHybridPlayerToRoom(roomId);
    } else {
      viewMode = 'walk';
      syncModeButtons();
      goToPhotoLensRoom(roomId);
    }
  });

  tvToggleBtn.addEventListener('click', () => {
    const visible = broadcastPill.hidden;
    broadcastPill.hidden = !visible;
    tvToggleBtn.setAttribute('aria-pressed', String(visible));
  });

  broadcastJumpTv.addEventListener('click', () => {
    if (viewMode === 'hybrid') {
      moveHybridPlayerToRoom('media_wall');
    } else {
      viewMode = 'walk';
      syncModeButtons();
      goToPhotoLensRoom('media_wall', { portalKind: 'walk' });
    }
  });

  jumpB1HoloBtn.addEventListener('click', () => {
    if (viewMode === 'hybrid') {
      moveHybridPlayerToRoom('b1_holo_room', { playElevator: true });
    } else {
      viewMode = 'walk';
      syncModeButtons();
      goToPhotoLensRoom('b1_holo_room', { portalKind: 'elevator' });
    }
  });

  followerPill.addEventListener('click', () => {
    const firstId = Array.from(followingIds)[0];
    if (firstId) openResidentCard(firstId);
  });

  audioToggleBtn.addEventListener('click', async () => {
    const on = await audio.toggle();
    if (on) {
      audio.setRoomProfile(currentRoomId);
      audio.setRainIntensity(getActiveWorldEvent().rainSpeed || 1.0);
    }
    audioToggleBtn.setAttribute('aria-pressed', String(on));
    audioLabel.textContent = on ? 'Rain On' : 'Sound';
  });

  function setDirectorOpen(open) {
    directorPanel.hidden = !open;
    directorToggleBtn.setAttribute('aria-expanded', String(open));
    if (open) {
      workDeskPanel.hidden = true;
      renderB1Tasks();
    }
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
    viewMode,
    shellVisible: shell3d.root.visible,
    shellPropsCount: shell3d.exportProps().length,
    playerPos: { x: shellPlayer.x, y: shellPlayer.y, z: shellPlayer.z, floor: shellPlayer.floor },
    ...world.getDebugInfo(),
    activeCast3D: cast3d.activeList.map((a) => a.id),
    following: Array.from(followingIds),
    worldEvent: currentWorldEventKey,
    roomCount: ROOM_ORDER.length,
  });

  document.querySelectorAll('.mood-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mood-btn').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      currentMoodKey = btn.dataset.mood;
      world.applyMood(MOOD_PRESETS[currentMoodKey] || MOOD_PRESETS.coral);
      applyMoodVisuals(currentMoodKey);
    });
  });

  document.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      freedomScale = FREEDOM_PRESETS[btn.dataset.freedom] ?? 1.0;
    });
  });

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
      shell3d.notifyBroadcastUpdated();
    }
  });

  // Resident Card & Dialogue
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
    if (profile.kind === 'pet') audio.playPetCue(id);
    charCardAvatar.src = profile.avatarUrl || `/assets/cast/${id}_avatar.jpg`;
    charCardAvatar.alt = profile.name;
    charCardName.textContent = profile.name;
    charCardRole.textContent = profile.role;
    charCardActivity.textContent = profile.activity;
    syncCharacterCardFollowBtn();
    renderChatLogForResident(id);

    charQuickPrompts.innerHTML = '';
    for (const promptText of profile.quickPrompts || []) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quick-prompt-btn';
      btn.textContent = promptText;
      btn.addEventListener('click', () => {
        if (promptText.toLowerCase().includes('walk with me') && !followingIds.has(id)) {
          toggleFollowForResident(id);
        }
        sendCompanionChat(promptText);
      });
      charQuickPrompts.appendChild(btn);
    }
    charCard.hidden = false;
  }

  document.querySelectorAll('.cast-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const charId = btn.dataset.char;
      const roomId = btn.dataset.room;
      if (viewMode === 'hybrid') {
        if (!followingIds.has(charId) && roomId) {
          moveHybridPlayerToRoom(roomId);
        }
      } else if (!followingIds.has(charId) && roomId) {
        viewMode = 'walk';
        syncModeButtons();
        await goToPhotoLensRoom(roomId, {
          portalKind: roomId.startsWith('b1_') || roomId === 'agent_ops' ? 'elevator' : 'walk',
        });
      }
      openResidentCard(charId);
    });
  });

  charFollowBtn.addEventListener('click', () => {
    if (activeResidentId) toggleFollowForResident(activeResidentId);
  });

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
    if (profile.kind === 'pet') audio.playPetCue(activeResidentId);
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
    if (viewMode === 'hybrid') return; // Hybrid 3D shell renders physical 3D exterior rain streaks!
    const cfg = world.activeConfig;
    if (!cfg || !cfg.rainZones || cfg.rainZones.length === 0) return;
    const ev = getActiveWorldEvent();
    const [wtR, wtG, wtB] = ev.windowTint;
    const rTint = `${Math.round(Math.min(255, 195 * wtR))}, ${Math.round(Math.min(255, 215 * wtG))}, ${Math.round(Math.min(255, 245 * wtB))}`;

    for (const d of rainDrops) {
      d.y = (d.y + dt * d.speed * ev.rainSpeed) % 1.15;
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
      rainCtx.restore();
    }
  }

  // ============================================================================
  // MASTER ANIMATION LOOP (Desktop + WebXR Headset Compatible)
  // ============================================================================
  const clock = new THREE.Clock();
  const tempVec = new THREE.Vector3();
  const camWorldPos = new THREE.Vector3();

  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    advanceAgentTasks(agentTasks, dt);
    b1UiTimer += dt;
    if (b1UiTimer > 1.1) {
      b1UiTimer = 0;
      if (!directorPanel.hidden) renderB1Tasks();
    }

    if (!workDeskPanel.hidden) {
      workTimerDisplay.textContent = workDesk.tick(dt);
    } else {
      workDesk.tick(dt);
    }

    if (broadcastCanvas.update(elapsed, getActiveWorldEvent(), agentTasks)) {
      world.notifyBroadcastUpdated();
      shell3d.notifyBroadcastUpdated();
    }

    const s = 1 - Math.exp(-6.2 * dt);

    if (viewMode === 'hybrid') {
      if (xrController.isActive()) {
        xrController.update(dt, shell3d);
      } else {
        const walkSpeed = 3.2 * Math.max(0.8, Math.min(1.3, freedomScale));
        let fwd = 0;
        let side = 0;
        if (keys.has('w') || keys.has('arrowup')) fwd += 1;
        if (keys.has('s') || keys.has('arrowdown')) fwd -= 1;
        if (keys.has('d') || keys.has('arrowright')) side += 1;
        if (keys.has('a') || keys.has('arrowleft')) side -= 1;

        if (fwd !== 0 || side !== 0) {
          const len = Math.hypot(fwd, side);
          fwd /= len;
          side /= len;
          const fwdX = -Math.sin(shellPlayer.yaw);
          const fwdZ = -Math.cos(shellPlayer.yaw);
          const rightX = Math.cos(shellPlayer.yaw);
          const rightZ = -Math.sin(shellPlayer.yaw);

          const desired = {
            x: shellPlayer.targetX + (fwdX * fwd + rightX * side) * walkSpeed * dt,
            y: shellPlayer.targetY,
            z: shellPlayer.targetZ + (fwdZ * fwd + rightZ * side) * walkSpeed * dt,
          };
          const resolved = shell3d.resolveWalkPosition(
            { x: shellPlayer.targetX, y: shellPlayer.targetY, z: shellPlayer.targetZ },
            desired
          );
          shellPlayer.targetX = resolved.x;
          shellPlayer.targetY = resolved.y;
          shellPlayer.targetZ = resolved.z;
          shellPlayer.floor = resolved.floor;
          audio.playFootstep(ROOMS[currentRoomId]?.surface || 'carpet');
        }

        shellPlayer.x = THREE.MathUtils.lerp(shellPlayer.x, shellPlayer.targetX, s);
        shellPlayer.y = THREE.MathUtils.lerp(shellPlayer.y, shellPlayer.targetY, s);
        shellPlayer.z = THREE.MathUtils.lerp(shellPlayer.z, shellPlayer.targetZ, s);
        shellPlayer.yaw = THREE.MathUtils.lerp(shellPlayer.yaw, shellPlayer.targetYaw, s);
        shellPlayer.pitch = THREE.MathUtils.lerp(shellPlayer.pitch, shellPlayer.targetPitch, s);

        const breathY = Math.sin(elapsed * 1.05) * 0.011;
        camera.position.set(shellPlayer.x, shellPlayer.y + EYE_HEIGHT + breathY, shellPlayer.z);
        camera.rotation.order = 'YXZ';
        camera.rotation.y = shellPlayer.yaw;
        camera.rotation.x = shellPlayer.pitch;
      }

      // Auto-detect nearest room zone as you walk physically across the 3-level 3D apartment
      const nearest = shell3d.findNearestRoomAnchor(shellPlayer, 4.5);
      if (nearest && nearest.id !== nearestAnchorRoomId) {
        nearestAnchorRoomId = nearest.id;
        currentRoomId = nearest.id;
        if (ROOMS[nearest.id]) {
          syncRoomHUD(ROOMS[nearest.id]);
          audio.setRoomProfile(nearest.id);
          world.loadRoomAssets(ROOMS[nearest.id]).catch(() => {});
        }
        syncLensBridgeUI();
      }

      shell3d.update(elapsed, dt);
      cast3d.update(elapsed, dt, camera, shellPlayer);
    } else {
      if (viewMode === 'walk') {
        const room = ROOMS[currentRoomId];
        const maxStrafe = 0.78 * freedomScale;
        let moving = false;

        if (keys.has('w') || keys.has('arrowup')) {
          camState.targetDolly += dt * 0.72;
          moving = true;
          if (camState.targetDolly > 1.28 && room?.nextRoom && !isTransitioning) {
            goToPhotoLensRoom(room.nextRoom, { pushDolly: 0.25, portalKind: 'walk' });
          }
        }
        if (keys.has('s') || keys.has('arrowdown')) {
          camState.targetDolly -= dt * 0.72;
          moving = true;
          if (camState.targetDolly < -0.42 && room?.prevRoom && !isTransitioning) {
            goToPhotoLensRoom(room.prevRoom, { portalKind: 'walk' });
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
        if (moving) audio.playFootstep(room?.surface || 'carpet');
        camState.targetDolly = THREE.MathUtils.clamp(camState.targetDolly, -0.45, 1.32);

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
          goToPhotoLensRoom(ROOM_ORDER[(idx + 1) % ROOM_ORDER.length]);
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

      camState.dolly = THREE.MathUtils.lerp(camState.dolly, camState.targetDolly, s);
      camState.strafe = THREE.MathUtils.lerp(camState.strafe, camState.targetStrafe, s);
      camState.yaw = THREE.MathUtils.lerp(camState.yaw, camState.targetYaw, s);
      camState.pitch = THREE.MathUtils.lerp(camState.pitch, camState.targetPitch, s);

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
    }

    if (Math.abs(camState.fov - camState.targetFov) > 0.02) {
      camState.fov = THREE.MathUtils.lerp(camState.fov, camState.targetFov, s);
      camera.fov = camState.fov;
      camera.updateProjectionMatrix();
    }

    renderer.render(scene, camera);

    const w = window.innerWidth;
    const h = window.innerHeight;
    renderWindowRain(elapsed, dt, w, h);

    camera.getWorldPosition(camWorldPos);
    for (const node of projectedNodes) {
      if (node.maxDist && camWorldPos.distanceTo(node.worldPos) > node.maxDist) {
        node.el.style.opacity = '0';
        node.el.style.pointerEvents = 'none';
        continue;
      }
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
  });
}

init().catch((err) => {
  console.error('Penthouse init failed:', err);
  loadingStatus.textContent = `Unable to load 3D scene: ${err.message}`;
});
