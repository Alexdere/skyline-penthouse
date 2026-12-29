import express from 'express';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = Number(process.env.PORT) || 8083;
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.disable('x-powered-by');
app.use(express.json({ limit: '64mb' }));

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

app.get('/healthz', (_req, res) => res.json({ ok: true, direction: '03-archviz-cycles-mesh', port }));

app.get('*', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

app.listen(port, host, () => {
  console.log(`03-archviz-cycles-mesh listening on http://localhost:${port}`);
});
