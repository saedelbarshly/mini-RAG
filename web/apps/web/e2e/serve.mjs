/**
 * Runs the same standalone server the container runs, instead of `next start`.
 * In front of it, on PORT, one address for the app and the API, as nginx does.
 * Otherwise the browser would not send the session cookie to both.
 */
import { cpSync } from 'node:fs';
import { createServer, request } from 'node:http';
import { api } from './api.ts';

const host = '127.0.0.1';
const port = Number(process.env.PORT);
const apiPort = port + 1;
const appPort = port + 2;

api.listen(apiPort, host);

createServer((incoming, outgoing) => {
  const { url, method, headers } = incoming;
  const target = { host, port: url?.startsWith('/api/') ? apiPort : appPort };
  const forwarded = request({ ...target, path: url, method, headers }, (answer) => {
    outgoing.writeHead(answer.statusCode ?? 502, answer.headers);
    answer.pipe(outgoing);
  });
  forwarded.on('error', () => outgoing.writeHead(502).end());
  incoming.pipe(forwarded);
}).listen(port, host);

cpSync('.next/static', '.next/standalone/apps/web/.next/static', { recursive: true });
Object.assign(process.env, { PORT: appPort, HOSTNAME: host, API_URL: `http://${host}:${apiPort}` });
await import('../.next/standalone/apps/web/server.js');
