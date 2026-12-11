import { chromium } from '@playwright/test';

const baseURL = `http://127.0.0.1:${process.env.DIST_PORT ?? 4173}/room-to-request/`;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE });
try {
  const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await desktop.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined }));
  await desktop.goto(baseURL);
  const initial = await desktop.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    return { domContentLoadedMs: nav.domContentLoadedEventEnd, loadMs: nav.loadEventEnd };
  });
  await desktop.screenshot({ path: 'screens/01-start.png', fullPage: true });
  const start = performance.now();
  await desktop.getByRole('button', { name: /Try a fictional sample/ }).click();
  await desktop.locator('#draft-content').waitFor({ state: 'visible' });
  console.log(JSON.stringify({ browser: browser.version(), ...initial, sampleClickToVisibleMs: performance.now() - start }, null, 2));
  await desktop.screenshot({ path: 'screens/02-work.png', fullPage: true });
  await desktop.getByText('School', { exact: true }).click();
  await desktop.getByText('To your teacher').waitFor({ state: 'visible' });
  await desktop.screenshot({ path: 'screens/03-school.png', fullPage: true });

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await mobile.goto(baseURL);
  await mobile.getByRole('button', { name: /Try a fictional sample/ }).click();
  await mobile.locator('#draft-content').waitFor({ state: 'visible' });
  await mobile.screenshot({ path: 'screens/04-mobile.png', fullPage: true });
} finally {
  await browser.close();
}
