import * as THREE from 'three';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return { canvas, ctx: canvas.getContext('2d') };
}

function configureRepeat(tex, rx = 1, ry = 1, isColor = true) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = 4;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates cohesive high-res procedural PBR texture maps.
 */
export function createPenthouseTextures() {
  // 1. Dusty-rose brushed velvet
  const velvet = makeCanvas(512);
  const vRand = mulberry32(101);
  const vg = velvet.ctx.createLinearGradient(0, 0, 512, 512);
  vg.addColorStop(0, '#b57b84');
  vg.addColorStop(0.5, '#a86e77');
  vg.addColorStop(1, '#bd828b');
  velvet.ctx.fillStyle = vg;
  velvet.ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 12000; i++) {
    const x = vRand() * 512;
    const y = vRand() * 512;
    const l = 6 + vRand() * 14;
    const alpha = 0.03 + vRand() * 0.05;
    velvet.ctx.strokeStyle = vRand() > 0.5 ? `rgba(255,212,218,${alpha})` : `rgba(88,46,54,${alpha})`;
    velvet.ctx.beginPath();
    velvet.ctx.moveTo(x, y);
    velvet.ctx.lineTo(x + l, y + (vRand() - 0.5) * 4);
    velvet.ctx.stroke();
  }
  const velvetMap = configureRepeat(new THREE.CanvasTexture(velvet.canvas), 3, 3, true);

  // 2. Warm American walnut wood
  const walnut = makeCanvas(512);
  const wRand = mulberry32(202);
  walnut.ctx.fillStyle = '#5c3c2b';
  walnut.ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y++) {
    const wave = Math.sin(y * 0.065) * 14 + Math.sin(y * 0.017) * 24;
    const tone = Math.sin((y + wave) * 0.19) * 0.5 + 0.5;
    const r = Math.round(68 + tone * 42 + (wRand() - 0.5) * 8);
    const g = Math.round(42 + tone * 27 + (wRand() - 0.5) * 6);
    const b = Math.round(28 + tone * 18 + (wRand() - 0.5) * 5);
    walnut.ctx.fillStyle = `rgb(${r},${g},${b})`;
    walnut.ctx.fillRect(0, y, 512, 1);
  }
  for (let i = 0; i < 420; i++) {
    const y = wRand() * 512;
    walnut.ctx.fillStyle = `rgba(30,17,11,${0.08 + wRand() * 0.14})`;
    walnut.ctx.fillRect(0, y, 512, 1 + wRand() * 1.4);
  }
  const walnutMap = configureRepeat(new THREE.CanvasTexture(walnut.canvas), 2, 2, true);

  // 3. Fluted walnut slat color + normal map
  const flutedCol = makeCanvas(512);
  const flutedNorm = makeCanvas(512);
  const slats = 24;
  const slatW = 512 / slats;
  for (let s = 0; s < slats; s++) {
    const x0 = s * slatW;
    const grad = flutedCol.ctx.createLinearGradient(x0, 0, x0 + slatW, 0);
    grad.addColorStop(0.0, '#2a1a12');
    grad.addColorStop(0.18, '#6c4732');
    grad.addColorStop(0.5, '#7e553d');
    grad.addColorStop(0.82, '#5a3a28');
    grad.addColorStop(1.0, '#24160f');
    flutedCol.ctx.fillStyle = grad;
    flutedCol.ctx.fillRect(x0, 0, slatW + 1, 512);

    const nGrad = flutedNorm.ctx.createLinearGradient(x0, 0, x0 + slatW, 0);
    nGrad.addColorStop(0.0, 'rgb(40,128,160)');
    nGrad.addColorStop(0.22, 'rgb(80,128,220)');
    nGrad.addColorStop(0.5, 'rgb(128,128,255)');
    nGrad.addColorStop(0.78, 'rgb(176,128,220)');
    nGrad.addColorStop(1.0, 'rgb(216,128,160)');
    flutedNorm.ctx.fillStyle = nGrad;
    flutedNorm.ctx.fillRect(x0, 0, slatW + 1, 512);
  }
  // Fine vertical wood grain
  const fRand = mulberry32(303);
  for (let i = 0; i < 650; i++) {
    flutedCol.ctx.fillStyle = `rgba(34,18,10,${0.05 + fRand() * 0.08})`;
    flutedCol.ctx.fillRect(fRand() * 512, 0, 1, 512);
  }
  const flutedWalnutMap = configureRepeat(new THREE.CanvasTexture(flutedCol.canvas), 2, 1, true);
  const flutedWalnutNormal = configureRepeat(new THREE.CanvasTexture(flutedNorm.canvas), 2, 1, false);

  // 4. Warm travertine cream plaster
  const plaster = makeCanvas(512);
  const pRand = mulberry32(404);
  plaster.ctx.fillStyle = '#c8bab0';
  plaster.ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 450; i++) {
    const x = pRand() * 512;
    const y = pRand() * 512;
    const rad = 18 + pRand() * 64;
    const rg = plaster.ctx.createRadialGradient(x, y, 2, x, y, rad);
    const bright = pRand() > 0.45;
    rg.addColorStop(0, bright ? 'rgba(228,215,204,0.09)' : 'rgba(136,120,108,0.09)');
    rg.addColorStop(1, 'rgba(200,186,176,0)');
    plaster.ctx.fillStyle = rg;
    plaster.ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const plasterBump = makeCanvas(512);
  plasterBump.ctx.fillStyle = '#808080';
  plasterBump.ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8000; i++) {
    const v = Math.round(108 + pRand() * 44);
    plasterBump.ctx.fillStyle = `rgb(${v},${v},${v})`;
    plasterBump.ctx.fillRect(pRand() * 512, pRand() * 512, 2 + pRand() * 4, 2 + pRand() * 4);
  }
  const plasterMap = configureRepeat(new THREE.CanvasTexture(plaster.canvas), 3, 2, true);
  const plasterBumpMap = configureRepeat(new THREE.CanvasTexture(plasterBump.canvas), 3, 2, false);

  // 5. Plush taupe loop-pile carpet
  const carpet = makeCanvas(512);
  const cRand = mulberry32(505);
  carpet.ctx.fillStyle = '#88746d';
  carpet.ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 18000; i++) {
    const x = cRand() * 512;
    const y = cRand() * 512;
    const light = cRand() > 0.5;
    carpet.ctx.fillStyle = light ? 'rgba(176,154,144,0.12)' : 'rgba(72,58,54,0.14)';
    carpet.ctx.fillRect(x, y, 2 + cRand() * 3, 2 + cRand() * 3);
  }
  const carpetMap = configureRepeat(new THREE.CanvasTexture(carpet.canvas), 6, 5, true);

  // 6. Nero Marquina dark veined marble
  const marble = makeCanvas(512);
  const mRand = mulberry32(606);
  marble.ctx.fillStyle = '#1b1d22';
  marble.ctx.fillRect(0, 0, 512, 512);
  for (let v = 0; v < 26; v++) {
    let x = mRand() * 512;
    let y = mRand() * 512;
    const angleBase = 0.55 + (mRand() - 0.5) * 0.8;
    marble.ctx.beginPath();
    marble.ctx.moveTo(x, y);
    for (let s = 0; s < 22; s++) {
      const ang = angleBase + (mRand() - 0.5) * 0.65;
      x += Math.cos(ang) * (12 + mRand() * 18);
      y += Math.sin(ang) * (12 + mRand() * 18);
      marble.ctx.lineTo(x, y);
    }
    marble.ctx.strokeStyle =
      mRand() > 0.35
        ? `rgba(218,214,210,${0.08 + mRand() * 0.22})`
        : `rgba(182,158,142,${0.08 + mRand() * 0.14})`;
    marble.ctx.lineWidth = 0.7 + mRand() * 2.0;
    marble.ctx.stroke();
  }
  const marbleMap = configureRepeat(new THREE.CanvasTexture(marble.canvas), 2, 2, true);

  // 7. Procedural glowing city building facade windows
  const cityWin = makeCanvas(256);
  const cwRand = mulberry32(707);
  cityWin.ctx.fillStyle = '#0e131e';
  cityWin.ctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 28; row++) {
    for (let col = 0; col < 14; col++) {
      const lit = cwRand() > 0.58;
      if (!lit) continue;
      const warm = cwRand() > 0.22;
      cityWin.ctx.fillStyle = warm
        ? `rgba(255,${190 + Math.floor(cwRand() * 45)},${120 + Math.floor(cwRand() * 55)},${0.45 + cwRand() * 0.5})`
        : `rgba(165,205,255,${0.32 + cwRand() * 0.4})`;
      cityWin.ctx.fillRect(col * 18 + 3, row * 9 + 2, 11, 5);
    }
  }
  const cityWinMap = configureRepeat(new THREE.CanvasTexture(cityWin.canvas), 1, 2, true);

  return {
    velvetMap,
    walnutMap,
    flutedWalnutMap,
    flutedWalnutNormal,
    plasterMap,
    plasterBumpMap,
    carpetMap,
    marbleMap,
    cityWinMap,
  };
}

/**
 * Custom animated Rain-on-Glass ShaderMaterial for panoramic penthouse windows.
 */
export function createRainGlassMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uTint: { value: new THREE.Color('#ff7b94') },
      uTintStrength: { value: 0.16 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uTint;
      uniform float uTintStrength;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float rainStreak(vec2 uv, float speed, float cols, float seed) {
        vec2 p = vec2(uv.x * cols + seed, uv.y * 1.4 + uTime * speed);
        vec2 id = floor(p);
        vec2 gv = fract(p) - 0.5;
        float h = hash21(id + seed);
        float active = step(0.52, h);
        float xOff = (h - 0.5) * 0.65;
        float wobble = sin(uv.y * 18.0 + h * 40.0) * 0.04;
        float dX = abs(gv.x - xOff - wobble);
        float head = smoothstep(0.46, 0.30, gv.y) * smoothstep(-0.48, 0.25, gv.y);
        float drop = smoothstep(0.08, 0.0, length(vec2((gv.x - xOff - wobble) * 1.4, (gv.y - 0.32) * 2.1)));
        float line = smoothstep(0.032, 0.0, dX) * head * 0.65;
        return active * (line + drop * 1.1);
      }

      void main() {
        vec2 uv = vec2(vWorldPos.x * 0.25 + vWorldPos.z * 0.25, vWorldPos.y * 0.36);

        float layerA = rainStreak(uv, 0.36, 16.0, 1.7);
        float layerB = rainStreak(uv * vec2(1.25, 1.0), 0.24, 24.0, 9.3);
        float staticDots = 0.0;
        vec2 dg = fract(uv * vec2(32.0, 26.0)) - 0.5;
        vec2 did = floor(uv * vec2(32.0, 26.0));
        float dh = hash21(did);
        if (dh > 0.78) {
          float sparkle = smoothstep(0.11, 0.02, length(dg));
          staticDots = sparkle * (0.45 + 0.35 * sin(uTime * 1.2 + dh * 30.0));
        }

        float rain = clamp(layerA * 0.9 + layerB * 0.65 + staticDots * 0.32, 0.0, 1.0);

        // Soft curved neon interior reflection band near top of glass
        float topReflect = smoothstep(0.55, 0.96, vUv.y) * (0.55 + 0.45 * sin(vWorldPos.x * 0.7 + 0.4));
        vec3 baseTint = vec3(0.11, 0.14, 0.20);
        vec3 col = mix(baseTint, uTint * 1.35, clamp(topReflect * 0.85, 0.0, 0.8));
        col += vec3(0.76, 0.84, 0.98) * rain * 0.85;
        col += uTint * rain * 0.25;

        // Fresnel-inspired glass presence without obscuring the skyline
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - abs(dot(normalize(vWorldNormal), viewDir)), 2.5);
        float alpha = clamp(0.065 + fresnel * 0.14 + rain * 0.28 + topReflect * uTintStrength, 0.0, 0.52);

        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Lightweight animated soft steam particle plume (for coffee mug & spa bath).
 */
export function createSteamPlume({
  count = 20,
  radius = 0.06,
  height = 0.55,
  speed = 0.22,
  size = 0.11,
  opacity = 0.35,
} = {}) {
  const texCanvas = document.createElement('canvas');
  texCanvas.width = 64;
  texCanvas.height = 64;
  const ctx = texCanvas.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,248,244,0.9)');
  g.addColorStop(0.5, 'rgba(240,228,224,0.35)');
  g.addColorStop(1, 'rgba(240,228,224,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const spriteTex = new THREE.CanvasTexture(texCanvas);

  const positions = new Float32Array(count * 3);
  const seeds = [];
  for (let i = 0; i < count; i++) {
    const phase = i / count;
    const angle = Math.random() * Math.PI * 2;
    const r = Math.random() * radius;
    seeds.push({ phase, angle, r, drift: 0.4 + Math.random() * 0.7 });
    positions[i * 3] = Math.cos(angle) * r;
    positions[i * 3 + 1] = phase * height;
    positions[i * 3 + 2] = Math.sin(angle) * r;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    map: spriteTex,
    size,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });

  const points = new THREE.Points(geo, mat);
  points.userData.updateSteam = (time) => {
    const attr = geo.attributes.position;
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      const p = (s.phase + time * speed * s.drift) % 1.0;
      const sway = Math.sin(time * 0.9 + s.angle * 2.0 + p * 3.0) * (radius * 1.15 * p);
      attr.setXYZ(
        i,
        Math.cos(s.angle) * s.r * (0.6 + p * 0.9) + sway,
        p * height,
        Math.sin(s.angle) * s.r * (0.6 + p * 0.9) + sway * 0.6
      );
    }
    attr.needsUpdate = true;
  };
  return points;
}
