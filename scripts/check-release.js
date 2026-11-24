import { releaseBlockers } from '../src/config/public-information.ts';
import { publicInformation } from '../src/config/public-information.ts';
import { createHash } from 'node:crypto';
import { legalReviewText } from '../src/content/legal-review.ts';

const blockers = releaseBlockers();
const textHash = createHash('sha256').update(legalReviewText()).digest('hex');
if (
  publicInformation.approvedLegalTextSha256 &&
  publicInformation.approvedLegalTextSha256 !== textHash
)
  blockers.push(
    'Die Rechtstexte wurden nach der bestätigten Freigabe geändert.',
  );
if (blockers.length) {
  console.error('Veröffentlichung gesperrt. Angaben und Prüfung fehlen:');
  for (const blocker of blockers) console.error(`- ${blocker}`);
  process.exitCode = 1;
} else {
  console.log(
    'Konfigurationsprüfung bestanden. Die manuelle Freigabe bleibt erforderlich.',
  );
}
