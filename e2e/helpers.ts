import { expect, type Browser, type Locator, type Page } from '@playwright/test';

const MAILPIT = 'http://127.0.0.1:54324';

type MailpitMessage = { ID: string; Created: string; To: { Address: string }[] };

/** Polls the local Mailpit inbox for the newest sign-in code sent to `email` after `since`. */
async function readOtp(email: string, since: number): Promise<string> {
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    const res = await fetch(
      `${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`,
    );
    const { messages } = (await res.json()) as { messages: MailpitMessage[] };
    const fresh = messages
      .filter((m) => new Date(m.Created).getTime() >= since - 2_000)
      .sort((a, b) => b.Created.localeCompare(a.Created))[0];
    if (fresh) {
      const msg = (await (await fetch(`${MAILPIT}/api/v1/message/${fresh.ID}`)).json()) as {
        Text: string;
      };
      const code = /\b(\d{6})\b/.exec(msg.Text)?.[1];
      if (code) return code;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`No sign-in code arrived for ${email}`);
}

export async function signIn(page: Page, email: string) {
  await page.goto('/');
  await page.getByLabel('Email', { exact: true }).fill(email);
  const since = Date.now();
  await page.getByRole('button', { name: 'Email me a code', exact: true }).click();
  await expect(page.getByText('We sent a 6-digit code')).toBeVisible();
  await page.getByLabel('Code', { exact: true }).fill(await readOtp(email, since));
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}

/** Signs in a seeded member and waits for the Home tab. */
export async function signInAs(
  browser: Browser,
  email: string,
  colorScheme: 'light' | 'dark' = 'light',
) {
  const context = await browser.newContext({ ...browserContextDefaults, colorScheme });
  const page = await context.newPage();
  await signIn(page, email);
  await expect(visible(page, /^Up next/)).toBeVisible();
  return page;
}

const browserContextDefaults = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  baseURL: 'http://localhost:8081',
};

export async function openTab(page: Page, name: 'Home' | 'Schedule' | 'Alerts' | 'Info' | 'Team') {
  await page.getByRole('tab', { name }).click();
}

export const SEEDED = {
  director: 'director@nasha.test',
  liaison: 'liaison@nasha.test',
  production: 'production@nasha.test',
  captain: 'captain@nasha.test',
  dancerTarang: 'dancer@nasha.test',
  dancerLaya: 'dancer2@nasha.test',
};

/** Visible text only: inactive tabs and stacked screens stay mounted (hidden) on web. */
export function visible(page: Page, text: string | RegExp, exact = true): Locator {
  return page.getByText(text, { exact }).filter({ visible: true }).first();
}
