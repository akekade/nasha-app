import { expect, test } from '@playwright/test';

import { openTab, SEEDED, signInAs, visible } from './helpers';

test("a dancer sees only their own team's schedule and alerts", async ({ browser }) => {
  const page = await signInAs(browser, SEEDED.dancerLaya);

  await openTab(page, 'Schedule');
  await expect(visible(page, 'Tech rehearsal: Team Laya')).toBeVisible();
  await expect(visible(page, 'Mixer')).toBeVisible();
  await expect(page.getByText('Tech rehearsal: Team Tarang', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Captains meeting', { exact: true })).toHaveCount(0);

  await openTab(page, 'Alerts');
  await expect(visible(page, 'Welcome to Nasha 2027!')).toBeVisible();
  await expect(page.getByText('Tarang tech moved to 12:00 PM', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Captains: bring your music files', { exact: true })).toHaveCount(0);
});

test('a dancer sees a moved rehearsal and acknowledges the urgent alert', async ({ browser }) => {
  const page = await signInAs(browser, SEEDED.dancerTarang);

  await openTab(page, 'Schedule');
  await expect(visible(page, 'Moved from 11:00 AM')).toBeVisible();
  await visible(page, 'Tech rehearsal: Team Tarang').click();
  await expect(visible(page, "Lighting rig reset after Team Laya's run")).toBeVisible();
  await page.goBack();

  await openTab(page, 'Alerts');
  await page
    .getByRole('button', { name: 'Got it', exact: true })
    .filter({ visible: true })
    .first()
    .click();
  await expect(visible(page, 'Acknowledged')).toBeVisible();
});

test('the captain sees captain-only content and the team invite code', async ({ browser }) => {
  const page = await signInAs(browser, SEEDED.captain);

  await openTab(page, 'Schedule');
  await expect(visible(page, 'Captains meeting')).toBeVisible();

  await openTab(page, 'Team');
  await expect(page.getByTestId('invite-code-Dancers · Team Tarang')).toHaveText('TARANG');
  await expect(page.getByText('NASHAB', { exact: true })).toHaveCount(0);
  await expect(visible(page, 'Arjun Mehta')).toBeVisible();
});
