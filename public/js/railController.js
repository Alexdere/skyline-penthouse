import * as THREE from 'three';
import { ZONES, sampleStairPoint } from './penthouse.js';

const FREEDOM_PRESETS = {
  guided: 0.45,
  balanced: 1.0,
  wide: 1.55,
};

const EYE_HEIGHT = 1.62;

/**
 * Continuous 2-story spline rail with soft local pocket roam.
 * Movement feels natural (WASD always drives relative to view direction),
 * while smoothly curving up the helical walnut stairs with zero collisions.
 */
export function createRailController(camera, domElement, penthouse) {
  // Construct 2-story master spline points (floor heights, + EYE_HEIGHT applied automatically)
  const rawControlPts = [
    // Zone 1: Rain Lounge (curved around the sofa coffee table overlook)
    new THREE.Vector3(-2.35, 0.0, 0.35),
    new THREE.Vector3(-3.2, 0.0, 0.15),
    // Zone 2: Reading Alcove
    new THREE.Vector3(-4.05, 0.0, -2.1),
    new THREE.Vector3(-2.35, 0.0, -2.0),
    // Zone 3: Kitchen & Bar
    new THREE.Vector3(1.15, 0.0, -1.1),
    new THREE.Vector3(2.9, 0.0, -0.35),
    new THREE.Vector3(2.15, 0.0, 1.35),
    // Approach base of sweeping helical staircase
    sampleStairPoint(0.0, 0),
    sampleStairPoint(0.18, 0),
    sampleStairPoint(0.36, 0),
    sampleStairPoint(0.54, 0),
    sampleStairPoint(0.72, 0),
    sampleStairPoint(0.9, 0),
    sampleStairPoint(1.0, 0),
    // Upper Mezzanine Landing -> Zone 5: Night Studio
    new THREE.Vector3(-2.15, 3.4, -2.05),
    new THREE.Vector3(-3.45, 3.4, -2.35),
    new THREE.Vector3(-2.25, 3.4, -2.05),
    // Zone 6: Master Suite entrance archway
    new THREE.Vector3(0.55, 3.4, -2.2),
    new THREE.Vector3(2.65, 3.4, -2.2),
    // Zone 7: Spa Bath overlooking marble tub & dual vanity (clears X=3.45 wall)
    new THREE.Vector3(4.95, 3.4, -1.95),
    new THREE.Vector3(5.25, 3.4, -2.85),
  ];

  const railCurve = new THREE.CatmullRomCurve3(rawControlPts, false, 'centripetal', 0.45);

  // Align zone t-values accurately to closest sample along the actual spline
  const sampleCount = 300;
  const cachedPts = railCurve.getPoints(sampleCount);
  for (const zone of ZONES) {
    let bestT = zone.t;
    let bestDist = Infinity;
    for (let i = 0; i <= sampleCount; i++) {
      const p = cachedPts[i];
      const d = p.distanceTo(zone.ringPos);
      if (d < bestDist) {
        bestDist = d;
        bestT = i / sampleCount;
      }
    }
    zone.t = bestT;
  }

  // Controller state
  let mode = 'walk'; // 'walk' | 'tour' | 'dollhouse'
  let t = ZONES[0].t;
  let targetT = ZONES[0].t;
  let tourDir = 1;
  let freedomScale = FREEDOM_PRESETS.balanced;

  // Soft pocket lateral offset (meters)
  const pocketOffset = new THREE.Vector2(0, 0);
  const targetPocketOffset = new THREE.Vector2(0, 0);

  // First-person view angles (yaw = 0 looks along -Z)
  let yaw = Math.PI * 0.96; // initially facing the curved rose sofa + rainy skyline
  let pitch = -0.07;
  let targetYaw = yaw;
  let targetPitch = pitch;

  // Dollhouse orbit parameters
  let orbitYaw = -0.36;
  let orbitPitch = 0.68;
  let orbitDist = 20.5;
  const orbitTarget = new THREE.Vector3(0.0, 1.9, -0.35);

  // Smooth camera glide state (for focus character / mode changes)
  const keys = new Set();
  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragMoved = 0;
  let lastX = 0;
  let lastY = 0;

  let onModeChange = () => {};
  let onZoneChange = () => {};
  let onProgressChange = () => {};
  let onShortClick = () => {};
  let activeZoneId = 0;

  function normalizeAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function lerpAngle(a, b, alpha) {
    const diff = normalizeAngle(b - a);
    return a + diff * alpha;
  }

  function getPocketRadius(tVal) {
    // Narrow gently on the curved stairs (roughly t ∈ [0.36, 0.64])
    const stairCenter = 0.5;
    const stairDist = Math.abs(tVal - stairCenter);
    const stairFactor = THREE.MathUtils.smoothstep(stairDist, 0.08, 0.19);
    const base = THREE.MathUtils.lerp(0.24, 1.38, stairFactor);
    return base * freedomScale;
  }

  function lookAtWorld(worldTarget) {
    const railPt = railCurve.getPointAt(targetT);
    const eye = new THREE.Vector3(
      railPt.x + targetPocketOffset.x,
      railPt.y + EYE_HEIGHT,
      railPt.z + targetPocketOffset.y
    );
    const dx = worldTarget.x - eye.x;
    const dy = worldTarget.y - eye.y;
    const dz = worldTarget.z - eye.z;
    const horiz = Math.hypot(dx, dz) || 0.001;
    targetYaw = Math.atan2(-dx, -dz);
    targetPitch = THREE.MathUtils.clamp(Math.atan2(dy, horiz), -0.58, 0.58);
  }

  function setMode(nextMode) {
    if (mode === nextMode) return;
    mode = nextMode;
    penthouse.setDollhouseCutaway(mode === 'dollhouse');
    onModeChange(mode);
  }

  function goToZone(zoneId) {
    const zone = ZONES.find((z) => z.id === zoneId);
    if (!zone) return;
    if (mode === 'dollhouse') {
      setMode('walk');
    }
    targetT = zone.t;
    targetPocketOffset.set(0, 0);
    lookAtWorld(zone.lookTarget);
  }

  function focusOnPoint(railT, worldTarget) {
    if (mode === 'dollhouse') {
      setMode('walk');
    }
    targetT = THREE.MathUtils.clamp(railT, 0, 1);
    targetPocketOffset.set(0, 0);
    lookAtWorld(worldTarget);
  }

  function scrubTo(nextT) {
    if (mode === 'dollhouse') {
      setMode('walk');
    }
    targetT = THREE.MathUtils.clamp(nextT, 0, 1);
    targetPocketOffset.set(0, 0);
  }

  function setFreedom(preset) {
    freedomScale = FREEDOM_PRESETS[preset] ?? 1.0;
    const maxR = getPocketRadius(targetT);
    if (targetPocketOffset.length() > maxR) {
      targetPocketOffset.setLength(maxR);
    }
  }

  // Input listeners
  const onKeyDown = (e) => {
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      keys.add(k);
      if (mode === 'tour') setMode('walk');
    }
  };
  const onKeyUp = (e) => keys.delete(e.key.toLowerCase());

  const onPointerDown = (e) => {
    isDragging = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    lastX = e.clientX;
    lastY = e.clientY;
    dragMoved = 0;
  };

  const onPointerMove = (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    dragMoved += Math.hypot(dx, dy);

    if (mode === 'dollhouse') {
      orbitYaw -= dx * 0.0055;
      orbitPitch = THREE.MathUtils.clamp(orbitPitch + dy * 0.0045, 0.25, 1.28);
    } else {
      targetYaw -= dx * 0.0038;
      targetPitch = THREE.MathUtils.clamp(targetPitch - dy * 0.003, -0.65, 0.65);
    }
  };

  const onPointerUp = (e) => {
    if (!isDragging) return;
    isDragging = false;
    if (dragMoved < 6) {
      const rect = domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      onShortClick(ndc);
    }
  };

  const onWheel = (e) => {
    e.preventDefault();
    if (mode === 'dollhouse') {
      orbitDist = THREE.MathUtils.clamp(orbitDist + e.deltaY * 0.012, 11.0, 29.0);
    } else {
      if (mode === 'tour') setMode('walk');
      targetT = THREE.MathUtils.clamp(targetT + e.deltaY * 0.00028, 0, 1);
      targetPocketOffset.multiplyScalar(0.85);
    }
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  domElement.addEventListener('wheel', onWheel, { passive: false });

  // Initial look right into the Rain Lounge sofa & skyline
  lookAtWorld(ZONES[0].lookTarget);
  yaw = targetYaw;
  pitch = targetPitch;

  function update(dt) {
    // Keyboard movement projected smoothly onto horizontal spline tangent + pocket roam
    if (mode === 'walk') {
      let fwd = 0;
      let strafe = 0;
      if (keys.has('w') || keys.has('arrowup')) fwd += 1;
      if (keys.has('s') || keys.has('arrowdown')) fwd -= 1;
      if (keys.has('d') || keys.has('arrowright')) strafe += 1;
      if (keys.has('a') || keys.has('arrowleft')) strafe -= 1;

      if (fwd !== 0 || strafe !== 0) {
        const len = Math.hypot(fwd, strafe);
        fwd /= len;
        strafe /= len;

        const lookFwd = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
        const lookRight = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
        const wish = lookFwd.multiplyScalar(fwd).add(lookRight.multiplyScalar(strafe));

        const tangent = railCurve.getTangentAt(targetT);
        const horizTan = new THREE.Vector3(tangent.x, 0, tangent.z);
        const tanLen = horizTan.length() || 1;
        horizTan.divideScalar(tanLen);

        const along = wish.dot(horizTan);
        const perp = wish.clone().sub(horizTan.clone().multiplyScalar(along));

        const railSpeed = 0.145;
        targetT = THREE.MathUtils.clamp(targetT + along * railSpeed * dt, 0, 1);

        // Sideways pocket roam for freedom off the rail
        const maxR = getPocketRadius(targetT);
        targetPocketOffset.x += perp.x * 2.1 * dt;
        targetPocketOffset.y += perp.z * 2.1 * dt;
        if (targetPocketOffset.length() > maxR) {
          targetPocketOffset.setLength(maxR);
        }
      }
    } else if (mode === 'tour') {
      const tourSpeed = 0.026;
      targetT += tourDir * tourSpeed * dt;
      if (targetT >= 0.995) {
        targetT = 0.995;
        tourDir = -1;
      } else if (targetT <= 0.005) {
        targetT = 0.005;
        tourDir = 1;
      }
      targetPocketOffset.multiplyScalar(Math.exp(-3 * dt));
      if (!isDragging) {
        const lookAheadT = THREE.MathUtils.clamp(targetT + tourDir * 0.055, 0, 1);
        const lookPt = railCurve.getPointAt(lookAheadT);
        const curPt = railCurve.getPointAt(targetT);
        const desiredYaw = Math.atan2(-(lookPt.x - curPt.x), -(lookPt.z - curPt.z));
        targetYaw = lerpAngle(targetYaw, desiredYaw, 1 - Math.exp(-1.4 * dt));
        targetPitch = THREE.MathUtils.lerp(targetPitch, -0.05, 1 - Math.exp(-1.5 * dt));
      }
    }

    // Damped smoothing
    const smoothPos = 1 - Math.exp(-5.8 * dt);
    const smoothRot = 1 - Math.exp(-8.5 * dt);

    t = THREE.MathUtils.lerp(t, targetT, smoothPos);
    pocketOffset.lerp(targetPocketOffset, smoothPos);
    yaw = lerpAngle(yaw, targetYaw, smoothRot);
    pitch = THREE.MathUtils.lerp(pitch, targetPitch, smoothRot);

    if (mode === 'dollhouse') {
      const desiredPos = new THREE.Vector3(
        orbitTarget.x + Math.sin(orbitYaw) * Math.cos(orbitPitch) * orbitDist,
        orbitTarget.y + Math.sin(orbitPitch) * orbitDist,
        orbitTarget.z + Math.cos(orbitYaw) * Math.cos(orbitPitch) * orbitDist
      );
      camera.position.lerp(desiredPos, 1 - Math.exp(-4.5 * dt));
      camera.lookAt(orbitTarget);
    } else {
      const p = railCurve.getPointAt(t);
      // Hard clamp inside penthouse shell walls
      const finalX = THREE.MathUtils.clamp(p.x + pocketOffset.x, -6.35, 6.35);
      const finalZ = THREE.MathUtils.clamp(p.z + pocketOffset.y, -5.25, 5.15);
      const desiredPos = new THREE.Vector3(finalX, p.y + EYE_HEIGHT, finalZ);

      camera.position.lerp(desiredPos, 1 - Math.exp(-9.0 * dt));
      const euler = new THREE.Euler(pitch, yaw, 0, 'YXZ');
      camera.quaternion.slerp(new THREE.Quaternion().setFromEuler(euler), 1 - Math.exp(-11.0 * dt));
    }

    // Compute closest zone
    let closestZone = ZONES[0];
    let minDiff = Infinity;
    for (const z of ZONES) {
      const d = Math.abs(z.t - t);
      if (d < minDiff) {
        minDiff = d;
        closestZone = z;
      }
    }
    if (closestZone.id !== activeZoneId) {
      activeZoneId = closestZone.id;
      onZoneChange(closestZone);
    }
    onProgressChange(t);
  }

  return {
    update,
    setMode,
    getMode: () => mode,
    goToZone,
    focusOnPoint,
    scrubTo,
    setFreedom,
    getActiveZoneId: () => activeZoneId,
    onModeChange: (fn) => (onModeChange = fn),
    onZoneChange: (fn) => (onZoneChange = fn),
    onProgressChange: (fn) => (onProgressChange = fn),
    onShortClick: (fn) => (onShortClick = fn),
    dispose: () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      domElement.removeEventListener('wheel', onWheel);
    },
  };
}
