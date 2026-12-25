// Safe Markdown rendering for untrusted contributor descriptions. Raw HTML is
// dropped before rendering, links are protocol-allowlisted, and the generated
// HTML goes through a second sanitizer allowlist. Kept free of Astro imports
// so Node's test runner can exercise the security rules directly.

import MarkdownIt from 'markdown-it';
import sanitizeHtml from 'sanitize-html';
import type { ProjectLongDescription } from './types.ts';

const ALLOWED_LINK_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

const markdown = new MarkdownIt({
  // Parse raw HTML into dedicated tokens, then drop those tokens below. This
  // removes contributor HTML entirely instead of displaying or executing it.
  html: true,
  linkify: false,
  typographer: false,
  breaks: false,
});

markdown.validateLink = (url: string): boolean => {
  const value = url.trim();
  if (!value) return false;

  try {
    return ALLOWED_LINK_PROTOCOLS.has(new URL(value).protocol);
  } catch {
    // Reject relative URLs too: project descriptions have no trusted base path.
    return false;
  }
};

// Markdown images are not part of the allowed description format.
markdown.renderer.rules.image = () => '';

markdown.core.ruler.after('inline', 'sudo98_clean_description', (state) => {
  const cleaned = [];

  for (const token of state.tokens) {
    // Drop raw HTML blocks (e.g. <script>, <iframe>, comment blocks) entirely.
    if (token.type === 'html_block') continue;

    if (token.type === 'inline' && token.children) {
      token.children = token.children.filter((child) => child.type !== 'html_inline');

      for (const child of token.children) {
        if (child.type === 'link_open') {
          child.attrSet('target', '_blank');
          child.attrSet('rel', 'noopener noreferrer nofollow ugc');
        }
      }
    }

    cleaned.push(token);
  }

  // Keep the page outline calm: Markdown h1-h3 become h3, deeper headings h4.
  const headings: string[] = [];
  for (const token of cleaned) {
    if (token.type === 'heading_open') {
      const tag = token.tag === 'h1' || token.tag === 'h2' || token.tag === 'h3' ? 'h3' : 'h4';
      headings.push(tag);
      token.tag = tag;
    } else if (token.type === 'heading_close') {
      const tag = headings.pop();
      if (tag) token.tag = tag;
    }
  }

  state.tokens = cleaned;
});

const sanitizeOptions: sanitizeHtml.IOptions = {
  allowedTags: [
    'h3',
    'h4',
    'p',
    'br',
    'hr',
    'strong',
    'em',
    's',
    'ul',
    'ol',
    'li',
    'blockquote',
    'pre',
    'code',
    'a',
    'table',
    'thead',
    'tbody',
    'tr',
    'th',
    'td',
  ],
  allowedAttributes: {
    a: ['href', 'title', 'target', 'rel'],
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  allowProtocolRelative: false,
  disallowedTagsMode: 'discard',
  transformTags: {
    a: (tagName, attribs) => ({
      tagName,
      attribs: {
        ...attribs,
        target: '_blank',
        rel: 'noopener noreferrer nofollow ugc',
      },
    }),
  },
};

type MarkdownToken = ReturnType<typeof markdown.parse>[number];

function tokensToText(tokens: readonly MarkdownToken[]): string {
  const parts: string[] = [];

  for (const token of tokens) {
    if (token.type === 'inline' && token.children) {
      for (const child of token.children) {
        if (child.type === 'text' || child.type === 'code_inline') {
          parts.push(child.content);
        } else if (child.type === 'softbreak' || child.type === 'hardbreak') {
          parts.push(' ');
        }
      }
    } else if (token.type === 'fence' || token.type === 'code_block') {
      parts.push(token.content);
    }
  }

  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

/** Render and sanitize a sidecar Markdown file; empty/HTML-only input is null. */
export function renderProjectDescription(
  source: string | null | undefined,
): ProjectLongDescription | null {
  const trimmed = source?.trim();
  if (!trimmed) return null;

  const env = {};
  const tokens = markdown.parse(trimmed, env);
  const text = tokensToText(tokens);
  if (!text) return null;

  const html = sanitizeHtml(markdown.renderer.render(tokens, markdown.options, env), sanitizeOptions).trim();
  if (!html) return null;

  return { html, text };
}
