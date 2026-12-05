const BLOCKED_TAGS = ['script', 'style', 'iframe', 'object', 'embed', 'link', 'meta', 'form'];

/**
 * Light client side clean up for document HTML that comes from the editor or fixtures.
 * Real sanitisation must also happen on the server once a backend exists.
 */
export function sanitizeHtml(html = '') {
  if (typeof DOMParser === 'undefined') return html;
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  BLOCKED_TAGS.forEach((tag) => root.querySelectorAll(tag).forEach((el) => el.remove()));
  root.querySelectorAll('*').forEach((el) => {
    [...el.attributes].forEach((attr) => {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on') || (['href', 'src'].includes(name) && /^\s*javascript:/i.test(attr.value))) {
        el.removeAttribute(attr.name);
      }
    });
  });
  return root.innerHTML;
}

/** Wraps unresolved {{field}} tokens so they show as highlighted chips in previews. */
export function highlightTokens(html = '') {
  return html.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, '<span class="merge-field">{{$1}}</span>');
}

export function htmlToText(html = '') {
  if (typeof DOMParser === 'undefined') return html;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return doc.body.textContent || '';
}
