import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/utils/cn';
import { pick } from '@/help';
import HelpLocaleSwitch from './HelpLocaleSwitch';

const PAD = 8;
/**
 * Giant page/pane shells (≈ half the screen or more) cause scroll ↔ remeasure loops
 * inside nested overflow layouts like SplitWorkspace. Compact full-width headers are fine.
 */
function isOversizedTarget(rect) {
  const vw = window.innerWidth || 1;
  const vh = window.innerHeight || 1;
  const areaRatio = (rect.width * rect.height) / (vw * vh);
  return areaRatio > 0.45 || rect.height / vh > 0.7;
}

function prefersReducedMotion() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

function sameHole(a, b) {
  if (a === b) return true;
  if (!a || !b) return false;
  return a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height;
}

function measureTarget(targetId) {
  if (!targetId || typeof document === 'undefined') return null;
  const el =
    document.querySelector(`[data-tour-id="${targetId}"]`) ||
    document.querySelector(`[data-testid="${targetId}"]`);
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width < 2 && rect.height < 2) return null;

  // Full-page / full-pane targets: show the card only — a giant hole + scrollIntoView locks the UI.
  if (isOversizedTarget(rect)) return null;

  return {
    top: Math.max(0, rect.top - PAD),
    left: Math.max(0, rect.left - PAD),
    width: rect.width + PAD * 2,
    height: rect.height + PAD * 2,
  };
}

function cardPosition(hole, cardW = 340, cardH = 220) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  if (!hole) {
    return { top: Math.max(24, (vh - cardH) / 2), left: Math.max(16, (vw - cardW) / 2) };
  }
  let top = hole.top + hole.height + 12;
  let left = Math.min(Math.max(16, hole.left), vw - cardW - 16);
  if (top + cardH > vh - 16) {
    top = Math.max(16, hole.top - cardH - 12);
  }
  if (top < 16) top = 16;
  return { top, left };
}

export default function PageTourOverlay({ tour, stepIndex, locale, onLocaleChange, onBack, onNext, onSkip }) {
  const step = tour?.steps?.[stepIndex];
  const total = tour?.steps?.length || 0;
  const [hole, setHole] = useState(null);
  const [pos, setPos] = useState({ top: 80, left: 24 });
  const [entered, setEntered] = useState(false);
  const [stepKey, setStepKey] = useState(0);
  const holeRef = useRef(null);
  const posRef = useRef(pos);
  const rafRef = useRef(0);

  // Soft fade-in once the overlay mounts (page already painted).
  useEffect(() => {
    setEntered(false);
    if (prefersReducedMotion()) {
      setEntered(true);
      return undefined;
    }
    const frame = window.requestAnimationFrame(() => setEntered(true));
    return () => window.cancelAnimationFrame(frame);
  }, [tour?.id]);

  useEffect(() => {
    setStepKey((k) => k + 1);
  }, [stepIndex, step?.id]);

  useLayoutEffect(() => {
    const apply = () => {
      const nextHole = measureTarget(step?.target);
      const nextPos = cardPosition(nextHole);
      if (!sameHole(holeRef.current, nextHole)) {
        holeRef.current = nextHole;
        setHole(nextHole);
      }
      if (posRef.current.top !== nextPos.top || posRef.current.left !== nextPos.left) {
        posRef.current = nextPos;
        setPos(nextPos);
      }
    };

    const schedule = () => {
      if (rafRef.current) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = 0;
        apply();
      });
    };

    apply();
    // Let layout settle, then remeasure so the spotlight lands on the final spot.
    const settle = window.setTimeout(apply, 80);
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, true);
    return () => {
      window.clearTimeout(settle);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', schedule, true);
    };
  }, [step?.target, stepIndex]);

  useEffect(() => {
    if (!step?.target || !entered) return undefined;
    const el =
      document.querySelector(`[data-tour-id="${step.target}"]`) ||
      document.querySelector(`[data-testid="${step.target}"]`);
    if (!el) return undefined;
    const rect = el.getBoundingClientRect();
    // Never scroll huge page shells — that fights nested overflow panes and freezes the tab.
    if (isOversizedTarget(rect)) return undefined;
    const timer = window.setTimeout(() => {
      el.scrollIntoView?.({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [step?.target, stepIndex, entered]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onSkip();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onSkip]);

  if (!step) return null;
  const isLast = stepIndex >= total - 1;

  return (
    <div
      data-testid='page-tour'
      data-entered={entered ? 'true' : 'false'}
      className='page-tour-root fixed inset-0 z-[80]'
      role='dialog'
      aria-modal='true'
      aria-label='Page tour'
    >
      <svg className='page-tour-backdrop absolute inset-0 h-full w-full' aria-hidden='true'>
        <defs>
          <mask id='page-tour-mask'>
            <rect x='0' y='0' width='100%' height='100%' fill='white' />
            {hole ? (
              <rect
                x={hole.left}
                y={hole.top}
                width={hole.width}
                height={hole.height}
                rx='12'
                fill='black'
              />
            ) : null}
          </mask>
        </defs>
        <rect x='0' y='0' width='100%' height='100%' fill='rgba(15, 23, 42, 0.55)' mask='url(#page-tour-mask)' />
      </svg>

      {hole ? (
        <div
          className='page-tour-spotlight pointer-events-none absolute rounded-xl ring-2 ring-brand-400 ring-offset-2 ring-offset-transparent transition-[top,left,width,height] duration-300 ease-out motion-reduce:transition-none'
          style={{ top: hole.top, left: hole.left, width: hole.width, height: hole.height }}
        />
      ) : null}

      <div
        className='page-tour-card absolute z-[81] w-[min(100%-2rem,22rem)] rounded-2xl border border-line bg-white p-4 shadow-pop transition-[top,left] duration-300 ease-out motion-reduce:transition-none'
        style={{ top: pos.top, left: pos.left }}
      >
        <div key={stepKey} className='page-tour-step'>
          <div className='mb-3 flex items-start justify-between gap-2'>
            <p className='text-[11px] font-semibold uppercase tracking-wide text-ink-muted'>
              {stepIndex + 1} / {total}
            </p>
            <HelpLocaleSwitch value={locale} onChange={onLocaleChange} />
          </div>
          <h2 className='text-base font-bold text-ink'>{pick(locale, step.title)}</h2>
          <p className='mt-1.5 text-sm leading-relaxed text-ink-muted'>{pick(locale, step.body)}</p>
          <div className='mt-4 flex flex-wrap items-center justify-between gap-2'>
            <button
              type='button'
              className='text-sm font-semibold text-ink-muted hover:text-ink'
              onClick={onSkip}
              data-testid='page-tour-skip'
            >
              Skip
            </button>
            <div className='flex gap-2'>
              <button
                type='button'
                disabled={stepIndex === 0}
                onClick={onBack}
                data-testid='page-tour-back'
                className={cn(
                  'rounded-lg border border-line px-3 py-1.5 text-sm font-semibold text-ink',
                  stepIndex === 0 ? 'cursor-not-allowed opacity-40' : 'hover:bg-slate-50'
                )}
              >
                Back
              </button>
              <button
                type='button'
                onClick={onNext}
                data-testid='page-tour-next'
                className='rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-700'
              >
                {isLast ? 'Done' : 'Next'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
