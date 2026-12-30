import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, press, signedIn } from './helpers';

const textFile = (name: string) => ({
  name,
  mimeType: 'text/plain',
  buffer: Buffer.from('Howard Carter found the tomb in 1922.'),
});

/** Presses a button that opens the computer's own window, and chooses files in it. */
async function choose(page: Page, button: string, ...names: string[]) {
  const opened = page.waitForEvent('filechooser');
  await press(page, button);
  await (await opened).setFiles(names.map(textFile));
}

const question = (page: Page) => page.getByLabel('Your question');

test.beforeEach(async ({ page }) => {
  await signedIn(page);
  await page.goto('/');
});

test('a file is chosen, prepared, and answers a question', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Drop in your first file' })).toBeVisible();
  await choose(page, 'Choose files', 'egypt.txt');
  await expect(page.getByRole('heading', { name: 'Ask your files anything' })).toBeVisible();
  await expectAccessible(page);

  await question(page).fill('Who found the tomb?');
  await question(page).press('Enter');
  await expect(page.getByText('The answer to: Who found the tomb?')).toBeVisible();
  await expect(question(page)).toHaveValue('');
  await expectAccessible(page);

  // The file is kept on the server.
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Ask your files anything' })).toBeVisible();
});

test('the wrong type is refused by name, before anything is sent', async ({ page }) => {
  await choose(page, 'Choose files', 'photo.png');
  await expect(page.getByText('photo.png: only PDF and plain text files work')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Drop in your first file' })).toBeVisible();
  await expectAccessible(page);
});

test('a question asked too early stays in the box', async ({ page }) => {
  await choose(page, 'Choose files', 'blank.txt');
  await expect(page.getByRole('heading', { name: 'No file is ready yet' })).toBeVisible();

  await question(page).fill('Who found the tomb?');
  await question(page).press('Enter');
  await expect(page.getByText('Wait until a file is ready, then ask again.')).toBeVisible();
  await expect(question(page)).toHaveValue('Who found the tomb?');
  await expectAccessible(page);
});
