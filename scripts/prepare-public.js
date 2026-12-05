import {
  mkdirSync,
  writeFileSync,
  readFileSync,
  existsSync,
  lstatSync,
} from 'node:fs';
import { resolve, dirname, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { listFiles, permitted, findings, auditFiles } from './public-policy.js';
const source = process.cwd();
const release = resolve(source, '.release');
const name = process.argv[2] || 'public-source-review';
if (!/^[a-z0-9][a-z0-9-]*$/.test(name))
  throw Error('Use a simple export directory name.');
const destination = resolve(release, name);
if (
  !destination.startsWith(release + sep) ||
  destination === release ||
  existsSync(destination)
)
  throw Error(
    'Use a fresh destination inside .release; overwrite and external export are refused.',
  );
if (
  existsSync(release) &&
  (lstatSync(release).isSymbolicLink() || !lstatSync(release).isDirectory())
)
  throw Error('Unsafe .release directory.');
const files = listFiles(source).filter(permitted);
const manifest = [];
const payloads = files.map((path) => {
  const body = readFileSync(resolve(source, path));
  const issues = /\.webp$/.test(path)
    ? []
    : findings(path, body.toString('utf8'));
  if (issues.length) throw Error(issues.join('\n'));
  return [path, body];
});
mkdirSync(destination, { recursive: true });
for (const [path, body] of payloads) {
  const target = resolve(destination, path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, body, { flag: 'wx' });
  manifest.push(`${createHash('sha256').update(body).digest('hex')}  ${path}`);
}
writeFileSync(
  resolve(release, `${destination.split(sep).at(-1)}.sha256`),
  manifest.join('\n') + '\n',
  { flag: 'wx' },
);
const { issues } = auditFiles(destination);
if (issues.length) throw Error(issues.join('\n'));
console.log(`Prepared ${files.length} allowlisted files at ${destination}.`);
