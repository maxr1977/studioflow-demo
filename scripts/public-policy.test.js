import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  symlinkSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { permitted, findings, auditFiles } from './public-policy.js';
test('public export refuses private material and path escapes', () => {
  for (const path of [
    '.env',
    '.git/config',
    'docs/PHASE_6.md',
    'docs/CLOUDFLARE_LEGAL_ASSESSMENT.md',
    '.cache/log.txt',
    'src/.env',
    'src/../secret.ts',
    'public/images/private.jpg',
    'src\\secret.ts',
  ])
    assert.equal(permitted(path), false, path);
  for (const path of [
    'src/data/fixtures.ts',
    'src/app/Legal.test.tsx',
    'public/images/studio-orders-mobile.webp',
    '.github/workflows/deploy.yml',
    '.node-version',
    'docs/CLOUDFLARE_PAGES.md',
  ])
    assert.equal(permitted(path), true, path);
});
test('credential findings withhold secret values; fictional demo login allowed', () => {
  const secret = 'ghp_' + 'a'.repeat(36);
  assert.deepEqual(findings('file.ts', secret), ['file.ts: github-token']);
  assert.equal(
    findings('demo.ts', 'studio@studioflow.invalid / studioflow-demo').length,
    0,
  );
  assert.deepEqual(findings('README.md', 'Проверка'), [
    'README.md: Cyrillic text in public documentation',
  ]);
});
test('audit rejects unknown files and directory links', () => {
  const root = mkdtempSync(join(tmpdir(), 'studioflow-public-'));
  try {
    mkdirSync(join(root, 'src'));
    writeFileSync(join(root, 'src', 'safe.ts'), 'export const ok = true;');
    writeFileSync(join(root, 'private.txt'), 'private');
    assert.equal(auditFiles(root).issues.length, 1);
    symlinkSync(
      join(root, 'src'),
      join(root, 'linked'),
      process.platform === 'win32' ? 'junction' : 'dir',
    );
    assert.throws(() => auditFiles(root), /Link or escaped path/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
