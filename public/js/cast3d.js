import * as THREE from 'three';

function loadImageElement(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

function createContactShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 3, 32, 32, 30);
  g.addColorStop(0, 'rgba(8, 6, 10, 0.72)');
  g.addColorStop(0.55, 'rgba(10, 8, 13, 0.34)');
  g.addColorStop(1, 'rgba(10, 8, 13, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

const DEFAULT_HEIGHT_FRAC = {
  maya: 0.48,
  chloe: 0.48,
  vesper: 0.48,
  atlas: 0.49,
  elena: 0.34,
  biscuit: 0.20,
  kuro: 0.17,
};

/**
 * Embodied 3D Depth-Relief Characters & Pets Manager.
 * Uses strictly THREE.MeshBasicMaterial on CPU-sculpted 2.5D relief meshes with
 * subtle breathing animation, floor contact shadows, raycast picking, and Walk-With-Me follow slots.
 */
export class Cast3DManager {
  constructor(scene) {
    this.scene = scene;
    this.texLoader = new THREE.TextureLoader();
    this.manifest = null;
    this.actors = new Map();
    this.loadingPromises = new Map();
    this.activeList = [];
    this.shadowTex = createContactShadowTexture();
    this.rootGroup = new THREE.Group();
    scene.add(this.rootGroup);
  }

  async loadManifest() {
    if (this.manifest) return this.manifest;
    try {
      const resp = await fetch('/assets/cast/cast_manifest.json');
      if (resp.ok) {
        this.manifest = await resp.json();
      }
    } catch (_e) {
      this.manifest = {};
    }
    return this.manifest || {};
  }

  async ensureActor(id) {
    if (this.actors.has(id)) return this.actors.get(id);
    if (this.loadingPromises.has(id)) return this.loadingPromises.get(id);

    const promise = (async () => {
      const manifest = await this.loadManifest();
      const entry = manifest[id];
      if (!entry) return null;

      const [colorTex, depthImg] = await Promise.all([
        this.texLoader.loadAsync(entry.image),
        loadImageElement(entry.depth),
      ]);

      colorTex.colorSpace = THREE.SRGBColorSpace;
      colorTex.generateMipmaps = false;
      colorTex.wrapS = THREE.ClampToEdgeWrapping;
      colorTex.wrapT = THREE.ClampToEdgeWrapping;
      colorTex.minFilter = THREE.LinearFilter;
      colorTex.magFilter = THREE.LinearFilter;
      colorTex.needsUpdate = true;

      const segX = 28;
      const segY = 40;
      const cw = segX + 1;
      const ch = segY + 1;

      const off = document.createElement('canvas');
      off.width = cw;
      off.height = ch;
      const ctx = off.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(depthImg, 0, 0, cw, ch);
      const depthData = ctx.getImageData(0, 0, cw, ch).data;

      const aspect = entry.aspect || 0.42;
      const geo = new THREE.PlaneGeometry(aspect, 1.0, segX, segY);
      geo.translate(0, 0.5, 0); // Anchor bottom feet/paws at y = 0

      const posAttr = geo.attributes.position;
      const uvAttr = geo.attributes.uv;
      const baseX = new Float32Array(posAttr.count);
      const baseY = new Float32Array(posAttr.count);
      const baseZ = new Float32Array(posAttr.count);

      const reliefDepth = id === 'kuro' || id === 'biscuit' ? 0.085 : 0.105;
      for (let i = 0; i < posAttr.count; i++) {
        const u = uvAttr.getX(i);
        const v = uvAttr.getY(i);
        const px = Math.min(cw - 1, Math.max(0, Math.round(u * segX)));
        const py = Math.min(ch - 1, Math.max(0, Math.round((1.0 - v) * segY)));
        const relief = depthData[(py * cw + px) * 4] / 255.0;

        const bx = posAttr.getX(i);
        const by = posAttr.getY(i);
        const bz = relief * reliefDepth;

        baseX[i] = bx;
        baseY[i] = by;
        baseZ[i] = bz;
        posAttr.setXYZ(i, bx, by, bz);
      }
      posAttr.needsUpdate = true;
      geo.computeBoundingSphere();

      const mat = new THREE.MeshBasicMaterial({
        map: colorTex,
        transparent: true,
        alphaTest: 0.12,
        opacity: 1.0,
        side: THREE.DoubleSide,
        depthWrite: true,
        toneMapped: false,
      });

      const figureMesh = new THREE.Mesh(geo, mat);
      figureMesh.renderOrder = 4;
      figureMesh.userData.castId = id;

      // Grounding radial contact shadow beneath shoes/paws
      const shadowGeo = new THREE.PlaneGeometry(Math.max(0.36, aspect * 1.15), 0.34, 1, 1);
      shadowGeo.rotateX(-Math.PI / 2);
      const shadowMat = new THREE.MeshBasicMaterial({
        map: this.shadowTex,
        transparent: true,
        opacity: 0.44,
        depthWrite: false,
        toneMapped: false,
      });
      const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
      shadowMesh.position.set(0, 0.008, -0.02);
      shadowMesh.renderOrder = 3;

      const group = new THREE.Group();
      group.add(shadowMesh);
      group.add(figureMesh);
      group.visible = false;
      this.rootGroup.add(group);

      const actor = {
        id,
        aspect,
        group,
        figureMesh,
        shadowMesh,
        baseX,
        baseY,
        baseZ,
        phase: Math.random() * Math.PI * 2,
        currentYaw: 0,
      };
      this.actors.set(id, actor);
      return actor;
    })();

    this.loadingPromises.set(id, promise);
    return promise;
  }

  async registerCustomCast(entry) {
    await this.loadManifest();
    if (!this.manifest) this.manifest = {};
    this.manifest[entry.id] = {
      id: entry.id,
      image: entry.image,
      depth: entry.depth,
      avatar: entry.avatarUrl || entry.avatar,
      aspect: entry.aspect || 0.45,
    };
    this.actors.delete(entry.id);
    this.loadingPromises.delete(entry.id);
    return this.ensureActor(entry.id);
  }

  prefetchAll() {
    this.loadManifest().then((m) => {
      Object.keys(m).forEach((id) => {
        this.ensureActor(id).catch(() => {});
      });
    });
  }

  hideAll() {
    for (const actor of this.actors.values()) {
      actor.group.visible = false;
    }
    this.activeList = [];
  }

  async syncForShell3D(shellPositions, playerPos, playerYaw, followingIds, profiles) {
    this.hideAll();
    const active = [];
    const allIds = new Set([
      ...Object.keys(shellPositions || {}),
      ...Array.from(followingIds || []),
    ]);

    for (const id of allIds) {
      const actor = await this.ensureActor(id);
      if (!actor) continue;
      const prof = profiles[id] || {};
      const isPet = prof.kind === 'pet';
      const isFollower = followingIds.has(id);
      const home = shellPositions[id] || { x: -2.2, y: 0.0, z: 1.0, height: isPet ? 0.52 : 1.66 };
      const figureHeight = home.height || (isPet ? 0.52 : 1.66);

      let fx = home.x;
      let fy = home.y;
      let fz = home.z;
      if (isFollower && playerPos) {
        const sideSign = isPet ? -0.78 : 0.88;
        const fwdDist = isPet ? 1.55 : 1.85;
        const fwdX = -Math.sin(playerYaw);
        const fwdZ = -Math.cos(playerYaw);
        const rightX = Math.cos(playerYaw);
        const rightZ = -Math.sin(playerYaw);
        fx = playerPos.x + fwdX * fwdDist + rightX * sideSign;
        fy = playerPos.y;
        fz = playerPos.z + fwdZ * fwdDist + rightZ * sideSign;
      }

      const footWorld = new THREE.Vector3(fx, fy, fz);
      actor.group.position.copy(footWorld);
      actor.group.scale.setScalar(figureHeight);
      const dx = (playerPos ? playerPos.x : 0) - fx;
      const dz = (playerPos ? playerPos.z : 3) - fz;
      actor.currentYaw = Math.atan2(dx, dz);
      actor.group.rotation.set(0, actor.currentYaw, 0);
      actor.group.visible = true;

      const headWorldPos = new THREE.Vector3(fx, fy + figureHeight * 1.05, fz);
      active.push({
        id,
        name: prof.name || id,
        role: isFollower ? 'Walking with you' : prof.role || '',
        kind: prof.kind || 'companion',
        isFollower,
        inShell3D: true,
        actor,
        figureHeight,
        footWorld,
        headWorldPos,
      });
    }

    this.activeList = active;
    return active;
  }

  async syncForRoom(config, world, followingIds, profiles) {
    this.hideAll();
    if (!config || config.id === 'dollhouse') {
      return [];
    }

    const bakedIds = new Set((config.residents || []).map((r) => r.id));
    const placements = [];
    const placedIds = new Set();

    // 1. Default embodied 3D cast living in this room
    for (const p of config.castPlacements || []) {
      if (bakedIds.has(p.id)) continue;
      placements.push({
        ...p,
        isFollower: followingIds.has(p.id),
      });
      placedIds.add(p.id);
    }

    // 2. Companions & pets currently accompanying the user ("Walk With Me")
    if (config.followSlots) {
      let humanFollowerCount = 0;
      let petFollowerCount = 0;
      for (const fid of followingIds) {
        if (placedIds.has(fid) || bakedIds.has(fid)) continue;
        const prof = profiles[fid];
        if (!prof) continue;
        const isPet = prof.kind === 'pet';
        const baseSlot = isPet ? config.followSlots.pet : config.followSlots.companion;
        if (!baseSlot) continue;

        const offsetU = isPet ? petFollowerCount * 0.11 : humanFollowerCount * 0.12;
        if (isPet) petFollowerCount++;
        else humanFollowerCount++;

        placements.push({
          id: fid,
          name: prof.name,
          role: prof.role,
          footU: THREE.MathUtils.clamp(baseSlot.footU + offsetU, 0.14, 0.86),
          footV: baseSlot.footV,
          forwardPull: baseSlot.forwardPull || 0.26,
          isFollower: true,
        });
        placedIds.add(fid);
      }
    }

    const tanHalfRoomFov = Math.tan(THREE.MathUtils.degToRad(config.fov) / 2);
    const active = [];

    for (const p of placements) {
      const actor = await this.ensureActor(p.id);
      if (!actor || world.activeConfig?.id !== config.id) continue;

      const footWorld = world.projectUvToWorld(p.footU, p.footV, p.forwardPull || 0.26);
      const dist = Math.max(1.25, Math.abs(footWorld.z));
      const photoSpanY = 2.0 * dist * tanHalfRoomFov;
      const hFrac = p.heightFrac || DEFAULT_HEIGHT_FRAC[p.id] || 0.48;
      const figureHeight = hFrac * photoSpanY;

      actor.group.position.copy(footWorld);
      actor.group.scale.setScalar(figureHeight);
      actor.currentYaw = Math.atan2(-footWorld.x * 0.45, dist);
      actor.group.rotation.set(0, actor.currentYaw, 0);
      actor.group.visible = true;

      const prof = profiles[p.id] || {};
      const headWorldPos = footWorld.clone();
      headWorldPos.y += figureHeight * 1.04;

      active.push({
        id: p.id,
        name: p.name || prof.name || p.id,
        role: p.isFollower ? 'Walking with you' : p.role || prof.role || '',
        kind: prof.kind || 'companion',
        isFollower: Boolean(p.isFollower),
        inShell3D: false,
        actor,
        figureHeight,
        footWorld,
        headWorldPos,
      });
    }

    this.activeList = active;
    return active;
  }

  pickCast(raycaster) {
    if (this.activeList.length === 0) return null;
    const meshes = this.activeList.map((a) => a.actor.figureMesh);
    const hits = raycaster.intersectObjects(meshes, false);
    if (!hits || hits.length === 0) return null;
    return hits[0].object.userData.castId || null;
  }

  update(time, dt, camera, shellFollowTarget = null) {
    if (this.activeList.length === 0) return;

    const camPos = new THREE.Vector3();
    camera.getWorldPosition(camPos);

    for (const item of this.activeList) {
      const { actor, figureHeight, footWorld, headWorldPos } = item;
      const isPet = item.kind === 'pet';

      // In 3D Penthouse Shell mode, followers smoothly walk alongside the player across floors
      if (item.inShell3D && item.isFollower && shellFollowTarget) {
        const sideSign = isPet ? -0.78 : 0.88;
        const fwdDist = isPet ? 1.55 : 1.85;
        const yaw = shellFollowTarget.yaw || 0;
        const goalX = shellFollowTarget.x - Math.sin(yaw) * fwdDist + Math.cos(yaw) * sideSign;
        const goalZ = shellFollowTarget.z - Math.cos(yaw) * fwdDist - Math.sin(yaw) * sideSign;
        const goalY = shellFollowTarget.y;
        const distSq = (goalX - footWorld.x) ** 2 + (goalZ - footWorld.z) ** 2;
        const followRate = Math.abs(goalY - footWorld.y) > 1.2 ? 8.0 : distSq > 0.35 ? 2.4 : 0.0;
        if (followRate > 0) {
          const alpha = 1 - Math.exp(-followRate * dt);
          footWorld.x = THREE.MathUtils.lerp(footWorld.x, goalX, alpha);
          footWorld.y = THREE.MathUtils.lerp(footWorld.y, goalY, alpha);
          footWorld.z = THREE.MathUtils.lerp(footWorld.z, goalZ, alpha);
          actor.group.position.copy(footWorld);
        }
      }

      // Subtle living breathing & micro-sway in 3D relief vertices
      const posAttr = actor.figureMesh.geometry.attributes.position;
      const breathRate = isPet ? 2.4 : 1.55;
      const breath = Math.sin(time * breathRate + actor.phase);
      const sway = Math.cos(time * (isPet ? 1.9 : 0.85) + actor.phase);

      for (let i = 0; i < posAttr.count; i++) {
        const by = actor.baseY[i];
        const upperWeight = Math.max(0, (by - 0.18) / 0.82);
        const chestWeight = Math.sin(THREE.MathUtils.clamp(by, 0, 1) * Math.PI);
        const dx = sway * (isPet ? 0.0055 : 0.0032) * upperWeight;
        const dy = breath * 0.0035 * upperWeight;
        const dz = breath * 0.0065 * chestWeight;
        posAttr.setXYZ(i, actor.baseX[i] + dx, by + dy, actor.baseZ[i] + dz);
      }
      posAttr.needsUpdate = true;

      if (item.inShell3D) {
        const relX = camPos.x - footWorld.x;
        const relZ = camPos.z - footWorld.z;
        const desiredYaw = Math.atan2(relX, relZ);
        let diff = desiredYaw - actor.currentYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        actor.currentYaw += diff * (1 - Math.exp(-5.0 * dt));
      } else {
        const relX = camPos.x - footWorld.x;
        const relZ = Math.max(0.8, camPos.z - footWorld.z);
        const desiredYaw = THREE.MathUtils.clamp(Math.atan2(relX * 0.62, relZ), -0.34, 0.34);
        actor.currentYaw = THREE.MathUtils.lerp(actor.currentYaw, desiredYaw, 1 - Math.exp(-4.0 * dt));
      }
      actor.group.rotation.y = actor.currentYaw;

      headWorldPos.set(footWorld.x, footWorld.y + figureHeight * 1.04, footWorld.z);
    }
  }
}
