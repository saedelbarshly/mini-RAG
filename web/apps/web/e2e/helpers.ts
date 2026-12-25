import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import { CODE } from './api';

export const NAME = 'Sara Nabil';
export const FIRST = 'first-pass-123';
export const SECOND = 'second-pass-456';

/** Tests run at the same time on one stand-in API, so each one needs its own user. */
export const newEmail = () => `${crypto.randomUUID()}@example.com`;

/** Creates an account without the screens. The page's own cookies do not change. */
export async function createAccount(page: Page, { isVerified = true } = {}) {
  await page.goto('/sign-in');
  const email = newEmail();
  // Not page.request, which would sign the page in.
  const send = (path: string, fields: object) =>
    fetch(new URL(`/api/v1/user/${path}`, page.url()), {
      method: 'POST',
      body: JSON.stringify(fields),
    });
  await send('register', { name: NAME, email, password: FIRST });
  if (isVerified) await send('verify-email', { email, code: CODE });
  return email;
}

/** For tests that are about something else than signing in. */
export async function signedIn(page: Page) {
  const email = await createAccount(page);
  const form = { username: email, password: FIRST };
  expect((await page.request.post('/api/v1/user/login', { form })).ok()).toBe(true);
  return email;
}

export async function fill(page: Page, fields: Record<string, string>) {
  for (const [label, value] of Object.entries(fields)) {
    await page.getByLabel(label, { exact: true }).fill(value);
  }
}

export const press = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true }).click();

/** On phones the name is in the account menu's label. */
export async function expectSignedInAs(page: Page, name: string) {
  const inList = page.getByText(name, { exact: true });
  const inMenu = page.getByRole('button', { name: `account of ${name}` });
  await expect(inList.or(inMenu).filter({ visible: true })).toBeVisible();
}

/** Presses something in the account area, which is a menu on phones. */
export async function chooseInAccount(page: Page, name: string) {
  const menu = page.getByRole('button', { name: /account of/ });
  const button = page.getByRole('button', { name, exact: true });
  await expect(menu.or(button).filter({ visible: true })).toBeVisible();
  if (await menu.isVisible()) {
    await menu.click();
    await page.getByRole('menuitem', { name, exact: true }).click();
  } else {
    await button.click();
  }
}

export async function expectAccessible(page: Page) {
  // Half faded text has too little contrast. The scan line on a file never ends.
  await page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter(({ effect }) => effect?.getComputedTiming().endTime !== Infinity)
        .map(({ finished }) => finished),
    ),
  );
  // React Aria reads "Signing in" aloud from here, and empties it a few seconds later.
  const { violations } = await new AxeBuilder({ page }).exclude('[data-live-announcer]').analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.target)])).toEqual([]);
}
