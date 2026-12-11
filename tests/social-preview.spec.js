import { test, expect } from '@playwright/test';
import { pages } from '../src/site-content.mjs';

test('link crawlers see the Together we rise image and production URLs without JavaScript', async ({ browser, request }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  for (const entry of pages) {
    await page.goto('/' + entry.file);
    const canonical = 'https://www.boan.uk' + (entry.file === 'index.html' ? '/' : '/' + entry.file);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', canonical);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', await page.title());
    for (const selector of ['meta[property="og:image"]', 'meta[property="og:image:secure_url"]', 'meta[name="twitter:image"]']) {
      await expect(page.locator(selector)).toHaveAttribute('content', 'https://www.boan.uk/images/together-we-rise.png');
    }
    await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute('content', '1254');
    await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute('content', '1254');
    await expect(page.locator('meta[property="og:image:type"]')).toHaveAttribute('content', 'image/png');
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
  }
  const response = await request.get('/images/together-we-rise.png');
  expect(response.ok()).toBe(true);
  expect(response.headers()['content-type']).toContain('image/png');
  const png = await response.body();
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  expect(png.readUInt32BE(16)).toBe(1254);
  expect(png.readUInt32BE(20)).toBe(1254);
  await context.close();
});
