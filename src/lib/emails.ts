const CANDIDATE = /[^\s<>,;:"'()[\]]*@[^\s<>,;:"'()[\]]*/g;
const VALID = /^[^@\s]+@[^@\s.]+(\.[^@\s.]+)+$/;

export type ParsedEmails = { valid: string[]; invalid: string[] };

/**
 * Pulls email addresses out of whatever a team pasted: one per line, comma or
 * semicolon separated, a spreadsheet column, or "Name <address>" entries copied
 * from Gmail or Outlook. Addresses are lowercased and deduplicated; anything
 * with an @ that is not a usable address is reported so it can be fixed.
 */
export function parseEmails(text: string): ParsedEmails {
  const valid: string[] = [];
  const invalid: string[] = [];
  for (const match of text.match(CANDIDATE) ?? []) {
    if (match === '@') continue;
    const email = match.toLowerCase().replace(/\.+$/, '');
    const bucket = VALID.test(email) && email.length <= 254 ? valid : invalid;
    if (!bucket.includes(email)) bucket.push(email);
  }
  return { valid, invalid };
}
