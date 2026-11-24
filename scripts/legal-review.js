import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { legalReviewText } from '../src/content/legal-review.ts';

const text = legalReviewText();
const sha256 = createHash('sha256').update(text).digest('hex');
mkdirSync('.cache/release-prep', { recursive: true });
writeFileSync('.cache/release-prep/LEGAL_REVIEW_DE.txt', text);
writeFileSync('.cache/release-prep/legal-review.sha256', sha256 + '\n');
console.log('Prepared .cache/release-prep/LEGAL_REVIEW_DE.txt');
console.log(`SHA-256: ${sha256}`);
console.log('Owner approval is not recorded by this command.');
