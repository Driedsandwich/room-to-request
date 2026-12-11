import { expect, test } from '@playwright/test';
import { fixtures } from '../src/fixtures.mjs';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined, configurable: true }));
});

test('sample, exclusion, checkboxes, clipboard, clear, and no text traffic', async ({ page, context, baseURL }) => {
  const origin = new URL(baseURL).origin;
  const requests = [];
  const errors = [];
  page.on('request', (request) => requests.push({ url: request.url(), method: request.method(), data: request.postData() }));
  page.on('pageerror', (error) => errors.push(error.message));
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Ask for what helps.' })).toBeVisible();
  await expect(page.getByText('Your text stays on this device. Free to use.')).toBeVisible();
  await expect(page.getByText('Sample mode', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Try a fictional sample/ }).click();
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
  await fan.check();
  await page.getByRole('button', { name: 'Copy draft' }).click();
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  expect(clip).toContain('small fan');
  expect(clip).not.toMatch(/perimenopause|waking up/i);
  await page.getByRole('button', { name: 'Clear note' }).click();
  await expect(page.getByRole('textbox', { name: 'Your private note' })).toHaveValue('');
  await expect(workDraft).toBeHidden();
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
  await page.getByRole('button', { name: 'Enable local AI' }).click();
  await expect(page.getByText(/Local AI couldn’t load here/)).toBeVisible();
  await page.getByRole('textbox', { name: 'Your private note' }).fill('I have asthma. Could I use a small fan?');
  await page.getByRole('button', { name: 'Review adjustments' }).click();
  await expect(page.getByRole('checkbox', { name: 'Use a small fan' })).toBeChecked();
  await expect(page.getByRole('list', { name: 'Excluded health terms' })).toContainText('asthma');
  await expect(page.getByRole('button', { name: /Write draft/ })).toBeDisabled();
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

test('the fictional draft is available while the local model is loading', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'gpu', {
      value: { requestAdapter: async () => ({ features: new Set(['shader-f16']) }) },
    });
  });
  let resume;
  const loadingGate = new Promise((resolve) => { resume = resolve; });
  await page.route(/local-ai-.*\.js$/, async (route) => {
    await loadingGate;
    await route.abort();
  });
  try {
    await page.getByRole('button', { name: 'Enable local AI' }).click();
    await expect(page.getByText('Sample mode · loading')).toBeVisible();
    await page.getByRole('button', { name: /Try a fictional sample/ }).click();
    await expect(page.locator('#draft-content')).toContainText('small fan');
  } finally {
    resume();
  }
});
