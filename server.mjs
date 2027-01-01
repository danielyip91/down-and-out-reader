import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_FILE = path.join(PUBLIC_DIR, 'data', 'book.json');
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

let cachedBook = null;

async function loadBook() {
  if (cachedBook) return cachedBook;
  const raw = await fs.readFile(DATA_FILE, 'utf8');
  cachedBook = JSON.parse(raw);
  return cachedBook;
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-cache'
  });
  res.end(body);
}

async function serveFile(res, filePath) {
  try {
    const stat = await fs.stat(filePath);
    if (!stat.isFile()) return false;
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const data = await fs.readFile(filePath);
    const cacheHeader = ['.png', '.jpg', '.jpeg', '.webp', '.woff2'].includes(ext)
      ? 'public, max-age=604800'
      : 'no-cache';
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': cacheHeader
    });
    res.end(data);
    return true;
  } catch {
    return false;
  }
}

export function createServer() {
  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const pathname = decodeURIComponent(url.pathname);

      if (pathname === '/api/health') {
        return sendJson(res, 200, { status: 'ok', app: 'down-and-out-reader' });
      }

      if (pathname === '/api/book') {
        const book = await loadBook();
        const summary = {
          meta: book.meta,
          chapters: book.chapters.map((ch) => ({
            number: ch.number,
            roman: ch.roman,
            part: ch.part,
            title_en: ch.title_en,
            title_zh: ch.title_zh,
            available: ch.available,
            wordCount: ch.wordCount,
            readingMinutes: ch.readingMinutes,
            illustration: ch.illustration || null,
            vignette: ch.vignette || null
          }))
        };
        return sendJson(res, 200, summary);
      }

      const chapterMatch = pathname.match(/^\/api\/chapters\/(\d+)$/);
      if (chapterMatch) {
        const num = Number(chapterMatch[1]);
        const book = await loadBook();
        const chapter = book.chapters.find((c) => c.number === num);
        if (!chapter) {
          return sendJson(res, 404, { error: 'Chapter not found' });
        }
        return sendJson(res, 200, chapter);
      }

      // Static file serving from public/
      const safePath = pathname === '/' ? '/index.html' : pathname;
      const resolved = path.normalize(path.join(PUBLIC_DIR, safePath));
      if (!resolved.startsWith(PUBLIC_DIR)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      const served = await serveFile(res, resolved);
      if (!served) {
        // Fallback to index.html for SPA hash/path navigation
        if (!path.extname(safePath)) {
          const fallback = await serveFile(res, path.join(PUBLIC_DIR, 'index.html'));
          if (fallback) return;
        }
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
      }
    } catch (err) {
      console.error('Server error:', err);
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Internal Server Error');
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const server = createServer();
  server.listen(PORT, HOST, () => {
    console.log(`Down and Out Reader running at http://${HOST}:${PORT}`);
  });
}
