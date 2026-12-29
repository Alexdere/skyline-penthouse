/**
 * Single source of truth for the Skyline Penthouse 1:1 meter-scale floorplan,
 * traced directly from dollhouse.jpg & rain_lounge.jpg.
 * Shared across Direction 1 (Gaussian Splats), Direction 2 (360 Nodes), and Direction 3 (Cycles Archviz).
 */

export const EYE_HEIGHT = 1.62;

export const BLUEPRINT = {
  footprint: {
    xMin: -7.6,
    xMax: 8.4,
    zMin: -5.2,
    zMax: 5.4,
  },
  levels: {
    b1: { y: -4.0, ceilingY: -0.6, label: 'Floor B1 · Agent Ops' },
    p1: { y: 0.0, ceilingY: 7.0, label: 'P1 · Main Sanctuary' },
    p2: { y: 3.4, ceilingY: 7.0, label: 'P2 · Mezzanine Suite' },
  },
  sweepingStairs: {
    treadCount: 18,
    treadWidth: 1.45,
    start: { x: 2.2, y: 0.0, z: 3.5 },
    mid: { x: 3.3, y: 1.7, z: 1.5 },
    end: { x: 1.5, y: 3.4, z: -0.6 },
  },
  rooms: {
    rain_lounge:      { label: 'Rain Lounge',      floor: 'p1', x: -3.2, y: 0.0,  z: 2.6,  yaw: 0.65 },
    reading_alcove:   { label: 'Reading Alcove',   floor: 'p1', x: -4.4, y: 0.0,  z: -2.4, yaw: 0.15 },
    kitchen_bar:      { label: 'Kitchen & Dining', floor: 'p1', x: 0.4,  y: 0.0,  z: -2.6, yaw: -0.2 },
    sweeping_stairs:  { label: 'Sweeping Stairs',  floor: 'p1', x: 2.6,  y: 0.85, z: 2.3,  yaw: 0.45 },
    elevator_foyer:   { label: 'Elevator Foyer',   floor: 'p1', x: 6.4,  y: 0.0,  z: 1.8,  yaw: -1.4 },
    night_studio:     { label: 'Night Studio',     floor: 'p2', x: -3.8, y: 3.4,  z: -2.6, yaw: 0.2 },
    master_suite:     { label: 'Master Suite',     floor: 'p2', x: 0.4,  y: 3.4,  z: -2.4, yaw: 0.05 },
    mezzanine_bridge: { label: 'Mezzanine Bridge', floor: 'p2', x: 3.6,  y: 3.4,  z: 0.4,  yaw: -1.2 },
    spa_bath:         { label: 'Spa Bath',         floor: 'p2', x: 6.6,  y: 3.4,  z: -0.8, yaw: -1.3 },
    agent_ops:        { label: 'Agent Ops',        floor: 'b1', x: -3.4, y: -4.0, z: 0.6,  yaw: 0.3 },
    b1_holo_room:     { label: 'B1 World Sim',     floor: 'b1', x: 0.8,  y: -4.0, z: 1.6,  yaw: 0.0 },
    b1_server_lounge: { label: 'B1 Lounge',        floor: 'b1', x: 5.4,  y: -4.0, z: -1.2, yaw: 0.2 },
  },
};

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Quadratic Bézier centerline of the sweeping S-ribbon travertine staircase
 * from P1 (2.2, 0.0, 3.5) curving up to P2 landing (1.5, 3.4, -0.6).
 */
export function sampleSweepStair(t) {
  const s = clamp(t, 0, 1);
  const u = 1 - s;
  const p0 = BLUEPRINT.sweepingStairs.start;
  // Control point pushes the curve gracefully outward toward +X matching dollhouse.jpg
  const cx = 4.65;
  const cz = 1.6;
  const p2 = BLUEPRINT.sweepingStairs.end;
  const x = u * u * p0.x + 2 * u * s * cx + s * s * p2.x;
  const z = u * u * p0.z + 2 * u * s * cz + s * s * p2.z;
  const y = s * 3.4;
  // Tangent for tread orientation
  const tx = 2 * u * (cx - p0.x) + 2 * s * (p2.x - cx);
  const tz = 2 * u * (cz - p0.z) + 2 * s * (p2.z - cz);
  const len = Math.hypot(tx, tz) || 1;
  return { x, y, z, tx: tx / len, tz: tz / len, angle: Math.atan2(tx, tz) };
}

/**
 * Finds the closest parameter t ∈ [0..1] on the sweeping stair curve to (x, z).
 */
export function closestSweepStairParam(x, z) {
  let bestT = 0;
  let bestDist = Infinity;
  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const pt = sampleSweepStair(t);
    const d = Math.hypot(x - pt.x, z - pt.z);
    if (d < bestDist) {
      bestDist = d;
      bestT = t;
    }
  }
  return { t: bestT, dist: bestDist, point: sampleSweepStair(bestT) };
}

/**
 * Exact 1:1 floor, wall, curved bay, sweeping-stair & P2 mezzanine collision solver.
 */
export function resolveBlueprintWalk(prevPos, nextPos) {
  const px = Number.isFinite(prevPos?.x) ? prevPos.x : -3.2;
  const py = Number.isFinite(prevPos?.y) ? prevPos.y : 0.0;
  const pz = Number.isFinite(prevPos?.z) ? prevPos.z : 2.6;

  let x = Number.isFinite(nextPos?.x) ? nextPos.x : px;
  let y = Number.isFinite(nextPos?.y) ? nextPos.y : py;
  let z = Number.isFinite(nextPos?.z) ? nextPos.z : pz;

  const explicitJump = Number.isFinite(nextPos?.y) && Math.abs(nextPos.y - py) > 1.3;
  const refY = explicitJump ? nextPos.y : py;

  // Floor B1 (y = -4.0m)
  if (refY < -1.8) {
    return {
      x: clamp(x, -6.2, 7.6),
      y: -4.0,
      z: clamp(z, -4.4, 4.4),
      floor: 'b1',
    };
  }

  // Sweeping S-curve travertine staircase between P1 (y=0.0) and P2 (y=3.4)
  const stairHit = closestSweepStairParam(x, z);
  const wasOnStairs = !explicitJump && py > 0.08 && py < 3.32;
  if (stairHit.dist < 1.05 || (wasOnStairs && stairHit.dist < 1.45)) {
    const stairY = stairHit.point.y;
    if (wasOnStairs || Math.abs(stairY - refY) < 0.95) {
      let outX = x;
      let outZ = z;
      if (stairHit.dist > 0.78 && stairY > 0.25 && stairY < 3.15) {
        const ratio = 0.78 / stairHit.dist;
        outX = stairHit.point.x + (x - stairHit.point.x) * ratio;
        outZ = stairHit.point.z + (z - stairHit.point.z) * ratio;
      }
      return {
        x: outX,
        y: stairY,
        z: outZ,
        floor: stairY > 2.0 ? 'p2' : 'p1',
      };
    }
  }

  // P2 Mezzanine Suite (L-shaped deck: North Wing x ∈ [-6.8, 8.0], z ∈ [-4.8, -0.5]
  // + East Bridge/Spa x ∈ [2.2, 8.0], z ∈ [-4.8, 3.2])
  if (refY > 2.15) {
    x = clamp(x, -6.8, 7.9);
    z = clamp(z, -4.8, 3.2);
    // Keep walker behind the glass mezzanine balustrade overlooking double-height Rain Lounge
    if (x < 2.2 && z > -0.55) {
      if (px >= 2.15) x = 2.2;
      else z = -0.55;
    }
    return { x, y: 3.4, z, floor: 'p2' };
  }

  // P1 Main Sanctuary (respecting curved SW panoramic glass bay)
  x = clamp(x, -7.0, 7.8);
  z = clamp(z, -4.7, 4.9);
  if (x < -5.2 && z > 2.0) {
    const dx = x - -5.2;
    const dz = z - 2.0;
    const r = Math.hypot(dx / 1.85, dz / 2.85);
    if (r > 1.0) {
      x = -5.2 + dx / r;
      z = 2.0 + dz / r;
    }
  }
  return { x, y: 0.0, z, floor: 'p1' };
}
