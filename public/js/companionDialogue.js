/**
 * Local contextual dialogue engine for penthouse companions & Floor B1 embodied agents.
 */
export const RESIDENT_PROFILES = {
  maya: {
    name: 'Maya',
    role: 'Companion · Rain Lounge',
    activity: 'Warming up by the rain-streaked glass',
    lines: [
      'The rain sounds completely different from sixty floors up—like static over a velvet speaker.',
      'Pull up the cushion if you want the corner view. The neon catches the curved glass right at midnight.',
      'Knowing the working crew stays tucked below us on B1 makes this lounge feel genuinely peaceful.',
    ],
  },
  elena: {
    name: 'Elena',
    role: 'World Watch · Rain Lounge',
    activity: 'Watching the skyline & live news feed',
    lines: [
      'The curved walnut stair pulls the whole lower lounge right up into the bedroom wing.',
      'Try switching the World Broadcast in Director—you can literally watch the city haze respond outside.',
      'Stay inside as long as you want. Everything outside just rolls past the glass.',
    ],
  },
  chloe: {
    name: 'Chloe',
    role: 'AI Assistant · Penthouse',
    activity: 'Syncing systems & agent handoffs',
    lines: [
      'Penthouse lighting, rain feed, and Floor B1 ops are all steady tonight.',
      'Check the private bronze elevator whenever you want to visit Vesper and Atlas downstairs.',
      'Everything here runs at calm real-world scale—ready whenever you want to add pets or VR later.',
    ],
  },
  vesper: {
    name: 'Vesper',
    role: 'B1 Ops Lead · Floor B1',
    activity: 'Coordinating background agent workflows',
    lines: [
      'Welcome down to B1. Quiet consoles, zero clutter—everything runs below the lounge so upstairs stays yours.',
      'We currently have three desks active: research sweeps, world broadcast curation, and future asset staging.',
      'Tell us which rooms or companions you want to bring into the apartment next.',
    ],
  },
  atlas: {
    name: 'Atlas',
    role: 'World Curator · Floor B1',
    activity: 'Directing outside skyline & TV broadcast',
    lines: [
      'I sync the live skyline news ticker with the window mood upstairs—rain diversions, orbital mirrors, or quiet grid dim-outs.',
      'That keeps the apartment finite and cozy while making the city outside feel alive.',
      'Swap the World Broadcast from Director anytime to test another evening outside.',
    ],
  },
};

export function buildCompanionReply({
  characterId = 'maya',
  message = '',
  zoneName = 'Rain Lounge',
  mood = 'Coral Rain',
  worldEventTitle = 'SECTOR 4 SKYWAY DIVERTED',
} = {}) {
  const msg = String(message || '').trim().slice(0, 400);
  const lower = msg.toLowerCase();

  if (characterId === 'vesper') {
    if (lower.includes('news') || lower.includes('tv') || lower.includes('world')) {
      return `Atlas is feeding “${worldEventTitle}” upstairs right now. We keep the noise down here on B1 and let you react from the lounge.`;
    }
    if (lower.includes('pet') || lower.includes('dog') || lower.includes('cat')) {
      return `Asset Staging already cleared corner lounge and studio daybed spots for pets whenever you're ready to drop them in.`;
    }
    if (lower.includes('vr') || lower.includes('headset')) {
      return `Every room is mapped onto real 3D perspective depth meshes—great foundation while we transition toward full volumetric VR assets.`;
    }
    if (msg) {
      return `Logged down on B1: “${msg.slice(0, 80)}${msg.length > 80 ? '…' : ''}”. Desks are humming cleanly while ${mood} holds upstairs.`;
    }
    return `All three B1 consoles are green. Ready whenever you want to assign the next world event or room build.`;
  }

  if (characterId === 'atlas') {
    if (lower.includes('news') || lower.includes('tv') || lower.includes('world') || lower.includes('sky')) {
      return `Live feed is set to “${worldEventTitle}.” Exterior window tint, rain velocity, and distant sky-traffic glints are synced right now.`;
    }
    if (lower.includes('b1') || lower.includes('agent') || lower.includes('floor')) {
      return `Right here beside Vesper—I curate the outside world narrative so your apartment feels grounded in a living city.`;
    }
    if (msg) {
      return `I can weave “${msg.slice(0, 80)}${msg.length > 80 ? '…' : ''}” into the next evening broadcast cycle while keeping the ${zoneName} calm.`;
    }
    return `Current city layer: “${worldEventTitle}.” Want to test another event in the Director panel?`;
  }

  if (characterId === 'elena') {
    if (lower.includes('news') || lower.includes('tv') || lower.includes('outside') || lower.includes('world')) {
      return `Keep an eye on the ticker — “${worldEventTitle}.” Everything below feels loud tonight, which makes staying up in the ${zoneName} under ${mood} light feel even calmer.`;
    }
    if (lower.includes('b1') || lower.includes('agent') || lower.includes('floor') || lower.includes('elevator')) {
      return `Vesper and Atlas are running quiet passes down on B1. Take the bronze elevator from the foyer whenever you want to check in.`;
    }
    if (lower.includes('mood') || lower.includes('light')) {
      return `${mood} suits the glass tonight. Trigger Orbital Mirror Test in Director and watch the whole window hue warm up instantly.`;
    }
    if (msg) {
      return `I hear you on “${msg.slice(0, 80)}${msg.length > 80 ? '…' : ''}”. With “${worldEventTitle}” playing silently across the glass, the outside world feels completely manageable.`;
    }
    return `Still tracking the broadcast — “${worldEventTitle}.” Everything inside the penthouse is steady.`;
  }

  if (characterId === 'chloe') {
    if (lower.includes('b1') || lower.includes('agent') || lower.includes('floor') || lower.includes('elevator') || lower.includes('ops')) {
      return `Floor B1 Agent Ops reports 3 active agents online: Vesper (Ops Lead), Atlas (World Curator), and Desk Staging. Head down the bronze elevator anytime.`;
    }
    if (lower.includes('news') || lower.includes('tv') || lower.includes('world')) {
      return `Current live feed is locked to “${worldEventTitle}.” Exterior window mood and traffic shimmer are synced across every floor.`;
    }
    if (lower.includes('vr') || lower.includes('headset')) {
      return `We designed every floor as a finite, walkable sanctuary first—ready to connect real-time VR assets as the project grows.`;
    }
    if (msg) {
      return `Noted — “${msg.slice(0, 80)}${msg.length > 80 ? '…' : ''}”. Keeping systems synced across the ${zoneName} and queuing updates for Floor B1.`;
    }
    return `All penthouse systems nominal. Lighting is set to ${mood} and 3 agents are active downstairs on B1.`;
  }

  // Maya — warm creative companion
  if (lower.includes('news') || lower.includes('tv') || lower.includes('world') || lower.includes('outside')) {
    return `“${worldEventTitle}” just ticked across the news bar again. Comforting having the whole city moving out there while our coffee stays warm in here.`;
  }
  if (lower.includes('pet') || lower.includes('cat') || lower.includes('dog')) {
    return `There’s a perfect warm spot right by the curved glass and another by the studio daybed for a pet bed once we bring them home.`;
  }
  if (lower.includes('b1') || lower.includes('agent') || lower.includes('floor')) {
    return `Vesper and Atlas keep the work humming quietly downstairs on B1, so this lounge stays entirely ours.`;
  }
  if (msg) {
    return `I like that — “${msg.slice(0, 80)}${msg.length > 80 ? '…' : ''}”. Stay by the rain window with me under the ${mood} glow and let’s keep building it out.`;
  }
  return `Welcome back to the ${zoneName}. The rain is perfect tonight—want to chat or check the broadcast?`;
}
