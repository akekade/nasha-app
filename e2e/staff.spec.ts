import { button, expect, openTab, SEEDED, signIn, tap, test, visible } from './helpers';

test('a targeted alert reaches only that team, live', async ({ signInAs }) => {
  const headline = `Laya call time moved ${Date.now()}`;
  const laya = await signInAs(SEEDED.dancerLaya);
  await openTab(laya, 'Alerts');
  const tarang = await signInAs(SEEDED.dancerTarang);

  const director = await signInAs(SEEDED.director);
  await openTab(director, 'Alerts');
  await tap(button(director, 'New'));
  await director.getByLabel('Headline', { exact: true }).fill(headline);
  await director.getByLabel('Details', { exact: true }).fill('Be in the green room by 4:30 PM.');
  await director.getByRole('tab', { name: 'Urgent', exact: true }).click();
  await director.getByRole('checkbox', { name: 'Team Laya', exact: true }).click();
  await tap(button(director, 'Send alert'));
  await expect(visible(director, headline)).toBeVisible();

  // Realtime: the already-open Alerts tab updates without a reload.
  await expect(visible(laya, headline)).toBeVisible();

  await openTab(tarang, 'Alerts');
  await expect(visible(tarang, 'Welcome to Nasha 2027!')).toBeVisible();
  await expect(tarang.getByText(headline, { exact: true })).toHaveCount(0);
});

test('a liaison reschedules an item with a reason and dancers see the change', async ({
  signInAs,
}) => {
  const liaison = await signInAs(SEEDED.liaison);
  await openTab(liaison, 'Schedule');
  await tap(visible(liaison, 'Mixer'));
  await tap(button(liaison, 'Edit'));
  await liaison.getByLabel('Start (24h)', { exact: true }).fill('19:30');
  await liaison.getByLabel('Reason', { exact: true }).fill('Venue needs extra setup time');
  // The default notification priority is Important.
  await tap(button(liaison, 'Save changes'));
  await expect(visible(liaison, 'Venue needs extra setup time')).toBeVisible();

  const dancer = await signInAs(SEEDED.dancerLaya);
  await openTab(dancer, 'Schedule');
  await expect(visible(dancer, 'Moved from 7:00 PM')).toBeVisible();
  await openTab(dancer, 'Alerts');
  await expect(visible(dancer, 'Schedule change: Mixer')).toBeVisible();
});

test('a director adds a team and a new dancer joins it with the code', async ({
  signInAs,
  newPerson,
}) => {
  const director = await signInAs(SEEDED.director);
  await openTab(director, 'Team');
  await tap(button(director, 'Manage teams and roles'));
  await director.getByLabel('New team', { exact: true }).fill('Team Josh');
  await tap(button(director, 'Add team'));
  await expect(visible(director, 'Team Josh')).toBeVisible();
  await director.goBack();
  const code = await director.getByTestId('invite-code-Dancers · Team Josh').innerText();
  expect(code).toMatch(/^[A-Z0-9]{6}$/);

  const page = await newPerson();
  await signIn(page, `new-dancer-${Date.now()}@nasha.test`);
  await page.getByLabel('Full name', { exact: true }).fill('Meera Joshi');
  await tap(button(page, 'Continue'));
  await page.getByLabel('Invite code', { exact: true }).fill(code);
  await tap(button(page, 'Join'));
  await expect(visible(page, 'Team Josh')).toBeVisible();
  await expect(visible(page, 'Nasha 2027')).toBeVisible();
});
