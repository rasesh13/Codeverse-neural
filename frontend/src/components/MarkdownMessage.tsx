import React from 'react';

type TextAlign = 'left' | 'center' | 'right';

interface InlineMatch {
  index: number;
  length: number;
  node: React.ReactNode;
}

const MAX_INLINE_DEPTH = 4;

/**
 * Find the earliest inline markdown token in `text` without breaking
 * arithmetic (`2 * 3`), snake_case identifiers (`battery_soc_pct`), or nested code spans.
 */
function findNextInlineMatch(
  text: string,
  keySeed: string,
  depth: number,
): InlineMatch | null {
  let best: {
    index: number;
    length: number;
    render: (key: string) => React.ReactNode;
  } | null = null;

  const consider = (
    index: number,
    length: number,
    render: (key: string) => React.ReactNode,
  ) => {
    if (index < 0 || length <= 0) return;
    if (!best || index < best.index || (index === best.index && length > best.length)) {
      best = { index, length, render };
    }
  };

  // 1. Inline code (`...`)
  const codeMatch = /`([^`\n]+)`/.exec(text);
  if (codeMatch) {
    const inner = codeMatch[1];
    consider(codeMatch.index, codeMatch[0].length, (key) => (
      <code
        key={key}
        className="rounded-md bg-[#dfe7f2] px-1.5 py-0.5 font-mono text-[0.9em] font-semibold text-[#0891b2] shadow-[inset_1px_1px_2px_rgba(162,177,198,0.42),inset_-1px_-1px_2px_rgba(255,255,255,0.85)]"
      >
        {inner}
      </code>
    ));
  }

  // 2. Links ([label](https://... | http://... | /...))
  const linkMatch = /\[([^\]\n]+)\]\(((?:https?:\/\/|\/)[^\s)]+)\)/.exec(text);
  if (linkMatch) {
    const label = linkMatch[1];
    const href = linkMatch[2];
    const isExternal = href.startsWith('http://') || href.startsWith('https://');
    consider(linkMatch.index, linkMatch[0].length, (key) => (
      <a
        key={key}
        href={href}
        target={isExternal ? '_blank' : undefined}
        rel={isExternal ? 'noopener noreferrer' : undefined}
        className="font-semibold text-[#0891b2] underline decoration-[#0891b2]/45 underline-offset-2 transition-colors hover:text-[#0f172a] hover:decoration-[#0f172a]"
      >
        {renderInlineMarkdown(label, depth + 1)}
      </a>
    ));
  }

  // 3. Bold + Italic (***text***)
  const boldItalicMatch = /\*\*\*([^\n*](?:[^\n]*?[^\n*])?)\*\*\*/.exec(text);
  if (boldItalicMatch) {
    const inner = boldItalicMatch[1];
    consider(boldItalicMatch.index, boldItalicMatch[0].length, (key) => (
      <strong key={key} className="font-semibold italic text-[#0f172a]">
        {renderInlineMarkdown(inner, depth + 1)}
      </strong>
    ));
  }

  // 4. Bold (**text**) - supports nested `code` inside (**`solar_kw`**)
  const boldMatch = /\*\*([^\s*](?:[^\n]*?[^\s*])?)\*\*/.exec(text);
  if (boldMatch) {
    const inner = boldMatch[1];
    consider(boldMatch.index, boldMatch[0].length, (key) => (
      <strong key={key} className="font-semibold text-[#0f172a]">
        {renderInlineMarkdown(inner, depth + 1)}
      </strong>
    ));
  }

  // 5. Bold underscore (__text__) with snake_case boundary safety
  const boldUnderMatch = /(^|[^a-zA-Z0-9_])__([^\s_](?:[^\n]*?[^\s_])?)__(?=$|[^a-zA-Z0-9_])/.exec(
    text,
  );
  if (boldUnderMatch) {
    const prefixLen = boldUnderMatch[1].length;
    const inner = boldUnderMatch[2];
    consider(
      boldUnderMatch.index + prefixLen,
      boldUnderMatch[0].length - prefixLen,
      (key) => (
        <strong key={key} className="font-semibold text-[#0f172a]">
          {renderInlineMarkdown(inner, depth + 1)}
        </strong>
      ),
    );
  }

  // 6. Strikethrough (~~text~~)
  const strikeMatch = /~~([^\s~](?:[^\n]*?[^\s~])?)~~/.exec(text);
  if (strikeMatch) {
    const inner = strikeMatch[1];
    consider(strikeMatch.index, strikeMatch[0].length, (key) => (
      <del key={key} className="text-[#64748b] line-through">
        {renderInlineMarkdown(inner, depth + 1)}
      </del>
    ));
  }

  // 7. Italic asterisk (*text*) - non-whitespace edges avoid matching `2 * 3`
  const italicMatch = /\*([^\s*\n](?:[^\n*]*?[^\s*\n])?)\*/.exec(text);
  if (italicMatch) {
    const inner = italicMatch[1];
    consider(italicMatch.index, italicMatch[0].length, (key) => (
      <em key={key} className="italic text-[#1e293b]">
        {renderInlineMarkdown(inner, depth + 1)}
      </em>
    ));
  }

  // 8. Italic underscore (_text_) - boundary guard protects `battery_soc_pct`
  const italicUnderMatch = /(^|[^a-zA-Z0-9_])_([^\s_\n](?:[^\n_]*?[^\s_\n])?)_(?=$|[^a-zA-Z0-9_])/.exec(
    text,
  );
  if (italicUnderMatch) {
    const prefixLen = italicUnderMatch[1].length;
    const inner = italicUnderMatch[2];
    consider(
      italicUnderMatch.index + prefixLen,
      italicUnderMatch[0].length - prefixLen,
      (key) => (
        <em key={key} className="italic text-[#1e293b]">
          {renderInlineMarkdown(inner, depth + 1)}
        </em>
      ),
    );
  }

  if (!best) return null;
  const chosen: {
    index: number;
    length: number;
    render: (key: string) => React.ReactNode;
  } = best;
  return {
    index: chosen.index,
    length: chosen.length,
    node: chosen.render(keySeed),
  };
}

export function renderInlineMarkdown(text: string, depth = 0): React.ReactNode[] {
  if (!text) return [];
  if (depth >= MAX_INLINE_DEPTH) return [text];

  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  let tokenIdx = 0;

  while (cursor < text.length) {
    const slice = text.slice(cursor);
    const match = findNextInlineMatch(slice, `in-${depth}-${tokenIdx}`, depth);
    if (!match) {
      nodes.push(<React.Fragment key={`txt-${depth}-${tokenIdx}`}>{slice}</React.Fragment>);
      break;
    }

    if (match.index > 0) {
      nodes.push(
        <React.Fragment key={`pre-${depth}-${tokenIdx}`}>
          {slice.slice(0, match.index)}
        </React.Fragment>,
      );
    }

    nodes.push(match.node);
    cursor += match.index + match.length;
    tokenIdx += 1;
  }

  return nodes;
}

export function splitTableRow(line: string): string[] {
  let trimmed = line.trim();
  if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
  if (trimmed.endsWith('|') && !trimmed.endsWith('\\|')) {
    trimmed = trimmed.slice(0, -1);
  }

  const cells: string[] = [];
  let current = '';
  let inCode = false;

  for (let idx = 0; idx < trimmed.length; idx += 1) {
    const ch = trimmed[idx];
    if (ch === '\\' && idx + 1 < trimmed.length && trimmed[idx + 1] === '|') {
      current += '|';
      idx += 1;
      continue;
    }
    if (ch === '`') {
      inCode = !inCode;
      current += ch;
      continue;
    }
    if (ch === '|' && !inCode) {
      cells.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }

  cells.push(current.trim());
  return cells;
}

export function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|')) return false;
  const cells = splitTableRow(trimmed);
  return cells.length >= 1 && cells.every((c) => /^:?-{1,}:?$/.test(c));
}

function parseTableAlignments(sepLine: string): TextAlign[] {
  return splitTableRow(sepLine).map((cell) => {
    const t = cell.trim();
    const left = t.startsWith(':');
    const right = t.endsWith(':');
    if (left && right) return 'center';
    if (right) return 'right';
    return 'left';
  });
}

const ALIGN_CLASS: Record<TextAlign, string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

const isHorizontalRule = (trimmed: string): boolean =>
  /^([-*_])(?:\s*\1){2,}$/.test(trimmed);

const isUnorderedListLine = (line: string): boolean => /^\s*[-*+•]\s+/.test(line);

const isOrderedListLine = (line: string): boolean => /^\s*\d+\.\s+/.test(line);

const isBlockquoteLine = (line: string): boolean => /^\s*>\s?/.test(line);

interface ListItemEntry {
  indent: number;
  text: string;
  checked?: boolean;
}

export const MarkdownMessage: React.FC<{ content: string }> = ({ content }) => {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // 1. Fenced code block (```lang ... ```)
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length && lines[i].trim().startsWith('```')) {
        i += 1;
      }
      blocks.push(
        <div
          key={`code-${i}`}
          className="surya-neu-socket my-2 w-full overflow-hidden rounded-2xl"
        >
          {lang && (
            <div className="border-b border-[#0f172a]/[0.06] bg-[#d6e0ef]/70 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#475569]">
              {lang}
            </div>
          )}
          <pre className="surya-ai-scroll overflow-x-auto p-3 font-mono text-[11px] leading-relaxed text-[#0f172a]">
            <code>{codeLines.join('\n')}</code>
          </pre>
        </div>,
      );
      continue;
    }

    // 2. Horizontal rule (---, ***, ___)
    if (isHorizontalRule(trimmed)) {
      blocks.push(<hr key={`hr-${i}`} className="my-2.5 border-[#0f172a]/10" />);
      i += 1;
      continue;
    }

    // 3. Headings (# through ######)
    const headingMatch = trimmed.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const sizeClass =
        level === 1
          ? 'mt-2.5 text-[14px]'
          : level === 2
          ? 'mt-2 text-[13px]'
          : 'mt-1.5 text-[12.5px]';
      blocks.push(
        <div
          key={`h-${i}`}
          className={`font-display font-bold text-[#0f172a] first:mt-0 ${sizeClass}`}
        >
          {renderInlineMarkdown(headingMatch[2])}
        </div>,
      );
      i += 1;
      continue;
    }

    // 4. Blockquote (> ...)
    if (isBlockquoteLine(line)) {
      const quoteLines: string[] = [];
      while (i < lines.length && isBlockquoteLine(lines[i])) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ''));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={`bq-${i}`}
          className="my-2 rounded-r-xl border-l-[3px] border-[#0891b2] bg-[#dfe7f2]/75 px-3 py-2 text-[12px] leading-relaxed text-[#334155]"
        >
          {quoteLines.map((ql, qIdx) => (
            <p key={qIdx} className={qIdx > 0 ? 'mt-1' : undefined}>
              {renderInlineMarkdown(ql)}
            </p>
          ))}
        </blockquote>,
      );
      continue;
    }

    // 5. GFM Pipe Table
    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(trimmed);
      const alignments = parseTableAlignments(lines[i + 1]);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim() !== '') {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      blocks.push(
        <div
          key={`tbl-${i}`}
          className="surya-neu-socket surya-ai-scroll my-2 w-full overflow-x-auto rounded-2xl"
        >
          <table className="w-full border-collapse text-[11.5px]">
            <thead>
              <tr className="border-b border-[#0f172a]/[0.08] bg-[#d6e0ef]/75 text-[#334155]">
                {headers.map((h, hIdx) => {
                  const align = alignments[hIdx] ?? 'left';
                  return (
                    <th
                      key={hIdx}
                      className={`whitespace-nowrap px-3 py-2 font-semibold ${ALIGN_CLASS[align]}`}
                    >
                      {renderInlineMarkdown(h)}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0f172a]/[0.06]">
              {rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {headers.map((_, cIdx) => {
                    const align = alignments[cIdx] ?? 'left';
                    return (
                      <td
                        key={cIdx}
                        className={`px-3 py-2 align-top text-[#0f172a] ${ALIGN_CLASS[align]}`}
                      >
                        {renderInlineMarkdown(row[cIdx] ?? '')}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // 6. Unordered / Task List (-, *, +, •, including indented nested items)
    if (isUnorderedListLine(line)) {
      const items: ListItemEntry[] = [];
      while (i < lines.length && isUnorderedListLine(lines[i])) {
        const raw = lines[i];
        const indentMatch = /^(\s*)[-*+•]\s+(.*)$/.exec(raw);
        const indent = indentMatch ? indentMatch[1].length : 0;
        let text = indentMatch ? indentMatch[2].trim() : raw.trim();
        let checked: boolean | undefined;

        const taskMatch = /^\[([ xX])\]\s+(.*)$/.exec(text);
        if (taskMatch) {
          checked = taskMatch[1].toLowerCase() === 'x';
          text = taskMatch[2];
        }

        items.push({ indent, text, checked });
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="my-1.5 space-y-1 pl-4 text-[#1e293b]">
          {items.map((item, idx) => (
            <li
              key={idx}
              className={`leading-relaxed ${
                item.indent >= 2 ? 'ml-4 list-[circle]' : item.checked !== undefined ? 'list-none -ml-4' : 'list-disc'
              }`}
            >
              {item.checked !== undefined ? (
                <span className="inline-flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border text-[9px] font-bold ${
                      item.checked
                        ? 'border-[#059669] bg-[#ecfdf5] text-[#059669]'
                        : 'border-[#94a3b8] bg-[#e4ebf5] text-transparent'
                    }`}
                  >
                    ✓
                  </span>
                  <span>{renderInlineMarkdown(item.text)}</span>
                </span>
              ) : (
                renderInlineMarkdown(item.text)
              )}
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    // 7. Ordered List (1. 2. ..., including indented sub-items)
    if (isOrderedListLine(line)) {
      const items: ListItemEntry[] = [];
      while (i < lines.length && isOrderedListLine(lines[i])) {
        const raw = lines[i];
        const indentMatch = /^(\s*)\d+\.\s+(.*)$/.exec(raw);
        items.push({
          indent: indentMatch ? indentMatch[1].length : 0,
          text: indentMatch ? indentMatch[2].trim() : raw.trim(),
        });
        i += 1;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="my-1.5 list-decimal space-y-1 pl-4 text-[#1e293b]">
          {items.map((item, idx) => (
            <li key={idx} className={`leading-relaxed ${item.indent >= 2 ? 'ml-4' : ''}`}>
              {renderInlineMarkdown(item.text)}
            </li>
          ))}
        </ol>,
      );
      continue;
    }

    // 8. Paragraph (stops cleanly before any block construct)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^#{1,6}\s+/.test(lines[i].trim()) &&
      !isHorizontalRule(lines[i].trim()) &&
      !isBlockquoteLine(lines[i]) &&
      !isUnorderedListLine(lines[i]) &&
      !isOrderedListLine(lines[i]) &&
      !lines[i].trim().startsWith('```') &&
      !(lines[i].trim().includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push(
      <p key={`p-${i}`} className="leading-relaxed text-[#1e293b]">
        {renderInlineMarkdown(paraLines.join(' '))}
      </p>,
    );
  }

  return (
    <div className="min-w-0 space-y-1.5 break-words text-[12.5px] [overflow-wrap:anywhere]">
      {blocks}
    </div>
  );
};
