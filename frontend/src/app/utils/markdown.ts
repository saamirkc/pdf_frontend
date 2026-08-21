import { marked } from 'marked';
import DOMPurify from 'dompurify';

marked.setOptions({ breaks: true, gfm: true });

/** Renders markdown to sanitized HTML safe for [innerHTML] binding. */
export function renderMarkdown(text: string): string {
  const rawHtml = marked.parse(text, { async: false }) as string;
  return DOMPurify.sanitize(rawHtml, {
    ALLOWED_TAGS: [
      'p', 'br', 'strong', 'em', 'ul', 'ol', 'li', 'code', 'pre',
      'h1', 'h2', 'h3', 'h4', 'blockquote', 'a', 'table', 'thead',
      'tbody', 'tr', 'th', 'td', 'hr', 'del',
    ],
    ALLOWED_ATTR: ['href', 'target', 'rel'],
  });
}
