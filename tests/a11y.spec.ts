import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { PAGES } from './pages';

const SCHEMES = ['light', 'dark'] as const;
const SCREENS = [
  { name: 'desktop', viewport: { width: 1280, height: 800 } },
  { name: 'phone', viewport: { width: 390, height: 844 } },
];
const CV_PAGES = PAGES.filter((p) => p.name !== '404');

async function expectNoViolations(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();

  const summary = results.violations.map((v) =>
    `${v.id} (${v.impact}): ${v.help}\n  ${v.nodes.map((n) => n.target.join(' ')).join('\n  ')}\n  ${v.helpUrl}`);
  expect(summary, summary.join('\n\n')).toEqual([]);
}

/** axe skips hidden text, so open every job. */
async function expandAll(page: Page) {
  const button = page.locator('#toggle-all');
  if (await button.count()) await button.click();
}

for (const colorScheme of SCHEMES) {
  for (const screen of SCREENS) {
    test.describe(`${colorScheme} · ${screen.name}`, () => {
      // reducedMotion: else axe measures contrast mid-fade and skips everything not yet scrolled to
      test.use({ colorScheme, viewport: screen.viewport, reducedMotion: 'reduce' });

      for (const { name, path } of PAGES) {
        test(`axe: ${name}`, async ({ page }) => {
          await page.goto(path);
          await expandAll(page);
          await expectNoViolations(page);
        });
      }
    });
  }

  test.describe(`${colorScheme} · special states`, () => {
    test.use({ colorScheme, reducedMotion: 'reduce' });

    for (const { name, path } of CV_PAGES) {
      test(`axe: ${name}, menu open`, async ({ page }) => {
        await page.goto(path);
        await page.locator('.burger').click();
        await expect(page.locator('#menu nav a').first()).toBeFocused();
        await expectNoViolations(page);
      });
    }

    // Catches a leftover prefers-color-scheme rule mixing the two themes
    for (const { name, path } of CV_PAGES) {
      test(`axe: ${name}, switched to ${colorScheme === 'light' ? 'dark' : 'light'}`, async ({ page }) => {
        await page.goto(path);
        await page.locator('.bar .js-theme').click();
        await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme === 'light' ? 'dark' : 'light');
        await expandAll(page);
        await expectNoViolations(page);
      });
    }

    // axe needs JavaScript, so strip the page's own scripts instead of switching JS off
    for (const { name, path } of CV_PAGES) {
      test(`axe: ${name}, no JS`, async ({ page }) => {
        await page.route(path, async (route) => {
          const response = await route.fetch();
          const html = (await response.text()).replace(/<script(?![^>]*ld\+json)[^>]*>[\s\S]*?<\/script>/g, '');
          await route.fulfill({ response, body: html });
        });
        await page.goto(path);
        await expect(page.locator('html')).not.toHaveClass(/(^| )js( |$)/);
        await expectNoViolations(page);
      });
    }
  });
}
