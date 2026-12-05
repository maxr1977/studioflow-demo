import { readFileSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import { verifiedProductionSiteUrl } from '../src/config/public-information.ts';
import { listFiles } from './public-policy.js';

const origin = verifiedProductionSiteUrl();
if (!origin) throw Error('Record the dashboard-assigned Pages hostname first.');

const dist = resolve('dist');
const files = listFiles(dist);
const required = [
  'index.html',
  'impressum/index.html',
  'datenschutz/index.html',
  '404.html',
];
if (required.some((file) => !files.includes(file)))
  throw Error(
    'Build dist from the deployed revision before running this check.',
  );

const contentTypes = {
  '.html': /^text\/html$/i,
  '.js': /^(text|application)\/javascript$/i,
  '.css': /^text\/css$/i,
  '.svg': /^image\/svg\+xml$/i,
  '.webp': /^image\/webp$/i,
  '.txt': /^text\/plain$/i,
};

async function check(file) {
  const isNotFound = file === '404.html';
  const path = isNotFound
    ? '/studioflow-release-check-missing/'
    : `/${file.replace(/(^|\/)index\.html$/, '$1')}`;
  const response = await fetch(new URL(path, origin), {
    redirect: 'manual',
    signal: AbortSignal.timeout(15000),
  });
  const type = response.headers.get('content-type')?.split(';')[0].trim() ?? '';
  const cache = response.headers.get('cache-control') ?? 'absent';
  const robots = response.headers.get('x-robots-tag') ?? 'absent';
  const cookie = response.headers.has('set-cookie');
  console.log(
    `${path} ${response.status} ${type} | cache-control=${cache} | x-robots-tag=${robots} | set-cookie=${cookie}`,
  );
  if (response.status !== (isNotFound ? 404 : 200))
    throw Error(`${path}: unexpected HTTP status ${response.status}`);
  if (cookie || response.headers.has('cf-mitigated'))
    throw Error(
      `${path}: unexpected cookie or Cloudflare mitigation; review project settings`,
    );
  if (!contentTypes[extname(file)]?.test(type))
    throw Error(`${path}: unexpected content type`);
  const expected = readFileSync(resolve(dist, file));
  const actual = Buffer.from(await response.arrayBuffer());
  if (!actual.equals(expected))
    throw Error(`${path}: live body differs from dist/${file}`);
}

// Check the origin first so a failed deployment does not trigger asset requests.
await check('index.html');
const results = await Promise.allSettled(
  files.filter((file) => file !== 'index.html').map(check),
);
for (const result of results) {
  if (result.status === 'rejected') {
    console.error(result.reason.message);
    process.exitCode = 1;
  }
}
if (!process.exitCode)
  console.log(
    'Live HTTPS response checks passed. Complete and record the live browser QA separately.',
  );
