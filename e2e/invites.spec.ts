import { button, expect, openTab, readMail, SEEDED, signIn, test, visible } from './helpers';

test('a captain invites dancers by email and they join the team just by signing in', async ({
  signInAs,
  newPerson,
}) => {
  const captain = await signInAs(SEEDED.captain);
  await openTab(captain, 'Team');
  await button(captain, 'Invite by email').click();

  // Pasted the way it comes out of Gmail, with an existing member and a typo.
  const email = `meera.${Date.now()}@gmail.test`;
  await captain
    .getByLabel('Email addresses', { exact: true })
    .fill(`Meera Joshi <${email.toUpperCase()}>, ${SEEDED.dancerTarang}, oops@`);
  await expect(visible(captain, 'Check these: oops@')).toBeVisible();
  const since = Date.now();
  await button(captain, 'Send 2 invites').click();
  await expect(visible(captain, 'Invite sent')).toBeVisible();
  await expect(visible(captain, 'Already in this competition')).toBeVisible();

  const invite = await readMail(email, since);
  expect(invite.subject).toBe("You're invited to Nasha 2027");
  expect(invite.text).toContain(
    'Rohan Patel invited you to join Nasha 2027 as a dancer on Team Tarang.',
  );

  // No code: signing in with the invited address is enough.
  const page = await newPerson();
  await signIn(page, email);
  await expect(visible(page, /^You've been added to Nasha 2027/, false)).toBeVisible();
  await page.getByLabel('Full name', { exact: true }).fill('Meera Joshi');
  await button(page, 'Continue').click();
  await expect(visible(page, /^Up next/, false)).toBeVisible();
  await openTab(page, 'Team');
  await expect(visible(page, 'Team Tarang')).toBeVisible();
  await expect(visible(page, 'Rohan Patel')).toBeVisible();

  await captain.reload();
  await expect(visible(captain, /^Invitations · 1 of 1 joined/, false)).toBeVisible();
  await expect(visible(captain, 'Joined')).toBeVisible();
});
