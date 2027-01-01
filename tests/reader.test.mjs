import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from '../server.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('book.json integrity: 38 chapters in TOC, Chapters 1-10 fully bilingual', async () => {
  const raw = await fs.readFile(path.join(ROOT, 'public', 'data', 'book.json'), 'utf8');
  const book = JSON.parse(raw);

  assert.equal(book.chapters.length, 38, 'Expected all 38 chapters in book structure');

  const available = book.chapters.filter((c) => c.available);
  assert.equal(available.length, 10, 'Expected Chapters 1-10 available in v0.1');

  for (let i = 0; i < 10; i++) {
    const ch = available[i];
    assert.equal(ch.number, i + 1);
    assert.ok(ch.title_en.length > 0, `Ch ${ch.number} missing title_en`);
    assert.ok(ch.title_zh.length > 0, `Ch ${ch.number} missing title_zh`);
    assert.ok(ch.paragraphs.length > 0, `Ch ${ch.number} has no paragraphs`);
    for (const p of ch.paragraphs) {
      assert.ok(p.en && p.en.trim().length > 0, `Empty en paragraph in Ch ${ch.number}`);
      assert.ok(p.zh && p.zh.trim().length > 0, `Empty zh paragraph in Ch ${ch.number}`);
    }
    if (ch.illustration) {
      const rel = ch.illustration.src.replace(/^\.\//, '');
      const fullPath = path.join(ROOT, 'public', rel);
      const stat = await fs.stat(fullPath);
      assert.ok(stat.isFile() && stat.size > 10000, `Illustration missing or too small: ${rel}`);
    }
  }
});

test('HTTP server serves cover, API book summary, and chapter endpoints', async () => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const health = await fetch(`${base}/api/health`).then((r) => r.json());
    assert.equal(health.status, 'ok');

    const book = await fetch(`${base}/api/book`).then((r) => r.json());
    assert.equal(book.chapters.length, 38);

    const ch1 = await fetch(`${base}/api/chapters/1`).then((r) => r.json());
    assert.equal(ch1.number, 1);
    assert.equal(ch1.paragraphs.length, 13);

    const coverHtml = await fetch(`${base}/`).then((r) => r.text());
    assert.ok(coverHtml.includes('巴黎倫敦落魄記'));
  } finally {
    server.close();
  }
});
