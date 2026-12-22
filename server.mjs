import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const PUBLIC_DIR = path.resolve(__dirname, 'public');
const PORT = Number(process.env.PORT) || 4173;
const HOST = process.env.HOST || '127.0.0.1';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8'
};

export const SECURITY_HEADERS = Object.freeze({
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
  'X-Frame-Options': 'DENY'
});

const NO_STORE_EXTS = new Set(['.html', '.js', '.mjs']);

function isInsideDir(resolvedPath, rootDir) {
  const normalizedRoot = path.resolve(rootDir);
  const normalizedTarget = path.resolve(resolvedPath);
  if (process.platform === 'win32') {
    const rootLower = normalizedRoot.toLowerCase();
    const targetLower = normalizedTarget.toLowerCase();
    return targetLower === rootLower || targetLower.startsWith(rootLower + path.sep);
  }
  return (
    normalizedTarget === normalizedRoot ||
    normalizedTarget.startsWith(normalizedRoot + path.sep)
  );
}

function sendPlainText(res, statusCode, message, extraHeaders = {}, isHead = false) {
  res.writeHead(statusCode, {
    ...SECURITY_HEADERS,
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(isHead ? undefined : message);
}

export function createSolaceServer({ publicDir = PUBLIC_DIR } = {}) {
  const rootDir = path.resolve(publicDir);

  return http.createServer(async (req, res) => {
    const method = (req.method || 'GET').toUpperCase();
    const isHead = method === 'HEAD';

    if (method !== 'GET' && method !== 'HEAD') {
      sendPlainText(res, 405, 'Method Not Allowed', { Allow: 'GET, HEAD' }, false);
      return;
    }

    try {
      const rawUrl = req.url || '/';
      const rawPathOnly = rawUrl.split('?')[0].split('#')[0] || '/';

      let decodedPathname;
      try {
        decodedPathname = decodeURIComponent(rawPathOnly);
      } catch {
        sendPlainText(res, 400, 'Bad Request', {}, isHead);
        return;
      }

      if (decodedPathname.includes('\0')) {
        sendPlainText(res, 400, 'Bad Request', {}, isHead);
        return;
      }

      // Explicitly block path traversal segments before resolving
      if (/(^|[\\/])\.\.([\\/]|$)/.test(decodedPathname)) {
        sendPlainText(res, 403, 'Forbidden', {}, isHead);
        return;
      }

      const requestedPath = decodedPathname === '/' ? '/index.html' : decodedPathname;
      const relativeTarget = requestedPath.replace(/^[/\\]+/, '');
      let resolved = path.resolve(rootDir, relativeTarget);

      if (!isInsideDir(resolved, rootDir)) {
        sendPlainText(res, 403, 'Forbidden', {}, isHead);
        return;
      }

      try {
        const stats = await fs.stat(resolved);
        if (stats.isDirectory()) {
          resolved = path.resolve(resolved, 'index.html');
          if (!isInsideDir(resolved, rootDir)) {
            sendPlainText(res, 403, 'Forbidden', {}, isHead);
            return;
          }
          await fs.stat(resolved);
        }
      } catch {
        // SPA fallback to index.html for unknown routes without a file extension
        if (!path.extname(decodedPathname)) {
          resolved = path.resolve(rootDir, 'index.html');
        } else {
          sendPlainText(res, 404, 'Not Found', {}, isHead);
          return;
        }
      }

      const ext = path.extname(resolved).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      const cacheControl = NO_STORE_EXTS.has(ext) ? 'no-store' : 'public, max-age=300';
      const content = await fs.readFile(resolved);

      res.writeHead(200, {
        ...SECURITY_HEADERS,
        'Content-Type': contentType,
        'Cache-Control': cacheControl
      });
      res.end(isHead ? undefined : content);
    } catch (err) {
      console.error('Server error:', err);
      sendPlainText(res, 500, 'Internal Server Error', {}, isHead);
    }
  });
}

const isMainModule = (() => {
  if (!process.argv[1]) return false;
  const entry = path.resolve(process.argv[1]);
  const self = path.resolve(__filename);
  return process.platform === 'win32'
    ? entry.toLowerCase() === self.toLowerCase()
    : entry === self;
})();

if (isMainModule) {
  const server = createSolaceServer();
  server.listen(PORT, HOST, () => {
    console.log(`Solace is running at http://${HOST}:${PORT}`);
  });
}
