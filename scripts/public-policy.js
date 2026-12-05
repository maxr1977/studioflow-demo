import { readdirSync, lstatSync, readFileSync, realpathSync } from 'node:fs';
import { resolve, relative, sep } from 'node:path';
export const rootFiles = new Set([
  '.gitignore',
  '.npmrc',
  '.node-version',
  '.prettierignore',
  '.prettierrc.json',
  '.prettierrc',
  'README.md',
  'THIRD_PARTY_NOTICES.txt',
  'package.json',
  'package-lock.json',
  'index.html',
  'eslint.config.js',
  'tsconfig.json',
  'tsconfig.base.json',
  'tsconfig.app.json',
  'tsconfig.node.json',
  'vite.config.ts',
]);
export const scriptFiles = new Set([
  'scripts/check-release.js',
  'scripts/verify-live.js',
  'scripts/legal-review.js',
  'scripts/public-audit.js',
  'scripts/public-policy.js',
  'scripts/public-policy.test.js',
  'scripts/prepare-public.js',
  'scripts/preview-pages.js',
]);
export function permitted(path) {
  if (
    path.includes('\\') ||
    path.startsWith('/') ||
    path.split('/').some((p) => !p || p === '.' || p === '..')
  )
    return false;
  if (
    rootFiles.has(path) ||
    scriptFiles.has(path) ||
    path === '.github/workflows/deploy.yml' ||
    path === 'docs/CLOUDFLARE_PAGES.md'
  )
    return true;
  if (/^src\/(?:[\w.-]+\/)*[\w.-]+\.(?:ts|tsx|css|json|svg)$/.test(path))
    return true;
  return /^public\/(?:favicon\.svg|robots\.txt|404\.html|images\/studio-(?:dashboard|orders|customers)(?:-mobile)?\.webp)$/.test(
    path,
  );
}
export function listFiles(root) {
  const files = [];
  const realRoot = realpathSync(root);
  function visit(dir) {
    for (const item of readdirSync(dir)) {
      const path = resolve(dir, item);
      const name = relative(root, path).split(sep).join('/');
      if (
        [
          '.git',
          'node_modules',
          'dist',
          '.cache',
          '.release',
          '.playwright-mcp',
          '.sites-runtime',
          'coverage',
        ].includes(item)
      )
        continue;
      const stat = lstatSync(path);
      if (
        stat.isSymbolicLink() ||
        !realpathSync(path).startsWith(realRoot + sep)
      )
        throw Error(`Link or escaped path: ${name}`);
      if (stat.isDirectory()) visit(path);
      else files.push(name);
    }
  }
  visit(root);
  return files.sort();
}
export function findings(path, text) {
  const result = [];
  const patterns = [
    ['private-key', /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
    [
      'github-token',
      /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})\b/,
    ],
    ['cloud-key', /\bAKIA[0-9A-Z]{16}\b/],
    ['database-uri', /mongodb(?:\+srv)?:\/\//i],
    ['local-path', /[A-Z]:[\\/](?:Users|Projekt)[\\/]/],
  ];
  for (const [rule, pattern] of patterns)
    if (pattern.test(text)) result.push(`${path}: ${rule}`);
  if (/\.md$/i.test(path) && /\p{Script=Cyrillic}/u.test(text))
    result.push(`${path}: Cyrillic text in public documentation`);
  return result;
}
export function auditFiles(root) {
  const files = listFiles(root);
  const issues = [];
  for (const path of files) {
    if (!permitted(path)) issues.push(`${path}: outside public allowlist`);
    if (!/\.webp$/.test(path))
      issues.push(...findings(path, readFileSync(resolve(root, path), 'utf8')));
  }
  return { files, issues };
}
