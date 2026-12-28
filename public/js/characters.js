import * as THREE from 'three';

/**
 * Default staging positions and clamped cylindrical yaw configuration.
 * All floor positions align base/feet cleanly onto y = surfaceY.
 */
export const CHARACTER_STAGE_PRESETS = {
  maya: {
    pos: new THREE.Vector3(-3.88, 0.06, 3.12),
    faceDir: new THREE.Vector3(0.72, 0, -0.69).normalize(),
    height: 1.12,
    label: 'Companion · Rain Lounge',
    focusT: 0.025,
  },
  elena: {
    pos: new THREE.Vector3(-1.32, 0.35, 3.18),
    faceDir: new THREE.Vector3(-0.72, 0, -0.69).normalize(),
    height: 0.96,
    label: 'World Watch · Rain Lounge',
    focusT: 0.04,
  },
  chloe: {
    mezzanine: {
      pos: new THREE.Vector3(-2.55, 3.4, -1.25),
      faceDir: new THREE.Vector3(-0.48, 0, -0.88).normalize(),
      height: 1.68,
      label: 'AI Assistant · Mezzanine Overlook',
      focusT: 0.72,
    },
    window: {
      pos: new THREE.Vector3(-5.15, 0.0, 4.35),
      faceDir: new THREE.Vector3(0.78, 0, -0.62).normalize(),
      height: 1.68,
      label: 'Panoramic Rain Window',
      focusT: 0.02,
    },
    kitchen: {
      pos: new THREE.Vector3(3.15, 0.0, -0.55),
      faceDir: new THREE.Vector3(-0.62, 0, 0.78).normalize(),
      height: 1.68,
      label: 'Kitchen Island',
      focusT: 0.34,
    },
    suite: {
      pos: new THREE.Vector3(1.95, 3.4, -2.95),
      faceDir: new THREE.Vector3(-0.65, 0, 0.76).normalize(),
      height: 1.68,
      label: 'Master Suite',
      focusT: 0.81,
    },
  },
};

function dirToYaw(dir) {
  return Math.atan2(dir.x, dir.z);
}

export async function loadPenthouseCharacters(scene) {
  const res = await fetch('/assets/characters.json');
  const manifest = await res.json();
  const loader = new THREE.TextureLoader();

  const characters = [];
  const clickableMeshes = [];
  const sharedTimeUniforms = [];

  for (const data of manifest) {
    const [colorTex, depthTex] = await Promise.all([
      loader.loadAsync(data.image),
      loader.loadAsync(data.depth),
    ]);
    colorTex.colorSpace = THREE.SRGBColorSpace;
    colorTex.anisotropy = 4;
    depthTex.colorSpace = THREE.NoColorSpace;

    const stage =
      data.id === 'chloe'
        ? CHARACTER_STAGE_PRESETS.chloe.mezzanine
        : CHARACTER_STAGE_PRESETS[data.id];

    const h = stage.height;
    const w = h * data.aspect;

    // 2.5D relief geometry anchored cleanly at base/feet (y = 0)
    const geo = new THREE.PlaneGeometry(w, h, 48, 64);
    geo.translate(0, h * 0.5, 0);

    const timeUniform = { value: Math.random() * 10 };
    sharedTimeUniforms.push(timeUniform);

    const mat = new THREE.MeshStandardMaterial({
      map: colorTex,
      displacementMap: depthTex,
      displacementScale: 0.085,
      displacementBias: -0.015,
      alphaTest: 0.16,
      transparent: false,
      depthWrite: true,
      roughness: 0.78,
      metalness: 0.0,
      emissive: new THREE.Color('#2a1d20'),
      emissiveMap: colorTex,
      emissiveIntensity: 0.28,
      side: THREE.FrontSide,
    });

    // Subtle organic breathing sway along torso/shoulders
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uBreathTime = timeUniform;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform float uBreathTime;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           float hNorm = clamp(position.y / ${h.toFixed(3)}, 0.0, 1.0);
           float chestMask = smoothstep(0.18, 0.75, hNorm);
           float breath = sin(uBreathTime * 1.7) * 0.011 * chestMask;
           transformed.z += breath;
           transformed.y += breath * 0.35;`
        );
    };

    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.name = `character_${data.id}`;

    // Soft grounded contact shadow disc underneath seated/standing silhouette
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 64;
    shadowCanvas.height = 64;
    const sCtx = shadowCanvas.getContext('2d');
    const sg = sCtx.createRadialGradient(32, 32, 4, 32, 32, 30);
    sg.addColorStop(0, 'rgba(10, 6, 8, 0.55)');
    sg.addColorStop(1, 'rgba(10, 6, 8, 0.0)');
    sCtx.fillStyle = sg;
    sCtx.fillRect(0, 0, 64, 64);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);

    const contactDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(w * 0.92, w * 0.58),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.75,
      })
    );
    contactDisc.rotation.x = -Math.PI / 2;
    contactDisc.position.y = 0.012;

    const group = new THREE.Group();
    group.position.copy(stage.pos);
    group.rotation.y = dirToYaw(stage.faceDir);
    group.add(contactDisc);
    group.add(mesh);
    scene.add(group);

    // Subtle soft coral rim accent light positioned behind each character
    const entry = {
      id: data.id,
      data,
      group,
      mesh,
      baseYaw: dirToYaw(stage.faceDir),
      currentYaw: dirToYaw(stage.faceDir),
      lineIndex: 0,
      stageKey: data.id === 'chloe' ? 'mezzanine' : 'default',
      focusT: stage.focusT,
      locationLabel: stage.label,
    };
    mesh.userData.characterEntry = entry;
    clickableMeshes.push(mesh);
    characters.push(entry);
  }

  function update(time, dt, cameraPos) {
    for (const u of sharedTimeUniforms) {
      u.value = time;
    }
    const maxYawDelta = THREE.MathUtils.degToRad(20);
    for (const c of characters) {
      const dx = cameraPos.x - c.group.position.x;
      const dz = cameraPos.z - c.group.position.z;
      const toCamYaw = Math.atan2(dx, dz);
      let delta = toCamYaw - c.baseYaw;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      const clampedDelta = THREE.MathUtils.clamp(delta, -maxYawDelta, maxYawDelta);
      const targetYaw = c.baseYaw + clampedDelta;
      const lerpFactor = 1 - Math.exp(-3.2 * dt);
      c.currentYaw = THREE.MathUtils.lerp(c.currentYaw, targetYaw, lerpFactor);
      c.group.rotation.y = c.currentYaw;
    }
  }

  function stageChloe(presetKey) {
    const chloe = characters.find((c) => c.id === 'chloe');
    const preset = CHARACTER_STAGE_PRESETS.chloe[presetKey];
    if (!chloe || !preset) return null;
    chloe.group.position.copy(preset.pos);
    chloe.baseYaw = dirToYaw(preset.faceDir);
    chloe.currentYaw = chloe.baseYaw;
    chloe.group.rotation.y = chloe.baseYaw;
    chloe.stageKey = presetKey;
    chloe.focusT = preset.focusT;
    chloe.locationLabel = preset.label;
    chloe.data.role = preset.label;
    return preset;
  }

  return {
    characters,
    clickableMeshes,
    update,
    stageChloe,
  };
}
