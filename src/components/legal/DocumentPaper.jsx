import { useMemo } from 'react';
import { cn } from '@/utils/cn';
import { highlightTokens, sanitizeHtml } from '@/utils/sanitize';

/**
 * Read only paper preview of a legal document. Unresolved merge fields are highlighted.
 * Non final documents carry a DRAFT watermark unless an authorised user hides it.
 */
export default function DocumentPaper({ html, watermark = false, className }) {
  const safe = useMemo(() => highlightTokens(sanitizeHtml(html || '')), [html]);
  return (
    <div className={cn('legal-editor overflow-hidden rounded-xl border border-line bg-slate-100 p-3 sm:p-6', className)}>
      <div className={cn('mx-auto max-w-[860px] overflow-hidden rounded-md bg-white shadow-card', watermark && 'watermark-draft')}>
        <div className='ProseMirror' dangerouslySetInnerHTML={{ __html: safe }} />
      </div>
    </div>
  );
}
