export type InlineNode =
  | Readonly<{ type: 'text'; value: string }>
  | Readonly<{ type: 'break' }>
  | Readonly<{ type: 'bold'; children: readonly InlineNode[] }>
  | Readonly<{ type: 'italic'; children: readonly InlineNode[] }>
  | Readonly<{ type: 'link'; href: string; children: readonly InlineNode[] }>
  | Readonly<{ type: 'citation'; index: number }>;

export type BlockNode =
  | Readonly<{ type: 'paragraph'; children: readonly InlineNode[] }>
  | Readonly<{ type: 'unordered-list'; items: readonly (readonly InlineNode[])[] }>
  | Readonly<{
      type: 'ordered-list';
      start: number;
      items: readonly (readonly InlineNode[])[];
    }>;

const INLINE_PATTERN =
  /\*\*(?=[^\s*])([^*\n]*[^*\s])\*\*|\*(?=[^\s*])([^*\n]*[^*\s])\*|\[([^[\]\n]+)\]\((https:\/\/[^\s()<>"]+)\)|\[([1-9]\d{0,2})\]/g;
const LINE_SPLIT = /\r?\n/;
const UNORDERED_ITEM = /^ {0,3}[-*][ \t]+(\S.*)$/;
const ORDERED_ITEM = /^ {0,3}(\d{1,9})[.)][ \t]+(\S.*)$/;

export function toSafeHref(raw: string): string | undefined {
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' || url.username || url.password) return undefined;
    return url.href;
  } catch {
    return undefined;
  }
}

function pushText(nodes: InlineNode[], value: string): void {
  if (!value) return;
  const last = nodes.at(-1);
  if (last?.type === 'text') {
    nodes[nodes.length - 1] = { type: 'text', value: last.value + value };
    return;
  }
  nodes.push({ type: 'text', value });
}

function parseInline(source: string): InlineNode[] {
  const nodes: InlineNode[] = [];
  let cursor = 0;
  for (const match of source.matchAll(INLINE_PATTERN)) {
    pushText(nodes, source.slice(cursor, match.index));
    cursor = match.index + match[0].length;
    const [, bold, italic, linkText, linkTarget, citation] = match;
    if (bold !== undefined) {
      nodes.push({ type: 'bold', children: parseInline(bold) });
    } else if (italic !== undefined) {
      nodes.push({ type: 'italic', children: parseInline(italic) });
    } else if (linkText !== undefined && linkTarget !== undefined) {
      const href = toSafeHref(linkTarget);
      if (href) nodes.push({ type: 'link', href, children: parseInline(linkText) });
      else pushText(nodes, match[0]);
    } else if (citation !== undefined) {
      nodes.push({ type: 'citation', index: Number(citation) });
    }
  }
  pushText(nodes, source.slice(cursor));
  return nodes;
}

function parseLines(lines: readonly string[]): InlineNode[] {
  const nodes: InlineNode[] = [];
  lines.forEach((line, position) => {
    if (position > 0) nodes.push({ type: 'break' });
    nodes.push(...parseInline(line.trim()));
  });
  return nodes;
}

type OpenList = {
  ordered: boolean;
  start: number;
  items: InlineNode[][];
};

function toListBlock(list: OpenList): BlockNode {
  return list.ordered
    ? { type: 'ordered-list', start: list.start, items: list.items }
    : { type: 'unordered-list', items: list.items };
}

export function parseMarkdown(source: string): BlockNode[] {
  const blocks: BlockNode[] = [];
  let paragraph: string[] = [];
  let list: OpenList | undefined;

  const flush = () => {
    if (paragraph.length > 0) blocks.push({ type: 'paragraph', children: parseLines(paragraph) });
    if (list) blocks.push(toListBlock(list));
    paragraph = [];
    list = undefined;
  };

  const addItem = (ordered: boolean, start: number, text: string) => {
    if (list?.ordered !== ordered) {
      flush();
      list = { ordered, start, items: [] };
    }
    list?.items.push(parseInline(text.trim()));
  };

  for (const line of source.split(LINE_SPLIT)) {
    const unordered = UNORDERED_ITEM.exec(line);
    const ordered = unordered ? null : ORDERED_ITEM.exec(line);

    if (!line.trim()) {
      flush();
    } else if (unordered?.[1] !== undefined) {
      addItem(false, 1, unordered[1]);
    } else if (ordered?.[1] !== undefined && ordered[2] !== undefined) {
      addItem(true, Number(ordered[1]), ordered[2]);
    } else {
      if (list) flush();
      paragraph.push(line);
    }
  }
  flush();
  return blocks;
}
