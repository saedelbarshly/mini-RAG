import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const canvas = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const LIGHT = 'rgb(230, 234, 242)';
const DARK = 'rgb(23, 27, 38)';

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.target)])).toEqual([]);
}

/** On phones the choice is in the account menu. */
async function useColours(page: Page, mode: 'light' | 'dark') {
  const menu = page.getByRole('button', { name: /account of/ });
  if (await menu.isVisible()) {
    await menu.click();
    await page.getByRole('menuitem', { name: `Use ${mode} colours` }).click();
  } else {
    await page.getByRole('button', { name: `Use ${mode} colours` }).click();
  }
}

test('the home page uses the right font, with nothing off screen', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Who pays if the boiler breaks down?' }),
  ).toBeVisible();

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
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  expect(await canvas(page)).toBe(DARK);
  await expectAccessible(page);

  await useColours(page, 'light');
  expect(await canvas(page)).toBe(LIGHT);

  await page.reload();
  expect(await canvas(page)).toBe(LIGHT);
});

test('a saved choice is in the HTML itself, so the page never flashes', async ({ request }) => {
  const html = await (await request.get('/', { headers: { cookie: 'mode=dark' } })).text();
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
