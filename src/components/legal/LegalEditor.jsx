import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Braces,
  Check,
  ChevronDown,
  ChevronsLeft,
  Heading1,
  Heading2,
  Info,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  PanelRightOpen,
  Redo2,
  Table as TableIcon,
  Underline as UnderlineIcon,
  Undo2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import TextStyle from '@tiptap/extension-text-style';
import FontFamily from '@tiptap/extension-font-family';
import Link from '@tiptap/extension-link';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import Placeholder from '@tiptap/extension-placeholder';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/utils/cn';
import { sanitizeHtml } from '@/utils/sanitize';
import { findTokens } from '@/utils/mergeFields';
import MergeFieldsPanel from './MergeFieldsPanel';
import { GujaratiPhonetic } from './gujaratiInput';
import { MergeFieldHighlight } from './mergeHighlight';

/** One sheet at screen resolution: A4 is 210×297mm, about 794×1123px. */
const PAGE_HEIGHT = 1123;
const THUMB_WIDTH = 96;

const FONT_OPTIONS = [
  { label: 'Default', value: '' },
  { label: 'Times New Roman', value: '"Times New Roman"' },
  { label: 'Georgia', value: 'Georgia' },
  { label: 'Inter', value: '"Inter Variable", Inter' },
  { label: 'Noto Serif Gujarati', value: '"Noto Serif Gujarati"' },
  { label: 'Arial', value: 'Arial' },
  { label: 'Courier New', value: '"Courier New"' },
];

function fontKey(value = '') {
  return String(value).replace(/["']/g, '').split(',')[0].trim().toLowerCase();
}

function ToolButton({ icon: Icon, label, active, disabled, onClick }) {
  return (
    <button
      type='button'
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        'inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-soft transition-colors hover:bg-slate-100 disabled:opacity-40',
        active && 'bg-brand-100 text-brand-700'
      )}
    >
      <Icon size={16} />
    </button>
  );
}

const Divider = () => <span className='mx-1 h-5 w-px bg-line-strong' />;

const PANEL_KEY = 'lacrm.editor.fieldsPanel';
function readPanelPref() {
  try {
    return window.localStorage.getItem(PANEL_KEY) !== '0';
  } catch {
    return true;
  }
}

function PageThumbs({ html, pageCount, activePage, paperWidth, onSelect }) {
  const scale = THUMB_WIDTH / Math.max(paperWidth, 1);
  return (
    <aside className='no-print hidden w-32 shrink-0 flex-col border-l border-line bg-slate-100 lg:flex'>
      <p className='px-3 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wider text-ink-faint'>
        Pages
      </p>
      <div className='flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-3 pb-3'>
        {Array.from({ length: pageCount }, (_, index) => (
          <button
            key={index}
            type='button'
            onClick={() => onSelect(index)}
            aria-label={`Page ${index + 1}`}
            aria-current={index === activePage ? 'true' : undefined}
            className={cn(
              'relative shrink-0 overflow-hidden rounded border bg-white text-left shadow-sm',
              index === activePage
                ? 'border-brand-700 ring-2 ring-brand-200'
                : 'border-line hover:border-brand-300'
            )}
            style={{ width: THUMB_WIDTH, height: Math.round(PAGE_HEIGHT * scale) }}
          >
            <div
              aria-hidden='true'
              className='legal-editor pointer-events-none absolute left-0 bg-white'
              style={{
                width: paperWidth,
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
                top: -index * PAGE_HEIGHT * scale,
              }}
            >
              <div className='ProseMirror' dangerouslySetInnerHTML={{ __html: html }} />
            </div>
            <span className='absolute bottom-1 right-1 rounded bg-white/90 px-1 text-[10px] font-semibold tabular-nums text-ink-muted'>
              {index + 1}
            </span>
          </button>
        ))}
      </div>
    </aside>
  );
}

/**
 * Rich text editor for legal drafting.
 * mergeGroups: [{ label, fields: [{ key, label, text }] }].
 * insertValues writes the form value. Otherwise the format token {{key}} is inserted.
 * Changing resetKey replaces the editor content with the content prop.
 * fill: fills parent flex height with a pinned toolbar and independently scrollable paper canvas.
 */
export default function LegalEditor({
  content,
  onChange,
  mergeGroups = [],
  insertValues = false,
  readOnly = false,
  resetKey = 0,
  placeholder = 'Start drafting',
  fill = false,
  onEditorReady,
  className,
}) {
  const [gujarati, setGujarati] = useState(false);
  const [html, setHtml] = useState(content || '');
  const [pageCount, setPageCount] = useState(1);
  const [activePage, setActivePage] = useState(0);
  const [paperWidth, setPaperWidth] = useState(794);
  const scrollRef = useRef(null);
  const paperRef = useRef(null);
  // Docked fields panel (large screens, fill layout). Open by default; the choice is remembered.
  const [panelOpen, setPanelOpen] = useState(readPanelPref);
  const togglePanel = (next) => {
    setPanelOpen(next);
    try {
      window.localStorage.setItem(PANEL_KEY, next ? '1' : '0');
    } catch {
      // ignore
    }
  };

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      Underline,
      TextStyle,
      FontFamily,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Link.configure({ openOnClick: false, autolink: false }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({ placeholder }),
      MergeFieldHighlight,
      GujaratiPhonetic,
    ],
    content,
    editable: !readOnly,
    onUpdate: ({ editor: e }) => {
      const next = e.getHTML();
      setHtml(next);
      onChange?.(next);
    },
  });

  const previewHtml = useMemo(() => sanitizeHtml(html || ''), [html]);
  const usedKeys = useMemo(() => new Set(findTokens(html || '')), [html]);

  useEffect(() => {
    if (editor && content !== editor.getHTML()) editor.commands.setContent(content || '', false);
    setHtml(content || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey, editor]);

  useEffect(() => {
    if (editor) editor.setEditable(!readOnly);
  }, [editor, readOnly]);

  useEffect(() => {
    if (editor && onEditorReady) onEditorReady(editor);
  }, [editor, onEditorReady]);

  useEffect(() => {
    if (!editor) return;
    const on = gujarati && !readOnly;
    editor.setOptions({
      editorProps: {
        attributes: {
          role: 'textbox',
          lang: on ? 'gu' : 'en',
          spellcheck: on ? 'false' : 'true',
        },
      },
    });
    const storage = editor.storage.gujaratiPhonetic;
    if (!storage) return;
    storage.enabled = on;
    if (!on) {
      storage.buffer = '';
      storage.renderedLength = 0;
    }
  }, [editor, gujarati, readOnly]);

  useEffect(() => {
    const paper = paperRef.current;
    if (!paper) return undefined;
    const measure = () => {
      setPaperWidth(paper.offsetWidth || 794);
      setPageCount(Math.max(1, Math.ceil(paper.offsetHeight / PAGE_HEIGHT)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(paper);
    return () => observer.disconnect();
  }, [editor]);

  useEffect(() => {
    setActivePage((page) => Math.min(page, Math.max(0, pageCount - 1)));
  }, [pageCount]);

  const syncActivePage = () => {
    const scroller = scrollRef.current;
    const paper = paperRef.current;
    if (!scroller || !paper) return;
    const y = Math.max(0, scroller.scrollTop - paper.offsetTop);
    const probe = y + scroller.clientHeight / 2;
    const next = Math.min(pageCount - 1, Math.max(0, Math.floor(probe / PAGE_HEIGHT)));
    setActivePage((page) => (page === next ? page : next));
  };

  const goToPage = (index) => {
    const scroller = scrollRef.current;
    const paper = paperRef.current;
    if (!scroller || !paper) return;
    scroller.scrollTo({ top: paper.offsetTop + index * PAGE_HEIGHT, behavior: 'smooth' });
    setActivePage(index);
  };

  if (!editor) {
    return (
      <div
        className={cn(
          'legal-editor flex flex-col bg-slate-100',
          fill ? 'h-full min-h-0 flex-1' : 'rounded-xl border border-line',
          className
        )}
      >
        {!readOnly ? <div className='h-11 shrink-0 border-b border-line bg-white' /> : null}
        <div className='flex-1 p-4 sm:p-6'>
          <div className='mx-auto h-[520px] max-w-[840px] animate-pulse rounded-md bg-white shadow-card' />
        </div>
      </div>
    );
  }

  const setLink = () => {
    const previous = editor.getAttributes('link').href || '';
    const url = window.prompt('Link address', previous);
    if (url === null) return;
    if (url === '') editor.chain().focus().extendMarkRange('link').unsetLink().run();
    else editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  const activeFont = fontKey(editor.getAttributes('textStyle').fontFamily || '');
  const activeFontOption = FONT_OPTIONS.find(
    (option) => option.value && fontKey(option.value) === activeFont
  );
  const fontLabel = activeFontOption?.label || 'Font';

  const applyFont = (value) => {
    const chain = editor.chain().focus();
    if (!value) chain.unsetFontFamily().run();
    else chain.setFontFamily(value).run();
  };

  const visibleGroups = insertValues
    ? mergeGroups
        .map((group) => ({ ...group, fields: group.fields.filter((field) => field.text) }))
        .filter((group) => group.fields.length)
    : mergeGroups;

  return (
    <div
      className={cn(
        'legal-editor',
        // fill: a row of [toolbar + paper column] and the docked fields rail, edge to edge.
        fill
          ? 'flex h-full min-h-0 flex-1 bg-slate-100'
          : 'overflow-clip rounded-xl border border-line bg-slate-100',
        className
      )}
    >
      <div className={cn(fill && 'flex min-h-0 min-w-0 flex-1 flex-col')}>
        {!readOnly ? (
          <div
            className={cn(
              'no-print border-b border-line bg-white',
              fill ? 'shrink-0' : 'sticky top-[var(--topbar-h)] z-10'
            )}
          >
            <div className='flex items-center gap-1 px-2.5 py-1.5 sm:px-3'>
              {/* overflow-y-hidden: overflow-x-auto alone makes overflow-y compute to auto and creates a nested vertical scroll on mobile. */}
              <div className='no-scrollbar flex min-w-0 flex-1 flex-nowrap items-center gap-0.5 overflow-x-auto overflow-y-hidden overscroll-x-contain sm:flex-wrap sm:overflow-visible'>
                <ToolButton
                  icon={Undo2}
                  label='Undo'
                  onClick={() => editor.chain().focus().undo().run()}
                  disabled={!editor.can().undo()}
                />
                <ToolButton
                  icon={Redo2}
                  label='Redo'
                  onClick={() => editor.chain().focus().redo().run()}
                  disabled={!editor.can().redo()}
                />
                <Divider />
                <ToolButton
                  icon={Heading1}
                  label='Title'
                  active={editor.isActive('heading', { level: 1 })}
                  onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
                />
                <ToolButton
                  icon={Heading2}
                  label='Section heading'
                  active={editor.isActive('heading', { level: 2 })}
                  onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                />
                <DropdownMenu>
                  <DropdownMenuTrigger
                    title='Font family'
                    className='inline-flex h-8 max-w-[9.5rem] items-center gap-1 rounded-lg px-2 text-[13px] font-semibold text-ink-soft outline-none hover:bg-slate-100'
                  >
                    <span className='truncate keep-clip'>{fontLabel}</span>
                    <ChevronDown size={14} className='shrink-0' />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align='start'
                    onCloseAutoFocus={(e) => e.preventDefault()}
                    className='z-[70] w-56 rounded-xl border border-line bg-white p-1 shadow-pop'
                  >
                    {FONT_OPTIONS.map((option) => {
                      const selected = option.value
                        ? fontKey(option.value) === activeFont
                        : !activeFont;
                      return (
                        <DropdownMenuItem
                          key={option.label}
                          onMouseDown={(e) => e.preventDefault()}
                          onSelect={() => applyFont(option.value)}
                          className='justify-between gap-2 rounded-lg px-3 py-1.5 text-sm focus:bg-brand-50'
                        >
                          <span
                            style={{
                              fontFamily:
                                option.value ||
                                'Georgia, "Noto Serif Gujarati", "Times New Roman", serif',
                            }}
                          >
                            {option.label}
                          </span>
                          {selected ? (
                            <Check size={14} className='shrink-0 text-brand-700' />
                          ) : null}
                        </DropdownMenuItem>
                      );
                    })}
                  </DropdownMenuContent>
                </DropdownMenu>
                <Divider />
                <ToolButton
                  icon={Bold}
                  label='Bold'
                  active={editor.isActive('bold')}
                  onClick={() => editor.chain().focus().toggleBold().run()}
                />
                <ToolButton
                  icon={Italic}
                  label='Italic'
                  active={editor.isActive('italic')}
                  onClick={() => editor.chain().focus().toggleItalic().run()}
                />
                <ToolButton
                  icon={UnderlineIcon}
                  label='Underline'
                  active={editor.isActive('underline')}
                  onClick={() => editor.chain().focus().toggleUnderline().run()}
                />
                <Divider />
                <ToolButton
                  icon={List}
                  label='Bulleted list'
                  active={editor.isActive('bulletList')}
                  onClick={() => editor.chain().focus().toggleBulletList().run()}
                />
                <ToolButton
                  icon={ListOrdered}
                  label='Numbered list'
                  active={editor.isActive('orderedList')}
                  onClick={() => editor.chain().focus().toggleOrderedList().run()}
                />
                <Divider />
                <ToolButton
                  icon={AlignLeft}
                  label='Align left'
                  active={editor.isActive({ textAlign: 'left' })}
                  onClick={() => editor.chain().focus().setTextAlign('left').run()}
                />
                <ToolButton
                  icon={AlignCenter}
                  label='Align centre'
                  active={editor.isActive({ textAlign: 'center' })}
                  onClick={() => editor.chain().focus().setTextAlign('center').run()}
                />
                <ToolButton
                  icon={AlignRight}
                  label='Align right'
                  active={editor.isActive({ textAlign: 'right' })}
                  onClick={() => editor.chain().focus().setTextAlign('right').run()}
                />
                <ToolButton
                  icon={AlignJustify}
                  label='Justify'
                  active={editor.isActive({ textAlign: 'justify' })}
                  onClick={() => editor.chain().focus().setTextAlign('justify').run()}
                />
                <Divider />
                <ToolButton
                  icon={TableIcon}
                  label='Insert table'
                  onClick={() =>
                    editor
                      .chain()
                      .focus()
                      .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                      .run()
                  }
                />
                <ToolButton
                  icon={LinkIcon}
                  label='Link'
                  active={editor.isActive('link')}
                  onClick={setLink}
                />
                <Divider />
                <button
                  type='button'
                  title='Gujarati typing'
                  aria-label='Gujarati typing'
                  aria-pressed={gujarati}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setGujarati((on) => !on)}
                  className={cn(
                    "inline-flex h-8 items-center justify-center rounded-lg px-2 font-['Noto_Serif_Gujarati'] text-[13px] font-semibold text-ink-soft transition-colors hover:bg-slate-100",
                    gujarati && 'bg-brand-100 text-brand-700'
                  )}
                >
                  ગુ
                </button>
                {visibleGroups.length ? (
                  <>
                    <Divider />
                    {/* Large screens with the fill layout use the docked panel; the button toggles it. */}
                    {fill ? (
                      <button
                        type='button'
                        data-testid='merge-panel-toggle'
                        aria-pressed={panelOpen}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => togglePanel(!panelOpen)}
                        className={cn(
                          'hidden h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold outline-none lg:inline-flex',
                          panelOpen
                            ? 'bg-brand-600 text-white hover:bg-brand-700'
                            : 'bg-brand-50 text-brand-700 hover:bg-brand-100'
                        )}
                      >
                        <Braces size={15} /> {insertValues ? 'Insert value' : 'Insert field'}
                        {!panelOpen ? <PanelRightOpen size={14} /> : null}
                      </button>
                    ) : null}
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        className={cn(
                          'inline-flex h-8 items-center gap-1.5 rounded-lg bg-brand-50 px-3 text-[13px] font-semibold text-brand-700 outline-none hover:bg-brand-100',
                          fill && 'lg:hidden'
                        )}
                      >
                        <Braces size={15} /> {insertValues ? 'Insert value' : 'Insert field'}{' '}
                        <ChevronDown size={14} />
                      </DropdownMenuTrigger>
                      {/* Focus goes back to the editor after inserting, not to the trigger. */}
                      <DropdownMenuContent
                        align='start'
                        onCloseAutoFocus={(e) => e.preventDefault()}
                        className='z-[70] max-h-[min(24rem,var(--radix-dropdown-menu-content-available-height))] w-[min(20rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-line bg-white p-1 shadow-pop'
                      >
                        {visibleGroups.map((group) => (
                          <div key={group.label}>
                            <p className='px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-ink-faint'>
                              {group.label}
                            </p>
                            {group.fields.map((f) => {
                              const text = insertValues ? f.text || '' : `{{${f.key}}}`;
                              if (insertValues && !text) return null;
                              return (
                                <DropdownMenuItem
                                  key={f.key}
                                  onMouseDown={(e) => e.preventDefault()}
                                  onSelect={() =>
                                    editor
                                      .chain()
                                      .focus()
                                      .insertContent({ type: 'text', text })
                                      .run()
                                  }
                                  className='flex-col items-start gap-0.5 rounded-lg px-3 py-1.5 text-sm focus:bg-brand-50'
                                >
                                  <span className='leading-snug'>{f.label}</span>
                                  <span className='break-all font-mono text-[11px] leading-snug text-ink-muted'>
                                    {text}
                                  </span>
                                </DropdownMenuItem>
                              );
                            })}
                          </div>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </>
                ) : null}
              </div>
              <Popover>
                <PopoverTrigger
                  title='Typing help'
                  aria-label='Typing help'
                  className='inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-soft outline-none hover:bg-slate-100'
                >
                  <Info size={16} />
                </PopoverTrigger>
                <PopoverContent
                  align='end'
                  className='z-[70] w-64 rounded-xl border border-line bg-white p-3 text-xs leading-relaxed text-ink-soft shadow-pop'
                >
                  <p className='font-semibold text-ink'>Gujarati typing</p>
                  <p className='mt-1'>
                    Type English letters. Space finishes the word. Backspace undoes the last letter.
                  </p>
                </PopoverContent>
              </Popover>
            </div>
          </div>
        ) : null}
        <div className={cn('flex min-h-0 bg-slate-100', fill && 'min-h-0 flex-1')}>
          <div
            ref={scrollRef}
            onScroll={syncActivePage}
            className={cn(
              'relative min-w-0 flex-1 bg-slate-100 p-3 sm:p-6',
              fill && 'overflow-y-auto'
            )}
          >
            <div ref={paperRef} className='mx-auto max-w-[840px] rounded-md bg-white shadow-card'>
              <EditorContent editor={editor} />
            </div>
          </div>
          {pageCount > 1 ? (
            <PageThumbs
              html={previewHtml}
              pageCount={pageCount}
              activePage={activePage}
              paperWidth={paperWidth}
              onSelect={goToPage}
            />
          ) : null}
        </div>
      </div>
      {/* Fields rail: pinned to the right edge for the full editor height (large screens).
          Collapsed, it stays as a slim strip so it is always one click away. */}
      {fill && !readOnly && visibleGroups.length ? (
        panelOpen ? (
          <MergeFieldsPanel
            className='hidden lg:flex'
            groups={visibleGroups}
            insertValues={insertValues}
            usedKeys={usedKeys}
            onInsert={(text) =>
              text && editor.chain().focus().insertContent({ type: 'text', text }).run()
            }
            onClose={() => togglePanel(false)}
          />
        ) : (
          <div className='no-print hidden w-12 shrink-0 flex-col items-center gap-3 border-l border-line bg-white py-3 lg:flex'>
            <button
              type='button'
              data-testid='merge-panel-expand'
              onClick={() => togglePanel(true)}
              title={insertValues ? 'Show values' : 'Show fields'}
              aria-label={insertValues ? 'Show values panel' : 'Show fields panel'}
              className='inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-ink-soft transition-colors hover:bg-slate-100 hover:text-ink'
            >
              <ChevronsLeft size={15} />
            </button>
            <button
              type='button'
              onClick={() => togglePanel(true)}
              className='flex flex-col items-center gap-2 rounded-lg px-1 py-2 text-[11px] font-bold uppercase tracking-wider text-ink-muted hover:bg-slate-50 hover:text-ink'
            >
              <Braces size={15} className='text-brand-700' />
              <span className='[writing-mode:vertical-rl]'>
                {insertValues ? 'Values' : 'Fields'}
              </span>
            </button>
          </div>
        )
      ) : null}
    </div>
  );
}
