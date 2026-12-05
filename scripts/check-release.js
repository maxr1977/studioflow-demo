import {
  publicInformation,
  releaseBlockers,
} from '../src/config/public-information.ts';
import { createHash } from 'node:crypto';
import { legalReviewText } from '../src/content/legal-review.ts';

const blockers = releaseBlockers();
const textHash = createHash('sha256').update(legalReviewText()).digest('hex');
if (
  publicInformation.approvedLegalTextSha256 &&
  publicInformation.approvedLegalTextSha256 !== textHash
)
  blockers.push('The legal text SHA-256 differs from the approved value.');
if (blockers.length) {
  console.error('Pre-deployment release blocked by the following checks:');
  for (const blocker of blockers) console.error(`- ${blocker}`);
  process.exitCode = 1;
} else {
  console.log(
    'Pre-deployment release checks passed. Verify the live HTTPS site after deployment.',
  );
}
