/**
 * Skyline Penthouse v3 — Dynamic World Simulation & Live CH 09 Broadcast Canvas
 * Self-contained ES module driving exterior skyline telemetry, custom user-authored
 * world events, and an animated 640x360 broadcast CanvasTexture surface.
 */

export const WORLD_EVENTS = {
  rain_divert: {
    key: 'rain_divert',
    title: 'SECTOR 4 SKYWAY DIVERTED',
    badge: 'LIVE · METRO DESK',
    category: 'TRANSIT',
    summary:
      'Heavy rain cell stalled over downtown ridge; autonomous spinner traffic rerouted past 60th-floor flight corridor.',
    ticker:
      'HEAVY RAIN CELL STALLS OVER DOWNTOWN · AUTONOMOUS SPINNER TRAFFIC REROUTED PAST PENTHOUSE RIDGE · COMMUTE DELAYS 14 MIN ·',
    windowTint: [0.76, 0.86, 1.04],
    rainSpeed: 1.05,
    trafficDensity: 1.2,
  },
  solar_bloom: {
    key: 'solar_bloom',
    title: 'ORBITAL MIRROR TEST LIVE',
    badge: 'BREAKING · WORLD',
    category: 'ORBITAL',
    summary:
      'Offshore orbital reflector array testing low-angle dawn bounce across the upper harbor cloud deck.',
    ticker:
      'UPPER CLOUD DECK ILLUMINATED OVER HARBOR · WARM ATMOSPHERIC REFLECTION EXPECTED UNTIL 02:00 · OBSERVATORIES REPORTING CLEAR TELEMETRY ·',
    windowTint: [1.16, 0.92, 0.76],
    rainSpeed: 0.5,
    trafficDensity: 0.75,
  },
  compute_surge: {
    key: 'compute_surge',
    title: 'AGENT GRID AT PEAK LOAD',
    badge: 'ALERT · GRID 09',
    category: 'INFRA',
    summary:
      'District autonomous compute clusters entering quiet cooling mode while non-essential tower facades dim.',
    ticker:
      'DISTRICT COMPUTE CLUSTERS ENTER QUIET COOLING MODE · NON-ESSENTIAL TOWER LIGHTING DIMMED · B1 PRIVATE CORE ISOLATED ON LOCAL RESERVE ·',
    windowTint: [0.58, 0.78, 1.14],
    rainSpeed: 1.35,
    trafficDensity: 1.3,
  },
  airship_regatta: {
    key: 'airship_regatta',
    title: 'STRATOSPHERE DRIFT PARADE',
    badge: 'LIVE · CULTURE',
    category: 'SKYLINE',
    summary:
      'Silent bioluminescent airships gliding past the bay towers for the solstice night exhibition.',
    ticker:
      'SOLSTICE LUMINOUS AIRSHIP CONVOY PASSING HARBOR RIDGE · ROOFTOP BALCONIES REPORTING FULL VISIBILITY ·',
    windowTint: [1.06, 0.82, 1.08],
    rainSpeed: 0.4,
    trafficDensity: 1.7,
  },
  market_flash: {
    key: 'market_flash',
    title: 'SYNTHETIC MEDIA INDEX SURGES',
    badge: 'DESK · MARKETS',
    category: 'ECONOMY',
    summary:
      'Overnight Pacific trading lifts autonomous studio & spatial robotics indices to record highs.',
    ticker:
      'AUTONOMOUS STUDIO & SPATIAL COMPUTE INDEX +8.4% IN OVERNIGHT TRADING · B1 RESEARCH DESK LOGGING BRIEF ·',
    windowTint: [0.88, 0.98, 0.94],
    rainSpeed: 0.85,
    trafficDensity: 1.0,
  },
  aurora_storm: {
    key: 'aurora_storm',
    title: 'GEOMAGNETIC AURORA RIBBONS',
    badge: 'WEATHER · HIGH ALT',
    category: 'SOLAR',
    summary:
      'Rare high-latitude geomagnetic substorm painting faint rose-violet ribbons above the rain clouds.',
    ticker:
      'HIGH-LATITUDE GEOMAGNETIC SUBSTORM REACHING UPPER CLOUD LAYER · ZERO IMPACT TO SHIELDED FIBER CORES ·',
    windowTint: [1.08, 0.78, 1.02],
    rainSpeed: 0.7,
    trafficDensity: 0.6,
  },
};

const TITLE_STOP_WORDS = new Set([
  'a',
  'an',
  'the',
  'some',
  'this',
  'that',
  'these',
  'those',
  'is',
  'are',
  'was',
  'were',
  'be',
  'being',
  'been',
  'there',
  'here',
  'just',
  'right',
  'now',
  'currently',
  'suddenly',
  'very',
  'really',
  'outside',
  'past',
  'near',
  'by',
  'around',
  'next',
  'to',
  'of',
  'in',
  'on',
  'at',
  'with',
  'from',
  'into',
  'through',
  'across',
  'our',
  'my',
  'your',
  'penthouse',
  'apartment',
  'window',
  'windows',
  'balcony',
]);

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function deriveBroadcastTitle(cleanPrompt, category) {
  const cleaned = cleanPrompt
    .replace(/['"]/g, '')
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .trim();

  const rawTokens = cleaned.split(/\s+/).filter(Boolean);
  if (rawTokens.length === 0) {
    return 'CUSTOM SKYLINE DISPATCH LIVE';
  }

  const meaningful = rawTokens.filter((w) => !TITLE_STOP_WORDS.has(w.toLowerCase()));
  let chosen = meaningful.length >= 2 ? meaningful.slice(0, 4) : rawTokens.slice(0, 4);

  // Keep title crisp (3-5 words, <= 34 chars so broadcast layout stays sharp)
  while (chosen.length > 3 && chosen.join(' ').length > 32) {
    chosen = chosen.slice(0, -1);
  }

  if (chosen.length === 1) {
    const suffixByCategory = {
      WEATHER: 'OVER HARBOR RIDGE',
      INFRA: 'ACROSS SECTOR 04',
      SOLAR: 'ABOVE CLOUD DECK',
      ALERT: 'ALERT IN SECTOR 04',
      CULTURE: 'OVER SKYLINE BAY',
      AIRSPACE: 'PASSING TOWER RIDGE',
      ECONOMY: 'MOVES NIGHT DESK',
      SKYLINE: 'OVER PENTHOUSE RIDGE',
    };
    return `${chosen[0].toUpperCase()} ${suffixByCategory[category] || 'OVER SKYLINE RIDGE'}`;
  }

  if (chosen.length === 2) {
    const twoWordSuffix = {
      WEATHER: 'CELL ACTIVE',
      INFRA: 'ALERT LIVE',
      SOLAR: 'IN UPPER SKY',
      ALERT: 'DISPATCH LIVE',
      CULTURE: 'OVER BAY',
      AIRSPACE: 'PASSING RIDGE',
      ECONOMY: 'FLASH LIVE',
      SKYLINE: 'SIGHTED LIVE',
    };
    return `${chosen.join(' ').toUpperCase()} ${twoWordSuffix[category] || 'LIVE NOW'}`;
  }

  return chosen.join(' ').toUpperCase();
}

function inferAtmosphereFromPrompt(lower) {
  let r = 0.9;
  let g = 0.93;
  let b = 1.05;
  let rainSpeed = 0.85;
  let trafficDensity = 1.05;
  let badge = 'LIVE · CUSTOM DESK';
  let category = 'SKYLINE';
  let telemetryNote = '60TH-FLOOR EXTERIOR SENSORS SYNCED';

  const has = (re) => re.test(lower);

  if (has(/\b(storm|typhoon|monsoon|downpour|torrent|thunder|lightning|hurricane|squall|gale|rain|rainstorm)\b/)) {
    r = 0.68;
    g = 0.82;
    b = 1.15;
    rainSpeed = 1.55;
    trafficDensity = 0.82;
    badge = 'WEATHER · STORM DESK';
    category = 'WEATHER';
    telemetryNote = 'HIGH-VELOCITY PRECIPITATION VECTOR LOCKED';
  }

  if (has(/\b(clear|calm|dry|still|starry|stars|moonlit|moonlight|no rain)\b/)) {
    rainSpeed = 0.22;
    telemetryNote = 'UPPER VISIBILITY CLEAR PAST HARBOR TOWERS';
  }

  if (has(/\b(blackout|outage|power|dark|dim|curfew|grid|lockdown|offline|shadow)\b/)) {
    r = 0.52;
    g = 0.66;
    b = 0.98;
    rainSpeed = Math.max(rainSpeed, 0.95);
    trafficDensity = 0.35;
    badge = 'ALERT · GRID 09';
    category = 'INFRA';
    telemetryNote = 'B1 PRIVATE RESERVE ISOLATED FROM DISTRICT GRID';
  }

  if (has(/\b(dawn|sunrise|sunset|sun|solar|golden|gold|amber|mirror|warm|daybreak|dusk)\b/)) {
    r = 1.18;
    g = 0.93;
    b = 0.74;
    rainSpeed = Math.min(rainSpeed, 0.45);
    trafficDensity = 0.88;
    badge = 'BREAKING · ORBITAL';
    category = 'SOLAR';
    telemetryNote = 'WARM LOW-ANGLE ATMOSPHERIC BOUNCE MEASURED';
  }

  if (has(/\b(fire|ember|flare|crimson|red|emergency|siren|alert|meteor|volcano|blaze|hazard)\b/)) {
    r = 1.2;
    g = 0.75;
    b = 0.66;
    trafficDensity = 1.35;
    badge = 'ALERT · METRO EMERGENCY';
    category = 'ALERT';
    telemetryNote = 'PRIORITY FLIGHT CORRIDORS CLEARED PAST SECTOR 4';
  }

  if (has(/\b(neon|holo|hologram|holographic|cyber|pink|magenta|violet|purple|festival|firework|fireworks|laser|concert|bioluminescent)\b/)) {
    r = 1.11;
    g = 0.8;
    b = 1.13;
    rainSpeed = Math.min(rainSpeed, 0.62);
    trafficDensity = 1.48;
    badge = 'LIVE · CULTURE DESK';
    category = 'CULTURE';
    telemetryNote = 'CHROMATIC FACADE & HOLOGRAM SCATTER DETECTED';
  }

  if (has(/\b(aurora|geomagnetic|ribbon|ribbons|cosmic|nebula|eclipse|orbit|orbital|comet)\b/)) {
    r = 1.07;
    g = 0.79;
    b = 1.08;
    rainSpeed = Math.min(rainSpeed, 0.6);
    trafficDensity = 0.7;
    badge = 'WEATHER · HIGH ALT';
    category = 'SOLAR';
    telemetryNote = 'UPPER MAGNETOSPHERE LUMINESCENCE CONFIRMED';
  }

  if (has(/\b(fog|mist|haze|snow|blizzard|frost|ice|cloud|clouds)\b/)) {
    r = (r + 0.92) * 0.5;
    g = (g + 0.99) * 0.5;
    b = (b + 1.12) * 0.5;
    rainSpeed = clamp(rainSpeed * 0.78, 0.35, 1.2);
    trafficDensity = Math.min(trafficDensity, 0.65);
    badge = 'WEATHER · SKYLINE';
    category = 'WEATHER';
    telemetryNote = 'LOW CLOUD CEILING WRAPPING 60TH-FLOOR GLASS';
  }

  if (has(/\b(blimp|airship|whale|ship|convoy|parade|drone|drones|fleet|spinner|spinners|traffic|regatta|dirigible|cruiser)\b/)) {
    trafficDensity = Math.max(trafficDensity, 1.65);
    rainSpeed = Math.min(rainSpeed, 0.65);
    if (category === 'SKYLINE') {
      badge = 'LIVE · AIRSPACE DESK';
      category = 'AIRSPACE';
    }
    telemetryNote = '60TH-FLOOR FLIGHT CORRIDOR TRACKING HEAVY VISUAL CONTACTS';
  }

  if (has(/\b(market|markets|index|stocks|trading|surge|rally|economy|crypto|robotics|compute)\b/)) {
    if (category === 'SKYLINE') {
      r = 0.86;
      g = 1.0;
      b = 0.94;
      badge = 'DESK · MARKETS';
      category = 'ECONOMY';
      telemetryNote = 'B1 RESEARCH DESK STREAMING OVERNIGHT TELEMETRY';
    }
  }

  return {
    windowTint: [
      Number(clamp(r, 0.48, 1.24).toFixed(2)),
      Number(clamp(g, 0.48, 1.24).toFixed(2)),
      Number(clamp(b, 0.48, 1.24).toFixed(2)),
    ],
    rainSpeed: Number(clamp(rainSpeed, 0.2, 1.8).toFixed(2)),
    trafficDensity: Number(clamp(trafficDensity, 0.25, 1.95).toFixed(2)),
    badge,
    category,
    telemetryNote,
  };
}

/**
 * Builds a rich custom broadcast event from any user-authored world prompt,
 * stores it at `WORLD_EVENTS.custom`, and returns it.
 */
export function createCustomWorldEvent(rawPrompt = '') {
  const clean = String(rawPrompt || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 240);

  const fallbackPrompt =
    clean || 'Unscheduled luminescent airship formation gliding past the 60th-floor skyline ridge';
  const atmos = inferAtmosphereFromPrompt(fallbackPrompt.toLowerCase());
  const title = deriveBroadcastTitle(fallbackPrompt, atmos.category);

  const sentenceBase = fallbackPrompt.charAt(0).toUpperCase() + fallbackPrompt.slice(1);
  const punctuated = /[.!?]$/.test(sentenceBase) ? sentenceBase : `${sentenceBase}.`;
  const summary =
    punctuated.length < 58
      ? `${punctuated} Live visual telemetry confirmed from 60th-floor skyline sensors.`
      : punctuated;

  const upperClause = fallbackPrompt
    .replace(/[.!?]+$/, '')
    .toUpperCase()
    .slice(0, 110);

  const ticker = `${title} · ${upperClause} · ${atmos.telemetryNote} · B1 WORLD SIM SYNC ACTIVE ·`;

  const customEvent = {
    key: 'custom',
    title,
    badge: atmos.badge,
    category: atmos.category,
    summary,
    ticker,
    windowTint: atmos.windowTint,
    rainSpeed: atmos.rainSpeed,
    trafficDensity: atmos.trafficDensity,
    prompt: fallbackPrompt,
  };

  WORLD_EVENTS.custom = customEvent;
  return customEvent;
}

function getCategoryAccent(event) {
  const cat = String(event?.category || 'SKYLINE').toUpperCase();
  switch (cat) {
    case 'ORBITAL':
    case 'SOLAR':
      return { hex: '#f6a95e', rgb: [246, 169, 94] };
    case 'INFRA':
      return { hex: '#5bb4ff', rgb: [91, 180, 255] };
    case 'CULTURE':
    case 'SKYLINE':
      return { hex: '#ec79b8', rgb: [236, 121, 184] };
    case 'ECONOMY':
      return { hex: '#54d9a8', rgb: [84, 217, 168] };
    case 'ALERT':
      return { hex: '#ff6c6c', rgb: [255, 108, 108] };
    case 'AIRSPACE':
      return { hex: '#c88cff', rgb: [200, 140, 255] };
    case 'TRANSIT':
    case 'WEATHER':
    default:
      return { hex: '#6fb8ff', rgb: [111, 184, 255] };
  }
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(ctx, text, maxWidth, maxLines) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        for (let j = i + 1; j < words.length; j += 1) {
          const restCandidate = `${current} ${words[j]}`;
          if (ctx.measureText(`${restCandidate}…`).width <= maxWidth) {
            current = restCandidate;
          } else {
            current = `${current}…`;
            break;
          }
        }
        break;
      }
    }
  }

  if (lines.length < maxLines && current) {
    lines.push(current);
  }
  return lines;
}

function formatClockHHMMSS() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

/**
 * Animated 640x360 Skyline Broadcast Renderer for Three.js `CanvasTexture`.
 */
export class WorldBroadcastCanvas {
  constructor({ width = 640, height = 360, fps = 20, canvas = null } = {}) {
    this.width = width;
    this.height = height;
    this.fps = fps;
    this._frameIntervalSec = 1 / Math.max(1, fps);
    this._lastDrawSec = -Infinity;
    this._prevRawTime = null;
    this._timeScale = null;
    this._lastEventSignature = '';

    // Pre-seeded radar blip tracks so contacts move smoothly across frames
    this._blips = [
      { baseAngle: 0.42, radius: 0.34, speed: 0.19, size: 2.5 },
      { baseAngle: 1.38, radius: 0.62, speed: -0.14, size: 2.8 },
      { baseAngle: 2.25, radius: 0.48, speed: 0.24, size: 2.2 },
      { baseAngle: 3.12, radius: 0.78, speed: 0.11, size: 3.0 },
      { baseAngle: 4.05, radius: 0.54, speed: -0.21, size: 2.4 },
      { baseAngle: 4.92, radius: 0.84, speed: 0.16, size: 2.6 },
      { baseAngle: 5.58, radius: 0.28, speed: -0.28, size: 2.1 },
      { baseAngle: 0.95, radius: 0.72, speed: 0.22, size: 2.3 },
    ];

    this.canvas =
      canvas || (typeof document !== 'undefined' ? document.createElement('canvas') : null);

    if (this.canvas) {
      this.canvas.width = this.width;
      this.canvas.height = this.height;
      this.ctx = this.canvas.getContext('2d');
      // Paint an initial crisp frame immediately while keeping _lastDrawSec = -Infinity
      // so the caller's first update() tick also returns true for CanvasTexture upload.
      this._renderFrame(0, WORLD_EVENTS.rain_divert, []);
    } else {
      this.ctx = null;
    }
  }

  _resolveSeconds(time) {
    if (typeof time === 'number' && Number.isFinite(time)) {
      if (this._timeScale === null && this._prevRawTime !== null) {
        const delta = Math.abs(time - this._prevRawTime);
        if (delta > 0) {
          this._timeScale = delta > 1.5 ? 0.001 : 1;
        }
      }
      this._prevRawTime = time;
      const scale = this._timeScale ?? (time > 10000 ? 0.001 : 1);
      return time * scale;
    }
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return now * 0.001;
  }

  /**
   * Updates the 640x360 broadcast canvas at ~20 FPS (or immediately on event change).
   * @returns {boolean} `true` when the canvas was redrawn (`CanvasTexture.needsUpdate = true`).
   */
  update(time = 0, activeEvent = WORLD_EVENTS.rain_divert, agentTasks = []) {
    if (!this.ctx) return false;

    const event =
      typeof activeEvent === 'string'
        ? WORLD_EVENTS[activeEvent] || WORLD_EVENTS.rain_divert
        : activeEvent || WORLD_EVENTS.rain_divert;

    const tSec = this._resolveSeconds(time);
    const tasks = Array.isArray(agentTasks) ? agentTasks : [];
    const activeCount = tasks.filter((t) => t && t.status !== 'completed').length;
    const signature = `${event.key || ''}|${event.title || ''}|${activeCount}`;

    const signatureChanged = signature !== this._lastEventSignature;
    if (!signatureChanged && Math.abs(tSec - this._lastDrawSec) < this._frameIntervalSec) {
      return false;
    }

    this._lastDrawSec = tSec;
    this._lastEventSignature = signature;
    this._renderFrame(tSec, event, tasks);
    return true;
  }

  _renderFrame(tSec, event, tasks) {
    const ctx = this.ctx;
    if (!ctx) return;

    const W = this.width;
    const H = this.height;
    const accent = getCategoryAccent(event);
    const [ar, ag, ab] = accent.rgb;
    const tint = Array.isArray(event.windowTint) ? event.windowTint : [0.86, 0.92, 1.04];

    ctx.save();

    // 1. Dark broadcast backdrop (#0d111b -> #17121e) + atmospheric tint bloom
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#0d111b');
    bgGrad.addColorStop(0.55, '#121320');
    bgGrad.addColorStop(1, '#17121e');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    const glowR = clamp(Math.round(tint[0] * 140), 50, 245);
    const glowG = clamp(Math.round(tint[1] * 130), 50, 235);
    const glowB = clamp(Math.round(tint[2] * 165), 60, 255);
    const atmosGlow = ctx.createRadialGradient(W * 0.72, H * 0.28, 12, W * 0.72, H * 0.28, 290);
    atmosGlow.addColorStop(0, `rgba(${glowR}, ${glowG}, ${glowB}, 0.16)`);
    atmosGlow.addColorStop(1, 'rgba(13, 17, 27, 0)');
    ctx.fillStyle = atmosGlow;
    ctx.fillRect(0, 0, W, H);

    // Subtle broadcast scanlines
    ctx.fillStyle = 'rgba(255, 255, 255, 0.016)';
    for (let y = 0; y < H; y += 4) {
      ctx.fillRect(0, y, W, 1);
    }

    // 2. Top Header (CH 09 · SKYLINE NIGHT DESK | Live Badge | HH:MM:SS)
    ctx.fillStyle = 'rgba(8, 11, 19, 0.84)';
    ctx.fillRect(0, 0, W, 44);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
    ctx.fillRect(0, 43, W, 1);

    // Channel dot + title
    ctx.beginPath();
    ctx.arc(24, 22, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = accent.hex;
    ctx.fill();

    ctx.font = '700 12.5px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#edf2fc';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('CH 09 · SKYLINE NIGHT DESK', 36, 22.5);

    // Live badge pill
    const badgeText = String(event.badge || 'LIVE · METRO DESK').toUpperCase();
    ctx.font = '700 10.5px "Inter", "Segoe UI", system-ui, sans-serif';
    const badgeTextW = ctx.measureText(badgeText).width;
    const badgeW = badgeTextW + 30;
    const badgeX = W - 108 - badgeW;
    const badgeY = 10;
    const badgeH = 24;

    drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 6);
    ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, 0.17)`;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, 0.55)`;
    ctx.stroke();

    const pulse = 0.5 + 0.5 * Math.sin(tSec * 5.2);
    ctx.beginPath();
    ctx.arc(badgeX + 12, badgeY + badgeH * 0.5, 3.3, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, ${(0.55 + pulse * 0.45).toFixed(2)})`;
    ctx.fill();

    ctx.fillStyle = '#f8faff';
    ctx.textAlign = 'left';
    ctx.fillText(badgeText, badgeX + 21, badgeY + badgeH * 0.5 + 0.5);

    // HH:MM:SS live clock
    ctx.font = '600 12.5px "JetBrains Mono", "SFMono-Regular", Consolas, monospace';
    ctx.fillStyle = '#b4c2dc';
    ctx.textAlign = 'right';
    ctx.fillText(formatClockHHMMSS(), W - 18, 22.5);

    // 3. Left Panel — Animated Radar / City Sector Grid
    const radarX = 16;
    const radarY = 54;
    const radarW = 196;
    const radarH = 194;

    drawRoundedRect(ctx, radarX, radarY, radarW, radarH, 10);
    ctx.fillStyle = 'rgba(9, 14, 24, 0.78)';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, 0.24)`;
    ctx.stroke();

    ctx.font = '600 9.5px "JetBrains Mono", "SFMono-Regular", Consolas, monospace';
    ctx.fillStyle = '#8fa3c7';
    ctx.textAlign = 'left';
    ctx.fillText('SEC-04 · 60F GRID', radarX + 12, radarY + 16);

    const density = Number(event.trafficDensity ?? 1.0);
    ctx.textAlign = 'right';
    ctx.fillStyle = accent.hex;
    ctx.fillText(`TRFC ${density.toFixed(1)}x`, radarX + radarW - 12, radarY + 16);

    const cx = radarX + radarW * 0.5;
    const cy = radarY + 109;
    const R = 68;

    // Subtle city sector matrix behind radar rings
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.clip();

    ctx.strokeStyle = 'rgba(130, 165, 220, 0.08)';
    ctx.lineWidth = 1;
    for (let gx = cx - R; gx <= cx + R; gx += 17) {
      ctx.beginPath();
      ctx.moveTo(gx, cy - R);
      ctx.lineTo(gx, cy + R);
      ctx.stroke();
    }
    for (let gy = cy - R; gy <= cy + R; gy += 17) {
      ctx.beginPath();
      ctx.moveTo(cx - R, gy);
      ctx.lineTo(cx + R, gy);
      ctx.stroke();
    }

    // Sweeping radar beam trail (stepped wedges for universal 2D canvas support)
    const sweepAngle = (tSec * 1.45) % (Math.PI * 2);
    const trailSteps = 12;
    const trailArc = 0.78;
    for (let i = 0; i < trailSteps; i += 1) {
      const a0 = sweepAngle - ((i + 1) / trailSteps) * trailArc;
      const a1 = sweepAngle - (i / trailSteps) * trailArc;
      const alpha = (1 - i / trailSteps) * 0.24;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R, a0, a1);
      ctx.closePath();
      ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, ${alpha.toFixed(3)})`;
      ctx.fill();
    }
    ctx.restore();

    // Concentric range circles & crosshairs
    ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, 0.22)`;
    ctx.lineWidth = 1;
    for (const frac of [0.36, 0.68, 1.0]) {
      ctx.beginPath();
      ctx.arc(cx, cy, R * frac, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(165, 190, 235, 0.14)';
    ctx.beginPath();
    ctx.moveTo(cx - R, cy);
    ctx.lineTo(cx + R, cy);
    ctx.moveTo(cx, cy - R);
    ctx.lineTo(cx, cy + R);
    ctx.stroke();

    // Leading radar scanline
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(sweepAngle) * R, cy + Math.sin(sweepAngle) * R);
    ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, 0.92)`;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Pulsing sky-corridor blips scaled by trafficDensity
    const visibleBlips = clamp(Math.round(4 + density * 2.5), 3, this._blips.length);
    for (let i = 0; i < visibleBlips; i += 1) {
      const blip = this._blips[i];
      const ang = blip.baseAngle + tSec * blip.speed * (0.7 + density * 0.35);
      const rad = R * blip.radius;
      const bx = cx + Math.cos(ang) * rad;
      const by = cy + Math.sin(ang) * rad;

      const normDiff =
        (((sweepAngle - (ang % (Math.PI * 2))) % (Math.PI * 2)) + Math.PI * 2) %
        (Math.PI * 2);
      const ping = Math.max(0, 1 - normDiff / 1.4);

      if (ping > 0.15) {
        ctx.beginPath();
        ctx.arc(bx, by, blip.size + ping * 4.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, ${(ping * 0.32).toFixed(2)})`;
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(bx, by, blip.size, 0, Math.PI * 2);
      ctx.fillStyle = ping > 0.2 ? '#ffffff' : accent.hex;
      ctx.fill();
    }

    // Center penthouse anchor diamond
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI * 0.25);
    ctx.fillStyle = '#ff857a';
    ctx.fillRect(-3, -3, 6, 6);
    ctx.restore();

    // Bottom radar footer telemetry
    const rainVal = Number(event.rainSpeed ?? 1.0);
    ctx.font = '500 9px "JetBrains Mono", "SFMono-Regular", Consolas, monospace';
    ctx.fillStyle = '#7e91b5';
    ctx.textAlign = 'left';
    ctx.fillText(`PRECIP ${rainVal.toFixed(2)}v`, radarX + 12, radarY + radarH - 11);
    ctx.textAlign = 'right';
    ctx.fillText('ALT 218M', radarX + radarW - 12, radarY + radarH - 11);

    // 4. Right Panel — Multi-line Wrapped Headline + Summary + Spectrum Bars
    const mainX = 224;
    const mainY = 54;
    const mainW = 400;
    const mainH = 194;

    drawRoundedRect(ctx, mainX, mainY, mainW, mainH, 10);
    ctx.fillStyle = 'rgba(13, 18, 30, 0.72)';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.stroke();

    // Left vertical accent bar inside story panel
    drawRoundedRect(ctx, mainX + 14, mainY + 15, 3.5, 118, 2);
    ctx.fillStyle = accent.hex;
    ctx.fill();

    // Category tag + desk telemetry
    const catText = String(event.category || 'SKYLINE').toUpperCase();
    ctx.font = '700 10px "JetBrains Mono", "SFMono-Regular", Consolas, monospace';
    ctx.fillStyle = accent.hex;
    ctx.textAlign = 'left';
    ctx.fillText(`DESK // ${catText}`, mainX + 28, mainY + 22);

    ctx.font = '500 9.5px "JetBrains Mono", "SFMono-Regular", Consolas, monospace';
    ctx.fillStyle = '#7f92b5';
    ctx.textAlign = 'right';
    ctx.fillText(
      `TINT ${tint.map((n) => Number(n).toFixed(2)).join('/')}`,
      mainX + mainW - 14,
      mainY + 22
    );

    // Wrapped Headline (up to 2 lines)
    const contentX = mainX + 28;
    const contentMaxW = mainW - 44;
    const headlineRaw = String(event.title || 'SECTOR 4 SKYWAY DIVERTED').toUpperCase();
    ctx.font =
      headlineRaw.length > 26
        ? '800 19px "Inter", "Segoe UI", system-ui, sans-serif'
        : '800 21px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#f6f8ff';
    ctx.textAlign = 'left';

    const titleLines = wrapTextLines(ctx, headlineRaw, contentMaxW, 2);
    let cursorY = mainY + 48;
    for (const line of titleLines) {
      ctx.fillText(line, contentX, cursorY);
      cursorY += 24;
    }

    // Wrapped Summary (up to 3 lines)
    ctx.font = '400 12.5px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#b9c5dc';
    const summaryText =
      event.summary ||
      'Live atmospheric & autonomous skyway telemetry streaming across the 60th-floor ridge.';
    const summaryLines = wrapTextLines(ctx, summaryText, contentMaxW, 3);
    cursorY += 4;
    for (const line of summaryLines) {
      ctx.fillText(line, contentX, cursorY);
      cursorY += 17.5;
    }

    // Animated Audio Spectrum Bars along bottom of right card
    const specBaseY = mainY + mainH - 14;
    ctx.font = '600 9px "JetBrains Mono", "SFMono-Regular", Consolas, monospace';
    ctx.fillStyle = '#7d90b3';
    ctx.textAlign = 'left';
    ctx.fillText('AUDIO FEED', contentX, specBaseY - 8);

    const barStartX = contentX + 74;
    const barCount = 30;
    const barW = 6;
    const barGap = 3.6;
    const maxBarH = 22;

    for (let i = 0; i < barCount; i += 1) {
      const wave1 = Math.sin(tSec * 6.4 + i * 0.55);
      const wave2 = Math.cos(tSec * 4.1 - i * 0.37);
      const wave3 = Math.sin(tSec * 9.3 + i * 1.13);
      const envelope = 0.45 + 0.55 * Math.sin((i / (barCount - 1)) * Math.PI);
      const norm = clamp((0.46 + 0.26 * wave1 + 0.18 * wave2 + 0.14 * wave3) * envelope, 0.14, 1);
      const bh = Math.max(3, norm * maxBarH);
      const bx = barStartX + i * (barW + barGap);

      ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, ${(0.38 + norm * 0.56).toFixed(2)})`;
      ctx.fillRect(bx, specBaseY - bh, barW, bh);

      // Crisp peak cap
      ctx.fillStyle = '#eef4ff';
      ctx.fillRect(bx, specBaseY - bh - 1.5, barW, 1.5);
    }

    // 5. Middle Strip — B1 OPS SYNC + Active Agent Task Count & Live Task Readout
    const opsX = 16;
    const opsY = 258;
    const opsW = W - 32;
    const opsH = 38;

    drawRoundedRect(ctx, opsX, opsY, opsW, opsH, 8);
    ctx.fillStyle = 'rgba(10, 17, 29, 0.88)';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(94, 214, 179, 0.26)';
    ctx.stroke();

    // Left emerald/cyan sync pill
    drawRoundedRect(ctx, opsX + 8, opsY + 7, 106, 24, 5);
    ctx.fillStyle = 'rgba(72, 212, 168, 0.16)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(opsX + 19, opsY + 19, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#52e0b2';
    ctx.fill();

    ctx.font = '700 10.5px "JetBrains Mono", "SFMono-Regular", Consolas, monospace';
    ctx.fillStyle = '#8ef0ce';
    ctx.textAlign = 'left';
    ctx.fillText('B1 OPS SYNC', opsX + 28, opsY + 19.5);

    const runningTasks = tasks.filter((t) => t && t.status !== 'completed');
    const completedTasks = tasks.filter((t) => t && t.status === 'completed');
    const countLabel =
      tasks.length > 0
        ? `${runningTasks.length} ACTIVE · ${completedTasks.length} DONE`
        : '3 DESKS STANDBY';

    ctx.font = '600 11px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#e5eefc';
    ctx.fillText(countLabel, opsX + 126, opsY + 19.5);

    const leadTask = runningTasks[0] || tasks[0] || null;
    if (leadTask && leadTask.title) {
      const assigneeTag = String(leadTask.assignee || 'B1').toUpperCase();
      const pct = clamp(Math.round(Number(leadTask.progress ?? 0)), 0, 100);
      const rawLead = `${assigneeTag}: ${leadTask.title}`;
      const clippedLead = rawLead.length > 34 ? `${rawLead.slice(0, 33)}…` : rawLead;

      ctx.font = '500 10.5px "Inter", "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#9db0cf';
      ctx.textAlign = 'right';
      ctx.fillText(`${clippedLead} (${pct}%)`, opsX + opsW - 74, opsY + 19.5);

      // Mini progress bar
      const pbX = opsX + opsW - 64;
      const pbY = opsY + 15;
      const pbW = 50;
      const pbH = 8;
      drawRoundedRect(ctx, pbX, pbY, pbW, pbH, 4);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.fill();

      drawRoundedRect(ctx, pbX, pbY, Math.max(4, (pbW * pct) / 100), pbH, 4);
      ctx.fillStyle = pct >= 100 ? '#52e0b2' : accent.hex;
      ctx.fill();
    } else {
      ctx.font = '500 10.5px "JetBrains Mono", "SFMono-Regular", Consolas, monospace';
      ctx.fillStyle = '#8398bb';
      ctx.textAlign = 'right';
      ctx.fillText('SUB-FLOOR CORE ISOLATED · NOMINAL', opsX + opsW - 14, opsY + 19.5);
    }

    // 6. Bottom Scrolling Chyron Ticker
    const tickY = 306;
    const tickH = H - tickY;

    ctx.fillStyle = '#080b13';
    ctx.fillRect(0, tickY, W, tickH);

    // Top glowing accent rule on chyron
    ctx.fillStyle = accent.hex;
    ctx.fillRect(0, tickY, W, 2);

    // Fixed left chyron label block
    const capW = 114;
    ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, 0.22)`;
    ctx.fillRect(0, tickY + 2, capW, tickH - 2);
    ctx.fillStyle = accent.hex;
    ctx.fillRect(capW - 2, tickY + 2, 2, tickH - 2);

    ctx.font = '800 11px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText('LIVE WIRE', capW * 0.5, tickY + tickH * 0.5 + 1);

    // Smooth seamless scrolling ticker copy
    const rawTicker = String(
      event.ticker ||
        'SKYLINE NIGHT DESK · LIVE TELEMETRY SYNCED ACROSS P1 LOUNGE, P2 SUITE & FLOOR B1 OPS ·'
    ).trim();
    const tickerUnit = rawTicker.endsWith('·') ? `${rawTicker}   ` : `${rawTicker} ·   `;

    ctx.save();
    ctx.beginPath();
    ctx.rect(capW + 8, tickY + 2, W - capW - 14, tickH - 2);
    ctx.clip();

    ctx.font = '600 12.5px "JetBrains Mono", "SFMono-Regular", Consolas, monospace';
    ctx.fillStyle = '#e7eefb';
    ctx.textAlign = 'left';

    const unitWidth = Math.max(240, ctx.measureText(tickerUnit).width);
    const scrollPx = (tSec * 66) % unitWidth;
    let drawX = capW + 14 - scrollPx;
    const textY = tickY + tickH * 0.5 + 1;

    while (drawX < W + unitWidth) {
      ctx.fillText(tickerUnit, drawX, textY);
      drawX += unitWidth;
    }
    ctx.restore();

    ctx.restore();
  }
}
