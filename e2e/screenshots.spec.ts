import { test } from '@playwright/test';

import { openTab, SEEDED, signInAs } from './helpers';

// Not assertions: a visual tour of every tab, light and dark, for review in CI artifacts.
for (const scheme of ['light', 'dark'] as const) {
  for (const [who, email] of [
    ['dancer', SEEDED.dancerTarang],
    ['director', SEEDED.director],
  ] as const) {
    test(`screenshots: ${who} (${scheme})`, async ({ browser }, testInfo) => {
      const page = await signInAs(browser, email, scheme);
      for (const tab of ['Home', 'Schedule', 'Alerts', 'Info', 'Team'] as const) {
        await openTab(page, tab);
        await page.waitForTimeout(800);
        await page.screenshot({
          path: testInfo.outputPath(`${who}-${scheme}-${tab.toLowerCase()}.png`),
          fullPage: true,
        });
      }
      await openTab(page, 'Info');
      await page.getByText('Competition day workflow').click();
      await page.waitForTimeout(500);
      await page.screenshot({
        path: testInfo.outputPath(`${who}-${scheme}-info-page.png`),
        fullPage: true,
      });
    });
  }
}
