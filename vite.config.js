import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs/promises';
import path from 'node:path';
async function readJson(filePath) {
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw);
}
async function writeJson(filePath, data) {
    const out = JSON.stringify(data, null, 2) + "\n";
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, out, 'utf-8');
}
export default defineConfig({
    plugins: [
        react(),
        {
            name: 'mission-control-fs-api',
            configureServer(server) {
                const repoRoot = path.resolve(__dirname, '..', '..', '..');
                const pipelinePath = path.join(repoRoot, 'career', 'pipeline.json');
                const statePath = path.join(repoRoot, 'career', 'mission-control', 'state.json');
                server.middlewares.use('/api/pipeline', async (req, res) => {
                    try {
                        if (req.method === 'GET') {
                            const data = await readJson(pipelinePath);
                            res.setHeader('Content-Type', 'application/json');
                            res.end(JSON.stringify(data));
                            return;
                        }
                        if (req.method === 'POST') {
                            let body = '';
                            req.on('data', (chunk) => (body += chunk));
                            req.on('end', async () => {
                                const data = JSON.parse(body);
                                await writeJson(pipelinePath, data);
                                res.statusCode = 200;
                                res.setHeader('Content-Type', 'application/json');
                                res.end(JSON.stringify({ ok: true }));
                            });
                            return;
                        }
                        res.statusCode = 405;
                        res.end('Method Not Allowed');
                    }
                    catch (err) {
                        res.statusCode = 500;
                        res.setHeader('Content-Type', 'application/json');
                        res.end(JSON.stringify({ ok: false, error: String(err?.message ?? err) }));
                    }
                });
                server.middlewares.use('/api/state', async (req, res) => {
                    try {
                        if (req.method === 'GET') {
                            const data = await readJson(statePath).catch(() => ({ schemaVersion: 1 }));
                            res.setHeader('Content-Type', 'application/json');
                            res.end(JSON.stringify(data));
                            return;
                        }
                        if (req.method === 'POST') {
                            let body = '';
                            req.on('data', (chunk) => (body += chunk));
                            req.on('end', async () => {
                                const data = JSON.parse(body);
                                await writeJson(statePath, data);
                                res.statusCode = 200;
                                res.setHeader('Content-Type', 'application/json');
                                res.end(JSON.stringify({ ok: true }));
                            });
                            return;
                        }
                        res.statusCode = 405;
                        res.end('Method Not Allowed');
                    }
                    catch (err) {
                        res.statusCode = 500;
                        res.setHeader('Content-Type', 'application/json');
                        res.end(JSON.stringify({ ok: false, error: String(err?.message ?? err) }));
                    }
                });
            },
        },
    ],
});
