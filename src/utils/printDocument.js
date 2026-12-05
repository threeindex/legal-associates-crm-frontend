import gujarati400 from '@fontsource/noto-serif-gujarati/files/noto-serif-gujarati-gujarati-400-normal.woff2?url';
import gujarati700 from '@fontsource/noto-serif-gujarati/files/noto-serif-gujarati-gujarati-700-normal.woff2?url';
import { highlightTokens, sanitizeHtml } from './sanitize';

const STYLE = `
  @font-face { font-family: 'Noto Serif Gujarati'; font-style: normal; font-weight: 400; font-display: swap; src: url('${gujarati400}') format('woff2'); }
  @font-face { font-family: 'Noto Serif Gujarati'; font-style: normal; font-weight: 700; font-display: swap; src: url('${gujarati700}') format('woff2'); }
  body { font-family: Georgia, 'Noto Serif Gujarati', 'Times New Roman', serif; font-size: 14px; line-height: 1.75; color: #111827; margin: 0; }
  .sheet { position: relative; max-width: 780px; margin: 0 auto; padding: 56px 48px; }
  h1 { font-size: 1.5em; text-align: center; margin: 0 0 1em; }
  h2 { font-size: 1.15em; margin: 1.2em 0 .6em; }
  p { margin: 0 0 .9em; }
  ul { list-style: disc; padding-left: 1.5em; } ol { list-style: decimal; padding-left: 1.5em; }
  table { border-collapse: collapse; width: 100%; } th, td { border: 1px solid #9aa4b2; padding: 6px 10px; vertical-align: top; }
  .merge-field { background: #fde8e8; color: #9b1c1c; padding: 0 4px; border-radius: 4px; }
  .watermark { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; font: 800 140px sans-serif; letter-spacing: .1em; color: rgba(209,41,61,.12); transform: rotate(-24deg); pointer-events: none; }
  .note { font: 12px sans-serif; color: #6b7280; text-align: center; margin: 12px 0; }
  @media print { .note { display: none; } }
`;

/**
 * Opens a print friendly view in a new window. This is a demo preview, not a production PDF.
 * Returns false when the browser blocked the pop up.
 */
export function printDocument({ title, html, watermark }) {
  const win = window.open('', '_blank', 'width=900,height=1000');
  if (!win) return false;
  const body = highlightTokens(sanitizeHtml(html || ''));
  win.document.write(
    `<!doctype html><html><head><meta charset="utf-8"><title>${String(title).replace(/</g, '&lt;')}</title><style>${STYLE}</style></head><body>` +
      `<p class="note">Demo preview. Use the print dialog to save as PDF.</p>` +
      `${watermark ? '<div class="watermark">DRAFT</div>' : ''}<div class="sheet">${body}</div></body></html>`
  );
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 300);
  return true;
}
