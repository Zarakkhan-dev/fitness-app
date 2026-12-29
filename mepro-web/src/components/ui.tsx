'use client';

/**
 * The design-system primitives shared by every screen. Class names only, so
 * they stay cheap to render and easy to scan; behaviour (focus traps, toasts)
 * lives in the few components that need it.
 */

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactElement, type ReactNode, type TextareaHTMLAttributes } from 'react';
import { createPortal } from 'react-dom';

import { cn } from '@/lib/cn';
import { formatEnumLabel, initials } from '@/lib/format';

/* ------------------------------------------------------------------ button */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-brand text-on-brand hover:brightness-110 active:scale-[0.985] shadow-[0_8px_20px_-14px_color-mix(in_srgb,var(--c-brand)_85%,transparent)]',
  secondary: 'bg-alt text-ink border border-line hover:border-brand/50 hover:text-brand-strong',
  ghost: 'bg-transparent text-sub hover:bg-alt hover:text-ink',
  danger: 'bg-danger text-on-brand hover:opacity-90 active:scale-[0.985]',
  success: 'bg-success text-on-brand hover:opacity-90 active:scale-[0.985]',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  className,
  children,
  disabled,
  ...rest
}: ButtonProps) {
  const sizes = {
    sm: 'h-8 px-3 text-[12.5px] rounded-lg gap-1.5',
    md: 'h-9 px-3.5 text-[13px] rounded-lg gap-1.5',
    lg: 'h-11 px-5 text-[14px] rounded-xl gap-2',
  }[size];

  return (
    <button
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-semibold transition-all select-none cursor-pointer',
        'disabled:cursor-not-allowed disabled:opacity-55',
        sizes,
        BUTTON_VARIANTS[variant],
        className,
      )}
      {...rest}
    >
      {loading ? <Spinner className="h-4 w-4" /> : icon}
      {children}
    </button>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg className={cn('animate-spin', className)} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/* ------------------------------------------------------------------- cards */

export function Card({
  children,
  className,
  as: Tag = 'div',
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'section' | 'article' | 'li';
}) {
  return <Tag className={cn('card', className)}>{children}</Tag>;
}

export function Section({
  title,
  subtitle,
  action,
  children,
  className,
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      {(title || action) && (
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            {title ? <h2 className="text-[15px] font-bold tracking-tight text-ink">{title}</h2> : null}
            {subtitle ? <p className="mt-0.5 text-[13px] text-sub">{subtitle}</p> : null}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/* ------------------------------------------------------------------ inputs */

interface FieldShellProps {
  label?: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  suffix?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function FieldShell({ label, hint, error, suffix, children, className }: FieldShellProps) {
  return (
    <label className={cn('block', className)}>
      {label ? <span className="mb-1.5 block text-[13px] font-semibold text-sub">{label}</span> : null}
      <span className="relative block">
        {children}
        {suffix ? (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[13px] text-mute">
            {suffix}
          </span>
        ) : null}
      </span>
      {error ? (
        <span className="mt-1.5 block text-[12.5px] font-medium text-danger">{error}</span>
      ) : hint ? (
        <span className="mt-1.5 block text-[12.5px] text-mute">{hint}</span>
      ) : null}
    </label>
  );
}

export interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  suffix?: ReactNode;
}

export function Field({ label, hint, error, suffix, className, ...rest }: FieldProps) {
  return (
    <FieldShell label={label} hint={hint} error={error} suffix={suffix} className={className}>
      <input aria-invalid={error ? 'true' : undefined} className={cn('input', suffix ? 'pr-14' : undefined)} {...rest} />
    </FieldShell>
  );
}

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: ReactNode;
  hint?: ReactNode;
  error?: string | null;
}

export function TextArea({ label, hint, error, className, ...rest }: TextAreaProps) {
  return (
    <FieldShell label={label} hint={hint} error={error} className={className}>
      <textarea aria-invalid={error ? 'true' : undefined} className={cn('input min-h-24 resize-y')} {...rest} />
    </FieldShell>
  );
}

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  label?: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  className?: string;
  children?: ReactNode;
  options?: SelectOption[];
  value?: string | number;
  onChange?: (event: { target: { value: string; name?: string } }) => void;
  placeholder?: string;
  disabled?: boolean;
  name?: string;
  id?: string;
}

function normalizeOptions(children: ReactNode, options?: SelectOption[]): SelectOption[] {
  if (options && options.length > 0) return options;
  const out: SelectOption[] = [];
  const walk = (nodes: ReactNode) => {
    if (nodes === null || nodes === undefined || typeof nodes === 'boolean') return;
    if (Array.isArray(nodes)) {
      nodes.forEach(walk);
      return;
    }
    if (typeof nodes === 'object' && nodes !== null && 'props' in nodes) {
      const el = nodes as ReactElement<{
        type?: unknown;
        value?: unknown;
        disabled?: boolean;
        children?: ReactNode;
      }> & { type?: unknown };
      const props = (nodes as { props?: { value?: unknown; disabled?: boolean; children?: ReactNode } }).props;
      // <option value="x">Label</option> or <optgroup>
      if (el.type === 'option' || props?.value !== undefined) {
        const value = String(props?.value ?? '');
        const label =
          typeof props?.children === 'string' || typeof props?.children === 'number'
            ? String(props.children)
            : String(props?.value ?? '');
        out.push({ value, label, disabled: !!props?.disabled });
        return;
      }
      if (props?.children) walk(props.children);
    }
  };
  walk(children);
  return out;
}

export function Select({
  label,
  hint,
  error,
  className,
  children,
  options,
  value,
  onChange,
  placeholder = 'Select an option',
  disabled,
  name,
  id,
}: SelectProps) {
  const opts = normalizeOptions(children, options);
  const selected = opts.find((o) => o.value === String(value ?? ''));
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const [box, setBox] = useState<{ left: number; top: number; width: number; up: boolean; maxHeight: number } | null>(null);

  // The listbox is portalled to document.body and positioned from the trigger's
  // rect, so opening it never shifts the surrounding layout or gets clipped by
  // a Card / Modal's overflow-hidden.
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const el = buttonRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const spaceBelow = window.innerHeight - r.bottom;
      const spaceAbove = r.top;
      const up = spaceBelow < 220 && spaceAbove > spaceBelow;
      setBox({
        left: r.left,
        top: up ? r.top : r.bottom,
        width: r.width,
        up,
        maxHeight: Math.max(120, Math.min(224, (up ? spaceAbove : spaceBelow) - 14)),
      });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (
        target &&
        !buttonRef.current?.contains(target) &&
        !listRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointer, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  function pick(next: string) {
    onChange?.({ target: { value: next, name } });
    setOpen(false);
  }

  return (
    <FieldShell label={label} hint={hint} error={error} className={className}>
      <div className="relative">
        <button
          ref={buttonRef}
          type="button"
          id={id}
          name={name}
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          data-invalid={error ? 'true' : undefined}
          onClick={() => !disabled && setOpen((v) => !v)}
          className={cn(
            'input flex w-full items-center justify-between gap-2 text-left',
            !selected && 'text-mute',
            disabled && 'cursor-not-allowed opacity-60',
          )}
        >
          <span className="min-w-0 truncate">{selected?.label ?? placeholder}</span>
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
            className={cn('shrink-0 text-mute transition-transform', open && 'rotate-180')}
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>

        {open && box && typeof document !== 'undefined'
          ? createPortal(
              <AnimatePresence>
                <motion.div
                  ref={listRef}
                  role="listbox"
                  initial={{ opacity: 0, y: box.up ? 4 : -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: box.up ? 4 : -4 }}
                  transition={{ duration: 0.12 }}
                  style={{
                    position: 'fixed',
                    left: box.left,
                    width: box.width,
                    maxHeight: box.maxHeight,
                    zIndex: 120,
                    ...(box.up
                      ? { bottom: window.innerHeight - box.top + 6 }
                      : { top: box.top + 6 }),
                  }}
                  className="overflow-hidden rounded-xl border border-line bg-surface p-1 shadow-[0_18px_44px_-20px_rgba(8,24,14,0.45)]"
                >
                  <div className="max-h-[212px] overflow-y-auto scrollbar-slim">
                    {opts.length === 0 ? (
                      <div className="px-3 py-2 text-[12px] text-mute">No options</div>
                    ) : (
                      opts.map((opt) => {
                        const active = opt.value === String(value ?? '');
                        return (
                          <button
                            key={opt.value + opt.label}
                            type="button"
                            role="option"
                            aria-selected={active}
                            disabled={opt.disabled}
                            onClick={() => pick(opt.value)}
                            className={cn(
                              'flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-[12.5px] transition-colors',
                              active ? 'bg-brand-soft font-semibold text-brand-strong dark:text-brand' : 'text-ink hover:bg-alt',
                              opt.disabled && 'cursor-not-allowed opacity-50',
                            )}
                          >
                            <span className="truncate">{opt.label}</span>
                            {active ? (
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" className="shrink-0 text-brand">
                                <path d="m5 12 4 4 10-10" />
                              </svg>
                            ) : null}
                          </button>
                        );
                      })
                    )}
                  </div>
                </motion.div>
              </AnimatePresence>,
              document.body,
            )
          : null}
      </div>
    </FieldShell>
  );
}

/* ------------------------------------------------------------------- chips */

export function Chip({
  children,
  active = false,
  onClick,
  className,
}: {
  children: ReactNode;
  active?: boolean;
  onClick?: () => void;
  className?: string;
}) {
  if (!onClick) {
    return <span className={cn('chip cursor-pointer', className)}>{children}</span>;
  }
  return (
    <button type="button" data-active={active} onClick={onClick} className={cn('chip cursor-pointer', className)}>
      {children}
    </button>
  );
}

type PillTone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info';

const PILL_TONES: Record<PillTone, string> = {
  neutral: 'bg-alt text-sub',
  brand: 'bg-brand-soft text-brand-strong dark:text-brand',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-info-soft text-info',
};

export function Pill({ children, tone = 'neutral', className }: { children: ReactNode; tone?: PillTone; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold tracking-wide',
        PILL_TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Enum value in, human label out, in a pill. */
export function EnumPill({ value, tone }: { value: unknown; tone?: PillTone }) {
  const label = formatEnumLabel(value);
  if (!label) return null;
  return <Pill tone={tone}>{label}</Pill>;
}

/* --------------------------------------------------------------- progress */

export function ProgressBar({
  percent,
  tone = 'brand',
  className,
  height = 'h-2',
}: {
  percent: number;
  tone?: 'brand' | 'success' | 'warning' | 'danger' | 'info';
  className?: string;
  height?: string;
}) {
  const clamped = Number.isFinite(percent) ? Math.min(100, Math.max(0, percent)) : 0;
  const fill = {
    brand: 'bg-brand',
    success: 'bg-success',
    warning: 'bg-warning',
    danger: 'bg-danger',
    info: 'bg-info',
  }[tone];

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn('w-full overflow-hidden rounded-full bg-alt', height, className)}
    >
      <motion.div
        className={cn('h-full rounded-full', fill)}
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}

export function StatTile({
  label,
  value,
  hint,
  tone = 'brand',
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  tone?: 'brand' | 'success' | 'warning' | 'danger' | 'ink';
  className?: string;
}) {
  const valueTone = {
    brand: 'text-brand',
    success: 'text-success',
    warning: 'text-warning',
    danger: 'text-danger',
    ink: 'text-ink',
  }[tone];

  return (
    <div className={cn('card p-4', className)}>
      <p className="text-[12px] font-semibold tracking-wide text-mute uppercase">{label}</p>
      <p className={cn('mt-1.5 text-2xl font-bold tracking-tight', valueTone)}>{value}</p>
      {hint ? <p className="mt-1 text-[12.5px] text-sub">{hint}</p> : null}
    </div>
  );
}

/* ----------------------------------------------------------------- avatar */

export function Avatar({
  name,
  url,
  size = 40,
  className,
}: {
  name?: string | null;
  url?: string | null;
  size?: number;
  className?: string;
}) {
  const style = { width: size, height: size, fontSize: Math.max(12, size * 0.36) };

  if (url) {
    return (
      // Avatars come from arbitrary user-supplied URLs; next/image would need
      // a remotePatterns entry per host, so a plain img is the honest choice.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt={name ?? 'Profile'}
        style={style}
        className={cn('shrink-0 rounded-full object-cover ring-1 ring-line', className)}
      />
    );
  }

  return (
    <span
      style={style}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-brand-soft font-bold text-brand-strong dark:text-brand',
        className,
      )}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

/* ------------------------------------------------------------------ tabs */

export function SegmentedTabs<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T;
  onChange: (next: T) => void;
  options: { value: T; label: ReactNode }[];
  className?: string;
}) {
  return (
    <div className={cn('inline-flex rounded-xl border border-line bg-surface p-1', className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          aria-pressed={value === option.value}
          className={cn(
            'rounded-lg px-3.5 py-1.5 text-[13px] font-semibold transition-colors',
            value === option.value ? 'bg-brand-soft text-brand-strong dark:text-brand' : 'text-sub hover:text-ink',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ modal */

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[70] flex items-end justify-center p-0 sm:items-center sm:p-6">
          <motion.div
            className="absolute inset-0 bg-[var(--c-overlay)] backdrop-blur-[3px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className={cn(
              'card relative z-10 flex max-h-[92vh] w-full flex-col overflow-hidden sm:max-w-lg',
              className,
            )}
          >
            {/* Sticky header */}
            <div className="sticky top-0 z-10 flex shrink-0 items-center justify-between gap-4 border-b border-line bg-[color-mix(in_srgb,var(--c-surface)_94%,transparent)] px-5 py-4 backdrop-blur-md">
              <div className="min-w-0">
                <h2 className="truncate text-[15px] font-bold tracking-tight text-ink">{title}</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-line bg-alt/60 text-sub transition-all hover:border-brand/40 hover:bg-brand-soft hover:text-brand-strong"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            {/* Scrollable body */}
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 scrollbar-slim">{children}</div>
            {/* Sticky footer */}
            {footer ? (
              <div className="sticky bottom-0 z-10 flex shrink-0 justify-end gap-2 border-t border-line bg-[color-mix(in_srgb,var(--c-surface)_94%,transparent)] px-5 py-4 backdrop-blur-md">
                {footer}
              </div>
            ) : null}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
