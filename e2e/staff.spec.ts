import { expect, test } from '@playwright/test';

import { openTab, SEEDED, signIn, signInAs, visible } from './helpers';

test('a targeted alert reaches only that team, live', async ({ browser }) => {
  const headline = `Laya call time moved ${Date.now()}`;
  const laya = await signInAs(browser, SEEDED.dancerLaya);
  await openTab(laya, 'Alerts');
  const tarang = await signInAs(browser, SEEDED.dancerTarang);

  const director = await signInAs(browser, SEEDED.director);
  await openTab(director, 'Alerts');
  await director
    .getByRole('button', { name: 'New', exact: true })
    .filter({ visible: true })
    .click();
  await director.getByLabel('Headline', { exact: true }).fill(headline);
  await director.getByLabel('Details', { exact: true }).fill('Be in the green room by 4:30 PM.');
  await director.getByRole('tab', { name: 'Urgent', exact: true }).click();
  await director.getByRole('checkbox', { name: 'Team Laya', exact: true }).click();
  await director.getByRole('button', { name: 'Send alert', exact: true }).click();
  await expect(visible(director, headline)).toBeVisible();

  // Realtime: the already-open Alerts tab updates without a reload.
  await expect(visible(laya, headline)).toBeVisible();

  await openTab(tarang, 'Alerts');
  await tarang.reload();
  await expect(visible(tarang, 'Welcome to Nasha 2027!')).toBeVisible();
  await expect(tarang.getByText(headline, { exact: true })).toHaveCount(0);
});

test('a liaison reschedules an item with a reason and dancers see the change', async ({
  browser,
}) => {
  const liaison = await signInAs(browser, SEEDED.liaison);
  await openTab(liaison, 'Schedule');
  await visible(liaison, 'Mixer').click();
  await liaison
    .getByRole('button', { name: 'Edit', exact: true })
    .filter({ visible: true })
    .click();
  await liaison.getByLabel('Start (24h)', { exact: true }).fill('19:30');
  await liaison.getByLabel('Reason', { exact: true }).fill('Venue needs extra setup time');
  // The default notification priority is Important.
  await liaison.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(visible(liaison, 'Venue needs extra setup time')).toBeVisible();

  const dancer = await signInAs(browser, SEEDED.dancerLaya);
  await openTab(dancer, 'Schedule');
  await expect(visible(dancer, 'Moved from 7:00 PM')).toBeVisible();
  await openTab(dancer, 'Alerts');
  await expect(visible(dancer, 'Schedule change: Mixer')).toBeVisible();
});

test('a director adds a team and a new dancer joins it with the code', async ({ browser }) => {
  const director = await signInAs(browser, SEEDED.director);
  await openTab(director, 'Team');
  await director.getByRole('button', { name: 'Manage teams and roles', exact: true }).click();
  await director.getByLabel('New team', { exact: true }).fill('Team Josh');
  await director.getByRole('button', { name: 'Add team', exact: true }).click();
  await expect(visible(director, 'Team Josh')).toBeVisible();
  await director.goBack();
  const code = await director.getByTestId('invite-code-Dancers · Team Josh').innerText();
  expect(code).toMatch(/^[A-Z0-9]{6}$/);

  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await signIn(page, `new-dancer-${Date.now()}@nasha.test`);
  await page.getByLabel('Full name', { exact: true }).fill('Meera Joshi');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByLabel('Invite code', { exact: true }).fill(code);
  await page.getByRole('button', { name: 'Join', exact: true }).click();
  await expect(visible(page, 'Team Josh')).toBeVisible();
  await expect(visible(page, 'Nasha 2027')).toBeVisible();
});
