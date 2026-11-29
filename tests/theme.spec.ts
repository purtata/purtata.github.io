// The light/dark switch: follows the device until clicked, remembers a click, forgets it when
// switched back to the device's theme, and never changes the printed CV.
import { test, expect, type Page } from '@playwright/test';

const LIGHT_BG = 'rgb(255, 255, 255)';
const DARK_BG = 'rgb(20, 35, 31)';        // #14231F
const bodyBg = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const saved = (page: Page) => page.evaluate(() => localStorage.getItem('theme'));

test.use({ reducedMotion: 'reduce' });

for (const device of ['light', 'dark'] as const) {
  const other = device === 'light' ? 'dark' : 'light';

  test(`${device} device: follows it, a click switches to ${other} and is remembered`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: device });
    await page.goto('/');
    const button = page.locator('.bar .js-theme');
    await expect(button).toHaveAttribute('aria-pressed', String(device === 'dark'));
    expect(await bodyBg(page)).toBe(device === 'light' ? LIGHT_BG : DARK_BG);
    expect(await saved(page)).toBeNull();

    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', String(other === 'dark'));
    expect(await bodyBg(page)).toBe(other === 'light' ? LIGHT_BG : DARK_BG);
    expect(await saved(page)).toBe(other);

    // Remembered on the next page, including the other language and the 404 page
    for (const path of ['/de/', '/404.html']) {
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('data-theme', other);
      expect(await bodyBg(page)).toBe(other === 'light' ? LIGHT_BG : DARK_BG);
    }

    // Back to the device's theme: the choice is forgotten, the page follows the device again
    await page.goto('/');
    await button.click();
    await expect(page.locator('html')).not.toHaveAttribute('data-theme');
    expect(await saved(page)).toBeNull();
    expect(await bodyBg(page)).toBe(device === 'light' ? LIGHT_BG : DARK_BG);
  });
}

test('phone: the switch is in the menu, not in the bar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await expect(page.locator('.bar .js-theme')).toBeHidden();
  await page.locator('.burger').click();
  const button = page.locator('#menu .js-theme');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.bar .js-theme')).toHaveAttribute('aria-pressed', 'true');   // both stay in sync
  expect(await bodyBg(page)).toBe(DARK_BG);
});

// Print overrides the theme with a selector that also beats :root[data-theme="dark"]
for (const how of ['dark device', 'switched to dark'] as const) {
  test(`${how}: the printed CV is still light`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: how === 'dark device' ? 'dark' : 'light' });
    await page.goto('/');
    if (how === 'switched to dark') await page.locator('.bar .js-theme').click();
    expect(await bodyBg(page)).toBe(DARK_BG);
    await page.emulateMedia({ media: 'print' });
    expect(await bodyBg(page)).toBe(LIGHT_BG);
    expect(await page.evaluate(() => getComputedStyle(document.body).color)).toBe('rgb(46, 73, 66)');   // #2E4942
  });
}

test('the device switches while the page is open: the page and the button follow it', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  const button = page.locator('.bar .js-theme');
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(button).toHaveAttribute('aria-pressed', 'true');   // retries: the change event comes a moment later
  expect(await bodyBg(page)).toBe(DARK_BG);
});

// The menu button is a frame on the menu background; hovering slides in the other theme's menu colours.
// Light theme: --bg-soft #F6F6EE, --text-strong #1F342E. Dark theme: --bg-soft #1A2C27, --text-strong #F4F2E9.
const SOFT = { light: 'rgb(246, 246, 238)', dark: 'rgb(26, 44, 39)' };
const STRONG = { light: 'rgb(31, 52, 46)', dark: 'rgb(244, 242, 233)' };
const look = (page: Page) => page.locator('#menu .js-theme').evaluate((b) => ({
  bg: getComputedStyle(b).backgroundColor,
  text: getComputedStyle(b).color,
  layer: getComputedStyle(b, '::before').backgroundColor,
  shown: getComputedStyle(b, '::before').transform === 'matrix(1, 0, 0, 1, 0, 0)',   // scaleX(1): layer at full width
}));

for (const device of ['light', 'dark'] as const) {
  const other = device === 'light' ? 'dark' : 'light';

  test(`${device}: the menu's dark mode button previews ${other} on hover, and snaps back after a click`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: device });
    await page.goto('/');
    await page.locator('.burger').click();
    const button = page.locator('#menu .js-theme');

    expect(await look(page)).toMatchObject({ bg: 'rgba(0, 0, 0, 0)', text: STRONG[device], shown: false });   // a frame only
    await button.hover();
    expect(await look(page)).toMatchObject({ layer: SOFT[other], text: STRONG[other], shown: true });          // the preview

    // Click with the mouse still on it: the plain frame in the new theme, no half-faded preview of the old one
    await button.click();
    expect(await look(page)).toMatchObject({ text: STRONG[other], shown: false });
    expect(await bodyBg(page)).toBe(other === 'light' ? LIGHT_BG : DARK_BG);

    // Leave and come back: the preview works again, now showing the theme we came from
    await page.mouse.move(0, 0);
    await button.hover();
    expect(await look(page)).toMatchObject({ layer: SOFT[device], text: STRONG[device], shown: true });
  });
}

test.describe('touch screen', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  for (const device of ['light', 'dark'] as const) {
    test(`${device}: after a tap the menu button stays readable and shows no preview`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: device });
      await page.goto('/');
      await page.locator('.burger').tap();
      await page.locator('#menu .js-theme').tap();
      const other = device === 'light' ? 'dark' : 'light';
      // The text is the new theme's strong text (on the new menu background), not the .btn hover colour
      expect(await look(page)).toMatchObject({ text: STRONG[other], shown: false });
      // Still true once .just-switched is gone: the tapped button keeps :hover on a phone
      await page.locator('#menu .js-theme').evaluate((b) => b.classList.remove('just-switched'));
      expect(await look(page)).toMatchObject({ text: STRONG[other], shown: false });
    });
  }
});
