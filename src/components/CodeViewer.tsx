import type { ReactNode } from 'react';

interface CodeViewerProps {
  code: string;
  language: 'css' | 'markdown' | 'json';
}

type TokenKind = 'plain' | 'comment' | 'key' | 'value' | 'punct' | 'heading' | 'string' | 'number' | 'keyword';

function span(kind: TokenKind, text: string, key: string): ReactNode {
  if (kind === 'plain') return text;
  return (
    <span key={key} className={`cv-${kind}`}>
      {text}
    </span>
  );
}

const VALID_HEX_OR_VAR = /(#[0-9a-fA-F]{3}(?:[0-9a-fA-F]|(?:[0-9a-fA-F]{3}(?:[0-9a-fA-F]{2})?))?\b|var\([^()\n]{1,64}\))/g;

function highlightCssValues(text: string, prefixKey: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  VALID_HEX_OR_VAR.lastIndex = 0;
  let last = 0;
  let match: RegExpExecArray | null;
  let seg = 0;

  while ((match = VALID_HEX_OR_VAR.exec(text)) !== null) {
    if (match.index > last) {
      nodes.push(span('value', text.slice(last, match.index), `${prefixKey}-v${seg++}`));
    }
    const token = match[0];
    if (token.startsWith('#')) {
      nodes.push(
        <span key={`${prefixKey}-hx${seg++}`} className="cv-swatch-inline">
          <span className="cv-swatch-dot" style={{ backgroundColor: token }} aria-hidden="true" />
          <span className="cv-string">{token}</span>
        </span>,
      );
    } else {
      nodes.push(span('number', token, `${prefixKey}-fn${seg++}`));
    }
    last = match.index + token.length;
  }

  if (last < text.length) {
    nodes.push(span('value', text.slice(last), `${prefixKey}-vt`));
  }
  return nodes;
}

function tokenizeCssSegment(segment: string, keyPrefix: string): ReactNode[] {
  const trimmed = segment.trimStart();
  if (!trimmed) return [segment];
  if (trimmed.startsWith('@')) {
    return [span('keyword', segment, `${keyPrefix}-at`)];
  }
  const colonIdx = segment.indexOf(':');
  if (colonIdx !== -1 && (segment.includes(';') || trimmed.startsWith('--'))) {
    const prop = segment.slice(0, colonIdx);
    const rest = segment.slice(colonIdx + 1);
    return [
      span(prop.trimStart().startsWith('--') ? 'key' : 'keyword', prop, `${keyPrefix}-k`),
      span('punct', ':', `${keyPrefix}-p`),
      ...highlightCssValues(rest, `${keyPrefix}-val`),
    ];
  }
  if (trimmed.endsWith('{') || trimmed === '}') {
    return [span('heading', segment, `${keyPrefix}-sel`)];
  }
  return [segment];
}

function tokenizeCssLines(lines: string[], startLineIdx = 0): ReactNode[][] {
  let inComment = false;
  return lines.map((line, offset) => {
    const lineIdx = startLineIdx + offset;
    const nodes: ReactNode[] = [];
    let pos = 0;
    let part = 0;

    while (pos < line.length) {
      if (inComment) {
        const end = line.indexOf('*/', pos);
        if (end === -1) {
          nodes.push(span('comment', line.slice(pos), `${lineIdx}-c${part++}`));
          pos = line.length;
        } else {
          nodes.push(span('comment', line.slice(pos, end + 2), `${lineIdx}-c${part++}`));
          pos = end + 2;
          inComment = false;
        }
      } else {
        const start = line.indexOf('/*', pos);
        if (start === -1) {
          nodes.push(...tokenizeCssSegment(line.slice(pos), `${lineIdx}-s${part++}`));
          pos = line.length;
        } else {
          if (start > pos) {
            nodes.push(...tokenizeCssSegment(line.slice(pos, start), `${lineIdx}-s${part++}`));
          }
          const end = line.indexOf('*/', start + 2);
          if (end === -1) {
            nodes.push(span('comment', line.slice(start), `${lineIdx}-c${part++}`));
            pos = line.length;
            inComment = true;
          } else {
            nodes.push(span('comment', line.slice(start, end + 2), `${lineIdx}-c${part++}`));
            pos = end + 2;
          }
        }
      }
    }

    return nodes.length > 0 ? nodes : [''];
  });
}

function tokenizeJsonLine(line: string, lineIdx: number): ReactNode[] {
  const keyMatch = /^(\s*)("(?:\\.|[^"\\])*")(\s*:\s*)(.*)$/.exec(line);
  if (!keyMatch) {
    // Handle standalone quoted array elements like "Inter",
    const arrStrMatch = /^(\s*)("(?:\\.|[^"\\])*")(,?)$/.exec(line);
    if (arrStrMatch) {
      const [, indent, strToken, comma] = arrStrMatch;
      return [
        indent,
        span('string', strToken ?? '', `${lineIdx}-as`),
        comma ? span('punct', comma, `${lineIdx}-ac`) : null,
      ];
    }
    return [span('punct', line, `${lineIdx}-jp`)];
  }

  const [, indent, keyToken, sep, rawVal] = keyMatch;
  const val = rawVal ?? '';
  const trimmedVal = val.trim().replace(/,$/, '');
  const hasComma = val.trimEnd().endsWith(',');
  let valNode: ReactNode;

  if (trimmedVal.startsWith('"') && trimmedVal.endsWith('"')) {
    const inner = trimmedVal.slice(1, -1);
    if (/^#[0-9a-fA-F]{6}$/.test(inner)) {
      valNode = (
        <span key={`${lineIdx}-jhx`} className="cv-swatch-inline">
          <span className="cv-swatch-dot" style={{ backgroundColor: inner }} aria-hidden="true" />
          <span className="cv-string">{trimmedVal}</span>
        </span>
      );
    } else {
      valNode = span('string', trimmedVal, `${lineIdx}-js`);
    }
  } else if (/^-?\d+(\.\d+)?$/.test(trimmedVal)) {
    valNode = span('number', trimmedVal, `${lineIdx}-jn`);
  } else if (trimmedVal === 'true' || trimmedVal === 'false' || trimmedVal === 'null') {
    valNode = span('keyword', trimmedVal, `${lineIdx}-jk`);
  } else {
    valNode = span('punct', trimmedVal, `${lineIdx}-jb`);
  }

  return [
    indent,
    span('key', keyToken ?? '', `${lineIdx}-jkey`),
    span('punct', sep ?? ':', `${lineIdx}-jsep`),
    valNode,
    hasComma ? span('punct', ',', `${lineIdx}-jcomma`) : null,
  ];
}

function tokenizeMarkdownLines(lines: string[]): ReactNode[] {
  const result: ReactNode[] = [];
  let inFrontmatter = false;
  let frontmatterClosed = false;
  let fenceLen = 0;
  let cssBuffer: string[] = [];
  let cssStartIdx = 0;

  const flushCssBuffer = () => {
    if (cssBuffer.length === 0) return;
    const tokenized = tokenizeCssLines(cssBuffer, cssStartIdx);
    for (let j = 0; j < tokenized.length; j++) {
      const idx = cssStartIdx + j;
      result.push(
        <span key={idx} className="cv-line">
          {tokenized[j]}
          {idx < lines.length - 1 ? '\n' : ''}
        </span>,
      );
    }
    cssBuffer = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;

    if (fenceLen > 0) {
      const closeMatch = /^ {0,3}(`{3,})\s*$/.exec(line);
      if (closeMatch && closeMatch[1]!.length >= fenceLen) {
        flushCssBuffer();
        fenceLen = 0;
        result.push(
          <span key={i} className="cv-line">
            {span('keyword', line, `${i}-fence-end`)}
            {i < lines.length - 1 ? '\n' : ''}
          </span>,
        );
      } else {
        cssBuffer.push(line);
      }
      continue;
    }

    const openMatch = /^ {0,3}(`{3,})/.exec(line);
    if (openMatch && !inFrontmatter) {
      fenceLen = openMatch[1]!.length;
      cssStartIdx = i + 1;
      result.push(
        <span key={i} className="cv-line">
          {span('keyword', line, `${i}-fence-open`)}
          {i < lines.length - 1 ? '\n' : ''}
        </span>,
      );
      continue;
    }

    let content: ReactNode[];
    if (i === 0 && line === '---') {
      inFrontmatter = true;
      content = [span('punct', line, `${i}-fm-open`)];
    } else if (inFrontmatter && line === '---') {
      inFrontmatter = false;
      frontmatterClosed = true;
      content = [span('punct', line, `${i}-fm-close`)];
    } else if (inFrontmatter) {
      const idx = line.indexOf(':');
      if (idx !== -1) {
        content = [
          span('key', line.slice(0, idx), `${i}-yk`),
          span('punct', ':', `${i}-yp`),
          span('string', line.slice(idx + 1), `${i}-yv`),
        ];
      } else {
        content = [span('value', line, `${i}-yl`)];
      }
    } else if (frontmatterClosed && /^#{1,6}\s/.test(line)) {
      content = [span('heading', line, `${i}-h`)];
    } else if (line.startsWith('>')) {
      content = [span('comment', line, `${i}-bq`)];
    } else if (line.startsWith('|')) {
      content = [span('value', line, `${i}-tbl`)];
    } else {
      content = [line];
    }

    result.push(
      <span key={i} className="cv-line">
        {content}
        {i < lines.length - 1 ? '\n' : ''}
      </span>,
    );
  }

  flushCssBuffer();
  return result;
}

export function CodeViewer({ code, language }: CodeViewerProps) {
  const lines = code.replace(/\n$/, '').split('\n');

  let rendered: ReactNode[];
  if (language === 'markdown') {
    rendered = tokenizeMarkdownLines(lines);
  } else if (language === 'css') {
    const tokenized = tokenizeCssLines(lines);
    rendered = tokenized.map((nodes, i) => (
      <span key={i} className="cv-line">
        {nodes}
        {i < lines.length - 1 ? '\n' : ''}
      </span>
    ));
  } else {
    rendered = lines.map((line, i) => (
      <span key={i} className="cv-line">
        {tokenizeJsonLine(line, i)}
        {i < lines.length - 1 ? '\n' : ''}
      </span>
    ));
  }

  return (
    <pre className="code-viewer" tabIndex={0} aria-label={`${language} export preview`}>
      <code>{rendered}</code>
    </pre>
  );
}
