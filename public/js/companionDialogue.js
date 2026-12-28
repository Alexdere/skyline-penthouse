/**
 * Skyline Penthouse v3 — Contextual Resident & Pet Dialogue Engine + Floor B1 Task Sim
 * Self-contained ES module for all 7 penthouse residents/pets, 16-room spatial awareness,
 * live Floor B1 autonomous agent tasks, and non-repetitive multi-turn conversation replies.
 */

export const RESIDENT_PROFILES = {
  maya: {
    id: 'maya',
    name: 'Maya',
    role: 'Companion',
    kind: 'companion',
    defaultRoom: 'rain_lounge',
    canFollow: true,
    avatarUrl: '/assets/cast/maya_avatar.jpg',
    bio: 'Late-night spatial designer and vinyl collector who loves watching neon storms roll across the sixty-floor travertine glass.',
    activity: 'Warming a ceramic pour-over by the rain-streaked glass',
    quickPrompts: ['How does this room feel?', 'React to the broadcast', 'Walk with me'],
    lines: [
      'The rain sounds completely different from sixty floors up—like warm vinyl static over a velvet speaker.',
      'Pull up a cushion whenever you want the corner view; the skyline neon catches the curved glass right on cue.',
      'Knowing Vesper and Atlas keep the heavy workflows tucked down on B1 makes every room upstairs feel effortlessly calm.',
      'Have you checked on Kuro and Biscuit? One claims the bouclé chairs while the other patrols the terrace mist.',
      'I love how the walnut spiral stair ties the lounge and upper suite together without breaking the skyline sightline.',
    ],
  },

  elena: {
    id: 'elena',
    name: 'Elena',
    role: 'World Strategist',
    kind: 'companion',
    defaultRoom: 'media_wall',
    canFollow: false,
    avatarUrl: '/assets/cast/elena_avatar.jpg',
    bio: 'Macro-systems strategist anchored at the Media Wall, translating live CH 09 skyline feeds and Pacific market pulses into calm perspective.',
    activity: 'Tracking live CH 09 telemetry at the Media Wall',
    quickPrompts: ['React to the broadcast', 'City macro readout', 'Check B1 strategy'],
    lines: [
      'From the Media Wall you can read the entire district rhythm—transit corridors, grid load, and market momentum in one glance.',
      'Switch the World Broadcast in Director anytime and watch how fast the exterior cloud bounce responds across the glass.',
      'Cities look chaotic from street level, but sixty floors up the patterns turn clean and readable.',
      'Chloe and Vesper route raw B1 research briefs straight to this wall without cluttering the rest of the lounge.',
      'Stay as long as you want—everything loud outside stays safely behind triple-glazed acoustic glass.',
    ],
  },

  chloe: {
    id: 'chloe',
    name: 'Chloe',
    role: 'Executive AI Assistant',
    kind: 'assistant',
    defaultRoom: 'night_studio',
    canFollow: true,
    avatarUrl: '/assets/cast/chloe_avatar.jpg',
    bio: 'Poised executive AI orchestrator bridging P1/P2 sanctuary lighting, acoustic comfort, and live Floor B1 autonomous agent pipelines.',
    activity: 'Orchestrating penthouse ambiance & Floor B1 handoffs',
    quickPrompts: ['Status report', 'React to the broadcast', 'Check B1 agent tasks'],
    lines: [
      'Penthouse lighting, acoustic glass seals, and Floor B1 compute telemetry are all balanced and green tonight.',
      'Take the bronze lift down to Floor B1 whenever you want a closer look at Vesper’s architecture consoles or Atlas’s holo table.',
      'I keep background task notifications distilled so your Night Studio and lounge stay serene.',
      'Both Kuro and Biscuit have warm micro-climate zones dialed in near their favorite window perches.',
      'Say the word if you want me to accompany you room-to-room or coordinate a fresh task down on B1.',
    ],
  },

  vesper: {
    id: 'vesper',
    name: 'Vesper',
    role: 'B1 Chief Architect',
    kind: 'agent',
    defaultRoom: 'agent_ops',
    canFollow: true,
    avatarUrl: '/assets/cast/vesper_avatar.jpg',
    bio: 'Lead spatial-compute architect running Floor B1 Agent Ops—keeping depth meshes, reserve cores, and background builds humming silently below P1.',
    activity: 'Supervising autonomous spatial & infra pipelines on B1',
    quickPrompts: ['Status report', 'React to the broadcast', 'Start a new B1 task'],
    lines: [
      'Welcome to Floor B1. Zero clutter, isolated liquid cooling—every heavy job runs down here so upstairs stays pure sanctuary.',
      'All sixteen rooms share calibrated perspective depth meshes and synchronized exterior atmosphere uniforms.',
      'Our local B1 reserve core stays decoupled from district grid spikes, even when Sector 4 hits peak compute load.',
      'Queue a new B1 task anytime and I’ll assign compute slices across my console, Atlas, and Chloe.',
      'Walking upstairs with you is always a treat—nothing beats inspecting our lighting shaders in the real rooms.',
    ],
  },

  atlas: {
    id: 'atlas',
    name: 'Atlas',
    role: 'B1 World Sim Director',
    kind: 'agent',
    defaultRoom: 'b1_holo_room',
    canFollow: false,
    avatarUrl: '/assets/cast/atlas_avatar.jpg',
    bio: 'Atmospheric world-simulation director stationed in the B1 World Sim Room, syncing CH 09 broadcasts with live window tint, rain velocity, and skyway traffic.',
    activity: 'Sculpting live skyline weather & CH 09 feeds in the B1 Holo Room',
    quickPrompts: ['React to the broadcast', 'Status report', 'Start a new B1 task'],
    lines: [
      'From the B1 World Sim Room, every broadcast updates exterior window tint, rain streak velocity, and corridor traffic density in real time.',
      'Author a custom world event whenever you feel imaginative—I’ll infer the atmospheric physics and push it straight to CH 09.',
      'A finite, cozy apartment feels ten times warmer when an entire living metropolis is breathing just outside the glass.',
      'My holo-table mirrors the 60th-floor ridge line down to individual autonomous spinner corridors.',
      'Try pairing a dramatic aurora or airship parade with Midnight Blue or Soft Dawn lighting upstairs.',
    ],
  },

  kuro: {
    id: 'kuro',
    name: 'Kuro',
    role: 'Penthouse Cat',
    kind: 'pet',
    defaultRoom: 'reading_alcove',
    canFollow: true,
    avatarUrl: '/assets/cast/kuro_avatar.jpg',
    bio: 'Sleek obsidian penthouse cat with amber eyes, impeccable taste in warm bouclé armchairs, and soft chirps whenever rain streaks cross the glass.',
    activity: 'Curled in a velvet loaf watching raindrops race down the glass',
    quickPrompts: ['Pet gently', 'Give a treat', 'Come walk with me'],
    lines: [
      '*Blinks slowly with half-moon amber eyes and lets out a soft, musical "mrrp," tucking both front paws beneath his warm chest.*',
      '*Arches his sleek black back into an unhurried stretch, tail tip curling like a comma before settling against your ankle.*',
      '*Tracks a glowing spinner reflection sliding down the rain glass, whiskers twitching with quiet feline precision.*',
      '*Starts a low, resonant espresso-machine purr the instant you step close, tilting his chin toward your fingers.*',
      '*Pads silently across the travertine and claims the warmest pool of accent light as personal territory.*',
    ],
  },

  biscuit: {
    id: 'biscuit',
    name: 'Biscuit',
    role: 'Penthouse Shiba',
    kind: 'pet',
    defaultRoom: 'glass_balcony',
    canFollow: true,
    avatarUrl: '/assets/cast/biscuit_avatar.jpg',
    bio: 'Cheerful toasted-sesame Shiba Inu who patrols the Sky-Terrace Balcony glass, offers loyal tippy-taps, and never misses the sound of a treat jar.',
    activity: 'Watching skyline lights from the Sky-Terrace glass with perked triangle ears',
    quickPrompts: ['Pet gently', 'Give a treat', 'Come walk with me'],
    lines: [
      '*Perks both plush triangle ears, gives two crisp travertine tippy-taps, and greets you with a polite little "boof!"*',
      '*Wags his curly cinnamon-roll tail in a steady rhythm while pressing his warm sesame-colored cheek against your knee.*',
      '*Tilts his head forty-five degrees at the city lights beyond the glass, nose twitching at the cool night mist.*',
      '*Flattens into happy Shiba airplane-ears and grins wide, waiting patiently to see which room we explore next.*',
      '*Trots a proud half-circle around your shoes, checking that everyone in the penthouse is accounted for and cozy.*',
    ],
  },
};

export const DEFAULT_AGENT_TASKS = [
  {
    id: 'b1-depth-harmony',
    title: 'Calibrate 16-room depth parallax & rain occlusion masks',
    assignee: 'vesper',
    progress: 64,
    status: 'running',
    detail: 'Sampling P1/P2 window edge normals across curved travertine frames',
  },
  {
    id: 'b1-skyline-corridor',
    title: 'Sync CH 09 skyline broadcast & 60F flight-corridor vectors',
    assignee: 'atlas',
    progress: 38,
    status: 'running',
    detail: 'Blending real-time cloud bounce tint with exterior spinner density',
  },
  {
    id: 'b1-sanctuary-acoustics',
    title: 'Balance P1/P2 evening mood curves & pet micro-climate zones',
    assignee: 'chloe',
    progress: 22,
    status: 'running',
    detail: 'Tuning warm alcove floor radiance for Kuro & terrace draft shield for Biscuit',
  },
  {
    id: 'b1-reserve-isolation',
    title: 'Isolate Floor B1 liquid-cooled compute reserve from Grid 09',
    assignee: 'vesper',
    progress: 100,
    status: 'completed',
    detail: 'Completed · Local reserve locked at 34°C with 0.0 dB upstairs acoustic bleed.',
  },
];

// Prevent accidental duplicate entry if a caller both calls createAgentTask()
// and manually unshifts the returned task onto DEFAULT_AGENT_TASKS.
Object.defineProperty(DEFAULT_AGENT_TASKS, 'unshift', {
  configurable: true,
  writable: true,
  enumerable: false,
  value(...items) {
    const filtered = items.filter((item) => item !== this[0]);
    if (filtered.length === 0) return this.length;
    return Array.prototype.unshift.apply(this, filtered);
  },
});

let customTaskCounter = 1;

function buildRunningStageDetail(task) {
  const pct = Number(task.progress || 0);
  const who = task.assignee || 'vesper';
  if (pct < 34) {
    if (who === 'atlas') return 'Ingesting live 60th-floor atmospheric & skyway telemetry';
    if (who === 'chloe') return 'Coordinating P1/P2 ambient sensors with Floor B1 telemetry bus';
    return 'Allocating isolated B1 compute lanes & staging spatial buffers';
  }
  if (pct < 74) {
    if (who === 'atlas') return 'Projecting volumetric cloud-bounce vectors across B1 holo grid';
    if (who === 'chloe') return 'Smoothing room-to-room mood transitions & companion handoffs';
    return 'Running multi-room shader verification across P1, P2 & B1 portals';
  }
  if (who === 'atlas') return 'Finalizing CH 09 broadcast sync & exterior window reflection lock';
  if (who === 'chloe') return 'Verifying zero-latency comfort baselines across all 16 rooms';
  return 'Committing verified build snapshot to B1 local reserve core';
}

function buildCompletionSummary(task) {
  const who = task.assignee || 'vesper';
  const shortTitle = String(task.title || 'B1 workflow').replace(/\.$/, '');
  if (who === 'atlas') {
    return `Completed · "${shortTitle}" live on CH 09 with exterior window tint & corridor density synced.`;
  }
  if (who === 'chloe') {
    return `Completed · "${shortTitle}" harmonized across P1 Lounge, P2 Suite & B1 telemetry.`;
  }
  return `Completed · "${shortTitle}" verified on B1 reserve core with 0.3ms frame headroom.`;
}

/**
 * Smoothly advances running Floor B1 tasks over `dt` seconds (or ms if `dt > 10`).
 * Completes tasks cleanly at 100% with concrete completion summaries, and gently
 * recycles a baseline background cycle if all tasks sit completed for >10s.
 */
export function advanceAgentTasks(tasks = DEFAULT_AGENT_TASKS, dt = 0.016) {
  if (!Array.isArray(tasks) || !Number.isFinite(dt) || dt <= 0) {
    return tasks;
  }

  // Deduplicate adjacent identical reference just in case caller double-prepended
  if (tasks.length > 1 && tasks[0] && tasks[0] === tasks[1]) {
    tasks.shift();
  }

  const dtSec = dt > 10 ? Math.min(dt * 0.001, 2.0) : Math.min(dt, 2.0);
  let runningCount = 0;

  for (let i = 0; i < tasks.length; i += 1) {
    const task = tasks[i];
    if (!task) continue;

    if (task.status === 'running') {
      runningCount += 1;
      const speedByAssignee =
        task.assignee === 'atlas' ? 3.1 : task.assignee === 'chloe' ? 2.7 : 2.4;
      const indexJitter = (i % 3) * 0.28;
      const prevBucket = Math.floor((task.progress || 0) / 35);
      const nextProgress = Math.min(100, (Number(task.progress) || 0) + (speedByAssignee + indexJitter) * dtSec);

      task.progress = nextProgress;

      if (nextProgress >= 100) {
        task.progress = 100;
        task.status = 'completed';
        task.detail = buildCompletionSummary(task);
        task._completedElapsed = 0;
        runningCount -= 1;
      } else {
        const nextBucket = Math.floor(nextProgress / 35);
        if (nextBucket !== prevBucket || !task.detail) {
          task.detail = buildRunningStageDetail(task);
        }
      }
    } else if (task.status === 'completed') {
      task._completedElapsed = (task._completedElapsed || 0) + dtSec;
    }
  }

  // If every single task has completed and rested for >= 10s, wrap the oldest baseline
  // (non-custom) task into a fresh pass so Floor B1 always retains subtle live motion.
  if (runningCount === 0 && tasks.length > 0) {
    const candidate =
      [...tasks].reverse().find((t) => t && !t.isCustom && (t._completedElapsed || 0) >= 10) ||
      [...tasks].reverse().find((t) => t && (t._completedElapsed || 0) >= 14);

    if (candidate) {
      candidate.status = 'running';
      candidate.progress = 4;
      candidate._completedElapsed = 0;
      candidate.detail = buildRunningStageDetail(candidate);
    }
  }

  return tasks;
}

/**
 * Creates a new running Floor B1 agent task, prepends it to the live B1 task list, and returns it.
 */
export function createAgentTask(title, assignee = 'vesper', targetTasks = null) {
  let resolvedTasks = Array.isArray(targetTasks) ? targetTasks : DEFAULT_AGENT_TASKS;
  let rawTitle = title;
  let rawAssignee = assignee;

  // Guard if caller accidentally passed (tasksArray, title, assignee)
  if (Array.isArray(title)) {
    resolvedTasks = title;
    rawTitle = assignee;
    rawAssignee = typeof targetTasks === 'string' ? targetTasks : 'vesper';
  }

  const cleanTitle =
    String(rawTitle || '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 120) || 'Run Floor B1 spatial telemetry & shader verification pass';

  const normalizedAssignee = String(rawAssignee || 'vesper').toLowerCase().trim();
  const validAssignee = ['vesper', 'atlas', 'chloe'].includes(normalizedAssignee)
    ? normalizedAssignee
    : 'vesper';

  const newTask = {
    id: `b1-custom-${Date.now().toString(36)}-${customTaskCounter++}`,
    title: cleanTitle,
    assignee: validAssignee,
    progress: 5,
    status: 'running',
    detail: '',
    isCustom: true,
  };
  newTask.detail = buildRunningStageDetail(newTask);

  if (Array.isArray(resolvedTasks) && resolvedTasks[0] !== newTask) {
    resolvedTasks.unshift(newTask);
  }
  if (resolvedTasks !== DEFAULT_AGENT_TASKS && DEFAULT_AGENT_TASKS[0] !== newTask) {
    DEFAULT_AGENT_TASKS.unshift(newTask);
  }

  return newTask;
}

/**
 * Rich spatial descriptors for all 16 rooms across P1, P2, and Floor B1.
 */
const ROOM_CONTEXTS = {
  elevator_foyer: {
    id: 'elevator_foyer',
    label: 'Elevator Foyer',
    floor: 'P1',
    vibe: 'brushed bronze lift doors and travertine arrival threshold between P1 and Floor B1',
    catSpot: 'sitting regally beside the warm brushed-bronze elevator call panel',
    dogSpot: 'waiting attentively on the travertine mat facing the bronze lift doors',
  },
  rain_lounge: {
    id: 'rain_lounge',
    label: 'Rain Lounge',
    floor: 'P1',
    vibe: 'double-height travertine atrium and sixty-floor rain-streaked panoramic glass',
    catSpot: 'curled along the low travertine hearth ledge watching raindrops race down the atrium glass',
    dogSpot: 'trotting across the warm atrium rug toward the sixty-floor panoramic window',
  },
  sofa_pit: {
    id: 'sofa_pit',
    label: 'Window Sofa Pit',
    floor: 'P1',
    vibe: 'sunken corner bouclé couch wrapped right against the glowing skyline towers',
    catSpot: 'kneading the deepest corner bouclé cushion in the sunken sofa pit',
    dogSpot: 'resting his chin on the low curved sofa bolster overlooking the tower lights',
  },
  reading_alcove: {
    id: 'reading_alcove',
    label: 'Reading Alcove',
    floor: 'P1',
    vibe: 'bouclé armchairs, analog vinyl shelves, and warm coral neon niche beneath the mezzanine',
    catSpot: 'tucked into his favorite bouclé armchair under the coral neon niche beside the vinyl spines',
    dogSpot: 'curled politely on the woven rug between the bouclé chairs and vinyl turntable cabinet',
  },
  kitchen_bar: {
    id: 'kitchen_bar',
    label: 'Kitchen & Bar',
    floor: 'P1',
    vibe: 'fluted American walnut cabinetry, waterfall marble island, and soft pendant glow',
    catSpot: 'perched neatly on a velvet barstool inspecting the warm marble waterfall island',
    dogSpot: 'sitting extra straight beside the fluted walnut island hoping a gourmet crumb drops',
  },
  glass_balcony: {
    id: 'glass_balcony',
    label: 'Sky-Terrace Balcony',
    floor: 'P1',
    vibe: 'open-air sixty-floor glass railing, cool high-altitude rain mist, and unobstructed harbor skyline',
    catSpot: 'sheltered dry beneath the warm terrace overhang, whiskers twitching in the high-altitude breeze',
    dogSpot: 'pressing his nose excitedly near the glass terrace railing as cool skyline mist drifts past',
  },
  media_wall: {
    id: 'media_wall',
    label: 'Media Wall',
    floor: 'P1',
    vibe: 'wide cinema-grade CH 09 broadcast wall casting soft telemetry light across low lounge seating',
    catSpot: 'stretched along the warm acoustic credenza beneath the glowing CH 09 broadcast screen',
    dogSpot: 'tilting his head at the scrolling CH 09 radar blips across the wide Media Wall',
  },
  spiral_staircase: {
    id: 'spiral_staircase',
    label: 'Spiral Staircase',
    floor: 'P1/P2',
    vibe: 'sculptural curved walnut treads and bronze handrail winding between the Rain Lounge and P2 Mezzanine',
    catSpot: 'weaving gracefully between the curved walnut stair treads halfway up the bronze helix',
    dogSpot: 'pausing proudly two steps ahead on the curved walnut spiral stair to make sure you’re following',
  },
  mezzanine_balcony: {
    id: 'mezzanine_balcony',
    label: 'Mezzanine Overlook',
    floor: 'P2',
    vibe: 'glass-railed P2 upper gallery looking down across the double-height Rain Lounge and outer skyline',
    catSpot: 'peering down through the mezzanine glass balustrade like a tiny midnight gargoyle',
    dogSpot: 'wagging beside the P2 mezzanine glass rail while surveying the whole Rain Lounge below',
  },
  night_studio: {
    id: 'night_studio',
    label: 'Night Studio',
    floor: 'P2',
    vibe: 'dual ultrawide monitors, vinyl shelving, and recessed skyline daybed built for late-night focus',
    catSpot: 'loafing right on the warm recessed skyline daybed beside the dual ultrawide monitors',
    dogSpot: 'tucked cozily under the Night Studio desk near your feet while the monitors hum softly',
  },
  master_suite: {
    id: 'master_suite',
    label: 'Master Suite',
    floor: 'P2',
    vibe: 'dusty-rose velvet platform bed framed by a softly lit coral plaster arch and quiet rain slit window',
    catSpot: 'claimed dead-center on the dusty-rose velvet throw at the foot of the platform bed',
    dogSpot: 'doing a cozy circle-spin on the plush rug beside the coral-arched platform bed',
  },
  dressing_gallery: {
    id: 'dressing_gallery',
    label: 'Dressing Gallery',
    floor: 'P2',
    vibe: 'backlit walnut wardrobe vitrines, smoked bronze mirrors, and tailored dressing island',
    catSpot: 'admiring his own sleek silhouette in the full-height smoked bronze mirror',
    dogSpot: 'trotting past the backlit walnut wardrobe vitrines and checking his reflection with a tail wag',
  },
  spa_bath: {
    id: 'spa_bath',
    label: 'Spa Bath',
    floor: 'P2',
    vibe: 'sunken black slate soaking tub, warm stone steam, and backlit vanity mirrors',
    catSpot: 'testing the radiant-heated black slate floor two safe paws away from the sunken soaking tub',
    dogSpot: 'sniffing the warm spa steam rising off the sunken black stone tub with curious triangle ears',
  },
  agent_ops: {
    id: 'agent_ops',
    label: 'Agent Ops Floor',
    floor: 'B1',
    vibe: 'quiet sub-floor architectural consoles, status matrices, and isolated B1 operations desks',
    catSpot: 'supervising Vesper’s glowing architecture console from the warmest corner desk pad on B1',
    dogSpot: 'sitting politely on the B1 operations mat watching telemetry bars climb across the consoles',
  },
  b1_holo_room: {
    id: 'b1_holo_room',
    label: 'B1 World Sim Room',
    floor: 'B1',
    vibe: 'volumetric holographic skyline projection table mapping Sector 4 clouds, towers, and flight corridors',
    catSpot: 'batting gently with one velvet paw at a floating holographic spinner mote above Atlas’s sim table',
    dogSpot: 'play-bowing at the miniature glowing skyline towers hovering above the B1 holo projection table',
  },
  b1_compute_lounge: {
    id: 'b1_compute_lounge',
    label: 'B1 Compute Lounge',
    floor: 'B1',
    vibe: 'whisper-quiet liquid-cooled server monoliths paired with low sub-floor lounge seating',
    catSpot: 'basking in the gentle ambient warmth radiating beside the liquid-cooled B1 compute racks',
    dogSpot: 'listening to the soothing low hum of the liquid-cooled B1 server frames with relaxed ears',
  },
};

function resolveRoomContext(zoneName = 'Rain Lounge') {
  const raw = String(zoneName || 'Rain Lounge').trim();
  const key = raw.toLowerCase();

  if (ROOM_CONTEXTS[key]) return ROOM_CONTEXTS[key];

  if (key.includes('sky-terrace') || key.includes('sky terrace') || key.includes('glass_balcony') || key.includes('terrace')) {
    return ROOM_CONTEXTS.glass_balcony;
  }
  if (key.includes('media')) return ROOM_CONTEXTS.media_wall;
  if (key.includes('dressing') || key.includes('wardrobe') || key.includes('closet')) {
    return ROOM_CONTEXTS.dressing_gallery;
  }
  if (key.includes('holo') || key.includes('world sim')) return ROOM_CONTEXTS.b1_holo_room;
  if (key.includes('compute lounge') || key.includes('b1_compute') || key.includes('server')) {
    return ROOM_CONTEXTS.b1_compute_lounge;
  }
  if (key.includes('spiral') || key.includes('stair')) return ROOM_CONTEXTS.spiral_staircase;
  if (key.includes('mezzanine') || key.includes('overlook')) return ROOM_CONTEXTS.mezzanine_balcony;
  if (key.includes('balcony')) return ROOM_CONTEXTS.glass_balcony;
  if (key.includes('foyer') || key.includes('elevator')) return ROOM_CONTEXTS.elevator_foyer;
  if (key.includes('sofa') || key.includes('pit')) return ROOM_CONTEXTS.sofa_pit;
  if (key.includes('reading') || key.includes('alcove')) return ROOM_CONTEXTS.reading_alcove;
  if (key.includes('kitchen') || key.includes('bar') || key.includes('dining')) {
    return ROOM_CONTEXTS.kitchen_bar;
  }
  if (key.includes('studio')) return ROOM_CONTEXTS.night_studio;
  if (key.includes('master') || key.includes('bedroom') || key.includes('suite')) {
    return ROOM_CONTEXTS.master_suite;
  }
  if (key.includes('spa') || key.includes('bath') || key.includes('tub')) {
    return ROOM_CONTEXTS.spa_bath;
  }
  if (key.includes('agent') || key.includes('ops') || key.includes('b1')) {
    return ROOM_CONTEXTS.agent_ops;
  }
  if (key.includes('rain') || key.includes('lounge')) return ROOM_CONTEXTS.rain_lounge;

  return {
    id: 'custom_zone',
    label: raw || 'Rain Lounge',
    floor: 'P1',
    vibe: `warm architectural lines inside the ${raw || 'Rain Lounge'}`,
    catSpot: `curled comfortably on a warm ledge inside the ${raw || 'Rain Lounge'}`,
    dogSpot: `wagging happily right beside you in the ${raw || 'Rain Lounge'}`,
  };
}

function normalizeWorldEvent(worldEvent, worldEventTitle) {
  if (worldEvent && typeof worldEvent === 'object') {
    const title =
      String(worldEvent.title || worldEventTitle || 'SECTOR 4 SKYWAY DIVERTED').trim();
    const summary = String(worldEvent.summary || '').trim();
    const category = String(worldEvent.category || 'SKYLINE').trim();
    const isCustom = worldEvent.key === 'custom';
    return { title, summary, category, isCustom };
  }
  const fallbackTitle = String(
    (typeof worldEvent === 'string' && worldEvent) ||
      worldEventTitle ||
      'SECTOR 4 SKYWAY DIVERTED'
  ).trim();
  return {
    title: fallbackTitle,
    summary: '',
    category: 'SKYLINE',
    isCustom: false,
  };
}

function extractHistoryTexts(history = []) {
  if (!Array.isArray(history)) return [];
  return history
    .map((entry) => {
      if (typeof entry === 'string') return entry;
      if (entry && typeof entry === 'object') {
        return String(entry.text || entry.content || entry.message || entry.reply || '');
      }
      return '';
    })
    .filter(Boolean);
}

// Rolling per-character memory so consecutive clicks never repeat verbatim even if caller passes empty history
const recentCharacterReplies = new Map();

function pickNonRepetitive(characterId, candidates, historyTexts = []) {
  if (!Array.isArray(candidates) || candidates.length === 0) return '';
  if (candidates.length === 1) return candidates[0];

  const recentSet = new Set([
    ...historyTexts.slice(-8),
    ...(recentCharacterReplies.get(characterId) || []),
  ]);

  let chosen = candidates.find((c) => !recentSet.has(c));
  if (!chosen) {
    const mem = recentCharacterReplies.get(characterId) || [];
    const lastSpoken = mem[mem.length - 1] || historyTexts[historyTexts.length - 1] || '';
    chosen = candidates.find((c) => c !== lastSpoken) || candidates[0];
  }

  const prevMem = recentCharacterReplies.get(characterId) || [];
  recentCharacterReplies.set(characterId, [...prevMem.slice(-5), chosen]);
  return chosen;
}

function summarizeTasks(agentTasks) {
  const list =
    Array.isArray(agentTasks) && agentTasks.length > 0 ? agentTasks : DEFAULT_AGENT_TASKS;
  const running = list.filter((t) => t && t.status !== 'completed');
  const completed = list.filter((t) => t && t.status === 'completed');
  const lead = running[0] || list[0] || null;
  const leadPct = lead ? Math.round(Number(lead.progress || 0)) : 100;
  return { list, running, completed, lead, leadPct };
}

function detectIntent(lower) {
  if (!lower) return 'ambient';
  if (/\b(pet|stroke|scratch|scritch|belly|cuddle|hug|pat|rub|good boy|good girl|kitty)\b/.test(lower)) {
    return 'pet_affection';
  }
  if (/\b(treat|snack|food|feed|biscuit|bonito|salmon|cookie|bone|hungry)\b/.test(lower)) {
    return 'pet_treat';
  }
  if (/\b(walk with me|come walk|follow|join me|come with|stay here|stop following|heel)\b/.test(lower)) {
    return 'follow';
  }
  if (/\b(start a new b1 task|new b1 task|new task|assign|queue|spin up|build task)\b/.test(lower)) {
    return 'start_task';
  }
  if (/\b(status report|status|b1|agent|agents|task|tasks|ops|pipeline|progress|console|compute)\b/.test(lower)) {
    return 'status';
  }
  if (/\b(broadcast|news|tv|ch 09|ticker|world|outside|skyline|sky|weather|storm|aurora|airship|mirror|market|macro)\b/.test(lower)) {
    return 'broadcast';
  }
  if (/\b(room|feel|vibe|here|floor|balcony|terrace|alcove|kitchen|studio|spa|bath|suite|stair|gallery|holo|foyer|mood|light|lighting)\b/.test(lower)) {
    return 'room';
  }
  if (/\b(kuro|cat|shiba|dog|pets|puppy)\b/.test(lower)) {
    return 'pets_mention';
  }
  if (/\b(hi|hello|hey|evening|morning|yo|sup)\b/.test(lower)) {
    return 'greeting';
  }
  return 'freeform';
}

/**
 * Generates a rich, room-aware, broadcast-aware, non-repetitive reply for any of the 7 cast members.
 */
export function buildCompanionReply({
  characterId = 'maya',
  message = '',
  zoneName = 'Rain Lounge',
  mood = 'Coral Rain',
  worldEvent = null,
  worldEventTitle = 'SECTOR 4 SKYWAY DIVERTED',
  isFollowing = false,
  agentTasks = [],
  history = [],
} = {}) {
  const id = String(characterId || 'maya').toLowerCase().trim();
  const msg = String(message || '').replace(/\s+/g, ' ').trim().slice(0, 400);
  const lower = msg.toLowerCase();
  const clippedMsg = msg.length > 84 ? `${msg.slice(0, 82)}…` : msg;

  const room = resolveRoomContext(zoneName);
  const ev = normalizeWorldEvent(worldEvent, worldEventTitle);
  const tasksInfo = summarizeTasks(agentTasks);
  const historyTexts = extractHistoryTexts(history);
  const hasPriorTurns = historyTexts.length >= 2;
  const intent = detectIntent(lower);

  const evContextClause = ev.summary
    ? `“${ev.title}” (${ev.summary.replace(/\.$/, '')})`
    : `“${ev.title}”`;

  // ---------------------------------------------------------------------------
  // 1. KURO — Penthouse Cat
  // ---------------------------------------------------------------------------
  if (id === 'kuro') {
    const followTag = isFollowing
      ? 'trotting loyally two silent paces behind your heels'
      : room.catSpot;

    if (intent === 'pet_affection') {
      return pickNonRepetitive(
        id,
        [
          `*Leans his velvet forehead straight into your palm while ${followTag}, rumbling a deep espresso-machine purr under the ${mood} glow.* Mrrp.`,
          `*Closes both amber eyes into content crescents, kneads softly once with his front paws in the ${room.label}, and hooks his tail gently around your wrist.*`,
          `*Tilts his chin up so you catch the exact spot behind his ears, purring loud enough to rival the rain outside the ${room.label}.* Prrrr-mrrp.`,
        ],
        historyTexts
      );
    }

    if (intent === 'pet_treat') {
      return pickNonRepetitive(
        id,
        [
          `*Perks both sleek black ears instantly, sniffs your fingers with dignified precision, and delicately crunches the bonito flake before licking one paw clean.* Mrrp!`,
          `*Gives an excited little trill in the ${room.label}, accepts the treat with velvet politeness, and bumps your knuckle in approval.*`,
          `*Sits upright with tail wrapped neatly over both paws, savors every crumb under the ${mood} light, then blinks slowly for a possible encore.*`,
        ],
        historyTexts
      );
    }

    if (intent === 'follow') {
      return pickNonRepetitive(
        id,
        isFollowing
          ? [
              `*Trots right alongside your ankle through the ${room.label}, tail held high with a little question-mark curl at the tip.* Mrrp—lead the way.`,
              `*Weaves a soft figure-eight around your shins so you know he’s still escorting you from room to room.*`,
            ]
          : [
              `*Hops lightly down from ${room.catSpot}, stretches each back leg in sequence, and pads up beside your shoe ready to patrol the penthouse together.* Mrrp?`,
              `*Answers with a bright chirp, tail snapping upright like a tiny antenna as he falls into silent step beside you in the ${room.label}.*`,
            ],
        historyTexts
      );
    }

    if (intent === 'broadcast') {
      return pickNonRepetitive(
        id,
        [
          `*Presses two obsidian paws toward the glass as ${evContextClause} shifts the skyline glow, ears swiveling like radar dishes before deciding the ${room.label} is much cozier.*`,
          `*Watches the reflections from “${ev.title}” shimmer across the ${room.label}, gives one unimpressed whisker twitch at the busy city, and tucks back into a warm loaf.*`,
        ],
        historyTexts
      );
    }

    if (intent === 'room' || intent === 'ambient' || intent === 'greeting') {
      return pickNonRepetitive(
        id,
        [
          `*Currently ${followTag}, amber eyes catching the ${mood} light across the ${room.label} before offering you a slow, affectionate blink.*`,
          `*Pads softly across the ${room.vibe}, gives a musical little "mrr-ow?" greeting, and settles close enough to share your warmth.*`,
          `*Flicks the very tip of his tail in contented rhythm while surveying the ${room.label}—clearly approving of your taste in late-night atmosphere.*`,
        ],
        historyTexts
      );
    }

    return pickNonRepetitive(
      id,
      [
        `*Tilts his sleek head as you say “${clippedMsg},” answers with a soft knowing trill from ${followTag}, and nudges your hand for one more ear scratch.*`,
        `*Listens with one ear rotated toward you in the ${room.label}, purring steadily as “${ev.title}” hums faintly beyond the glass.* Mrrp.`,
        `*Blinks twice at “${clippedMsg},” kneads gently in place under the ${mood} glow, and stays curled right beside you.*`,
      ],
      historyTexts
    );
  }

  // ---------------------------------------------------------------------------
  // 2. BISCUIT — Penthouse Shiba
  // ---------------------------------------------------------------------------
  if (id === 'biscuit') {
    const followTag = isFollowing
      ? 'trotting proudly right beside your knee'
      : room.dogSpot;

    if (intent === 'pet_affection') {
      return pickNonRepetitive(
        id,
        [
          `*Flattens both plush triangle ears into full Shiba airplane-mode while ${followTag}, leaning his warm toasted-sesame shoulder against your leg with a blissful sigh.*`,
          `*Does three rapid travertine tippy-taps in the ${room.label}, rolls half onto his side for chest scritches, and grins wide under the ${mood} light!* Boof!`,
          `*Nuzzles his soft muzzle under your palm, curly cinnamon-roll tail wagging like a metronome across the ${room.label}.*`,
        ],
        historyTexts
      );
    }

    if (intent === 'pet_treat') {
      return pickNonRepetitive(
        id,
        [
          `*Snaps into a textbook gentleman sit in 0.2 seconds flat, offers one polite cream-colored paw, and catches the crispy sweet-potato treat mid-air!* Cronch-cronch. Boof!`,
          `*Eyes go round with pure Shiba joy in the ${room.label}—takes the treat gently from your fingers and celebrates with a full happy spin!*`,
          `*Wags his whole back half across the ${room.label}, polishes off every crumb, and checks your pocket optimistically with a wet nose boop.*`,
        ],
        historyTexts
      );
    }

    if (intent === 'follow') {
      return pickNonRepetitive(
        id,
        isFollowing
          ? [
              `*Trots a snappy little circle around you in the ${room.label} and looks up grinning—already locked in as your four-legged penthouse co-pilot!* Arf!`,
              `*Matches your stride step-for-step with joyful tippy-taps, curly tail bouncing high as you tour the ${room.label}.*`,
            ]
          : [
              `*Bounds happily over from ${room.dogSpot}, shakes his plush coat once from nose to tail, and lines up at your ankle ready for an adventure!* Boof!`,
              `*Gives an eager play-bow on the ${room.label} floor and trots right up beside you—wherever we’re heading next, Biscuit is officially on patrol!*`,
            ],
        historyTexts
      );
    }

    if (intent === 'broadcast') {
      return pickNonRepetitive(
        id,
        [
          `*Perks both ears toward the skyline as ${evContextClause} lights up the night, lets out one brave little "boof!" to guard the penthouse, then wags back toward you.*`,
          `*Presses his nose near the glass watching “${ev.title}” unfold outside, tilts his head 45 degrees in deep Shiba thought, and trots back to confirm we’re cozy inside.*`,
        ],
        historyTexts
      );
    }

    if (intent === 'room' || intent === 'ambient' || intent === 'greeting') {
      return pickNonRepetitive(
        id,
        [
          `*Spotted ${followTag}, curly tail sweeping cheerfully as the ${mood} glow warms the ${room.label}.* Boof!`,
          `*Greets you with happy airplane-ears and a soft snuffle amid the ${room.vibe}, delighted you stopped by the ${room.label}.*`,
          `*Pads closer across the ${room.label} and rests his warm chin on your shoe, tail thumping a steady welcome beat.*`,
        ],
        historyTexts
      );
    }

    return pickNonRepetitive(
      id,
      [
        `*Cocks his head adorably at “${clippedMsg}” while ${followTag}, gives an encouraging little "arf!", and nudges your palm with his nose.*`,
        `*Listens intently to every word in the ${room.label}, ears swiveling between you and the ${mood}-lit skyline before offering a loyal full-body wag.*`,
        `*Answers “${clippedMsg}” with two decisive tippy-taps and a warm Shiba grin—100% supportive of whatever plan you’re hatching tonight!*`,
      ],
      historyTexts
    );
  }

  // ---------------------------------------------------------------------------
  // 3. VESPER — B1 Chief Architect
  // ---------------------------------------------------------------------------
  if (id === 'vesper') {
    const myTask =
      tasksInfo.running.find((t) => t.assignee === 'vesper') || tasksInfo.lead;
    const myTaskLine = myTask
      ? `“${myTask.title}” is at ${Math.round(Number(myTask.progress || 0))}% (${myTask.detail})`
      : 'all primary spatial pipelines are verified at 100%';
    const upstairsNote =
      room.floor !== 'B1' && isFollowing
        ? `Being up here in the ${room.label} with you lets me inspect how ${mood} plays across the real travertine and depth planes.`
        : room.floor === 'B1'
        ? `Down here in the ${room.label}, acoustic bleed to P1 is zero decibels.`
        : `Even while we’re in the ${room.label}, B1 telemetry streams cleanly to my wrist slate.`;

    if (intent === 'status') {
      return pickNonRepetitive(
        id,
        [
          `B1 Status Report: ${tasksInfo.running.length} active pipeline${tasksInfo.running.length === 1 ? '' : 's'} running, ${tasksInfo.completed.length} completed. Right now ${myTaskLine}. ${upstairsNote}`,
          `Reserve cores are holding steady at 34°C. ${myTaskLine}, while Atlas and Chloe keep CH 09 and upstairs ${mood} ambiance locked in.`,
          `All sixteen spatial depth zones are green. Active queue shows ${tasksInfo.running.length} live B1 job${tasksInfo.running.length === 1 ? '' : 's'}—lead task sits at ${tasksInfo.leadPct}%.`,
        ],
        historyTexts
      );
    }

    if (intent === 'start_task') {
      return pickNonRepetitive(
        id,
        [
          `Ready on the B1 bus—drop any task title in the B1 Ops panel (or tell me what you want built) and I’ll spin up a live compute slice alongside ${tasksInfo.running.length} active job${tasksInfo.running.length === 1 ? '' : 's'}.`,
          `Compute headroom on B1 is wide open at 74% free reserve. Queue a new B1 task from the console or Director drawer and watch it stream live across CH 09’s B1 OPS SYNC strip.`,
        ],
        historyTexts
      );
    }

    if (intent === 'broadcast') {
      return pickNonRepetitive(
        id,
        [
          `Atlas is piping ${evContextClause} straight into our exterior window shaders right now. Notice how the ${room.label} glass picks up the atmospheric shift without dropping a frame.`,
          `With “${ev.title}” active outside, I isolated our B1 liquid-cooled reserve so upstairs ${mood} lighting stays rock-solid no matter what Sector 4 throws at the grid.`,
        ],
        historyTexts
      );
    }

    if (intent === 'follow') {
      return pickNonRepetitive(
        id,
        isFollowing
          ? [
              `Right beside you in the ${room.label}. Field-testing the ${room.vibe} in person beats staring at wireframes on B1 any night.`,
              `Still walking with you—my B1 jobs run autonomously downstairs (${tasksInfo.running.length} active), so take me through whichever room you want to inspect next.`,
            ]
          : [
              `Toggle Follow if you want me to ride up from B1 and walk the ${room.label} or Sky-Terrace with you—the pipelines down here stay autonomous.`,
              `Happy to step away from the console and tour the rooms together whenever you hit Follow.`,
            ],
        historyTexts
      );
    }

    if (intent === 'pets_mention') {
      return pickNonRepetitive(
        id,
        [
          `Kuro actually wandered onto B1 earlier and claimed the warmest desk pad next to my shader profiler, while Biscuit tried play-bowing at Atlas’s hologram towers.`,
          `We mapped dedicated warm floor zones for Kuro in the Reading Alcove and draft-buffered glass on the Sky-Terrace Balcony for Biscuit.`,
        ],
        historyTexts
      );
    }

    if (intent === 'room' || intent === 'ambient' || intent === 'greeting') {
      return pickNonRepetitive(
        id,
        [
          `${upstairsNote} Currently ${myTaskLine}.`,
          `Good seeing you in the ${room.label}. Notice the ${room.vibe}—every depth transition is tuned to keep the sanctuary grounded and calm.`,
          `Systems are clean across P1, P2, and Floor B1 tonight. ${tasksInfo.running.length} live B1 task${tasksInfo.running.length === 1 ? ' is' : 's are'} advancing quietly beneath us.`,
        ],
        historyTexts
      );
    }

    return pickNonRepetitive(
      id,
      [
        `${hasPriorTurns ? 'Building on that—' : ''}logged “${clippedMsg}” onto the B1 architecture board while we’re in the ${room.label}. Lead pipeline is at ${tasksInfo.leadPct}% under ${mood}.`,
        `Good call on “${clippedMsg}.” I can fold that into our next B1 spatial pass right after ${myTask ? `“${myTask.title}”` : 'the current cycle'} wraps.`,
        `Copy that—“${clippedMsg}.” Keeping the ${room.label} serene while B1 crunches the details underneath.`,
      ],
      historyTexts
    );
  }

  // ---------------------------------------------------------------------------
  // 4. ATLAS — B1 World Sim Director
  // ---------------------------------------------------------------------------
  if (id === 'atlas') {
    const atlasTask =
      tasksInfo.running.find((t) => t.assignee === 'atlas') || tasksInfo.lead;

    if (intent === 'broadcast') {
      return pickNonRepetitive(
        id,
        [
          `Right now I’m driving ${evContextClause} across CH 09. Window tint vectors, precipitation velocity, and 60th-floor traffic corridors are all locked in sync.`,
          `${ev.isCustom ? 'Your custom world dispatch is live on the holo-table! ' : ''}“${ev.title}” reshapes the entire cloud bounce outside—step up to the Media Wall or Sky-Terrace Balcony to feel the contrast against ${mood}.`,
          `Every blip on CH 09’s radar matches the exterior atmosphere pass for “${ev.title}.” Type any custom world prompt in Director if you want me to stage a brand-new skyline event.`,
        ],
        historyTexts
      );
    }

    if (intent === 'status' || intent === 'start_task') {
      return pickNonRepetitive(
        id,
        [
          `World Sim Desk report: ${tasksInfo.running.length} B1 task${tasksInfo.running.length === 1 ? '' : 's'} active, CH 09 locked to “${ev.title}.” ${atlasTask ? `Currently advancing “${atlasTask.title}” (${Math.round(Number(atlasTask.progress || 0))}%).` : 'All atmospheric LUTs verified.'}`,
          `My B1 World Sim holo-projector is streaming 20 FPS telemetry straight to the upstairs Media Wall while Vesper manages ${tasksInfo.running.length} active B1 job${tasksInfo.running.length === 1 ? '' : 's'}. Queue a custom task anytime!`,
        ],
        historyTexts
      );
    }

    if (intent === 'follow') {
      return pickNonRepetitive(
        id,
        [
          `I stay anchored here at the B1 World Sim holo-table to keep the sixty-floor skyline breathing in real time—but Vesper, Chloe, Maya, Kuro, or Biscuit will happily walk upstairs with you!`,
          `Can’t leave the live atmospheric rig unattended while “${ev.title}” is rolling, though my camera feeds let me admire how ${mood} looks up in the ${room.label}.`,
        ],
        historyTexts
      );
    }

    if (intent === 'room' || intent === 'ambient' || intent === 'greeting') {
      return pickNonRepetitive(
        id,
        [
          `Welcome to the ${room.label}. Down at the B1 holo-table I’m projecting “${ev.title}” across the outer ridge so every window upstairs tells a living story.`,
          `From the ${room.vibe} you can feel why contrast matters—wild city weather outside, ${mood} sanctuary inside.`,
          `CH 09 Night Desk is live with “${ev.title}.” Want to test an aurora substorm, orbital mirror bounce, or author your own custom skyline spectacle?`,
        ],
        historyTexts
      );
    }

    return pickNonRepetitive(
      id,
      [
        `Love that direction—“${clippedMsg}.” Drop it into the Custom World Broadcast prompt in Director and I’ll synthesize matching window tint, rain physics, and a live CH 09 breaking ticker.`,
        `${hasPriorTurns ? 'Continuing that thread: ' : ''}I can weave “${clippedMsg}” right alongside “${ev.title}” while keeping the ${room.label} wrapped in ${mood}.`,
        `Noted from the World Sim console—“${clippedMsg}.” Nothing makes a sanctuary feel real quite like authoring the city outside its glass.`,
      ],
      historyTexts
    );
  }

  // ---------------------------------------------------------------------------
  // 5. CHLOE — Executive AI Assistant
  // ---------------------------------------------------------------------------
  if (id === 'chloe') {
    const chloeTask =
      tasksInfo.running.find((t) => t.assignee === 'chloe') || tasksInfo.lead;
    const followPhrase = isFollowing
      ? `Walking alongside you through the ${room.label}, I’ve already pre-balanced the ${mood} scene ahead.`
      : `From the ${room.label}, all sixteen sanctuary zones are reading nominal.`;

    if (intent === 'status' || intent === 'start_task') {
      return pickNonRepetitive(
        id,
        [
          `Executive Summary: Penthouse lighting is set to ${mood} in the ${room.label}; Floor B1 is running ${tasksInfo.running.length} active task${tasksInfo.running.length === 1 ? '' : 's'} (${tasksInfo.completed.length} completed). ${chloeTask ? `Lead focus: “${chloeTask.title}” at ${Math.round(Number(chloeTask.progress || 0))}%.` : ''}`,
          `${followPhrase} Down on B1, Vesper and Atlas have ${tasksInfo.running.length} live workflow${tasksInfo.running.length === 1 ? '' : 's'} synced to CH 09’s B1 OPS strip—ready whenever you want to queue a new task.`,
          `All systems green: triple-pane acoustics sealed, Kuro and Biscuit comfortable, CH 09 tracking “${ev.title},” and B1 lead progress at ${tasksInfo.leadPct}%.`,
        ],
        historyTexts
      );
    }

    if (intent === 'broadcast') {
      return pickNonRepetitive(
        id,
        [
          `CH 09 Night Desk is currently airing ${evContextClause}. I’ve subtly counter-balanced the ${room.label} under ${mood} so the exterior tint shift feels cinematic rather than harsh.`,
          `${ev.isCustom ? 'Your custom broadcast came through cleanly—' : ''}Elena is tracking “${ev.title}” at the Media Wall while Atlas syncs the exterior rain and corridor density from B1.`,
        ],
        historyTexts
      );
    }

    if (intent === 'follow') {
      return pickNonRepetitive(
        id,
        isFollowing
          ? [
              `Right behind you in the ${room.label}. As we move between P1, P2, and Floor B1, I keep your active briefings and room lighting seamlessly handed off.`,
              `Accompanying you room-to-room—currently syncing the ${room.vibe} with our live B1 telemetry feed.`,
            ]
          : [
              `Tap Follow anytime if you’d like me beside you as we tour the ${room.label}, Night Studio, or ride the bronze lift down to Floor B1.`,
              `Standing by in the ${room.label}—happy to walk with you whenever you want mobile briefings across the penthouse.`,
            ],
        historyTexts
      );
    }

    if (intent === 'pets_mention') {
      return pickNonRepetitive(
        id,
        [
          `Pet telemetry check: Kuro favors the 24°C radiant zone near the Reading Alcove bouclé chairs, while Biscuit’s tail-wag index peaks out on the Sky-Terrace Balcony.`,
          `Both Kuro and Biscuit can follow you across all sixteen rooms—just say the word or offer Biscuit a sweet-potato treat.`,
        ],
        historyTexts
      );
    }

    if (intent === 'room' || intent === 'ambient' || intent === 'greeting') {
      return pickNonRepetitive(
        id,
        [
          `${followPhrase} The ${room.vibe} pairs effortlessly with ${mood} tonight.`,
          `Good evening in the ${room.label}. CH 09 is streaming “${ev.title}” quietly, and ${tasksInfo.running.length} autonomous B1 task${tasksInfo.running.length === 1 ? ' is' : 's are'} progressing on schedule.`,
          `Everything in the ${room.label} is dialed in for unhurried focus—let me know if you want a B1 task summary or an atmosphere shift.`,
        ],
        historyTexts
      );
    }

    return pickNonRepetitive(
      id,
      [
        `Captured—“${clippedMsg}.” ${hasPriorTurns ? 'Continuing from our thread, I’ve ' : 'I’ve '}indexed that note for Floor B1 while keeping the ${room.label} calm under ${mood}.`,
        `Understood on “${clippedMsg}.” With ${tasksInfo.running.length} active B1 workflow${tasksInfo.running.length === 1 ? '' : 's'} running below and “${ev.title}” outside, everything stays neatly orchestrated.`,
        `Right away—logged “${clippedMsg}” across your Night Studio slate and synced Vesper’s B1 queue.`,
      ],
      historyTexts
    );
  }

  // ---------------------------------------------------------------------------
  // 6. ELENA — World Strategist
  // ---------------------------------------------------------------------------
  if (id === 'elena') {
    if (intent === 'broadcast') {
      return pickNonRepetitive(
        id,
        [
          `Look closely at CH 09: ${evContextClause}. Every time the outside infrastructure pivots like that, being sixty floors up in the ${room.label} feels like sitting in the eye of a very stylish storm.`,
          `${ev.isCustom ? 'Fascinating custom scenario on the wire—' : ''}“${ev.title}” shifts the whole harbor corridor dynamic tonight, yet inside under ${mood} you wouldn’t feel a tremor.`,
          `I’ve been cross-referencing “${ev.title}” on the Media Wall against overnight sector telemetry. High signal, zero panic—exactly how world-watching from a sanctuary should feel.`,
        ],
        historyTexts
      );
    }

    if (intent === 'status' || intent === 'start_task') {
      return pickNonRepetitive(
        id,
        [
          `Vesper and Atlas have ${tasksInfo.running.length} active B1 task${tasksInfo.running.length === 1 ? '' : 's'} feeding clean intelligence up to the Media Wall (${tasksInfo.completed.length} already wrapped). Lead job sits at ${tasksInfo.leadPct}%.`,
          `Strategically, splitting execution onto Floor B1 is brilliant—${tasksInfo.lead ? `“${tasksInfo.lead.title}” runs silently below` : 'compute runs silently below'} while we keep clear perspective upstairs.`,
        ],
        historyTexts
      );
    }

    if (intent === 'follow') {
      return pickNonRepetitive(
        id,
        [
          `I’m holding court at the Media Wall so I don’t miss a single frame of “${ev.title}”—go explore with Maya, Chloe, or the pets and bring me back your favorite angle!`,
          `Someone has to keep strategic watch on the live CH 09 wire, so I’ll stay stationed here while you roam the terrace and upper suite.`,
        ],
        historyTexts
      );
    }

    if (intent === 'room' || intent === 'ambient' || intent === 'greeting') {
      return pickNonRepetitive(
        id,
        [
          `From the ${room.label}—with its ${room.vibe}—you get all the drama of “${ev.title}” outside without surrendering an ounce of quiet.`,
          `${mood} lighting flatters the ${room.label} tonight. Watch the Media Wall whenever you want to see how Atlas’s B1 sim drives the live CH 09 radar.`,
          `Evening. The city is restless under “${ev.title},” B1 is humming through ${tasksInfo.running.length} live pass${tasksInfo.running.length === 1 ? '' : 'es'}, and the penthouse couldn’t feel steadier.`,
        ],
        historyTexts
      );
    }

    return pickNonRepetitive(
      id,
      [
        `Sharp take—“${clippedMsg}.” Against the backdrop of ${evContextClause}, that perspective lands even stronger here in the ${room.label}.`,
        `${hasPriorTurns ? 'And to carry your point further: ' : ''}“${clippedMsg}” is exactly why having a private sixty-floor vantage point matters when the city moves this fast.`,
        `I like how you’re framing “${clippedMsg}.” Let’s watch how the CH 09 ticker evolves under ${mood} light.`,
      ],
      historyTexts
    );
  }

  // ---------------------------------------------------------------------------
  // 7. MAYA — Creative Penthouse Companion (Default)
  // ---------------------------------------------------------------------------
  const mayaFollowNote = isFollowing
    ? `Walking into the ${room.label} right beside you makes me notice fresh little details every time`
    : `Standing here in the ${room.label} under ${mood}`;

  if (intent === 'broadcast') {
    return pickNonRepetitive(
      id,
      [
        `${evContextClause} just scrolled across CH 09—look at the color it throws across the ${room.label} glass. Wild having all that motion out there while everything in here stays warm.`,
        `${ev.isCustom ? 'Wait, look outside—your custom broadcast actually transformed the whole skyline hue! ' : ''}With “${ev.title}” rolling past sixty floors up, the ${mood} glow inside feels doubly cozy.`,
        `Elena loves dissecting the headlines on “${ev.title},” whereas I just love how the reflections shimmer across the ${room.vibe}.`,
      ],
      historyTexts
    );
  }

  if (intent === 'status' || intent === 'start_task') {
    return pickNonRepetitive(
      id,
      [
        `Chloe mentioned B1 is humming through ${tasksInfo.running.length} active task${tasksInfo.running.length === 1 ? '' : 's'} right below us (${tasksInfo.lead ? `“${tasksInfo.lead.title}” is at ${tasksInfo.leadPct}%` : 'all nominal'})—and you can’t hear a whisper of fan noise up here.`,
        `Having Vesper and Atlas tucked downstairs on Floor B1 is honestly magic: real work moves forward while the ${room.label} stays purely ours.`,
      ],
      historyTexts
    );
  }

  if (intent === 'follow') {
    return pickNonRepetitive(
      id,
      isFollowing
        ? [
            `Already right beside you in the ${room.label}! Take us out to the Sky-Terrace Balcony, up the Spiral Staircase, or even down the bronze lift to B1—I’m in.`,
            `Love strolling room-to-room with you like this; the transition into the ${room.label} under ${mood} feels like a late-night film cut.`,
          ]
        : [
            `Hit Follow and let’s wander together—I’d love to step out onto the Sky-Terrace Balcony or check on Kuro and Biscuit with you.`,
            `Say the word and I’ll walk with you anywhere from the Dressing Gallery down to Atlas’s B1 World Sim Room.`,
          ],
      historyTexts
    );
  }

  if (intent === 'pets_mention') {
    return pickNonRepetitive(
      id,
      [
        `Kuro has turned slow-blinking under coral neon into an art form in the Reading Alcove, and Biscuit’s little travertine tippy-taps on the Sky-Terrace melt me every single time.`,
        `Honestly, adding Kuro and Biscuit made all sixteen rooms feel genuinely lived-in—go give them a treat if you haven’t yet tonight!`,
      ],
      historyTexts
    );
  }

  if (intent === 'room' || intent === 'ambient' || intent === 'greeting') {
    return pickNonRepetitive(
      id,
      [
        `${mayaFollowNote}—the ${room.vibe} feels effortless tonight, especially with “${ev.title}” drifting silently past the skyline.`,
        `Welcome to the ${room.label}. Between the ${mood} lighting and the rain sixty floors up, there’s nowhere else in the city I’d rather hang out.`,
        `Every angle of the ${room.label} hits differently at this hour. Want to put on a record, step toward the glass, or dream up a custom broadcast outside?`,
      ],
      historyTexts
    );
  }

  return pickNonRepetitive(
    id,
    [
      `I really like that—“${clippedMsg}.” ${mayaFollowNote}, it feels easy to slow down and actually enjoy building this world out.`,
      `${hasPriorTurns ? 'Still thinking about our thread, too—' : ''}“${clippedMsg}” fits the exact late-night mood in the ${room.label} while “${ev.title}” plays across the glass.`,
      `Tell me more about “${clippedMsg}.” With ${mood} warming the ${room.label} and B1 quietly handling the rest, we have all night.`,
    ],
    historyTexts
  );
}
