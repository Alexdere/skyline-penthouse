import * as THREE from 'three';
import {
  createPenthouseTextures,
  createRainGlassMaterial,
  createSteamPlume,
} from './textures.js';

export const ZONES = [
  {
    id: 0,
    name: 'Rain Lounge',
    t: 0.045,
    ringPos: new THREE.Vector3(-2.35, 0.018, 0.35),
    lookTarget: new THREE.Vector3(-2.2, 1.28, 3.9),
  },
  {
    id: 1,
    name: 'Reading Alcove',
    t: 0.19,
    ringPos: new THREE.Vector3(-4.05, 0.018, -2.4),
    lookTarget: new THREE.Vector3(-5.6, 1.3, -3.2),
  },
  {
    id: 2,
    name: 'Kitchen & Bar',
    t: 0.34,
    ringPos: new THREE.Vector3(2.9, 0.018, -0.35),
    lookTarget: new THREE.Vector3(4.5, 1.25, -2.6),
  },
  {
    id: 3,
    name: 'Spiral Stairs',
    t: 0.52,
    ringPos: new THREE.Vector3(1.18, 1.72, 0.1),
    lookTarget: new THREE.Vector3(-0.6, 2.9, -2.1),
  },
  {
    id: 4,
    name: 'Night Studio',
    t: 0.69,
    ringPos: new THREE.Vector3(-3.45, 3.418, -2.35),
    lookTarget: new THREE.Vector3(-5.4, 4.45, -3.4),
  },
  {
    id: 5,
    name: 'Master Suite',
    t: 0.82,
    ringPos: new THREE.Vector3(0.55, 3.418, -2.2),
    lookTarget: new THREE.Vector3(0.55, 4.3, -4.5),
  },
  {
    id: 6,
    name: 'Spa Bath',
    t: 0.96,
    ringPos: new THREE.Vector3(4.95, 3.418, -1.95),
    lookTarget: new THREE.Vector3(5.35, 4.35, -0.45),
  },
];

export const MOOD_PRESETS = {
  coral: {
    name: 'Coral Rain',
    coveHex: 0xff5e7e,
    coveIntensity: 2.1,
    amberHex: 0xffb36c,
    amberIntensity: 1.5,
    hemiSky: 0x5c698a,
    hemiGround: 0x452d2a,
    hemiIntensity: 0.72,
    keyHex: 0xffd2b8,
    keyIntensity: 1.35,
    fillHex: 0xff7b96,
    fillIntensity: 0.95,
    cityCoolHex: 0x7aa4e0,
    cityCoolIntensity: 0.9,
    bgHex: 0x101420,
    fogHex: 0x131724,
    fogDensity: 0.011,
    exposure: 1.1,
    bloomStrength: 0.36,
    rainTint: 0xff7a96,
  },
  amber: {
    name: 'Warm Amber',
    coveHex: 0xff9f52,
    coveIntensity: 1.9,
    amberHex: 0xffc67d,
    amberIntensity: 1.75,
    hemiSky: 0x6f5a4d,
    hemiGround: 0x442a1d,
    hemiIntensity: 0.78,
    keyHex: 0xffddb0,
    keyIntensity: 1.55,
    fillHex: 0xff9d5c,
    fillIntensity: 0.85,
    cityCoolHex: 0x7089ad,
    cityCoolIntensity: 0.65,
    bgHex: 0x141219,
    fogHex: 0x17141d,
    fogDensity: 0.01,
    exposure: 1.12,
    bloomStrength: 0.34,
    rainTint: 0xffa86a,
  },
  midnight: {
    name: 'Midnight Blue',
    coveHex: 0x4d9fff,
    coveIntensity: 1.85,
    amberHex: 0xd99b6a,
    amberIntensity: 1.1,
    hemiSky: 0x35507d,
    hemiGround: 0x22202c,
    hemiIntensity: 0.68,
    keyHex: 0xb8d4ff,
    keyIntensity: 1.05,
    fillHex: 0x4f90f0,
    fillIntensity: 1.05,
    cityCoolHex: 0x78b2ff,
    cityCoolIntensity: 1.35,
    bgHex: 0x090e1c,
    fogHex: 0x0c1222,
    fogDensity: 0.013,
    exposure: 1.08,
    bloomStrength: 0.38,
    rainTint: 0x68abff,
  },
  dawn: {
    name: 'Soft Dawn',
    coveHex: 0xf4a89c,
    coveIntensity: 1.45,
    amberHex: 0xffe0b8,
    amberIntensity: 1.2,
    hemiSky: 0xb6b8d2,
    hemiGround: 0x6e544c,
    hemiIntensity: 1.05,
    keyHex: 0xffe6d2,
    keyIntensity: 1.65,
    fillHex: 0xf0b2aa,
    fillIntensity: 0.72,
    cityCoolHex: 0xc2cde8,
    cityCoolIntensity: 1.0,
    bgHex: 0x272a3b,
    fogHex: 0x2d3042,
    fogDensity: 0.0085,
    exposure: 1.16,
    bloomStrength: 0.28,
    rainTint: 0xf2bbb2,
  },
};

export const WORLD_EVENTS = {
  rain_divert: {
    title: 'SECTOR 4 SKYWAY DIVERTED',
    ticker: 'HEAVY RAIN CELL STALLS OVER DOWNTOWN · AUTONOMOUS SPINNER TRAFFIC REROUTED PAST PENTHOUSE RIDGE ·',
    badge: 'LIVE · METRO DESK',
    podSpeedMult: 1.8,
    towerEmissive: 0.75,
    skyColor: 0xc8d2e6,
  },
  solar_bloom: {
    title: 'ORBITAL MIRROR TEST LIVE',
    ticker: 'UPPER CLOUD DECK ILLUMINATED OVER HARBOR · WARM ATMOSPHERIC REFLECTION EXPECTED UNTIL 02:00 ·',
    badge: 'BREAKING · WORLD',
    podSpeedMult: 1.0,
    towerEmissive: 0.95,
    skyColor: 0xf2cfb8,
  },
  compute_surge: {
    title: 'AGENT GRID AT PEAK LOAD',
    ticker: 'DISTRICT COMPUTE CLUSTERS ENTER QUIET COOLING MODE · NON-ESSENTIAL TOWER LIGHTING DIMMED ·',
    badge: 'ALERT · GRID 09',
    podSpeedMult: 0.55,
    towerEmissive: 0.35,
    skyColor: 0x7f9cd6,
  },
};

// Shared helical staircase geometry parameters (used by both stairs mesh & rail spline)
export const STAIR_CONFIG = {
  centerX: -0.9,
  centerZ: 0.1,
  radius: 2.15,
  thetaStart: Math.PI * 0.44,
  thetaEnd: -Math.PI * 0.44,
  yStart: 0.0,
  yEnd: 3.4,
  steps: 18,
  width: 1.22,
};

export function sampleStairPoint(alpha, radiusOffset = 0) {
  const theta = THREE.MathUtils.lerp(STAIR_CONFIG.thetaStart, STAIR_CONFIG.thetaEnd, alpha);
  const r = STAIR_CONFIG.radius + radiusOffset;
  return new THREE.Vector3(
    STAIR_CONFIG.centerX + Math.cos(theta) * r,
    THREE.MathUtils.lerp(STAIR_CONFIG.yStart, STAIR_CONFIG.yEnd, alpha),
    STAIR_CONFIG.centerZ + Math.sin(theta) * r
  );
}

function addBox(parent, w, h, d, mat, x, y, z, shadow = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  parent.add(mesh);
  return mesh;
}

function makeRoundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

export async function buildPenthouseScene(scene) {
  const tex = createPenthouseTextures();
  const loader = new THREE.TextureLoader();

  const [skylineTex, artworkTex, refLoungeTex, refDollhouseTex] = await Promise.all([
    loader.loadAsync('/assets/skyline.jpg').catch(() => null),
    loader.loadAsync('/assets/artwork.jpg').catch(() => null),
    loader.loadAsync('/assets/ref_lounge.jpg').catch(() => null),
    loader.loadAsync('/assets/ref_dollhouse.jpg').catch(() => null),
  ]);

  if (skylineTex) skylineTex.colorSpace = THREE.SRGBColorSpace;
  if (artworkTex) artworkTex.colorSpace = THREE.SRGBColorSpace;
  if (refLoungeTex) refLoungeTex.colorSpace = THREE.SRGBColorSpace;
  if (refDollhouseTex) refDollhouseTex.colorSpace = THREE.SRGBColorSpace;

  // Materials
  const mats = {
    plaster: new THREE.MeshStandardMaterial({
      map: tex.plasterMap,
      bumpMap: tex.plasterBumpMap,
      bumpScale: 0.012,
      roughness: 0.88,
      metalness: 0.02,
      color: 0xe6dcd5,
    }),
    plasterWarm: new THREE.MeshStandardMaterial({
      map: tex.plasterMap,
      bumpMap: tex.plasterBumpMap,
      bumpScale: 0.01,
      roughness: 0.86,
      metalness: 0.02,
      color: 0xd9c6bc,
    }),
    carpet: new THREE.MeshStandardMaterial({
      map: tex.carpetMap,
      roughness: 0.96,
      metalness: 0.0,
      color: 0xc8b8b2,
    }),
    walnut: new THREE.MeshStandardMaterial({
      map: tex.walnutMap,
      roughness: 0.52,
      metalness: 0.06,
    }),
    flutedWalnut: new THREE.MeshStandardMaterial({
      map: tex.flutedWalnutMap,
      normalMap: tex.flutedWalnutNormal,
      normalScale: new THREE.Vector2(1.15, 0.35),
      roughness: 0.56,
      metalness: 0.05,
    }),
    velvetRose: new THREE.MeshPhysicalMaterial({
      map: tex.velvetMap,
      color: 0xd297a0,
      roughness: 0.86,
      metalness: 0.0,
      sheen: 1.0,
      sheenRoughness: 0.45,
      sheenColor: new THREE.Color(0xffbfd0),
    }),
    velvetPillowDark: new THREE.MeshPhysicalMaterial({
      color: 0x7e6562,
      roughness: 0.9,
      sheen: 0.85,
      sheenRoughness: 0.5,
      sheenColor: new THREE.Color(0xc4a49c),
    }),
    boucle: new THREE.MeshPhysicalMaterial({
      color: 0xe5dad0,
      roughness: 0.95,
      sheen: 0.65,
      sheenRoughness: 0.72,
      sheenColor: new THREE.Color(0xfff5ec),
    }),
    throwBlanket: new THREE.MeshStandardMaterial({
      color: 0x564e52,
      roughness: 0.95,
      metalness: 0.0,
    }),
    marble: new THREE.MeshStandardMaterial({
      map: tex.marbleMap,
      roughness: 0.24,
      metalness: 0.14,
    }),
    bronze: new THREE.MeshStandardMaterial({
      color: 0x262120,
      roughness: 0.38,
      metalness: 0.78,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: 0xb9966e,
      roughness: 0.32,
      metalness: 0.82,
    }),
    glassClear: new THREE.MeshPhysicalMaterial({
      color: 0xcfe2f5,
      transparent: true,
      opacity: 0.22,
      roughness: 0.08,
      metalness: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    tableGlass: new THREE.MeshPhysicalMaterial({
      color: 0xd9e8f0,
      transparent: true,
      opacity: 0.34,
      roughness: 0.06,
      metalness: 0.08,
    }),
    coveNeon: new THREE.MeshStandardMaterial({
      color: 0xffd6de,
      emissive: new THREE.Color(0xff5e7e),
      emissiveIntensity: 2.1,
      roughness: 0.2,
    }),
    amberLed: new THREE.MeshStandardMaterial({
      color: 0xfff0d8,
      emissive: new THREE.Color(0xffb36c),
      emissiveIntensity: 1.5,
      roughness: 0.25,
    }),
    globeLamp: new THREE.MeshStandardMaterial({
      color: 0xfff3e0,
      emissive: new THREE.Color(0xffcb8d),
      emissiveIntensity: 1.65,
      roughness: 0.25,
    }),
    foliage: new THREE.MeshStandardMaterial({
      color: 0x3b583d,
      roughness: 0.72,
      side: THREE.DoubleSide,
    }),
    pot: new THREE.MeshStandardMaterial({
      color: 0xc7bab0,
      roughness: 0.82,
    }),
  };

  const rainGlassMat = createRainGlassMaterial();

  // Root groups
  const penthouseRoot = new THREE.Group();
  const cutawayShell = new THREE.Group(); // hidden during Dollhouse Cutaway
  const exteriorGroup = new THREE.Group();
  scene.add(exteriorGroup);
  scene.add(penthouseRoot);
  penthouseRoot.add(cutawayShell);

  // =========================================================================
  // 0. EXTERIOR RAINY NIGHT SKYLINE & FLYING VEHICLES
  // =========================================================================
  let panoMat = null;
  if (skylineTex) {
    // Wide sweeping cyclorama behind the panoramic West (-X) and South (+Z) windows
    const panoGeo = new THREE.CylinderGeometry(36, 36, 26, 64, 1, true, Math.PI * 0.15, Math.PI * 1.45);
    panoMat = new THREE.MeshBasicMaterial({
      map: skylineTex,
      side: THREE.BackSide,
      fog: false,
      color: 0xc8d2e6,
    });
    const pano = new THREE.Mesh(panoGeo, panoMat);
    pano.position.set(-2, 4.0, 2);
    pano.rotation.y = Math.PI * 0.26;
    exteriorGroup.add(pano);
  }

  // 14 mid-ground 3D skyscrapers for crisp parallax outside windows
  const towerData = [
    [-21, 10, 5.5, 22, 5.0],
    [-16, 17, 4.8, 25, 4.8],
    [-9, 21, 6.2, 27, 5.5],
    [0, 22, 5.0, 24, 5.0],
    [8, 19, 5.8, 28, 5.4],
    [15, 16, 4.5, 21, 4.8],
    [-23, 1, 5.2, 24, 5.5],
    [-22, -7, 5.0, 26, 5.2],
    [-17, -14, 5.6, 22, 5.0],
    [-13, 25, 6.8, 30, 6.0],
    [3, 28, 7.0, 32, 6.0],
    [-26, 12, 6.0, 29, 6.0],
    [-26, -2, 6.5, 27, 6.2],
    [14, 24, 5.2, 26, 5.2],
  ];
  const towerMat = new THREE.MeshStandardMaterial({
    color: 0x181f2f,
    map: tex.cityWinMap,
    emissive: new THREE.Color(0xffb878),
    emissiveMap: tex.cityWinMap,
    emissiveIntensity: 0.72,
    roughness: 0.55,
    metalness: 0.35,
  });
  for (const [tx, tz, tw, th, td] of towerData) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(tw, th, td), towerMat);
    tower.position.set(tx, th / 2 - 14, tz);
    exteriorGroup.add(tower);
    // Subtle coral or cool roof beacon
    if ((Math.abs(tx) + Math.abs(tz)) % 2 < 1.2) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(tw * 0.85, 0.16, 0.16),
        mats.coveNeon
      );
      strip.position.set(tx, th - 14.3, tz - td / 2);
      exteriorGroup.add(strip);
    }
  }

  // 3 animated flying-vehicle light pods drifting across the rain mist
  const flyingPods = [];
  for (let i = 0; i < 3; i++) {
    const podGroup = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.11, 0.5, 6, 10),
      new THREE.MeshBasicMaterial({ color: 0x202430 })
    );
    body.rotation.z = Math.PI / 2;
    podGroup.add(body);
    const tail = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 8, 8),
      new THREE.MeshBasicMaterial({ color: i === 1 ? 0x8cc2ff : 0xff6e86 })
    );
    tail.position.x = -0.35;
    podGroup.add(tail);
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffe8cc })
    );
    head.position.x = 0.35;
    podGroup.add(head);

    const cfg = {
      y: 2.2 + i * 2.1,
      z: 14.5 + i * 2.8,
      speed: 2.2 + i * 0.75,
      offset: i * 11.0,
      dir: i % 2 === 0 ? 1 : -1,
    };
    podGroup.userData = cfg;
    exteriorGroup.add(podGroup);
    flyingPods.push(podGroup);
  }

  // Dark plinth grid underneath dollhouse floating model
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(15.2, 0.36, 13.2),
    new THREE.MeshStandardMaterial({ color: 0x232024, roughness: 0.82 })
  );
  plinth.position.set(0, -0.22, 0);
  plinth.receiveShadow = true;
  penthouseRoot.add(plinth);

  // Subtle LED rim along lower penthouse exterior apron
  const apronGlowFront = addBox(penthouseRoot, 14.4, 0.055, 0.08, mats.amberLed, 0, 0.05, 6.26, false);
  const apronGlowLeft = addBox(penthouseRoot, 0.08, 0.055, 12.4, mats.amberLed, -7.24, 0.05, 0, false);
  apronGlowFront.visible = true;
  apronGlowLeft.visible = true;

  // =========================================================================
  // 1. LOWER FLOOR SLAB & BACK WALLS
  // =========================================================================
  addBox(penthouseRoot, 14.0, 0.14, 12.0, mats.carpet, 0, -0.07, 0, false);

  // Back North wall (Z = -6.0)
  addBox(penthouseRoot, 14.2, 6.65, 0.24, mats.plaster, 0, 3.3, -6.12);
  // East solid wall (X = +7.0) — kept low/back so dollhouse cutaway reads clearly
  addBox(penthouseRoot, 0.24, 3.4, 12.2, mats.plaster, 7.12, 1.7, 0);
  // Upper East wall behind spa vanity (kept visible in dollhouse too, matching pasted_2.png)
  addBox(penthouseRoot, 0.24, 3.25, 7.4, mats.plaster, 7.12, 5.02, -2.4);

  // West lower wall segment behind Reading Alcove (Z = -6..-0.2)
  addBox(penthouseRoot, 0.24, 3.4, 5.8, mats.plaster, -7.12, 1.7, -3.1);
  // West upper wall segment with wide window overlooking city
  addBox(penthouseRoot, 0.24, 3.2, 2.0, mats.plaster, -7.12, 5.0, -5.1);
  addBox(penthouseRoot, 0.24, 0.72, 3.9, mats.plaster, -7.12, 3.76, -2.2);

  // Upper cutaway wall shells (hidden in Dollhouse mode so full interior is exposed)
  // Upper South panoramic wall frame + mullion header
  addBox(cutawayShell, 14.2, 0.55, 0.24, mats.plaster, 0, 6.32, 6.08);
  // Upper West window header
  addBox(cutawayShell, 0.24, 0.55, 12.2, mats.plaster, -7.12, 6.32, 0);
  // Upper East front section
  addBox(cutawayShell, 0.24, 3.25, 4.9, mats.plaster, 7.12, 5.02, 3.65);

  // =========================================================================
  // 2. PANORAMIC RAIN WINDOWS (Curved Corner SW + South + West)
  // =========================================================================
  // Low travertine perimeter window bench (matches pasted.png)
  addBox(penthouseRoot, 10.6, 0.56, 0.55, mats.plasterWarm, -1.35, 0.28, 5.75);
  addBox(penthouseRoot, 0.55, 0.56, 6.2, mats.plasterWarm, -6.75, 0.28, 2.9);
  // Warm amber under-lip LED strip along window bench
  addBox(penthouseRoot, 10.4, 0.035, 0.04, mats.amberLed, -1.35, 0.52, 5.46, false);
  addBox(penthouseRoot, 0.04, 0.035, 6.0, mats.amberLed, -6.46, 0.52, 2.9, false);

  // Walnut window sill top
  addBox(penthouseRoot, 10.8, 0.05, 0.62, mats.walnut, -1.35, 0.59, 5.75);
  addBox(penthouseRoot, 0.62, 0.05, 6.3, mats.walnut, -6.75, 0.59, 2.9);

  // Rain glass panes (full-height on front cutaway shell so Dollhouse opens cleanly)
  const southGlass = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 5.45), rainGlassMat);
  southGlass.position.set(-0.9, 3.35, 5.98);
  cutawayShell.add(southGlass);

  const westGlass = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 5.45), rainGlassMat);
  westGlass.position.set(-6.98, 3.35, 2.9);
  westGlass.rotation.y = Math.PI / 2;
  cutawayShell.add(westGlass);

  // Upper Night Studio rain window
  const studioGlass = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2.45), rainGlassMat);
  studioGlass.position.set(-6.98, 5.15, -2.2);
  studioGlass.rotation.y = Math.PI / 2;
  penthouseRoot.add(studioGlass);

  // Dark bronze window mullions
  const mullionXs = [-4.6, -1.5, 1.8, 4.9];
  for (const mx of mullionXs) {
    addBox(cutawayShell, 0.12, 5.55, 0.16, mats.bronze, mx, 3.36, 5.98, false);
  }
  addBox(cutawayShell, 0.16, 5.55, 0.12, mats.bronze, -6.98, 3.36, 0.3, false);
  addBox(cutawayShell, 0.16, 5.55, 0.12, mats.bronze, -6.98, 3.36, 3.3, false);

  // Sculptural curved walnut arch ribs framing the panoramic corner (from pasted.png)
  const cornerArch = new THREE.Mesh(
    new THREE.TorusGeometry(1.85, 0.16, 12, 28, Math.PI / 2),
    mats.walnut
  );
  cornerArch.position.set(-5.15, 4.5, 4.15);
  cornerArch.rotation.x = Math.PI / 2;
  cornerArch.rotation.z = Math.PI;
  cutawayShell.add(cornerArch);

  // Dramatic tall fluted-walnut pier separating the Rain Lounge and Kitchen/Atrium
  addBox(penthouseRoot, 0.42, 6.45, 0.42, mats.flutedWalnut, 1.6, 3.22, 5.85);
  addBox(cutawayShell, 0.045, 6.1, 0.06, mats.coveNeon, 1.38, 3.15, 5.75, false);

  // Subtle decorative front glass corner panel for Dollhouse mode
  const cornerLowRail = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 1.4, 2.2),
    mats.glassClear
  );
  cornerLowRail.position.set(-6.98, 1.3, 4.6);
  penthouseRoot.add(cornerLowRail);

  // =========================================================================
  // 3. ZONE 1 — RAIN LOUNGE: Curved Dusty-Rose Sectional & Coffee Table
  // =========================================================================
  const sofaGroup = new THREE.Group();
  sofaGroup.position.set(-2.65, 0, 3.2);
  penthouseRoot.add(sofaGroup);

  // Curved modular U-shaped sofa facing north-east toward stair & room center
  const sofaRadius = 2.05;
  const arcStart = -0.18;
  const arcEnd = Math.PI + 0.18;
  const segCount = 11;
  for (let i = 0; i < segCount; i++) {
    const a = THREE.MathUtils.lerp(arcStart, arcEnd, i / (segCount - 1));
    const sx = Math.cos(a) * sofaRadius;
    const sz = Math.sin(a) * sofaRadius * 0.88;
    const segGroup = new THREE.Group();
    segGroup.position.set(sx, 0, sz);
    segGroup.rotation.y = -a + Math.PI / 2;

    // Plush seat cushion module
    const seatGeo = new THREE.BoxGeometry(0.96, 0.36, 0.88);
    const seat = new THREE.Mesh(seatGeo, mats.velvetRose);
    seat.position.set(0, 0.18, 0);
    seat.castShadow = true;
    seat.receiveShadow = true;
    segGroup.add(seat);

    // Rounded front lip bolster
    const lip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.17, 0.94, 14),
      mats.velvetRose
    );
    lip.rotation.z = Math.PI / 2;
    lip.position.set(0, 0.19, -0.4);
    lip.castShadow = true;
    lip.receiveShadow = true;
    segGroup.add(lip);

    // Tall curved backrest
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.52, 0.28), mats.velvetRose);
    back.position.set(0, 0.54, 0.35);
    back.castShadow = true;
    back.receiveShadow = true;
    segGroup.add(back);

    const backTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.98, 12),
      mats.velvetRose
    );
    backTop.rotation.z = Math.PI / 2;
    backTop.position.set(0, 0.8, 0.35);
    segGroup.add(backTop);

    // Alternating throw pillows
    if (i === 1 || i === 3 || i === 6 || i === 9) {
      const pillow = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.34, 0.16),
        i % 2 === 1 ? mats.velvetPillowDark : mats.boucle
      );
      pillow.position.set(0.06, 0.51, 0.12);
      pillow.rotation.set(-0.22, (i - 5) * 0.1, (i % 2 === 0 ? 1 : -1) * 0.14);
      pillow.castShadow = true;
      segGroup.add(pillow);
    }

    sofaGroup.add(segGroup);
  }

  // Draped charcoal throw blanket on right wing
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.62), mats.throwBlanket);
  blanket.position.set(1.25, 0.39, 1.05);
  blanket.rotation.set(0.18, -0.45, 0.08);
  blanket.castShadow = true;
  sofaGroup.add(blanket);

  // Soft plush rug under coffee table
  const loungeRug = new THREE.Mesh(
    new THREE.CylinderGeometry(1.9, 1.9, 0.025, 36),
    new THREE.MeshStandardMaterial({ color: 0x7d6b66, roughness: 0.98 })
  );
  loungeRug.position.set(0, 0.014, 0.15);
  loungeRug.receiveShadow = true;
  sofaGroup.add(loungeRug);

  // Walnut & tempered glass coffee table
  const tableGroup = new THREE.Group();
  tableGroup.position.set(-2.65, 0, 3.05);
  penthouseRoot.add(tableGroup);

  const glassTop = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.032, 0.84), mats.tableGlass);
  glassTop.position.y = 0.42;
  glassTop.receiveShadow = true;
  tableGroup.add(glassTop);

  // Wooden frame perimeter around glass
  addBox(tableGroup, 1.32, 0.045, 0.06, mats.walnut, 0, 0.42, 0.43);
  addBox(tableGroup, 1.32, 0.045, 0.06, mats.walnut, 0, 0.42, -0.43);
  addBox(tableGroup, 0.06, 0.045, 0.88, mats.walnut, 0.64, 0.42, 0);
  addBox(tableGroup, 0.06, 0.045, 0.88, mats.walnut, -0.64, 0.42, 0);
  // Lower shelf & legs
  addBox(tableGroup, 1.18, 0.035, 0.72, mats.walnut, 0, 0.14, 0);
  for (const [lx, lz] of [
    [-0.58, -0.36],
    [0.58, -0.36],
    [-0.58, 0.36],
    [0.58, 0.36],
  ]) {
    addBox(tableGroup, 0.055, 0.42, 0.055, mats.walnut, lx, 0.21, lz);
  }

  // Tabletop props: ceramic mug + steam plume, open book, cyan retro OLED deck, orchid
  const mug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.048, 0.11, 16),
    new THREE.MeshStandardMaterial({ color: 0xb99d88, roughness: 0.7 })
  );
  mug.position.set(-0.34, 0.49, 0.08);
  mug.castShadow = true;
  tableGroup.add(mug);

  const mugSteam = createSteamPlume({
    count: 14,
    radius: 0.045,
    height: 0.46,
    speed: 0.24,
    size: 0.09,
    opacity: 0.32,
  });
  mugSteam.position.set(-0.34, 0.54, 0.08);
  tableGroup.add(mugSteam);

  // Open book
  const bookL = addBox(tableGroup, 0.18, 0.02, 0.24, mats.boucle, -0.05, 0.448, 0.18, false);
  bookL.rotation.z = 0.08;
  const bookR = addBox(tableGroup, 0.18, 0.02, 0.24, mats.boucle, 0.12, 0.448, 0.18, false);
  bookR.rotation.z = -0.08;

  // Retro-futuristic glowing cyan tabletop deck (signature prop from pasted.png)
  addBox(tableGroup, 0.26, 0.055, 0.18, mats.bronze, 0.34, 0.46, -0.14);
  const deckScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.21, 0.04),
    new THREE.MeshBasicMaterial({ color: 0x62f2ff })
  );
  deckScreen.position.set(0.34, 0.465, -0.232);
  deckScreen.rotation.y = Math.PI;
  tableGroup.add(deckScreen);

  // Small potted orchid
  const orchidPot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.072, 0.11, 14),
    mats.pot
  );
  orchidPot.position.set(0.06, 0.49, -0.22);
  tableGroup.add(orchidPot);
  for (let p = 0; p < 5; p++) {
    const petal = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xe6a8be, roughness: 0.65 })
    );
    const ang = (p / 5) * Math.PI * 2;
    petal.position.set(0.06 + Math.cos(ang) * 0.045, 0.62 + (p % 2) * 0.04, -0.22 + Math.sin(ang) * 0.045);
    tableGroup.add(petal);
  }

  // Frosted glowing globe lamps on bench
  const benchGlobePositions = [
    [-5.85, 0.78, 4.95],
    [-4.35, 0.78, 5.5],
    [-0.1, 0.78, 5.5],
  ];
  for (const [gx, gy, gz] of benchGlobePositions) {
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 20), mats.globeLamp);
    globe.position.set(gx, gy, gz);
    penthouseRoot.add(globe);
  }

  // Helper: architectural indoor potted plant
  function addPlant(x, y, z, scale = 1.0) {
    const pg = new THREE.Group();
    pg.position.set(x, y, z);
    pg.scale.setScalar(scale);
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.18, 0.42, 16),
      mats.pot
    );
    pot.position.y = 0.21;
    pot.castShadow = true;
    pg.add(pot);
    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2 + (i % 2) * 0.22;
      const leaf = new THREE.Mesh(
        new THREE.ConeGeometry(0.12, 0.78, 5),
        mats.foliage
      );
      leaf.scale.set(1.0, 1.0, 0.22);
      leaf.position.set(Math.cos(ang) * 0.22, 0.62 + (i % 3) * 0.12, Math.sin(ang) * 0.22);
      leaf.rotation.set(Math.sin(ang) * 0.65, ang, -Math.cos(ang) * 0.65);
      leaf.castShadow = true;
      pg.add(leaf);
    }
    penthouseRoot.add(pg);
  }
  addPlant(-6.15, 0, 2.2, 1.12);
  addPlant(1.1, 0, 4.9, 1.25);
  addPlant(-2.85, 0, -5.25, 0.95);
  addPlant(0.75, 0, -2.55, 1.1);

  // =========================================================================
  // 4. ZONE 2 — FIRESIDE READING ALCOVE (Under West Mezzanine)
  // =========================================================================
  // Built-in lit walnut bookcase on West wall
  addBox(penthouseRoot, 0.42, 2.85, 2.65, mats.walnut, -6.78, 1.42, -3.65);
  for (let s = 0; s < 4; s++) {
    const sy = 0.55 + s * 0.62;
    addBox(penthouseRoot, 0.44, 0.04, 2.55, mats.walnut, -6.72, sy, -3.65);
    addBox(penthouseRoot, 0.025, 0.02, 2.4, mats.amberLed, -6.62, sy - 0.03, -3.65, false);
    // Decorative books cluster
    for (let b = 0; b < 5; b++) {
      const bh = 0.2 + ((s * 3 + b) % 3) * 0.055;
      addBox(
        penthouseRoot,
        0.18,
        bh,
        0.07 + (b % 2) * 0.025,
        b % 2 === 0 ? mats.boucle : mats.velvetPillowDark,
        -6.64,
        sy + bh / 2 + 0.02,
        -4.4 + b * 0.34 + (s % 2) * 0.14,
        false
      );
    }
  }

  // Arched coral-backlit gallery niche on North back wall
  addBox(penthouseRoot, 2.1, 2.95, 0.28, mats.plasterWarm, -4.6, 1.48, -5.85);
  const nicheHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.74, 28, 1, 0, Math.PI),
    mats.coveNeon
  );
  nicheHalo.position.set(-4.6, 1.85, -5.7);
  penthouseRoot.add(nicheHalo);

  if (artworkTex) {
    const artMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.12, 1.5),
      new THREE.MeshStandardMaterial({ map: artworkTex, roughness: 0.78 })
    );
    artMesh.position.set(-4.6, 1.62, -5.65);
    penthouseRoot.add(artMesh);
    addBox(penthouseRoot, 1.2, 1.58, 0.04, mats.walnut, -4.6, 1.62, -5.68);
  }

  // Two sculptural cream bouclé armchairs + round walnut side table
  function addBoucleChair(x, z, rotY) {
    const cg = new THREE.Group();
    cg.position.set(x, 0, z);
    cg.rotation.y = rotY;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.42, 0.38, 22), mats.boucle);
    base.position.y = 0.22;
    base.castShadow = true;
    cg.add(base);
    const back = new THREE.Mesh(
      new THREE.CylinderGeometry(0.47, 0.47, 0.44, 20, 1, false, -Math.PI * 0.65, Math.PI * 1.3),
      mats.boucle
    );
    back.position.set(0, 0.54, 0.04);
    back.castShadow = true;
    cg.add(back);
    penthouseRoot.add(cg);
  }
  addBoucleChair(-5.55, -2.15, 0.85);
  addBoucleChair(-4.0, -3.55, -0.55);

  const sideTable = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.045, 22),
    mats.walnut
  );
  sideTable.position.set(-4.95, 0.46, -2.95);
  sideTable.castShadow = true;
  penthouseRoot.add(sideTable);
  const sideLeg = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.16, 0.45, 16),
    mats.walnut
  );
  sideLeg.position.set(-4.95, 0.22, -2.95);
  penthouseRoot.add(sideLeg);

  // Standing brass globe floor lamp in alcove
  const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 1.75, 10), mats.brass);
  lampPole.position.set(-6.15, 0.88, -1.25);
  penthouseRoot.add(lampPole);
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 18), mats.globeLamp);
  lampBulb.position.set(-6.15, 1.82, -1.25);
  penthouseRoot.add(lampBulb);

  // =========================================================================
  // 5. ZONE 3 — WALNUT KITCHEN, WATERFALL ISLAND & DINING (East Lower)
  // =========================================================================
  // Back wall fluted walnut cabinetry
  addBox(penthouseRoot, 4.4, 2.7, 0.72, mats.flutedWalnut, 4.65, 1.35, -5.62);
  // Dark marble countertop + backsplash
  addBox(penthouseRoot, 4.45, 0.08, 0.78, mats.marble, 4.65, 0.96, -5.56);
  addBox(penthouseRoot, 4.42, 1.0, 0.06, mats.marble, 4.65, 1.48, -5.88);
  addBox(penthouseRoot, 4.1, 0.025, 0.04, mats.amberLed, 4.65, 1.98, -5.56, false);

  // East wall tall pantry + stove return
  addBox(penthouseRoot, 0.72, 2.7, 4.2, mats.flutedWalnut, 6.62, 1.35, -3.5);
  addBox(penthouseRoot, 0.8, 0.08, 4.25, mats.marble, 6.56, 0.96, -3.5);

  // Marble waterfall island + fluted walnut face
  addBox(penthouseRoot, 2.65, 0.94, 1.08, mats.flutedWalnut, 4.25, 0.47, -2.15);
  addBox(penthouseRoot, 2.82, 0.08, 1.18, mats.marble, 4.25, 0.96, -2.15);
  addBox(penthouseRoot, 0.1, 0.96, 1.18, mats.marble, 2.88, 0.48, -2.15);
  addBox(penthouseRoot, 0.1, 0.96, 1.18, mats.marble, 5.62, 0.48, -2.15);

  // Warm linear pendant bar above kitchen island
  const pendantBar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.035, 0.055), mats.amberLed);
  pendantBar.position.set(4.25, 2.38, -2.15);
  penthouseRoot.add(pendantBar);
  for (const px of [3.55, 4.95]) {
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.95, 6), mats.bronze);
    wire.position.set(px, 2.85, -2.15);
    penthouseRoot.add(wire);
  }

  // Three dusty-rose barstools tucked beside the island
  for (let i = 0; i < 3; i++) {
    const bx = 3.45 + i * 0.78;
    const stoolSeat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.2, 0.1, 16),
      mats.velvetRose
    );
    stoolSeat.position.set(bx, 0.68, -1.42);
    stoolSeat.castShadow = true;
    penthouseRoot.add(stoolSeat);
    const stoolLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.66, 8), mats.bronze);
    stoolLeg.position.set(bx, 0.33, -1.42);
    penthouseRoot.add(stoolLeg);
  }

  // Oval walnut dining table + 6 curved rose velvet chairs
  const diningGroup = new THREE.Group();
  diningGroup.position.set(3.95, 0, 2.1);
  penthouseRoot.add(diningGroup);
  const dTop = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, 0.06, 28), mats.walnut);
  dTop.scale.set(1.22, 1, 0.78);
  dTop.position.y = 0.76;
  dTop.castShadow = true;
  dTop.receiveShadow = true;
  diningGroup.add(dTop);
  for (const lx of [-0.62, 0.62]) {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.74, 16), mats.walnut);
    ped.position.set(lx, 0.37, 0);
    ped.castShadow = true;
    diningGroup.add(ped);
  }
  const chairOffsets = [
    [-0.68, -0.88, 0],
    [0.0, -0.96, 0],
    [0.68, -0.88, 0],
    [-0.68, 0.88, Math.PI],
    [0.0, 0.96, Math.PI],
    [0.68, 0.88, Math.PI],
  ];
  for (const [cx, cz, ry] of chairOffsets) {
    const ch = new THREE.Group();
    ch.position.set(cx, 0, cz);
    ch.rotation.y = ry;
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.08, 16), mats.velvetRose);
    seat.position.y = 0.45;
    ch.add(seat);
    const back = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.25, 0.34, 16, 1, false, Math.PI * 0.65, Math.PI * 0.7),
      mats.velvetRose
    );
    back.position.set(0, 0.66, -0.02);
    ch.add(back);
    for (const [flx, flz] of [
      [-0.14, -0.14],
      [0.14, -0.14],
      [-0.14, 0.14],
      [0.14, 0.14],
    ]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.015, 0.44, 6), mats.bronze);
      leg.position.set(flx, 0.22, flz);
      ch.add(leg);
    }
    diningGroup.add(ch);
  }

  // =========================================================================
  // 6. ZONE 4 — CENTERPIECE SWEEPING HELICAL WALNUT STAIRCASE
  // =========================================================================
  const stairGroup = new THREE.Group();
  penthouseRoot.add(stairGroup);

  const innerPts = [];
  const outerPts = [];
  for (let i = 0; i <= STAIR_CONFIG.steps; i++) {
    const a = i / STAIR_CONFIG.steps;
    const theta = THREE.MathUtils.lerp(STAIR_CONFIG.thetaStart, STAIR_CONFIG.thetaEnd, a);
    const y = THREE.MathUtils.lerp(STAIR_CONFIG.yStart, STAIR_CONFIG.yEnd, a);

    const pCenter = sampleStairPoint(a, 0);
    const tread = new THREE.Mesh(
      new THREE.BoxGeometry(STAIR_CONFIG.width, 0.085, 0.42),
      mats.walnut
    );
    tread.position.set(pCenter.x, y + 0.04, pCenter.z);
    tread.rotation.y = -theta;
    tread.castShadow = true;
    tread.receiveShadow = true;
    stairGroup.add(tread);

    // Warm amber under-tread LED edge strip
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(STAIR_CONFIG.width * 0.9, 0.022, 0.03),
      mats.amberLed
    );
    led.position.set(pCenter.x, y + 0.01, pCenter.z);
    led.rotation.y = -theta;
    stairGroup.add(led);

    innerPts.push(sampleStairPoint(a, -STAIR_CONFIG.width / 2 - 0.04).add(new THREE.Vector3(0, 0.56, 0)));
    outerPts.push(sampleStairPoint(a, STAIR_CONFIG.width / 2 + 0.04).add(new THREE.Vector3(0, 0.56, 0)));
  }

  // Sweeping cream-plaster balustrades flanking the helical stair
  const innerCurve = new THREE.CatmullRomCurve3(innerPts);
  const outerCurve = new THREE.CatmullRomCurve3(outerPts);
  const innerWall = new THREE.Mesh(
    new THREE.TubeGeometry(innerCurve, 44, 0.08, 8, false),
    mats.plaster
  );
  innerWall.scale.set(1, 1.0, 1);
  innerWall.castShadow = true;
  stairGroup.add(innerWall);

  const outerWall = new THREE.Mesh(
    new THREE.TubeGeometry(outerCurve, 44, 0.095, 8, false),
    mats.plaster
  );
  outerWall.castShadow = true;
  stairGroup.add(outerWall);

  // Lower sculptural plaster ribbons hugging the stair stringer
  const innerLowPts = innerPts.map((p) => p.clone().add(new THREE.Vector3(0, -0.45, 0)));
  const outerLowPts = outerPts.map((p) => p.clone().add(new THREE.Vector3(0, -0.45, 0)));
  stairGroup.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(innerLowPts), 40, 0.075, 8, false),
      mats.plasterWarm
    )
  );
  stairGroup.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(outerLowPts), 40, 0.085, 8, false),
      mats.plasterWarm
    )
  );

  // =========================================================================
  // 7. UPPER MEZZANINE SLAB (Y = 3.40m) & GLASS BALUSTRADES
  // =========================================================================
  // West wing (Night Studio): X: -7.0..-1.6, Z: -6.0..-0.45
  addBox(penthouseRoot, 5.4, 0.24, 5.55, mats.carpet, -4.3, 3.28, -3.22);
  // North central bridge & Master Suite: X: -1.6..+3.5, Z: -6.0..-1.95
  addBox(penthouseRoot, 5.1, 0.24, 4.05, mats.carpet, 0.95, 3.28, -3.98);
  // East wing (Spa Bath): X: +3.5..+7.0, Z: -6.0..+0.9
  addBox(penthouseRoot, 3.5, 0.24, 6.9, mats.marble, 5.25, 3.28, -2.55);

  // Clean travertine fascia bands along mezzanine edges overlooking atrium
  addBox(penthouseRoot, 5.4, 0.28, 0.14, mats.plaster, -4.3, 3.28, -0.42);
  addBox(penthouseRoot, 3.5, 0.28, 0.14, mats.plaster, 5.25, 3.28, 0.92);

  // Glass & bronze railings overlooking double-height Rain Lounge
  function addGlassRail(x, y, z, len, rotY = 0) {
    const rg = new THREE.Group();
    rg.position.set(x, y, z);
    rg.rotation.y = rotY;
    const pane = new THREE.Mesh(new THREE.BoxGeometry(len, 1.0, 0.04), mats.glassClear);
    pane.position.y = 0.52;
    rg.add(pane);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.06, 0.045, 0.08), mats.bronze);
    cap.position.y = 1.04;
    rg.add(cap);
    const posts = Math.max(2, Math.round(len / 1.55) + 1);
    for (let i = 0; i < posts; i++) {
      const px = -len / 2 + (i / (posts - 1)) * len;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.06, 0.065), mats.bronze);
      post.position.set(px, 0.53, 0);
      rg.add(post);
    }
    penthouseRoot.add(rg);
  }
  addGlassRail(-4.35, 3.4, -0.46, 5.15, 0);
  addGlassRail(2.25, 3.4, -1.96, 2.35, 0);
  addGlassRail(3.48, 3.4, -0.52, 2.85, Math.PI / 2);
  addGlassRail(5.25, 3.4, 0.88, 3.45, 0);

  // =========================================================================
  // 8. ZONE 5 — MEZZANINE NIGHT STUDIO (West Upper)
  // =========================================================================
  // Curved walnut L-desk facing upper rainy city window
  addBox(penthouseRoot, 0.85, 0.06, 3.1, mats.walnut, -6.2, 4.16, -2.95);
  addBox(penthouseRoot, 1.85, 0.06, 0.78, mats.walnut, -5.25, 4.16, -4.4);
  addBox(penthouseRoot, 0.72, 0.74, 0.14, mats.walnut, -6.2, 3.77, -1.52);
  addBox(penthouseRoot, 0.72, 0.74, 0.14, mats.walnut, -4.42, 3.77, -4.4);

  // Dual glowing creative-director monitors showing the user's Flow references!
  const mon1 = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.54),
    new THREE.MeshBasicMaterial({ map: refLoungeTex || undefined, color: refLoungeTex ? 0xffffff : 0xff98aa })
  );
  mon1.position.set(-6.05, 4.58, -2.35);
  mon1.rotation.y = Math.PI * 0.42;
  penthouseRoot.add(mon1);
  addBox(penthouseRoot, 0.99, 0.58, 0.04, mats.bronze, -6.09, 4.58, -2.35).rotation.y = Math.PI * 0.42;

  const mon2 = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.54),
    new THREE.MeshBasicMaterial({ map: refDollhouseTex || undefined, color: refDollhouseTex ? 0xffffff : 0x76b4ff })
  );
  mon2.position.set(-5.95, 4.58, -3.55);
  mon2.rotation.y = Math.PI * 0.6;
  penthouseRoot.add(mon2);
  addBox(penthouseRoot, 0.99, 0.58, 0.04, mats.bronze, -5.99, 4.58, -3.55).rotation.y = Math.PI * 0.6;

  // Dusty-rose studio task chair
  const studioChair = new THREE.Group();
  studioChair.position.set(-5.25, 3.4, -2.95);
  const scSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.25, 0.1, 16), mats.velvetRose);
  scSeat.position.y = 0.48;
  studioChair.add(scSeat);
  const scBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.1), mats.velvetRose);
  scBack.position.set(0.22, 0.78, 0);
  scBack.rotation.y = Math.PI / 2;
  studioChair.add(scBack);
  const scStem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.44, 8), mats.bronze);
  scStem.position.y = 0.24;
  studioChair.add(scStem);
  penthouseRoot.add(studioChair);

  // Floating studio shelves on North wall
  addBox(penthouseRoot, 1.8, 0.05, 0.34, mats.walnut, -4.6, 5.25, -5.78);
  addBox(penthouseRoot, 1.8, 0.05, 0.34, mats.walnut, -4.6, 5.75, -5.78);
  addBox(penthouseRoot, 1.65, 0.025, 0.04, mats.amberLed, -4.6, 5.21, -5.65, false);

  // =========================================================================
  // 9. ZONE 6 — ARCHED MASTER SUITE (Center Upper)
  // =========================================================================
  // Architectural partition pillars framing the arched master suite
  addBox(penthouseRoot, 0.22, 3.2, 3.8, mats.plaster, -2.15, 5.0, -4.0);
  addBox(penthouseRoot, 0.22, 3.2, 3.8, mats.plaster, 3.45, 5.0, -4.0);

  // Coral-pink recessed headboard halo on North wall
  const bedHalo = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.22, 32, 1, 0, Math.PI),
    mats.coveNeon
  );
  bedHalo.position.set(0.55, 4.78, -5.92);
  penthouseRoot.add(bedHalo);
  addBox(penthouseRoot, 2.38, 0.04, 0.05, mats.coveNeon, 0.55, 4.78, -5.92, false);

  // Plush dusty-rose platform bed
  addBox(penthouseRoot, 2.1, 0.42, 2.28, mats.velvetRose, 0.55, 3.61, -4.75);
  // Crisp cream duvet + folded rose throw
  addBox(penthouseRoot, 1.98, 0.22, 1.95, mats.boucle, 0.55, 3.92, -4.62);
  addBox(penthouseRoot, 2.02, 0.14, 0.65, mats.velvetRose, 0.55, 4.02, -3.95);
  // Pillows
  addBox(penthouseRoot, 0.72, 0.24, 0.42, mats.boucle, 0.12, 4.14, -5.45);
  addBox(penthouseRoot, 0.72, 0.24, 0.42, mats.boucle, 0.98, 4.14, -5.45);
  addBox(penthouseRoot, 1.98, 0.96, 0.18, mats.velvetRose, 0.55, 4.15, -5.82);

  // Warm bedside sconces
  for (const bx of [-0.95, 2.05]) {
    addBox(penthouseRoot, 0.52, 0.45, 0.42, mats.walnut, bx, 3.62, -5.55);
    const sconce = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), mats.globeLamp);
    sconce.position.set(bx, 4.02, -5.55);
    penthouseRoot.add(sconce);
  }

  // Diptych art frames above headboard
  if (artworkTex) {
    for (const ax of [0.15, 0.95]) {
      const f = new THREE.Mesh(
        new THREE.PlaneGeometry(0.58, 0.74),
        new THREE.MeshStandardMaterial({ map: artworkTex, roughness: 0.75 })
      );
      f.position.set(ax, 5.1, -5.89);
      penthouseRoot.add(f);
    }
  }

  // =========================================================================
  // 10. ZONE 7 — FLUTED-WALNUT & BLACK-MARBLE SPA BATH (East Upper)
  // =========================================================================
  // Raised Nero Marquina marble deck + fluted walnut wet wall
  addBox(penthouseRoot, 3.35, 0.18, 2.55, mats.marble, 5.25, 3.49, -0.45);
  addBox(penthouseRoot, 0.14, 3.2, 4.8, mats.flutedWalnut, 6.9, 5.0, -3.2);
  addBox(penthouseRoot, 3.4, 3.2, 0.14, mats.flutedWalnut, 5.25, 5.0, -5.85);

  // Sculptural oval black stone soaking tub with warm water glow & steam plume
  const tubGroup = new THREE.Group();
  tubGroup.position.set(4.85, 3.58, -0.35);
  penthouseRoot.add(tubGroup);

  const tubOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.85, 0.68, 28), mats.marble);
  tubOuter.scale.set(1.22, 1, 0.76);
  tubOuter.position.y = 0.34;
  tubOuter.castShadow = true;
  tubGroup.add(tubOuter);

  const tubWater = new THREE.Mesh(
    new THREE.CircleGeometry(0.84, 24),
    new THREE.MeshStandardMaterial({
      color: 0x3b4d5a,
      roughness: 0.08,
      metalness: 0.35,
      emissive: new THREE.Color(0x283642),
      emissiveIntensity: 0.45,
    })
  );
  tubWater.scale.set(1.2, 0.74, 1);
  tubWater.rotation.x = -Math.PI / 2;
  tubWater.position.y = 0.69;
  tubGroup.add(tubWater);

  const tubSteam = createSteamPlume({
    count: 26,
    radius: 0.52,
    height: 1.05,
    speed: 0.19,
    size: 0.32,
    opacity: 0.24,
  });
  tubSteam.position.y = 0.72;
  tubGroup.add(tubSteam);

  // Dual marble vanity along East wall + twin coral-backlit rounded mirrors
  addBox(penthouseRoot, 0.72, 0.86, 2.75, mats.walnut, 6.45, 3.83, -3.55);
  addBox(penthouseRoot, 0.78, 0.08, 2.82, mats.marble, 6.45, 4.28, -3.55);
  for (const mz of [-2.85, -4.25]) {
    const halo = new THREE.Mesh(
      new THREE.ShapeGeometry(makeRoundedRectShape(0.82, 1.18, 0.22)),
      mats.coveNeon
    );
    halo.rotation.y = -Math.PI / 2;
    halo.position.set(6.79, 5.18, mz);
    penthouseRoot.add(halo);

    const mirror = new THREE.Mesh(
      new THREE.ShapeGeometry(makeRoundedRectShape(0.7, 1.06, 0.18)),
      new THREE.MeshStandardMaterial({
        color: 0x8ea0b2,
        roughness: 0.08,
        metalness: 0.92,
      })
    );
    mirror.rotation.y = -Math.PI / 2;
    mirror.position.set(6.77, 5.18, mz);
    penthouseRoot.add(mirror);
  }

  // =========================================================================
  // 11. DOUBLE-HEIGHT CEILING & CORAL NEON COVES (Cutaway Group)
  // =========================================================================
  addBox(cutawayShell, 14.5, 0.22, 12.5, mats.plaster, 0, 6.65, 0, false);

  // Glowing coral cove loop hovering above the double-height Rain Lounge (signature shot from pasted.png)
  const coveOuterShape = makeRoundedRectShape(5.6, 4.4, 1.2);
  const coveHole = makeRoundedRectShape(5.2, 4.0, 1.05);
  coveOuterShape.holes.push(coveHole);
  const loungeCove = new THREE.Mesh(
    new THREE.ShapeGeometry(coveOuterShape),
    mats.coveNeon
  );
  loungeCove.rotation.x = Math.PI / 2;
  loungeCove.position.set(-2.75, 6.51, 2.9);
  cutawayShell.add(loungeCove);

  // Second lower coral cove loop tucked under the West/East mezzanine ceilings
  const alcoveCove = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.032, 8, 28),
    mats.coveNeon
  );
  alcoveCove.rotation.x = Math.PI / 2;
  alcoveCove.position.set(-4.6, 3.13, -3.1);
  penthouseRoot.add(alcoveCove);

  const kitchenCove = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.032, 8, 28),
    mats.coveNeon
  );
  kitchenCove.rotation.x = Math.PI / 2;
  kitchenCove.position.set(4.2, 3.13, -2.0);
  penthouseRoot.add(kitchenCove);

  // =========================================================================
  // 12. INTERACTIVE FLOOR WAYPOINT RINGS
  // =========================================================================
  const waypointMeshes = [];
  const ringMatBase = new THREE.MeshBasicMaterial({
    color: 0xff8da1,
    transparent: true,
    opacity: 0.52,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  for (const zone of ZONES) {
    const rGroup = new THREE.Group();
    rGroup.position.copy(zone.ringPos);

    const ring = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.37, 32), ringMatBase.clone());
    ring.rotation.x = -Math.PI / 2;
    ring.userData.zoneId = zone.id;
    rGroup.add(ring);

    const innerDot = new THREE.Mesh(
      new THREE.CircleGeometry(0.11, 20),
      new THREE.MeshBasicMaterial({
        color: 0xffe6eb,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    innerDot.rotation.x = -Math.PI / 2;
    innerDot.userData.zoneId = zone.id;
    rGroup.add(innerDot);

    // Invisible easier hit target disc
    const hitDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.55, 16),
      new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide })
    );
    hitDisc.rotation.x = -Math.PI / 2;
    hitDisc.userData.zoneId = zone.id;
    rGroup.add(hitDisc);

    penthouseRoot.add(rGroup);
    waypointMeshes.push({ zoneId: zone.id, group: rGroup, ring, innerDot, hitDisc });
  }

  // =========================================================================
  // 12B. LIVE 3D WORLD BROADCAST OLED SCREEN (Facing Rose Sofa Lounge)
  // =========================================================================
  let currentWorldEventKey = 'rain_divert';
  let podSpeedMult = WORLD_EVENTS.rain_divert.podSpeedMult;

  const tvCanvas = document.createElement('canvas');
  tvCanvas.width = 512;
  tvCanvas.height = 288;
  const tvCtx = tvCanvas.getContext('2d');
  const tvTex = new THREE.CanvasTexture(tvCanvas);
  tvTex.colorSpace = THREE.SRGBColorSpace;
  tvTex.anisotropy = 4;

  const tvGroup = new THREE.Group();
  tvGroup.position.set(0.35, 1.38, 3.85);
  tvGroup.rotation.y = -Math.PI * 0.84;
  penthouseRoot.add(tvGroup);

  // Sleek dark-bronze pedestal & walnut architectural bezel
  const tvStand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.36, 0.05, 24),
    mats.bronze
  );
  tvStand.position.y = -1.255;
  tvGroup.add(tvStand);
  const tvPole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.26, 14), mats.bronze);
  tvPole.position.y = -0.62;
  tvGroup.add(tvPole);

  const tvFrame = addBox(tvGroup, 1.62, 0.96, 0.055, mats.walnut, 0, 0, -0.025);
  tvFrame.castShadow = true;
  addBox(tvGroup, 1.54, 0.88, 0.02, mats.bronze, 0, 0, -0.004, false);
  const tvScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.48, 0.83),
    new THREE.MeshBasicMaterial({ map: tvTex })
  );
  tvScreen.position.set(0, 0, 0.012);
  tvGroup.add(tvScreen);

  // Subtle ambient screen glow strip underneath frame
  const tvGlow = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.02, 0.02),
    mats.amberLed
  );
  tvGlow.position.set(0, -0.49, 0.01);
  tvGroup.add(tvGlow);

  let lastTvDraw = -1;
  function drawTvFrame(time) {
    const ev = WORLD_EVENTS[currentWorldEventKey] || WORLD_EVENTS.rain_divert;
    const w = 512;
    const h = 288;

    // Background gradient
    const bg = tvCtx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0f1624');
    bg.addColorStop(1, '#1a1521');
    tvCtx.fillStyle = bg;
    tvCtx.fillRect(0, 0, w, h);

    // Subtle broadcast grid lines
    tvCtx.strokeStyle = 'rgba(255,255,255,0.05)';
    tvCtx.lineWidth = 1;
    for (let y = 40; y < h - 42; y += 34) {
      tvCtx.beginPath();
      tvCtx.moveTo(0, y);
      tvCtx.lineTo(w, y);
      tvCtx.stroke();
    }

    // Top live badge
    tvCtx.fillStyle = currentWorldEventKey === 'compute_surge' ? '#4d9fff' : '#ff5e7e';
    tvCtx.fillRect(22, 20, 148, 26);
    tvCtx.fillStyle = '#0e0f14';
    tvCtx.font = 'bold 12px Inter, sans-serif';
    tvCtx.fillText(ev.badge, 32, 37);

    // Clock timestamp
    const now = new Date();
    const ts = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    tvCtx.fillStyle = 'rgba(243,235,228,0.75)';
    tvCtx.font = '500 13px Inter, sans-serif';
    tvCtx.fillText(`SKYLINE DESK · ${ts}`, 346, 37);

    // Main headline
    tvCtx.fillStyle = '#f6efe9';
    tvCtx.font = 'bold 26px Inter, sans-serif';
    const words = ev.title.split(' ');
    const line1 = words.slice(0, 2).join(' ');
    const line2 = words.slice(2).join(' ');
    tvCtx.fillText(line1, 24, 108);
    if (line2) tvCtx.fillText(line2, 24, 140);

    // Animated signal waveform bars on right side
    const barCount = 16;
    for (let i = 0; i < barCount; i++) {
      const amp = 0.25 + 0.72 * Math.abs(Math.sin(time * 2.8 + i * 0.62));
      const bh = amp * 52;
      tvCtx.fillStyle = i % 3 === 0 ? 'rgba(255,110,134,0.88)' : 'rgba(243,235,228,0.58)';
      tvCtx.fillRect(344 + i * 9, 142 - bh, 5, bh);
    }

    // Subtle secondary line
    tvCtx.fillStyle = 'rgba(216,154,167,0.9)';
    tvCtx.font = '500 13px Inter, sans-serif';
    tvCtx.fillText('OUTSIDE WORLD FEED · EXTERIOR WINDOWS SYNCED', 24, 184);

    // Scrolling lower-third chyron ticker
    tvCtx.fillStyle = 'rgba(10,12,18,0.94)';
    tvCtx.fillRect(0, h - 46, w, 46);
    tvCtx.fillStyle = '#ff6e86';
    tvCtx.fillRect(0, h - 46, w, 3);
    tvCtx.fillStyle = '#f3ebe4';
    tvCtx.font = '600 14px Inter, sans-serif';
    const fullTicker = `${ev.ticker}   ${ev.ticker}   `;
    const textW = tvCtx.measureText(ev.ticker + '   ').width || 620;
    const offset = (time * 58) % textW;
    tvCtx.fillText(fullTicker, 16 - offset, h - 18);

    tvTex.needsUpdate = true;
  }
  drawTvFrame(0);

  // =========================================================================
  // 12C. PRIVATE SUB-FLOOR ELEVATOR PORTAL ("B1 · Agent Ops Floor")
  // =========================================================================
  const elevatorGroup = new THREE.Group();
  elevatorGroup.position.set(0.95, 0.0, -5.92);
  penthouseRoot.add(elevatorGroup);

  // Brushed bronze frame & twin flush doors
  addBox(elevatorGroup, 1.56, 2.52, 0.14, mats.bronze, 0, 1.26, 0, false);
  const doorMat = new THREE.MeshStandardMaterial({
    color: 0x3b302a,
    roughness: 0.34,
    metalness: 0.72,
  });
  addBox(elevatorGroup, 0.66, 2.38, 0.06, doorMat, -0.34, 1.19, 0.07, false);
  addBox(elevatorGroup, 0.66, 2.38, 0.06, doorMat, 0.34, 1.19, 0.07, false);
  // Warm vertical edge light reveal
  addBox(elevatorGroup, 0.03, 2.38, 0.03, mats.amberLed, -0.71, 1.19, 0.09, false);
  addBox(elevatorGroup, 0.03, 2.38, 0.03, mats.amberLed, 0.71, 1.19, 0.09, false);
  addBox(elevatorGroup, 1.44, 0.03, 0.03, mats.amberLed, 0, 2.41, 0.09, false);

  // Crisp CanvasTexture floor-indicator plaque above door
  const plaqueCanvas = document.createElement('canvas');
  plaqueCanvas.width = 512;
  plaqueCanvas.height = 96;
  const pCtx = plaqueCanvas.getContext('2d');
  pCtx.fillStyle = '#151216';
  pCtx.fillRect(0, 0, 512, 96);
  pCtx.strokeStyle = 'rgba(255,180,108,0.65)';
  pCtx.lineWidth = 3;
  pCtx.strokeRect(4, 4, 504, 88);
  pCtx.fillStyle = '#d89aa7';
  pCtx.font = 'bold 18px Inter, sans-serif';
  pCtx.textAlign = 'center';
  pCtx.fillText('P2 SUITE  ·  P1 LOUNGE', 256, 36);
  pCtx.fillStyle = '#ffcf99';
  pCtx.font = 'bold 21px Inter, sans-serif';
  pCtx.fillText('B1 AGENT OPS  [3 ACTIVE]', 256, 70);
  const plaqueTex = new THREE.CanvasTexture(plaqueCanvas);
  plaqueTex.colorSpace = THREE.SRGBColorSpace;
  const plaqueMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.36, 0.26),
    new THREE.MeshBasicMaterial({ map: plaqueTex })
  );
  plaqueMesh.position.set(0, 2.74, 0.085);
  elevatorGroup.add(plaqueMesh);

  // Interactive elevator hit plane
  const elevatorHitMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.62, 2.9),
    new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide })
  );
  elevatorHitMesh.position.set(0, 1.45, 0.14);
  elevatorHitMesh.userData.elevatorOps = true;
  elevatorGroup.add(elevatorHitMesh);

  // =========================================================================
  // 13. LIGHTING RIG
  // =========================================================================
  const hemiLight = new THREE.HemisphereLight(0x5c698a, 0x452d2a, 0.72);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffd2b8, 1.35);
  keyLight.position.set(7.5, 11.5, 6.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 32;
  keyLight.shadow.camera.left = -10;
  keyLight.shadow.camera.right = 10;
  keyLight.shadow.camera.top = 10;
  keyLight.shadow.camera.bottom = -10;
  keyLight.shadow.bias = -0.0008;
  scene.add(keyLight);

  const cityCoolLight = new THREE.DirectionalLight(0x7aa4e0, 0.9);
  cityCoolLight.position.set(-14, 6.5, 11);
  scene.add(cityCoolLight);

  // Interior warm & coral bounce lights
  const loungeCoralLight = new THREE.PointLight(0xff7b96, 10.5, 13, 1.5);
  loungeCoralLight.position.set(-2.6, 5.4, 2.8);
  scene.add(loungeCoralLight);

  const loungeWarmLight = new THREE.PointLight(0xffcc99, 8.2, 10, 1.6);
  loungeWarmLight.position.set(-2.6, 1.85, 2.5);
  scene.add(loungeWarmLight);

  const alcoveLight = new THREE.PointLight(0xffbe88, 6.5, 8, 1.6);
  alcoveLight.position.set(-4.6, 2.2, -3.1);
  scene.add(alcoveLight);

  const kitchenLight = new THREE.PointLight(0xffc996, 8.5, 10, 1.6);
  kitchenLight.position.set(4.1, 2.5, -1.5);
  scene.add(kitchenLight);

  const studioLight = new THREE.PointLight(0xffb4a2, 6.2, 8.5, 1.6);
  studioLight.position.set(-4.8, 5.2, -2.8);
  scene.add(studioLight);

  const suiteLight = new THREE.PointLight(0xff8ca2, 7.2, 9.5, 1.5);
  suiteLight.position.set(0.55, 5.3, -4.1);
  scene.add(suiteLight);

  const spaLight = new THREE.PointLight(0xffb69e, 7.4, 9.5, 1.5);
  spaLight.position.set(5.4, 5.4, -2.0);
  scene.add(spaLight);

  function setDollhouseCutaway(isCutaway) {
    cutawayShell.visible = !isCutaway;
    exteriorGroup.visible = !isCutaway;
  }

  function applyMood(moodKey, renderer, bloomPass) {
    const m = MOOD_PRESETS[moodKey] || MOOD_PRESETS.coral;
    mats.coveNeon.emissive.setHex(m.coveHex);
    mats.coveNeon.emissiveIntensity = m.coveIntensity;
    mats.amberLed.emissive.setHex(m.amberHex);
    mats.amberLed.emissiveIntensity = m.amberIntensity;
    hemiLight.color.setHex(m.hemiSky);
    hemiLight.groundColor.setHex(m.hemiGround);
    hemiLight.intensity = m.hemiIntensity;
    keyLight.color.setHex(m.keyHex);
    keyLight.intensity = m.keyIntensity;
    cityCoolLight.color.setHex(m.cityCoolHex);
    cityCoolLight.intensity = m.cityCoolIntensity;
    loungeCoralLight.color.setHex(m.fillHex);
    suiteLight.color.setHex(m.fillHex);
    rainGlassMat.uniforms.uTint.value.setHex(m.rainTint);
    scene.background = new THREE.Color(m.bgHex);
    if (scene.fog) {
      scene.fog.color.setHex(m.fogHex);
      scene.fog.density = m.fogDensity;
    }
    if (renderer) renderer.toneMappingExposure = m.exposure;
    if (bloomPass) bloomPass.strength = m.bloomStrength;
  }

  function setWorldEvent(eventKey) {
    const ev = WORLD_EVENTS[eventKey];
    if (!ev) return;
    currentWorldEventKey = eventKey;
    podSpeedMult = ev.podSpeedMult;
    towerMat.emissiveIntensity = ev.towerEmissive;
    if (panoMat) panoMat.color.setHex(ev.skyColor);
    drawTvFrame(lastTvDraw > 0 ? lastTvDraw : 0);
  }

  function getWorldEvent() {
    return {
      key: currentWorldEventKey,
      ...(WORLD_EVENTS[currentWorldEventKey] || WORLD_EVENTS.rain_divert),
    };
  }

  function update(time, activeZoneId) {
    rainGlassMat.uniforms.uTime.value = time;
    mugSteam.userData.updateSteam(time);
    tubSteam.userData.updateSteam(time);

    // Refresh TV news chyron & signal bars ~18 FPS
    if (time - lastTvDraw >= 0.055) {
      lastTvDraw = time;
      drawTvFrame(time);
    }

    // Subtle flying vehicles cruising past window mist (reactive to world broadcast)
    for (const pod of flyingPods) {
      const cfg = pod.userData;
      const span = 54;
      const raw = ((time * cfg.speed * podSpeedMult + cfg.offset) % span) - span / 2;
      pod.position.set(raw * cfg.dir, cfg.y + Math.sin(time * 0.4 + cfg.offset) * 0.25, cfg.z);
      pod.rotation.y = cfg.dir > 0 ? 0 : Math.PI;
    }

    // Gentle pulse on interactive floor waypoint rings
    for (const wp of waypointMeshes) {
      const isCurrent = wp.zoneId === activeZoneId;
      const pulse = 0.5 + 0.5 * Math.sin(time * 2.4 + wp.zoneId * 0.9);
      wp.ring.material.opacity = isCurrent ? 0.18 : 0.35 + pulse * 0.3;
      const s = isCurrent ? 0.85 : 0.96 + pulse * 0.1;
      wp.ring.scale.set(s, s, 1);
    }
  }

  return {
    mats,
    waypointHitMeshes: waypointMeshes.map((w) => w.hitDisc),
    elevatorHitMeshes: [elevatorHitMesh],
    setDollhouseCutaway,
    applyMood,
    setWorldEvent,
    getWorldEvent,
    update,
  };
}
