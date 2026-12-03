/**
 * Development-server endpoints for the tracking lab (/lab/tracking). Never part of a build.
 *
 *   GET  /__lab/list          files in local/recordings, newest first
 *   POST /__lab/save?name=x   writes the request body to local/recordings/x
 *
 * The files themselves are served by Vite at /local/recordings/<name>.
 * local/ is gitignored: recordings of the developer's own hand stay on this machine.
 */
import { mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const SAFE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,120}$/;

export function labPlugin() {
  return {
    name: 'ntact-tracking-lab',
    apply: 'serve',
    configureServer(server) {
      const folder = resolve(server.config.root, 'local', 'recordings');
      mkdirSync(folder, { recursive: true });

      server.middlewares.use('/__lab/list', (_request, response) => {
        const files = readdirSync(folder)
          .filter((name) => SAFE_NAME.test(name))
          .map((name) => {
            const info = statSync(join(folder, name));
            return { name, bytes: info.size, modified: info.mtime.toISOString() };
          })
          .sort((a, b) => b.modified.localeCompare(a.modified));
        response.setHeader('content-type', 'application/json');
        response.end(JSON.stringify(files));
      });

      server.middlewares.use('/__lab/save', (request, response) => {
        const name = new URL(request.url ?? '', 'http://localhost').searchParams.get('name') ?? '';
        if (request.method !== 'POST' || !SAFE_NAME.test(name)) {
          response.statusCode = 400;
          response.end('POST with a plain file name');
          return;
        }
        const chunks = [];
        request.on('data', (chunk) => chunks.push(chunk));
        request.on('end', () => {
          writeFileSync(join(folder, name), Buffer.concat(chunks));
          response.setHeader('content-type', 'application/json');
          response.end(JSON.stringify({ saved: `local/recordings/${name}` }));
        });
      });
    },
  };
}
