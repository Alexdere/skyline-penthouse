import * as THREE from 'three';

const EYE_HEIGHT = 1.62;

/**
 * Skyline Penthouse v4 — WebXR & Desktop 1:1 VR Scale Immersion Controller
 * Supports true immersive-vr headset sessions (with dual laser-line controllers,
 * trigger walkable-floor teleportation, and gamepad thumbstick locomotion + snap-turn)
 * alongside an always-available Desktop VR Scale Immersion fallback.
 * Uses strictly MeshBasicMaterial and LineBasicMaterial (toneMapped: false).
 */
export class PenthouseXRController {
  constructor(arg1, arg2, arg3, arg4 = {}) {
    let renderer = null;
    let scene = null;
    let camera = null;
    let opts = {};

    if (
      arg1 &&
      typeof arg1 === 'object' &&
      !arg1.isWebGLRenderer &&
      !arg1.isScene &&
      !arg1.isCamera
    ) {
      renderer = arg1.renderer || null;
      scene = arg1.scene || null;
      camera = arg1.camera || null;
      opts = arg1;
    } else {
      for (const item of [arg1, arg2, arg3, arg4]) {
        if (!item || typeof item !== 'object') continue;
        if (item.isWebGLRenderer || (item.xr && typeof item.render === 'function')) {
          renderer = item;
        } else if (item.isScene) {
          scene = item;
        } else if (item.isCamera) {
          camera = item;
        } else {
          opts = item;
        }
      }
    }

    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.onTeleport = typeof opts.onTeleport === 'function' ? opts.onTeleport : null;
    this.onSessionChange =
      typeof opts.onSessionChange === 'function' ? opts.onSessionChange : null;

    this.rig = new THREE.Group();
    this.rig.name = 'PenthouseXRRig';
    this.rig.position.set(0, 0, 0);
    this.rig.rotation.set(0, 0, 0);

    if (this.scene) {
      this.scene.add(this.rig);
    }
    if (this.camera) {
      this.rig.add(this.camera);
    }

    this.xrSession = null;
    this.immersiveSupported = false;
    this.desktopVRPreview = false;

    this._activeShell = opts.shell3d || null;
    this._controllersBuilt = false;
    this.controllers = [];
    this.teleportReticle = this._createTeleportReticle();
    this.teleportReticle.visible = false;
    if (this.scene) {
      this.scene.add(this.teleportReticle);
    }

    this._savedFov = this.camera ? this.camera.fov : 52;
    this._savedCamPos = new THREE.Vector3();
    this._savedCamEuler = new THREE.Euler(0, 0, 0, 'YXZ');

    this._raycaster = new THREE.Raycaster();
    this._raycaster.far = 22;
    this._rotMatrix = new THREE.Matrix4();
    this._forward = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._snapReady = true;
    this._clock = 0;
  }

  _createTeleportReticle() {
    const group = new THREE.Group();

    const ringGeo = new THREE.RingGeometry(0.28, 0.36, 36);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffb870,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);

    const discGeo = new THREE.CircleGeometry(0.24, 28);
    discGeo.rotateX(-Math.PI / 2);
    const discMat = new THREE.MeshBasicMaterial({
      color: 0xff8fa3,
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    const disc = new THREE.Mesh(discGeo, discMat);

    group.add(disc, ring);
    group.userData.ring = ring;
    return group;
  }

  _ensureXRControllers() {
    if (this._controllersBuilt || !this.renderer || !this.renderer.xr) return;
    this._controllersBuilt = true;

    for (let index = 0; index < 2; index++) {
      const ctrl = this.renderer.xr.getController(index);
      ctrl.visible = false;

      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 0, -1),
      ]);
      const lineMat = new THREE.LineBasicMaterial({
        color: index === 0 ? 0xffb482 : 0x9ac8ff,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      const laserLine = new THREE.Line(lineGeo, lineMat);
      laserLine.scale.z = 8.0;
      ctrl.add(laserLine);

      const nibMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.016, 12, 10),
        new THREE.MeshBasicMaterial({
          color: 0xffe2c6,
          toneMapped: false,
        })
      );
      ctrl.add(nibMesh);

      const entry = {
        index,
        controller: ctrl,
        laserLine,
        pressing: false,
        validHit: null,
      };

      ctrl.addEventListener('selectstart', () => {
        entry.pressing = true;
      });

      ctrl.addEventListener('selectend', () => {
        const wasPressing = entry.pressing;
        entry.pressing = false;
        if (!this.xrSession || !wasPressing || !entry.validHit) return;

        const target = entry.validHit;
        const nextFloorPos = this._activeShell
          ? this._activeShell.resolveWalkPosition(this.rig.position, {
              x: target.x,
              y: target.y,
              z: target.z,
            })
          : { x: target.x, y: target.y, z: target.z };

        this.rig.position.set(nextFloorPos.x, nextFloorPos.y, nextFloorPos.z);
        if (this.onTeleport) {
          this.onTeleport(nextFloorPos);
        }
      });

      this.rig.add(ctrl);
      this.controllers.push(entry);
    }
  }

  async checkSupport() {
    if (
      typeof navigator === 'undefined' ||
      !navigator.xr ||
      typeof navigator.xr.isSessionSupported !== 'function'
    ) {
      this.immersiveSupported = false;
      return false;
    }

    try {
      const supported = await Promise.race([
        navigator.xr.isSessionSupported('immersive-vr'),
        new Promise((resolve) => setTimeout(() => resolve(false), 1200)),
      ]);
      this.immersiveSupported = Boolean(supported);
      return this.immersiveSupported;
    } catch (_err) {
      this.immersiveSupported = false;
      return false;
    }
  }

  isActive() {
    return Boolean(this.xrSession || this.desktopVRPreview);
  }

  isDesktopVRPreview() {
    return Boolean(this.desktopVRPreview && !this.xrSession);
  }

  async toggleVR({ onStatus } = {}) {
    const emitStatus = (msg) => {
      if (typeof onStatus === 'function') {
        onStatus(msg);
      }
    };

    // Exit active WebXR headset session
    if (this.xrSession) {
      try {
        await this.xrSession.end();
      } catch (_err) {
        this._cleanupHeadsetSession();
      }
      emitStatus('Exited WebXR headset session.');
      return { active: false, mode: 'none' };
    }

    // Exit active Desktop VR Scale Immersion Mode
    if (this.desktopVRPreview) {
      this._exitDesktopPreview();
      emitStatus('Exited Desktop VR Scale Immersion Mode.');
      return { active: false, mode: 'none' };
    }

    // Attempt true WebXR immersive-vr session first when available
    const canTryHeadset = await this.checkSupport();
    if (canTryHeadset && navigator.xr && this.renderer && this.renderer.xr) {
      try {
        const session = await navigator.xr.requestSession('immersive-vr', {
          optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'],
        });
        await this._activateHeadsetSession(session);
        emitStatus(
          'WebXR headset active — squeeze trigger to teleport, thumbsticks to walk & snap-turn.'
        );
        return { active: true, mode: 'immersive-vr' };
      } catch (_err) {
        // Fall through cleanly to Desktop VR Scale Immersion Mode
      }
    }

    this._enterDesktopPreview();
    emitStatus(
      'Desktop 1:1 VR Scale Immersion active — wide human-eye perspective enabled (WASD or click floor to roam).'
    );
    return { active: true, mode: 'desktop-vr-preview' };
  }

  async _activateHeadsetSession(session) {
    this.xrSession = session;
    this.desktopVRPreview = false;
    this._ensureXRControllers();

    if (this.camera) {
      this._savedCamPos.copy(this.camera.position);
      this._savedCamEuler.setFromQuaternion(this.camera.quaternion, 'YXZ');
      this._savedFov = this.camera.fov;

      const floorY = this.camera.position.y - EYE_HEIGHT;
      this.rig.position.set(
        this.camera.position.x,
        Math.abs(floorY) < 0.3 ? 0.0 : floorY,
        this.camera.position.z
      );
      this.rig.rotation.set(0, this._savedCamEuler.y, 0);

      this.camera.position.set(0, 0, 0);
      this.camera.rotation.set(0, 0, 0);
    }

    for (const c of this.controllers) {
      c.controller.visible = true;
      c.validHit = null;
    }

    this.renderer.xr.enabled = true;
    this.renderer.xr.setReferenceSpaceType('local-floor');

    const onSessionEnded = () => {
      session.removeEventListener('end', onSessionEnded);
      this._cleanupHeadsetSession();
    };
    session.addEventListener('end', onSessionEnded);

    await this.renderer.xr.setSession(session);
    if (this.onSessionChange) {
      this.onSessionChange({ active: true, mode: 'immersive-vr' });
    }
  }

  _cleanupHeadsetSession() {
    const finalX = this.rig.position.x;
    const finalFloorY = this.rig.position.y;
    const finalZ = this.rig.position.z;
    const finalYaw = this.rig.rotation.y;

    this.xrSession = null;

    if (this.renderer && this.renderer.xr) {
      this.renderer.xr.enabled = false;
    }

    for (const c of this.controllers) {
      c.controller.visible = false;
      c.pressing = false;
      c.validHit = null;
    }
    this.teleportReticle.visible = false;

    // Reset rig strictly to identity so desktop main.js camera positioning is completely unaffected
    this.rig.position.set(0, 0, 0);
    this.rig.rotation.set(0, 0, 0);

    if (this.camera) {
      this.camera.position.set(finalX, finalFloorY + EYE_HEIGHT, finalZ);
      this.camera.rotation.set(0, finalYaw, 0, 'YXZ');
      this.camera.fov = this._savedFov;
      this.camera.updateProjectionMatrix();
    }

    if (this.onTeleport) {
      this.onTeleport({
        x: finalX,
        y: finalFloorY,
        z: finalZ,
        floor: finalFloorY < -1.8 ? 'b1' : finalFloorY > 2.1 ? 'p2' : 'p1',
      });
    }
    if (this.onSessionChange) {
      this.onSessionChange({ active: false, mode: 'none' });
    }
  }

  _enterDesktopPreview() {
    this.desktopVRPreview = true;
    // Keep rig strictly at (0, 0, 0) outside true WebXR headset sessions
    this.rig.position.set(0, 0, 0);
    this.rig.rotation.set(0, 0, 0);

    if (this.camera) {
      this._savedFov = this.camera.fov;
      this.camera.fov = 72;
      this.camera.updateProjectionMatrix();
    }

    if (typeof document !== 'undefined') {
      document.body?.classList.add('desktop-vr-preview');
      if (
        !document.fullscreenElement &&
        typeof document.documentElement?.requestFullscreen === 'function'
      ) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    }

    if (this.onSessionChange) {
      this.onSessionChange({ active: true, mode: 'desktop-vr-preview' });
    }
  }

  _exitDesktopPreview() {
    this.desktopVRPreview = false;
    this.rig.position.set(0, 0, 0);
    this.rig.rotation.set(0, 0, 0);

    if (this.camera) {
      this.camera.fov = this._savedFov || 52;
      this.camera.updateProjectionMatrix();
    }

    if (typeof document !== 'undefined') {
      document.body?.classList.remove('desktop-vr-preview');
      if (
        document.fullscreenElement &&
        typeof document.exitFullscreen === 'function'
      ) {
        document.exitFullscreen().catch(() => {});
      }
    }

    if (this.onSessionChange) {
      this.onSessionChange({ active: false, mode: 'none' });
    }
  }

  update(dt, shell3d) {
    if (shell3d) {
      this._activeShell = shell3d;
    }

    // When NOT in an active XR headset session, enforce rig identity so main.js camera logic is untouched
    if (!this.xrSession) {
      if (
        this.rig.position.x !== 0 ||
        this.rig.position.y !== 0 ||
        this.rig.position.z !== 0
      ) {
        this.rig.position.set(0, 0, 0);
      }
      if (
        this.rig.rotation.x !== 0 ||
        this.rig.rotation.y !== 0 ||
        this.rig.rotation.z !== 0
      ) {
        this.rig.rotation.set(0, 0, 0);
      }
      return;
    }

    const safeDt = Math.min(Math.max(dt || 0.016, 0.0), 0.1);
    this._clock += safeDt;

    // 1. Update dual laser-line controllers & walkable floor teleport reticle
    let activeReticleHit = null;
    for (const entry of this.controllers) {
      const ctrl = entry.controller;
      ctrl.updateMatrixWorld(true);
      this._rotMatrix.identity().extractRotation(ctrl.matrixWorld);
      this._raycaster.ray.origin.setFromMatrixPosition(ctrl.matrixWorld);
      this._raycaster.ray.direction
        .set(0, 0, -1)
        .applyMatrix4(this._rotMatrix)
        .normalize();

      const hit = this._activeShell
        ? this._activeShell.raycastWalkable(this._raycaster)
        : null;
      entry.validHit = hit;

      if (hit) {
        entry.laserLine.scale.z = THREE.MathUtils.clamp(hit.distance, 0.25, 18.0);
        if (!activeReticleHit || entry.pressing) {
          activeReticleHit = hit;
        }
      } else {
        entry.laserLine.scale.z = 8.0;
      }
    }

    if (activeReticleHit) {
      this.teleportReticle.visible = true;
      this.teleportReticle.position.set(
        activeReticleHit.x,
        activeReticleHit.y + 0.03,
        activeReticleHit.z
      );
      const pulse = 0.94 + 0.1 * Math.sin(this._clock * 4.0);
      this.teleportReticle.scale.set(pulse, 1, pulse);
    } else {
      this.teleportReticle.visible = false;
    }

    // 2. Gamepad thumbsticks (axes[2], axes[3]) for smooth locomotion & snap-turn
    const inputSources = this.xrSession.inputSources || [];
    let moveStickX = 0;
    let moveStickY = 0;
    let turnStickX = 0;

    for (const source of inputSources) {
      const gp = source?.gamepad;
      if (!gp || !gp.axes || gp.axes.length < 2) continue;

      const axX = gp.axes.length >= 4 ? gp.axes[2] : gp.axes[0];
      const axY = gp.axes.length >= 4 ? gp.axes[3] : gp.axes[1];

      if (source.handedness === 'right') {
        turnStickX = axX;
      } else if (source.handedness === 'left') {
        moveStickX = axX;
        moveStickY = axY;
      } else {
        moveStickX = axX;
        moveStickY = axY;
      }
    }

    // Snap-turn on right stick horizontal deflection
    if (Math.abs(turnStickX) > 0.66 && this._snapReady) {
      this.rig.rotation.y -= Math.sign(turnStickX) * (Math.PI / 6);
      this._snapReady = false;
    } else if (Math.abs(turnStickX) < 0.32) {
      this._snapReady = true;
    }

    // Smooth locomotion on left stick resolved against PenthouseShell3D floor & spiral stairs
    const deadzone = 0.16;
    if (
      Math.abs(moveStickX) > deadzone ||
      Math.abs(moveStickY) > deadzone
    ) {
      const xrCam =
        this.renderer && this.renderer.xr
          ? this.renderer.xr.getCamera()
          : this.camera;

      if (xrCam) {
        this._forward.set(0, 0, -1).applyQuaternion(xrCam.quaternion);
        this._forward.y = 0;
        if (this._forward.lengthSq() > 1e-6) {
          this._forward.normalize();
        } else {
          this._forward.set(0, 0, -1);
        }

        this._right.set(1, 0, 0).applyQuaternion(xrCam.quaternion);
        this._right.y = 0;
        if (this._right.lengthSq() > 1e-6) {
          this._right.normalize();
        } else {
          this._right.set(1, 0, 0);
        }

        const speed = 2.65;
        const stepX =
          (this._right.x * moveStickX + this._forward.x * -moveStickY) *
          speed *
          safeDt;
        const stepZ =
          (this._right.z * moveStickX + this._forward.z * -moveStickY) *
          speed *
          safeDt;

        const prevPos = {
          x: this.rig.position.x,
          y: this.rig.position.y,
          z: this.rig.position.z,
        };
        const candidate = {
          x: prevPos.x + stepX,
          y: prevPos.y,
          z: prevPos.z + stepZ,
        };
        const resolved = this._activeShell
          ? this._activeShell.resolveWalkPosition(prevPos, candidate)
          : candidate;

        this.rig.position.set(resolved.x, resolved.y, resolved.z);
      }
    }
  }
}
