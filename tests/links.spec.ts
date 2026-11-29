import { test, expect } from '@playwright/test';
import { LinkChecker } from 'linkinator';
import { PAGES } from './pages';

test('no broken links', async ({ baseURL }) => {
  test.setTimeout(120_000);
  const result = await new LinkChecker().check({
    // plus files nothing links to
    path: [...PAGES.map((p) => baseURL + p.path), `${baseURL}/tools/og-image.html`],
    recurse: true,
    checkCss: true,
    checkFragments: true,
    timeout: 20_000,
    retry: true,
    retryErrors: true,
    retryErrorsCount: 3,
    // Canonical, hreflang and og:image use the real domain: check them against this build instead
    urlRewriteExpressions: [{ pattern: /^https:\/\/(www\.)?krzysztofpiotrowski\.com(?=\/|$)/, replacement: baseURL! }],
  });

  const broken = result.links.filter((l) => l.state === 'BROKEN');
  const isOurs = (url: string) => url.startsWith(baseURL!);

  // External sites: only 404/410 fail. LinkedIn's 999, 403/429, timeouts and 5xx are bot blocking: a warning.
  const dead = broken.filter((l) => isOurs(l.url) || l.status === 404 || l.status === 410);
  for (const l of broken.filter((l) => !dead.includes(l))) {
    test.info().annotations.push({ type: 'warning', description: `external link answered ${l.status}: ${l.url}` });
  }

  const report = dead.map((l) => `[${l.status}] ${l.url}  (on ${l.parent})`);
  expect(report, report.join('\n')).toEqual([]);
});
