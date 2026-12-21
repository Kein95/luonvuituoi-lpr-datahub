export type CitationToken =
  | { type: "text"; value: string }
  | { type: "link"; href: string; value: string };

const TOKEN_RE = /(https?:\/\/[^\s)]+)|(arXiv:\s?(\d{4}\.\d{4,5}(?:v\d+)?))/g;

export function isUrl(value: string): boolean {
  return /^https?:\/\//i.test(value.trim());
}

/**
 * Split citation notes into plain text and link tokens, auto-linking bare
 * http(s) URLs and arXiv identifiers (e.g. "arXiv:2601.07671").
 */
export function linkifyCitation(text: string): CitationToken[] {
  const tokens: CitationToken[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(TOKEN_RE)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      tokens.push({ type: "text", value: text.slice(lastIndex, start) });
    }

    const raw = match[0];
    if (match[1]) {
      const href = raw.replace(/[.,;:!?]+$/, "");
      tokens.push({ type: "link", href, value: href });
      if (href.length < raw.length) {
        tokens.push({ type: "text", value: raw.slice(href.length) });
      }
    } else {
      const id = match[3];
      tokens.push({ type: "link", href: `https://arxiv.org/abs/${id}`, value: raw });
    }

    lastIndex = start + raw.length;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: "text", value: text.slice(lastIndex) });
  }

  return tokens;
}
