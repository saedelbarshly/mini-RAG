import { expect, test } from '@playwright/test';
import { CODE } from './api';
import {
  chooseInAccount,
  createAccount,
  expectAccessible,
  expectSignedInAs,
  fill,
  FIRST,
  NAME,
  newEmail,
  press,
  SECOND,
  signedIn,
} from './helpers';

test('a new user creates an account, enters the code, and signs out', async ({ page }) => {
  const email = newEmail();
  await page.goto('/sign-in');
  await page.getByRole('link', { name: 'Create an account' }).click();
  await fill(page, { Name: NAME, Email: email, Password: FIRST });
  await press(page, 'Create account');

  await expect(page).toHaveURL('/verify-email');
  await expect(page.getByText(email)).toBeVisible();
  await expectAccessible(page);
  await fill(page, { Code: '000000' });
  await press(page, 'Continue');
  await expect(page.getByText('This code is wrong or has expired')).toBeVisible();
  await fill(page, { Code: CODE });
  await press(page, 'Continue');

  await expect(page).toHaveURL('/');
  await expectSignedInAs(page, NAME);
  await page.reload();
  await expectSignedInAs(page, NAME);

  await chooseInAccount(page, 'Sign out');
  await expect(page).toHaveURL('/sign-in');
  await page.goto('/');
  await expect(page).toHaveURL('/sign-in');
});

test('a visitor signs in first, then comes back to the page', async ({ page }) => {
  const email = await createAccount(page);
  await page.goto('/');
  await expect(page).toHaveURL('/sign-in');
  // What a page with another address sends the visitor to.
  await page.goto('/sign-in?next=%2Fdesign');

  await fill(page, { Email: email, Password: SECOND });
  await press(page, 'Sign in');
  await expect(page.getByText('Email or password is incorrect')).toBeVisible();
  await expect(page.getByLabel('Email')).toHaveValue(email);

  await fill(page, { Password: FIRST });
  await press(page, 'Sign in');
  await expect(page).toHaveURL('/design');
  await page.goto('/');
  await expectSignedInAs(page, NAME);
});

test('an unverified user gets a code when signing in', async ({ page }) => {
  const email = await createAccount(page, { isVerified: false });
  await fill(page, { Email: email, Password: FIRST });
  await press(page, 'Sign in');

  await expect(page).toHaveURL('/verify-email');
  await fill(page, { Code: CODE });
  await press(page, 'Continue');
  await expect(page).toHaveURL('/');
  await expectSignedInAs(page, NAME);
});

test('a forgotten password is replaced', async ({ page }) => {
  const email = await createAccount(page);
  await page.getByRole('link', { name: 'Forgot your password?' }).click();
  await expect(page).toHaveURL('/forgot-password');
  await fill(page, { Email: email });
  await press(page, 'Send code');

  await expect(page).toHaveURL('/reset-password');
  await fill(page, { Code: CODE, 'New password': SECOND });
  await press(page, 'Change password');

  await expect(page).toHaveURL('/sign-in?reset=done');
  await expect(page.getByText('Password changed. Sign in with the new password.')).toBeVisible();
  await fill(page, { Email: email, Password: SECOND });
  await press(page, 'Sign in');
  await expect(page).toHaveURL('/');
  await expectSignedInAs(page, NAME);
});

test('when the session ends, the next page asks to sign in', async ({ page, playwright }) => {
  await signedIn(page);
  await page.goto('/');
  await expectSignedInAs(page, NAME);

  // Signing out on another device ends this session too, while its cookie stays.
  const storageState = await page.context().storageState();
  const otherDevice = await playwright.request.newContext({
    baseURL: new URL(page.url()).origin,
    storageState,
  });
  expect((await otherDevice.post('/api/v1/user/logout')).ok()).toBe(true);
  await otherDevice.dispose();

  await page.reload();
  await expect(page).toHaveURL('/sign-in');
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
});

test('a signed-in user skips the sign-in screens', async ({ page }) => {
  await signedIn(page);
  for (const path of ['/sign-in', '/create-account']) {
    await page.goto(path);
    await expect(page).toHaveURL('/');
  }
});

test('a link to sign in cannot lead to another site', async ({ page }) => {
  const email = await createAccount(page);
  await page.goto('/sign-in?next=https://evil.example');
  await fill(page, { Email: email, Password: FIRST });
  await press(page, 'Sign in');
  await expect(page).toHaveURL('/');
  await expectSignedInAs(page, NAME);
});

const screens = {
  '/sign-in': 'Enter your password',
  '/create-account': 'Enter your name',
  '/verify-email': 'Enter the code from the email',
  '/forgot-password': 'Enter your email',
  '/reset-password': 'Use at least 8 characters',
};

for (const [path, error] of Object.entries(screens)) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`${path} is accessible in ${colorScheme}, with errors too`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(path);
      await expectAccessible(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );

      await page.locator('main button[type=submit]').click();
      await expect(page.getByText(error)).toBeVisible();
      await expectAccessible(page);
    });
  }
}
