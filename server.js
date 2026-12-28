import { execFile } from 'child_process';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
const STATE_PATH = path.join(DATA_DIR, 'sanctuary_state.json');
const PIPELINE_SCRIPT = path.join(__dirname, 'scripts', 'studio_pipeline.py');

const DEFAULT_WORK_NOTES =
  '### Night Studio Scratchpad\n- Welcome home. Sketch ideas, world events, or B1 agent directives here.\n';

const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const MODEL_EXTENSIONS = new Set(['.glb', '.gltf', '.obj', '.stl', '.ply', '.fbx', '.blend', '.dae']);
const ALLOWED_EXTENSIONS = new Set([...IMAGE_EXTENSIONS, ...MODEL_EXTENSIONS]);
const VALID_FLOORS = new Set(['p1', 'p2', 'b1']);
const VALID_CAST_KINDS = new Set(['companion', 'assistant', 'agent', 'pet']);

const app = express();
const port = Number(process.env.PORT) || 8080;
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.disable('x-powered-by');
app.use(express.json({ limit: '64mb' }));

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

function createDefaultStudioState() {
  return {
    customRooms: [],
    customCast: [],
    placedProps: [],
    customArtworkUrl: null,
    workNotes: DEFAULT_WORK_NOTES,
  };
}

function normalizeStudioState(raw) {
  const base = createDefaultStudioState();
  if (!raw || typeof raw !== 'object') {
    return base;
  }
  return {
    ...base,
    customRooms: Array.isArray(raw.customRooms) ? raw.customRooms : [],
    customCast: Array.isArray(raw.customCast) ? raw.customCast : [],
    placedProps: Array.isArray(raw.placedProps) ? raw.placedProps : [],
    customArtworkUrl:
      raw.customArtworkUrl === null || typeof raw.customArtworkUrl === 'string'
        ? raw.customArtworkUrl
        : null,
    workNotes: typeof raw.workNotes === 'string' ? raw.workNotes : DEFAULT_WORK_NOTES,
  };
}

async function readStudioState() {
  try {
    const raw = await fs.readFile(STATE_PATH, 'utf8');
    return normalizeStudioState(JSON.parse(raw));
  } catch (_err) {
    return createDefaultStudioState();
  }
}

async function writeStudioStateAtomic(state) {
  const normalized = normalizeStudioState(state);
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpName = `.sanctuary_state.${process.pid}.${Date.now()}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  const tmpPath = path.join(DATA_DIR, tmpName);
  await fs.writeFile(tmpPath, JSON.stringify(normalized, null, 2), 'utf8');
  await fs.rename(tmpPath, STATE_PATH);
  return normalized;
}

// Serialize state & pipeline mutations so concurrent imports/layout saves never clobber sanctuary_state.json
let stateMutationQueue = Promise.resolve();
function enqueueStateMutation(taskFn) {
  const run = stateMutationQueue.then(taskFn, taskFn);
  stateMutationQueue = run.catch(() => {});
  return run;
}

function parsePipelineJson(stdout) {
  const trimmed = String(stdout || '').trim();
  if (!trimmed) {
    throw new Error('Empty output from studio_pipeline.py');
  }
  try {
    return JSON.parse(trimmed);
  } catch (_err) {
    const lines = trimmed.split(/\r?\n/);
    for (let i = lines.length - 1; i >= 0; i--) {
      const line = lines[i].trim();
      if (line.startsWith('{') && line.endsWith('}')) {
        return JSON.parse(line);
      }
    }
    throw new Error(`Invalid JSON from studio_pipeline.py: ${trimmed.slice(0, 200)}`);
  }
}

async function runStudioPipeline(args, timeoutMs = 120_000) {
  try {
    const { stdout } = await execFileAsync('python3', [PIPELINE_SCRIPT, ...args], {
      cwd: __dirname,
      timeout: timeoutMs,
      maxBuffer: 16 * 1024 * 1024,
    });
    return parsePipelineJson(stdout);
  } catch (err) {
    if (err && err.stdout) {
      try {
        const parsed = parsePipelineJson(err.stdout);
        if (parsed && parsed.error) {
          throw new Error(parsed.error);
        }
      } catch (innerErr) {
        if (innerErr instanceof Error && innerErr.message && !innerErr.message.startsWith('Invalid JSON')) {
          throw innerErr;
        }
      }
    }
    throw err;
  }
}

let cachedTools = null;
let toolStatusPromise = null;

async function getToolStatusCached() {
  if (cachedTools) {
    return cachedTools;
  }
  if (toolStatusPromise) {
    return toolStatusPromise;
  }
  toolStatusPromise = (async () => {
    try {
      const parsed = await runStudioPipeline(['status'], 20_000);
      if (parsed && parsed.ok && parsed.tools) {
        cachedTools = parsed.tools;
        return cachedTools;
      }
    } catch (_err) {
      // Fall through to safe fallback tool descriptor without caching failure permanently
    } finally {
      toolStatusPromise = null;
    }
    return {
      depthAnythingV2: { ready: false, label: 'Depth Anything V2 (ONNX)' },
      briaRmbg2: { ready: false, label: 'BRIA RMBG-2.0 Cutout' },
      trimeshGlb: { ready: false, label: 'Trimesh GLB Compiler' },
      blenderHeadless: { ready: false, label: 'Blender 4.0 Headless' },
    };
  })();
  return toolStatusPromise;
}

// Warm up tool status cache asynchronously on startup so GET /api/studio/state responds in <5ms immediately.
void getToolStatusCached();

function sanitizeText(val, maxLen = 80) {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, maxLen);
}

function slugifyId(raw, fallback = 'custom_asset') {
  const cleaned = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  return cleaned || fallback;
}

function sanitizePlainObject(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return {};
  }
  const clean = {};
  for (const [k, v] of Object.entries(obj)) {
    if (!/^[a-zA-Z0-9_]{1,32}$/.test(k)) continue;
    if (typeof v === 'number' && Number.isFinite(v)) {
      clean[k] = v;
    } else if (typeof v === 'string') {
      clean[k] = sanitizeText(v, 120);
    } else if (typeof v === 'boolean') {
      clean[k] = v;
    }
  }
  return clean;
}

function sanitizePlacement(placement, fallbackFloor = 'p1') {
  const raw = sanitizePlainObject(placement);
  const floor = VALID_FLOORS.has(raw.floor)
    ? raw.floor
    : VALID_FLOORS.has(fallbackFloor)
      ? fallbackFloor
      : 'p1';
  const out = { ...raw, floor };
  const numericDefaults = { x: -2.2, y: 0.0, z: 1.2, rotY: 0.0, scale: 1.0 };
  for (const [key, defVal] of Object.entries(numericDefaults)) {
    const n = Number(raw[key]);
    out[key] = Number.isFinite(n) ? n : defVal;
  }
  return out;
}

app.get('/api/studio/state', async (_req, res) => {
  try {
    const [tools, state] = await Promise.all([getToolStatusCached(), readStudioState()]);
    res.set('Cache-Control', 'no-store');
    res.status(200).json({ ok: true, tools, state });
  } catch (err) {
    res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to load studio state',
    });
  }
});

app.post('/api/studio/import', async (req, res) => {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const rawKind = sanitizeText(body.kind, 24).toLowerCase();
  const kind = rawKind === 'model' ? 'model3d' : rawKind;

  if (!['room', 'cast', 'model3d', 'artwork'].includes(kind)) {
    return res.status(400).json({
      ok: false,
      error: 'Invalid import kind. Expected room, cast, model3d, or artwork.',
    });
  }

  const filename = sanitizeText(body.filename, 180) || 'upload';
  const ext = path.extname(filename).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return res.status(400).json({
      ok: false,
      error: `Unsupported file extension "${ext || '(none)'}".`,
    });
  }

  if (kind === 'model3d' && !MODEL_EXTENSIONS.has(ext)) {
    return res.status(400).json({
      ok: false,
      error: `Extension "${ext}" is not a supported 3D model format.`,
    });
  }
  if (kind !== 'model3d' && !IMAGE_EXTENSIONS.has(ext)) {
    return res.status(400).json({
      ok: false,
      error: `Extension "${ext}" is not a supported image format (.jpg, .jpeg, .png, .webp).`,
    });
  }

  if (typeof body.dataBase64 !== 'string' || body.dataBase64.trim().length === 0) {
    return res.status(400).json({
      ok: false,
      error: 'Missing base64 file payload (dataBase64).',
    });
  }

  const strippedBase64 = body.dataBase64
    .trim()
    .replace(/^data:[^,]*;base64,/i, '')
    .replace(/\s+/g, '');

  let fileBuffer;
  try {
    fileBuffer = Buffer.from(strippedBase64, 'base64');
  } catch (_err) {
    return res.status(400).json({ ok: false, error: 'Invalid base64 payload.' });
  }

  if (!fileBuffer || fileBuffer.length === 0) {
    return res.status(400).json({ ok: false, error: 'Decoded upload payload is empty.' });
  }

  const meta = body.meta && typeof body.meta === 'object' && !Array.isArray(body.meta) ? body.meta : {};
  const stem = path.basename(filename, ext);
  const label = sanitizeText(meta.label || meta.name || stem, 64);
  const assetId = slugifyId(
    meta.id || meta.assetId || label || stem,
    `${kind}_${Date.now().toString(36)}`
  );

  const tmpFile = path.join(
    os.tmpdir(),
    `skyline_studio_${process.pid}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}${ext}`
  );

  try {
    await fs.writeFile(tmpFile, fileBuffer);

    let cliArgs;
    if (kind === 'room') {
      const floorCandidate = sanitizeText(meta.floor || meta.floorGroup, 8).toLowerCase();
      const floor = VALID_FLOORS.has(floorCandidate) ? floorCandidate : 'p1';
      const anchorJson = JSON.stringify(sanitizePlainObject(meta.anchor));
      cliArgs = [
        'import-room',
        '--input',
        tmpFile,
        '--id',
        assetId,
        '--label',
        label,
        '--floor',
        floor,
        '--anchor',
        anchorJson,
      ];
    } else if (kind === 'cast') {
      const name = sanitizeText(meta.name || meta.label || stem, 48);
      const role = sanitizeText(meta.role, 64);
      const castKindCandidate = sanitizeText(meta.castKind || meta.kind, 24).toLowerCase();
      const castKind = VALID_CAST_KINDS.has(castKindCandidate) ? castKindCandidate : 'companion';
      const room = slugifyId(meta.room || meta.defaultRoom || 'rain_lounge', 'rain_lounge');
      const posJson = JSON.stringify(sanitizePlainObject(meta.pos || meta.shellPos));
      cliArgs = [
        'import-cast',
        '--input',
        tmpFile,
        '--id',
        assetId,
        '--name',
        name,
        '--role',
        role,
        '--kind',
        castKind,
        '--room',
        room,
        '--pos',
        posJson,
      ];
    } else if (kind === 'model3d') {
      const floorCandidate = sanitizeText(meta.floor, 8).toLowerCase();
      const placementJson = JSON.stringify(sanitizePlacement(meta.placement, floorCandidate || 'p1'));
      cliArgs = [
        'import-model',
        '--input',
        tmpFile,
        '--id',
        assetId,
        '--label',
        label,
        '--placement',
        placementJson,
      ];
    } else {
      cliArgs = ['import-artwork', '--input', tmpFile, '--id', assetId];
    }

    const result = await enqueueStateMutation(() => runStudioPipeline(cliArgs, 120_000));
    if (!result || result.ok === false) {
      return res.status(500).json({
        ok: false,
        error: (result && result.error) || 'Studio pipeline import failed.',
      });
    }

    return res.status(200).json(result);
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Studio pipeline execution error.',
    });
  } finally {
    await fs.unlink(tmpFile).catch(() => {});
  }
});

app.post('/api/studio/layout', async (req, res) => {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};

  try {
    await enqueueStateMutation(async () => {
      const current = await readStudioState();
      const next = { ...current };

      if (Array.isArray(body.placedProps)) {
        next.placedProps = body.placedProps;
      }
      if (Array.isArray(body.customRooms)) {
        next.customRooms = body.customRooms;
      }
      if (Array.isArray(body.customCast)) {
        next.customCast = body.customCast;
      }
      if (body.customArtworkUrl === null || typeof body.customArtworkUrl === 'string') {
        next.customArtworkUrl = body.customArtworkUrl ? sanitizeText(body.customArtworkUrl, 512) : null;
      }
      if (typeof body.workNotes === 'string') {
        next.workNotes = body.workNotes.slice(0, 100_000);
      }

      await writeStudioStateAtomic(next);
    });

    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to save studio layout.',
    });
  }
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

// Clean JSON error handler for /api/* routes (e.g. body-parser payload too large or invalid JSON)
app.use('/api', (err, _req, res, _next) => {
  const status = typeof err?.status === 'number' ? err.status : 500;
  res.status(status).json({
    ok: false,
    error: err instanceof Error ? err.message : 'API request error',
  });
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(port, host, () => {
  console.log(`Server listening on http://localhost:${port}`);
});
