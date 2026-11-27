import { expect, test } from '@playwright/test';

test('desktop dashboard renders and core interactions work', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto('/');
  await expect(page.locator('h1')).toHaveText('晋阳云栖里');

  const canvas = page.locator('#scene-container canvas');
  await expect(canvas).toBeVisible();
  const canvasInfo = await canvas.evaluate((element) => ({
    width: element.width,
    height: element.height,
    hasWebGL: Boolean(element.getContext('webgl2') || element.getContext('webgl')),
  }));
  expect(canvasInfo.width).toBeGreaterThan(400);
  expect(canvasInfo.height).toBeGreaterThan(400);
  expect(canvasInfo.hasWebGL).toBe(true);

  const desktopOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(desktopOverflow).toBeLessThanOrEqual(1);

  await page.locator('.building-row[data-building-id="C2"]').click();
  await expect(page.locator('#building-detail')).toBeVisible();
  await expect(page.locator('#detail-name')).toHaveText('C2 · 观澜');
  const progressBarWidth = await page
    .locator('#detail-progress-bar')
    .evaluate((element) => element.getBoundingClientRect().width);
  expect(progressBarWidth).toBeGreaterThan(100);

  await page.locator('#layer-greenery').click();
  await expect(page.locator('#layer-greenery')).toHaveAttribute('aria-pressed', 'false');
  await page.locator('#layer-greenery').click();
  await expect(page.locator('#layer-greenery')).toHaveAttribute('aria-pressed', 'true');

  await page.locator('#layer-parking').click();
  await expect(page.locator('#layer-parking')).toHaveAttribute('aria-pressed', 'false');
  await page.locator('#layer-parking').click();

  await page.locator('#mode-toggle').click();
  await expect(page.locator('#mode-toggle')).toContainText('日景');
  await page.locator('#mode-toggle').click();
  await expect(page.locator('#mode-toggle')).toContainText('夜景');

  await page.locator('[data-view="garden"]').click();
  await expect(page.locator('[data-view="garden"]')).toHaveClass(/is-active/);
  await page.waitForTimeout(600);

  await page.screenshot({ path: 'test-results/desktop-dashboard.png', fullPage: true });
  await canvas.screenshot({ path: 'test-results/desktop-canvas.png' });

  expect(pageErrors).toEqual([]);
});

test('building camera marker opens a simulated live monitor', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto('/');
  const marker = page.locator('.monitor-marker[data-building-id="C2"]');
  await expect(marker).toBeVisible();
  await marker.click();

  await expect(page.locator('#monitor-modal')).toBeVisible();
  await expect(page.locator('#monitor-title')).toContainText('C2 · 观澜');
  const monitorCanvas = page.locator('#monitor-canvas');
  await expect(monitorCanvas).toBeVisible();
  await page.waitForTimeout(700);

  const monitorSize = await monitorCanvas.evaluate((element) => ({
    width: element.width,
    height: element.height,
  }));
  expect(monitorSize.width).toBeGreaterThan(500);
  expect(monitorSize.height).toBeGreaterThan(280);

  await page.locator('[data-camera-view="lobby"]').click();
  await expect(page.locator('[data-camera-view="lobby"]')).toHaveClass(/is-active/);
  await expect(page.locator('#monitor-camera-id')).toHaveText('CAM-C2-02');
  await page.waitForTimeout(450);

  await page.screenshot({ path: 'test-results/monitor-modal.png', fullPage: true });
  await monitorCanvas.screenshot({ path: 'test-results/monitor-feed.png' });

  await page.keyboard.press('Escape');
  await expect(page.locator('#monitor-modal')).toBeHidden();
  expect(pageErrors).toEqual([]);
});

test.describe('mobile layout', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('mobile dashboard stays within the viewport', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    await page.goto('/');
    await expect(page.locator('h1')).toHaveText('晋阳云栖里');
    await expect(page.locator('#scene-container canvas')).toBeVisible();

    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(mobileOverflow).toBeLessThanOrEqual(1);

    const stageBox = await page.locator('.stage').boundingBox();
    expect(stageBox?.width).toBeGreaterThan(340);
    expect(stageBox?.height).toBeGreaterThan(430);

    await page.screenshot({ path: 'test-results/mobile-dashboard.png', fullPage: true });
    expect(pageErrors).toEqual([]);
  });
});
