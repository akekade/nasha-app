import { parseInline, parseMarkdown } from '../markdown';

describe('parseInline', () => {
  it('splits bold runs', () => {
    expect(parseInline('Enter via the **stage door** only')).toEqual([
      { text: 'Enter via the ', bold: false },
      { text: 'stage door', bold: true },
      { text: ' only', bold: false },
    ]);
  });

  it('leaves unmatched markers as text', () => {
    expect(parseInline('5 ** 2')).toEqual([{ text: '5 ** 2', bold: false }]);
  });
});

describe('parseMarkdown', () => {
  it('parses headings, paragraphs and lists', () => {
    const blocks = parseMarkdown(
      '# Parking\nGarage C,\nlevel 2.\n\n- Show wristband\n- Keep ticket\n\n1. Check in\n2. Tech',
    );
    expect(blocks.map((b) => b.type)).toEqual(['heading', 'paragraph', 'bullets', 'numbered']);
    expect(blocks[1]).toEqual({
      type: 'paragraph',
      content: [{ text: 'Garage C, level 2.', bold: false }],
    });
    expect(blocks[2]).toMatchObject({
      items: [[{ text: 'Show wristband' }], [{ text: 'Keep ticket' }]],
    });
    expect(blocks[3]).toMatchObject({
      start: 1,
      items: [[{ text: 'Check in' }], [{ text: 'Tech' }]],
    });
  });

  it('handles windows line endings and an empty body', () => {
    expect(parseMarkdown('a\r\nb')).toEqual([
      { type: 'paragraph', content: [{ text: 'a b', bold: false }] },
    ]);
    expect(parseMarkdown('')).toEqual([]);
  });
});
