import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = Number(process.env.PORT) || 8080;
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));

// Serve Three.js locally so ES module imports work offline / in sandboxed previews.
app.use(
  '/vendor/three',
  express.static(path.join(__dirname, 'node_modules', 'three'), {
    maxAge: '1d',
    immutable: false,
  })
);

app.use(
  express.static(path.join(__dirname, 'public'), {
    maxAge: 0,
    etag: true,
  })
);

app.get('/healthz', (_req, res) => {
  res.status(200).json({ ok: true });
});

function buildCompanionReply({
  characterId = 'maya',
  message = '',
  zoneName = 'Rain Lounge',
  mood = 'Coral Rain',
  worldEventTitle = 'SECTOR 4 SKYWAY DIVERTED',
} = {}) {
  const msg = String(message || '').trim().slice(0, 400);
  const lower = msg.toLowerCase();

  if (characterId === 'elena') {
    if (lower.includes('news') || lower.includes('tv') || lower.includes('outside') || lower.includes('world')) {
      return `Keep an eye on the screen — “${worldEventTitle}.” Everything below feels noisy tonight, which makes staying up in the ${zoneName} under ${mood} light feel even calmer.`;
    }
    if (lower.includes('b1') || lower.includes('agent') || lower.includes('floor') || lower.includes('elevator')) {
      return `Down on B1, the three desk agents are running quiet background passes while we watch the skyline. Take the bronze elevator by the stairwell whenever you want to check in.`;
    }
    if (lower.includes('mood') || lower.includes('light')) {
      return `${mood} suits the glass tonight. If you trigger the Orbital Mirror feed in the Director panel, the whole city skyline shifts warmer in seconds.`;
    }
    if (msg) {
      return `I hear you on “${msg.slice(0, 80)}${msg.length > 80 ? '…' : ''}”. From up here with “${worldEventTitle}” playing silently across the room, the outside world feels far away and completely manageable.`;
    }
    return `Still tracking the broadcast — “${worldEventTitle}.” Everything inside the penthouse is steady.`;
  }

  if (characterId === 'chloe') {
    if (lower.includes('b1') || lower.includes('agent') || lower.includes('floor') || lower.includes('elevator') || lower.includes('ops')) {
      return `Floor B1 Agent Ops reports 3 active agents online: Research Desk, World Feed Curator, and Asset Staging. Elevator shaft is unlocked whenever you're ready for us to build out that lower room.`;
    }
    if (lower.includes('news') || lower.includes('tv') || lower.includes('world')) {
      return `Current live feed is locked to “${worldEventTitle}.” Exterior traffic pods and tower lighting are synced to match the broadcast.`;
    }
    if (lower.includes('vr') || lower.includes('headset')) {
      return `The whole apartment is already built at exact 1:1 meter scale, so when you swap in final 3D assets later we can drop straight into headset walkthrough mode.`;
    }
    if (msg) {
      return `Noted — “${msg.slice(0, 80)}${msg.length > 80 ? '…' : ''}”. I’m keeping systems synced across the ${zoneName} and logging ideas for Floor B1 while “${worldEventTitle}” runs.`;
    }
    return `All penthouse systems nominal. Lighting is set to ${mood} and 3 agents are active downstairs on B1.`;
  }

  // Maya — warm creative companion
  if (lower.includes('news') || lower.includes('tv') || lower.includes('world') || lower.includes('outside')) {
    return `“${worldEventTitle}” just ticked across the screen again. Kind of comforting having the whole city moving out there while our coffee stays warm in here.`;
  }
  if (lower.includes('pet') || lower.includes('cat') || lower.includes('dog')) {
    return `There’s a perfect sunny spot right by the curved glass and another by the spa hearth for a pet bed once we bring them home.`;
  }
  if (lower.includes('b1') || lower.includes('agent') || lower.includes('floor')) {
    return `Chloe says the crew down on B1 is humming along quietly. Nice knowing the work stays tucked below the floor while this lounge stays ours.`;
  }
  if (msg) {
    return `I like that — “${msg.slice(0, 80)}${msg.length > 80 ? '…' : ''}”. Grab a seat by the rain window with me under the ${mood} glow and let’s sketch it out slowly.`;
  }
  return `Welcome back to the ${zoneName}. The rain is perfect tonight—want to chat or check the broadcast?`;
}

app.get('/api/chat', (req, res) => {
  res.status(200).json({ reply: buildCompanionReply(req.query) });
});

app.post('/api/chat', (req, res) => {
  res.status(200).json({ reply: buildCompanionReply(req.body) });
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(port, host, () => {
  console.log(`Server listening on http://localhost:${port}`);
});
