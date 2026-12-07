import {
  test as base,
  expect,
  type Browser,
  type BrowserContext,
  type Locator,
  type Page,
} from '@playwright/test';

const MAILPIT = 'http://127.0.0.1:54324';

type MailpitMessage = { ID: string; Created: string; To: { Address: string }[] };
export type Mail = { subject: string; text: string };

/**
 * Polls the local Mailpit inbox for the newest email sent to exactly `email`
 * after `since` that satisfies `accept`.
 */
export async function readMail(
  email: string,
  since: number,
  accept: (mail: Mail) => boolean = () => true,
): Promise<Mail> {
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    const res = await fetch(
      `${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`,
    );
    const { messages } = (await res.json()) as { messages: MailpitMessage[] };
    const fresh = messages
      .filter((m) => m.To.some((t) => t.Address.toLowerCase() === email.toLowerCase()))
      .filter((m) => new Date(m.Created).getTime() >= since - 2_000)
      .sort((a, b) => b.Created.localeCompare(a.Created));
    for (const m of fresh) {
      const msg = (await (await fetch(`${MAILPIT}/api/v1/message/${m.ID}`)).json()) as {
        Subject: string;
        Text: string;
      };
      const mail = { subject: msg.Subject, text: msg.Text };
      if (accept(mail)) return mail;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`No matching email arrived for ${email}`);
}

async function readOtp(email: string, since: number): Promise<string> {
  const mail = await readMail(email, since, (m) => /\b\d{6}\b/.test(m.text));
  return /\b(\d{6})\b/.exec(mail.text)![1];
}

/**
 * Elements a user can actually see and use. Inactive tabs and covered stack
 * screens stay mounted on web but are marked inert, so they are excluded.
 */
export function usable(page: Page, locator: Locator): Locator {
  return locator.and(page.locator(':not([inert] *)')).filter({ visible: true }).first();
}

/**
 * Clicks a usable element, resolving it again on every attempt. Screens repeat
 * text (Home lists the next schedule items too), and on a slow machine the tab
 * being left can still be matched before it is marked inert; a plain click
 * would then keep waiting on that stale, now-inert copy.
 */
export async function tap(locator: Locator) {
  await expect(async () => {
    await locator.click({ timeout: 2_000 });
  }).toPass({ timeout: 30_000 });
}

export function visible(page: Page, text: string | RegExp, exact = true): Locator {
  return usable(page, page.getByText(text, { exact }));
}

export function button(page: Page, name: string): Locator {
  return usable(page, page.getByRole('button', { name, exact: true }));
}

export async function signIn(page: Page, email: string) {
  await page.goto('/');
  await page.getByLabel('Email', { exact: true }).fill(email);
  const since = Date.now();
  await tap(button(page, 'Email me a code'));
  await expect(visible(page, /^We sent a 6-digit code/, false)).toBeVisible();
  await page.getByLabel('Code', { exact: true }).fill(await readOtp(email, since));
  await tap(button(page, 'Sign in'));
}

export async function openTab(page: Page, name: 'Home' | 'Schedule' | 'Alerts' | 'Info' | 'Team') {
  // Prefix match: a tab with a badge is announced as e.g. "Alerts, 1 unread urgent".
  await tap(usable(page, page.getByRole('tab', { name: new RegExp(`^${name}\\b`) })));
}

type Scheme = 'light' | 'dark';

async function newMobileContext(browser: Browser, colorScheme: Scheme): Promise<BrowserContext> {
  return browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    colorScheme,
    baseURL: 'http://localhost:8081',
  });
}

/**
 * `signInAs(email)` opens an isolated phone-sized browser for that person and
 * waits for Home. `newPerson()` opens one that is not signed in. All are
 * closed after the test.
 */
export const test = base.extend<{
  signInAs: (email: string, scheme?: Scheme) => Promise<Page>;
  newPerson: () => Promise<Page>;
}>({
  signInAs: async ({ browser }, use) => {
    const contexts: BrowserContext[] = [];
    await use(async (email, scheme = 'light') => {
      const context = await newMobileContext(browser, scheme);
      contexts.push(context);
      const page = await context.newPage();
      await signIn(page, email);
      await expect(visible(page, /^Up next/, false)).toBeVisible();
      return page;
    });
    await Promise.all(contexts.map((c) => c.close()));
  },
  newPerson: async ({ browser }, use) => {
    const contexts: BrowserContext[] = [];
    await use(async () => {
      const context = await newMobileContext(browser, 'light');
      contexts.push(context);
      return context.newPage();
    });
    await Promise.all(contexts.map((c) => c.close()));
  },
});

export { expect };

export const SEEDED = {
  director: 'director@nasha.test',
  liaison: 'liaison@nasha.test',
  production: 'production@nasha.test',
  captain: 'captain@nasha.test',
  dancerTarang: 'dancer@nasha.test',
  dancerLaya: 'dancer2@nasha.test',
};
