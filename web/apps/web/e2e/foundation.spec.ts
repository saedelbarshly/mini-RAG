import { expect, test, type Page } from '@playwright/test';
import { chooseInAccount, expectAccessible, signedIn } from './helpers';

const canvas = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const LIGHT = 'rgb(230, 234, 242)';
const DARK = 'rgb(23, 27, 38)';

test('the home page uses the right font, with nothing off screen', async ({ page }) => {
  await signedIn(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Drop in your first file' })).toBeVisible();

  const fonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts]
      .filter((font) => font.status === 'loaded')
      .map((font) => font.family);
  });
  expect(fonts.join()).toContain('Wix Madefor Text');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expectAccessible(page);
});

test('dark mode follows the system, then the choice survives a reload', async ({ page }) => {
  await signedIn(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  expect(await canvas(page)).toBe(DARK);
  await expectAccessible(page);

  await chooseInAccount(page, 'Use light colours');
  expect(await canvas(page)).toBe(LIGHT);

  await page.reload();
  expect(await canvas(page)).toBe(LIGHT);
});

test('a saved choice is in the HTML itself, so the page never flashes', async ({ request }) => {
  const html = await (await request.get('/sign-in', { headers: { cookie: 'mode=dark' } })).text();
  expect(html).toMatch(/<html[^>]+data-mode="dark"/);
});

test('the design page shows both modes and is accessible', async ({ page }) => {
  await page.goto('/design');
  const background = (id: string) =>
    page.getByTestId(id).evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(await background('light')).toBe('rgb(250, 251, 253)');
  expect(await background('dark')).toBe('rgb(31, 36, 50)');

  const thumbs = page.getByTestId('light').locator('.page-thumb');
  await expect(thumbs).toHaveCount(6);
  for (const thumb of await thumbs.all()) {
    expect(await thumb.boundingBox()).toMatchObject({ width: 34, height: 43 });
  }
  await expectAccessible(page);
});
