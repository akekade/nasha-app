import { parseEmails } from '../emails';

describe('parseEmails', () => {
  it('accepts one per line, commas and semicolons', () => {
    expect(parseEmails('a@gmail.com\nb@outlook.com, c@yahoo.com;d@umich.edu').valid).toEqual([
      'a@gmail.com',
      'b@outlook.com',
      'c@yahoo.com',
      'd@umich.edu',
    ]);
  });

  it('extracts addresses from "Name <address>" entries copied from a mail client', () => {
    expect(
      parseEmails('Ananya Rao <Ananya.Rao@Gmail.com>; "Patel, Rohan" <rohan@outlook.com>'),
    ).toEqual({ valid: ['ananya.rao@gmail.com', 'rohan@outlook.com'], invalid: [] });
  });

  it('lowercases and removes duplicates', () => {
    expect(parseEmails('A@Gmail.com a@gmail.com').valid).toEqual(['a@gmail.com']);
  });

  it('ignores names and other text, and trailing sentence punctuation', () => {
    expect(parseEmails('Team Tarang roster: meera@gmail.com.').valid).toEqual(['meera@gmail.com']);
  });

  it('reports things that look like addresses but are not', () => {
    expect(parseEmails('meera@gmail, @outlook.com, ok@x.co, raj@')).toEqual({
      valid: ['ok@x.co'],
      invalid: ['meera@gmail', '@outlook.com', 'raj@'],
    });
  });

  it('returns nothing for empty input', () => {
    expect(parseEmails('  ')).toEqual({ valid: [], invalid: [] });
  });
});
