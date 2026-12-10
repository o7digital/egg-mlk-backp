import { createServer } from 'node:http';
try { process.loadEnvFile('.env.local'); } catch (error) { if (error.code !== 'ENOENT') throw error; }
const { handler } = await import('../server/app.mjs');
const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || '127.0.0.1';
createServer(handler).listen(port, host, () => console.log('Gallo Giro demo: http://' + host + ':' + port));
