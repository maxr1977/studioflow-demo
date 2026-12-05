import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import {
  verifiedProductionSiteUrl,
  releaseBlockers,
} from './src/config/public-information.ts';

export default defineConfig({
  base: '/',
  plugins: [
    react(),
    {
      name: 'studioflow-static-legal-entries',
      enforce: 'post',
      transformIndexHtml(html) {
        const url = verifiedProductionSiteUrl();
        let result = html.replace(
          'content="noindex,follow"',
          `content="${releaseBlockers().length ? 'noindex,follow' : 'index,follow'}"`,
        );
        if (url) {
          const safe = (value: string) =>
            value
              .replaceAll('&', '&amp;')
              .replaceAll('"', '&quot;')
              .replaceAll('<', '&lt;');
          result = result.replace(
            '</head>',
            `<link rel="canonical" href="${safe(url)}"><meta property="og:url" content="${safe(url)}"><meta property="og:image" content="${safe(new URL('images/studio-dashboard.webp', url).href)}"></head>`,
          );
        }
        return result;
      },
      generateBundle(_options, bundle) {
        const entry = bundle['index.html'];
        if (
          !entry ||
          entry.type !== 'asset' ||
          typeof entry.source !== 'string'
        )
          throw new Error('Missing production HTML entry.');
        this.emitFile({
          type: 'asset',
          fileName: 'THIRD_PARTY_NOTICES.txt',
          source: readFileSync(
            new URL('./THIRD_PARTY_NOTICES.txt', import.meta.url),
          ),
        });
        for (const [path, title, description] of [
          [
            'impressum',
            'Impressum',
            'Betreiber- und Kontaktinformationen für StudioFlow Demo.',
          ],
          [
            'datenschutz',
            'Datenschutzerklärung',
            'Informationen zu Hosting, lokalen Demodaten, Browser-Speicher und Datenschutzrechten bei StudioFlow Demo.',
          ],
        ] as const) {
          const html = entry.source
            .replace(
              /<title>.*?<\/title>/s,
              `<title>${title} · StudioFlow Demo</title>`,
            )
            .replace(
              /(<meta\s+name="description"\s+content=")[^"]*("\s*\/?>)/,
              `$1${description}$2`,
            )
            .replace(
              /(<meta\s+property="og:title"\s+content=")[^"]*("\s*\/?>)/,
              `$1${title} · StudioFlow Demo$2`,
            )
            .replace(
              /(<meta\s+property="og:description"\s+content=")[^"]*("\s*\/?>)/,
              `$1${description}$2`,
            )
            .replace(
              /<meta name="robots" content="[^"]*"\s*\/?>/,
              '<meta name="robots" content="noindex,follow">',
            )
            .replace(/<link rel="canonical"[^>]*>/g, '')
            .replace(/<meta property="og:(?:url|image)"[^>]*>/g, '');
          this.emitFile({
            type: 'asset',
            fileName: `${path}/index.html`,
            source: html,
          });
        }
      },
    },
  ],
  build: {
    target: 'es2022',
    outDir: 'dist',
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    clearMocks: true,
    restoreMocks: true,
    fileParallelism: false,
    pool: 'threads',
    maxWorkers: 1,
    // Multi-page workflow tests can exceed 5s on constrained Windows runners.
    testTimeout: 20000,
  },
});
