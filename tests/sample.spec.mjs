import { expect, test } from '@playwright/test';
import { fixtures } from '../src/fixtures.mjs';
import { draftRequest } from '../src/draft.mjs';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined, configurable: true }));
});

test('sample, exclusion, checkboxes, clipboard, clear, and no text traffic', async ({ page, context, baseURL }) => {
  const origin = new URL(baseURL).origin;
  const requests = [];
  const errors = [];
  page.on('request', (request) => requests.push({ url: request.url(), method: request.method(), data: request.postData() }));
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 600 });
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Ask for what helps.' })).toBeVisible();
  await expect(page.getByText('Your text stays on this device. Free to use.')).toBeVisible();
  await expect(page.getByText('Sample mode', { exact: true })).toBeVisible();
  const summary = page.locator('#sample-summary');
  await expect(summary).toBeHidden();
  await page.getByRole('button', { name: /Try a fictional sample/ }).click();
  await expect(summary).toHaveText('3 requests in the sample draft below.');
  await expect(summary).toBeInViewport();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await expect(page.getByRole('heading', { name: 'Shareable draft' })).toBeFocused();
  await expect(page.getByRole('textbox', { name: 'Your private note' })).toHaveValue(fixtures.work);
  const workDraft = page.locator('#draft-content');
  await expect(workDraft).toContainText(/small fan at my seat/i);
  await expect(workDraft).toContainText(/sit near the door/i);
  await expect(workDraft).not.toContainText(/perimenopause|waking up/i);
  await expect(page.getByRole('list', { name: 'Excluded health terms' }).locator('s')).toHaveText('perimenopause');
  const fan = page.getByRole('checkbox', { name: 'Use a small fan' });
  await expect(fan).toBeChecked();
  await fan.uncheck();
  await expect(workDraft).not.toContainText(/small fan/i);
  await expect(summary).toHaveText('2 requests in the sample draft below.');
  await fan.check();
  const copy = page.getByRole('button', { name: 'Copy draft' });
  await expect(copy).toHaveAccessibleDescription('Copies the subject and message. Nothing is sent to the recipient.');
  await copy.click();
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  expect(clip).toBe(`Subject: ${await page.locator('#subject').textContent()}\n\n${await workDraft.textContent()}`);
  expect(clip).not.toMatch(/perimenopause|waking up/i);
  await page.getByRole('button', { name: 'Clear note' }).click();
  await expect(page.getByRole('textbox', { name: 'Your private note' })).toHaveValue('');
  await expect(workDraft).toBeHidden();
  await expect(summary).toBeHidden();
  await expect(page.getByRole('list', { name: 'Excluded health terms' })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Copy draft' })).toBeDisabled();
  expect(requests.every(({ url, method, data }) => url.startsWith(baseURL) && method === 'GET' && data === null)).toBe(true);
  expect(errors).toEqual([]);
});

test('a mobile sample switches from work to school and leaves no saved input', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await page.getByRole('button', { name: /Try a fictional sample/ }).click();
  await expect(page.getByRole('heading', { name: 'Shareable draft' })).toBeInViewport();
  await expect(page.locator('#sample-summary')).toBeInViewport();
  await page.getByText('School', { exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Your private note' })).toHaveValue(fixtures.school);
  await expect(page.getByText('To your teacher')).toBeVisible();
  await expect(page.locator('#draft-content')).toContainText(/materials/i);
  await expect(page.locator('#draft-content')).not.toContainText(/migraine/i);
  await expect(page.getByRole('list', { name: 'Excluded health terms' })).toContainText('migraines');
  const overflows = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflows).toBe(false);
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Your private note' })).toHaveValue('');
  await expect(page.locator('#draft-content')).toBeHidden();
});

test('without WebGPU, custom notes are reviewed locally and the sample still works', async ({ page }) => {
  await page.goto('./');
  const enable = page.getByRole('button', { name: 'Enable local AI' });
  await expect(enable).toHaveAccessibleDescription(/Downloads about 350 MB on first use.*Check your own note for suggested requests in Sample mode/);
  await enable.click();
  await expect(page.getByText(/Local AI couldn’t load here/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Retry local AI' })).toHaveAccessibleDescription(/Downloads about 350 MB on first use/);
  const note = page.getByRole('textbox', { name: 'Your private note' });
  await expect(note).toHaveAccessibleDescription('Your note stays on this device and clears when you reload or close this tab.');
  await note.fill('I have asthma. Could I use a small fan?');
  await page.getByRole('button', { name: 'Review suggested requests' }).click();
  await expect(page.getByRole('checkbox', { name: 'Use a small fan' })).toBeChecked();
  await expect(page.getByRole('list', { name: 'Excluded health terms' })).toContainText('asthma');
  await expect(page.getByRole('button', { name: /Write draft/ })).toBeDisabled();
  await page.reload();
  await expect(note).toHaveValue('');
  await page.getByRole('button', { name: /Try a fictional sample/ }).click();
  await expect(page.getByText('Fictional sample · generated on CPU')).toBeVisible();
  await expect(page.locator('#draft-content')).toContainText('small fan');
});

test('subdirectory exposes the agent discovery files', async ({ page, request, baseURL }) => {
  await page.goto('./');
  await expect(page.locator('head link[href="./llms.txt"]')).toHaveCount(1);
  await expect(page.locator('head link[href="./agent.json"]')).toHaveCount(1);
  const manifest = await request.get(new URL('agent.json', baseURL).toString());
  expect(manifest.ok()).toBe(true);
  expect((await manifest.json()).tools[0].name).toBe('analyze_adjustments');
  const notes = await request.get(new URL('llms.txt', baseURL).toString());
  expect(await notes.text()).toContain('MCP stdio');
});

test('the fictional draft is available during loading and local AI opens custom drafting', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'gpu', {
      value: { requestAdapter: async () => ({ features: new Set(['shader-f16']) }) },
    });
  });
  let resume;
  const loadingGate = new Promise((resolve) => { resume = resolve; });
  const { options } = draftRequest('work', ['fan']);
  const reply = JSON.stringify(Object.fromEntries(Object.entries(options).map(([key, lines]) => [key, lines[0]])));
  await page.route(/local-ai-.*\.js$/, async (route) => {
    await loadingGate;
    await route.fulfill({
      contentType: 'text/javascript',
      body: `export async function startLocalAI() {
        return {
          async write(messages) {
            if (/asthma|Orchid/i.test(JSON.stringify(messages))) throw new Error('Private note reached the model');
            return ${JSON.stringify(reply)};
          },
          interrupt() {},
        };
      }`,
    });
  });
  try {
    await page.getByRole('button', { name: 'Enable local AI' }).click();
    await expect(page.getByText('Sample mode · loading')).toBeVisible();
    await page.getByRole('button', { name: /Try a fictional sample/ }).click();
    await expect(page.locator('#draft-content')).toContainText('small fan');
  } finally {
    resume();
  }
  await expect(page.getByText('Local AI ready', { exact: true })).toBeVisible();
  await expect(page.getByText('Downloads about 350 MB on first use.')).toBeHidden();
  await page.getByRole('textbox', { name: 'Your private note' }).fill('I have asthma and need a desk fan. My secret is Orchid.');
  await page.getByRole('button', { name: 'Review suggested requests' }).click();
  const write = page.getByRole('button', { name: /Write draft/ });
  await expect(write).toHaveAccessibleDescription('Uses your selected requests to write a draft on this device.');
  await write.click();
  await expect(page.locator('#draft-content')).toContainText(/fan/i);
  await expect(page.locator('#draft-content')).not.toContainText(/asthma|Orchid/i);
  await expect(page.locator('#sample-summary')).toBeHidden();
});
