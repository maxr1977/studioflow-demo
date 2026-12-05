import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, lstatSync } from 'node:fs';
import { resolve } from 'node:path';
import { auditFiles, permitted, findings } from './public-policy.js';
const root = process.cwd();
const { files, issues } = auditFiles(root);
if (process.argv.includes('--history')) {
  if (
    !existsSync(resolve(root, '.git')) ||
    lstatSync(resolve(root, '.git')).isSymbolicLink()
  )
    throw Error(
      'History audit requires the public checkout own .git; refusing parent repository fallback.',
    );
  const git = (args) =>
    execFileSync('git', ['--no-optional-locks', ...args], {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    });
  const commits = git(['rev-list', '--all'])
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!commits.length) issues.push('No public commits to audit');
  for (const commit of commits) {
    issues.push(
      ...findings(
        commit.slice(0, 8) + ' commit message',
        git(['show', '-s', '--format=%B', commit]),
      ),
    );
    const identities = git([
      'show',
      '-s',
      '--format=%an <%ae>%n%cn <%ce>',
      commit,
    ])
      .trim()
      .split(/\r?\n/);
    const expected =
      'Maksym Rechyn <95307588+maxr1977@users.noreply.github.com>';
    if (
      identities.length !== 2 ||
      !identities.every((identity) => identity === expected)
    )
      issues.push(
        `${commit.slice(0, 8)}: unexpected public author or committer identity (values withheld)`,
      );
    for (const path of git(['ls-tree', '-r', '--name-only', commit])
      .trim()
      .split(/\r?\n/)
      .filter(Boolean)) {
      if (!permitted(path))
        issues.push(`${commit.slice(0, 8)} ${path}: history outside allowlist`);
      else if (!/\.webp$/.test(path))
        issues.push(
          ...findings(
            `${commit.slice(0, 8)} ${path}`,
            git(['show', `${commit}:${path}`]),
          ),
        );
    }
  }
  console.log(`Inspected ${commits.length} commits; no history was modified.`);
}
for (const issue of issues) console.error(issue);
console.log(
  `Public-source audit: ${files.length} files; ${issues.length} findings. Not a guarantee of rights or legal approval.`,
);
process.exitCode = issues.length ? 1 : 0;
// Keep package-lock and declared packages reviewable in the export.
JSON.parse(readFileSync('package-lock.json', 'utf8'));
