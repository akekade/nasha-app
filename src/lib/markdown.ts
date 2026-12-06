/**
 * A deliberately small markdown subset for info pages: headings, paragraphs,
 * bullet and numbered lists, and **bold**. Board members write these on a
 * phone, so the format stays forgiving and predictable.
 */

export type Inline = { text: string; bold: boolean };

export type Block =
  | { type: 'heading'; level: 1 | 2 | 3; content: Inline[] }
  | { type: 'paragraph'; content: Inline[] }
  | { type: 'bullets'; items: Inline[][] }
  | { type: 'numbered'; start: number; items: Inline[][] };

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  const re = /\*\*(.+?)\*\*/g;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) out.push({ text: text.slice(last, m.index), bold: false });
    out.push({ text: m[1], bold: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), bold: false });
  return out;
}

export function parseMarkdown(source: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];

  const flushParagraph = () => {
    if (paragraph.length > 0) {
      blocks.push({ type: 'paragraph', content: parseInline(paragraph.join(' ')) });
      paragraph = [];
    }
  };

  for (const raw of source.replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trim();
    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    const bullet = /^[-*]\s+(.*)$/.exec(line);
    const numbered = /^(\d+)[.)]\s+(.*)$/.exec(line);
    const prev = blocks[blocks.length - 1];

    if (line === '') {
      flushParagraph();
    } else if (heading) {
      flushParagraph();
      blocks.push({
        type: 'heading',
        level: heading[1].length as 1 | 2 | 3,
        content: parseInline(heading[2]),
      });
    } else if (bullet) {
      flushParagraph();
      if (prev?.type === 'bullets' && paragraph.length === 0)
        prev.items.push(parseInline(bullet[1]));
      else blocks.push({ type: 'bullets', items: [parseInline(bullet[1])] });
    } else if (numbered) {
      flushParagraph();
      if (prev?.type === 'numbered') prev.items.push(parseInline(numbered[2]));
      else
        blocks.push({
          type: 'numbered',
          start: Number(numbered[1]),
          items: [parseInline(numbered[2])],
        });
    } else {
      paragraph.push(line);
    }
  }
  flushParagraph();
  return blocks;
}
