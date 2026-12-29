import express from 'express';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { fileURLToPath } from 'url';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = Number(process.env.PORT) || 8081;
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.disable('x-powered-by');
app.use(express.json({ limit: '64mb' }));

// Resolve Three.js from local node_modules OR repo root node_modules OR VM root node_modules
const threeCandidates = [
  path.join(__dirname, 'node_modules', 'three'),
  path.join(__dirname, '..', 'node_modules', 'three'),
  '/home/antigravity/node_modules/three',
];
let threeDir = threeCandidates[0];
for (const c of threeCandidates) {
  try {
    await fs.access(path.join(c, 'build', 'three.module.js'));
    threeDir = c;
    break;
  } catch (_e) {}
}

app.use('/vendor/three', express.static(threeDir, { maxAge: '1d' }));
app.use('/shared', express.static(path.join(__dirname, '..', 'shared'), { maxAge: 0 }));
app.use(express.static(path.join(__dirname, 'public'), { maxAge: 0, etag: true }));

const SPLATS_DIR = path.join(__dirname, 'public', 'assets', 'splats');
const CUSTOM_MODELS_DIR = path.join(__dirname, 'public', 'assets', 'custom_models');
const MANIFEST_PATH = path.join(SPLATS_DIR, 'splats_manifest.json');
const GEN_SCRIPT = path.join(__dirname, 'scripts', 'generate_penthouse_splats.py');

function slugify(s) {
  return String(s || 'custom').toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'custom';
}

app.get('/healthz', (_req, res) => res.json({ ok: true, direction: '01-gaussian-splat-world', port }));

app.get('/api/splats', async (_req, res) => {
  try {
    const raw = await fs.readFile(MANIFEST_PATH, 'utf-8');
    res.json({ ok: true, splats: JSON.parse(raw) });
  } catch (_e) {
    res.json({ ok: true, splats: [] });
  }
});

app.post('/api/import', async (req, res) => {
  let tmpFile = null;
  try {
    const { filename = 'upload.bin', dataBase64 = '', label = '', floor = 'p1' } = req.body || {};
    if (!dataBase64) return res.status(400).json({ ok: false, error: 'Missing file data' });

    const ext = path.extname(filename).toLowerCase();
    const id = slugify(label || path.basename(filename, ext));
    const cleanB64 = dataBase64.includes(',') ? dataBase64.split(',').pop() : dataBase64;
    const buffer = Buffer.from(cleanB64, 'base64');

    if (['.spz', '.ply', '.splat'].includes(ext)) {
      await fs.mkdir(SPLATS_DIR, { recursive: true });
      const outName = `${id}${ext}`;
      await fs.writeFile(path.join(SPLATS_DIR, outName), buffer);
      const entry = {
        id,
        label: label || id.replace(/_/g, ' '),
        floor,
        format: ext.slice(1),
        spzUrl: ext === '.spz' ? `/assets/splats/${outName}` : null,
        plyUrl: ext === '.ply' ? `/assets/splats/${outName}` : null,
        splatUrl: ext === '.splat' ? `/assets/splats/${outName}` : null,
        url: `/assets/splats/${outName}`,
        eyeY: 1.62,
        custom: true,
      };
      return res.json({ ok: true, kind: 'splat', splat: entry });
    }

    if (['.glb', '.gltf', '.obj', '.stl'].includes(ext)) {
      await fs.mkdir(CUSTOM_MODELS_DIR, { recursive: true });
      const outName = `${id}${ext}`;
      await fs.writeFile(path.join(CUSTOM_MODELS_DIR, outName), buffer);
      return res.json({
        ok: true,
        kind: 'model3d',
        prop: { id: `prop_${id}_${Date.now()}`, label: label || id, url: `/assets/custom_models/${outName}`, format: ext.slice(1) },
      });
    }

    if (['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) {
      tmpFile = path.join(os.tmpdir(), `splat_in_${Date.now()}${ext}`);
      await fs.writeFile(tmpFile, buffer);
      const { stdout } = await execFileAsync('python3', [GEN_SCRIPT, '--single', '--input', tmpFile, '--id', id, '--label', label || id, '--floor', floor], { timeout: 60000 });
      const parsed = JSON.parse(stdout.trim().split('\n').pop());
      return res.json({ ok: true, kind: 'splat', splat: parsed.splat });
    }

    return res.status(400).json({ ok: false, error: `Unsupported file type: ${ext}` });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  } finally {
    if (tmpFile) await fs.unlink(tmpFile).catch(() => {});
  }
});

app.get('*', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

app.listen(port, host, () => {
  console.log(`01-gaussian-splat-world listening on http://localhost:${port}`);
});
