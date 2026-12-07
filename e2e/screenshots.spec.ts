import { button, openTab, SEEDED, tap, test, visible } from './helpers';

// Not assertions: a visual tour of every tab, light and dark, for review in CI artifacts.
for (const scheme of ['light', 'dark'] as const) {
  for (const [who, email] of [
    ['dancer', SEEDED.dancerTarang],
    ['director', SEEDED.director],
  ] as const) {
    test(`screenshots: ${who} (${scheme})`, async ({ signInAs }, testInfo) => {
      const page = await signInAs(email, scheme);
      const shot = (name: string) =>
        page.screenshot({
          path: testInfo.outputPath(`${who}-${scheme}-${name}.png`),
          fullPage: true,
        });
      for (const tab of ['Home', 'Schedule', 'Alerts', 'Info', 'Team'] as const) {
        await openTab(page, tab);
        await page.waitForTimeout(800);
        await shot(tab.toLowerCase());
      }
      await openTab(page, 'Info');
      await tap(visible(page, 'Competition day workflow'));
      await page.waitForTimeout(500);
      await shot('info-page');
      if (who === 'director') {
        await page.goBack();
        await openTab(page, 'Team');
        await tap(button(page, 'Invite by email'));
        await page.waitForTimeout(800);
        await shot('invite');
      }
    });
  }
}
