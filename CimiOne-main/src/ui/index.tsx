import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Check, Pause, X } from 'lucide-react';
import type { TaskStatus } from '../data/types';

export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'quiet';
  size?: 'sm' | 'md';
  icon?: ReactNode;
  kbd?: string;
};

export const Button = forwardRef<HTMLButtonElement, BtnProps>(function Button(
  { variant = 'secondary', size = 'md', icon, kbd, className, children, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      className={cn(
        'inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap font-medium transition-[background,color,box-shadow,opacity] duration-150 disabled:opacity-40',
        size === 'sm' ? 'h-7 rounded-[8px] px-2.5 text-[12.5px]' : 'h-8 rounded-[9px] px-3 text-[13px]',
        variant === 'primary' && 'bg-ink text-white shadow-btn hover:bg-[#2c2c31]',
        variant === 'secondary' && 'bg-white text-ink shadow-[inset_0_0_0_1px_#e6e6ea] hover:bg-[#fafafa] hover:shadow-[inset_0_0_0_1px_#dadade]',
        variant === 'ghost' && 'text-ink-2 hover:bg-fill hover:text-ink',
        variant === 'quiet' && 'text-ink-3 hover:text-ink',
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
      {kbd && <Kbd className={variant === 'primary' ? 'bg-white/15 text-white/80 shadow-none' : ''}>{kbd}</Kbd>}
    </button>
  );
});

export function IconButton({ label, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={cn('inline-flex size-7 items-center justify-center rounded-[8px] text-ink-3 transition-colors hover:bg-fill hover:text-ink', className)}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd className={cn('inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[5px] bg-fill px-1 font-sans text-[10.5px] font-medium text-ink-3', className)}>
      {children}
    </kbd>
  );
}

export type Tone = 'neutral' | 'run' | 'wait' | 'fail' | 'done' | 'cimi';
const toneCls: Record<Tone, string> = {
  neutral: 'bg-fill text-ink-2',
  run: 'bg-run-soft text-[#1f6fc4]',
  wait: 'bg-wait-soft text-wait-ink',
  fail: 'bg-fail-soft text-[#b8292f]',
  done: 'bg-done-soft text-done',
  cimi: 'bg-cimi-soft text-[#5b3fd6]',
};
const dotCls: Record<Tone, string> = {
  neutral: 'bg-ink-4', run: 'bg-run text-run', wait: 'bg-wait text-wait', fail: 'bg-fail text-fail', done: 'bg-done text-done', cimi: 'bg-cimi text-cimi',
};

export function Badge({ tone = 'neutral', dot, live, children, className }: { tone?: Tone; dot?: boolean; live?: boolean; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex h-5 shrink-0 items-center gap-1.5 rounded-[6px] px-1.5 text-[11.5px] font-medium leading-none', toneCls[tone], className)}>
      {dot && <Dot tone={tone} live={live} />}
      {children}
    </span>
  );
}

export function Dot({ tone = 'neutral', live, className }: { tone?: Tone; live?: boolean; className?: string }) {
  return <span className={cn('inline-block size-1.5 shrink-0 rounded-full', dotCls[tone], live && 'animate-pulse-dot', className)} />;
}

export const statusTone = (s: TaskStatus): Tone =>
  s === 'running' ? 'run' : s === 'review' || s === 'waiting' ? 'wait' : s === 'failed' ? 'fail' : s === 'done' ? 'done' : 'neutral';

export const statusLabel: Record<TaskStatus, string> = {
  pending: '未开始', running: '进行中', waiting: '待你处理', paused: '已暂停', review: '待验收', done: '已完成', failed: '失败', cancelled: '已取消',
};

export function StatusIcon({ status, size = 14 }: { status: TaskStatus; size?: number }) {
  const s = { width: size, height: size };
  if (status === 'done')
    return (
      <span style={s} className="inline-flex shrink-0 items-center justify-center rounded-full bg-done text-white">
        <Check size={size * 0.62} strokeWidth={3} />
      </span>
    );
  if (status === 'failed' || status === 'cancelled')
    return (
      <span style={s} className={cn('inline-flex shrink-0 items-center justify-center rounded-full text-white', status === 'failed' ? 'bg-fail' : 'bg-ink-4')}>
        <X size={size * 0.6} strokeWidth={3} />
      </span>
    );
  if (status === 'paused')
    return (
      <span style={s} className="inline-flex shrink-0 items-center justify-center rounded-full shadow-[inset_0_0_0_1.5px_var(--color-ink-4)] text-ink-3">
        <Pause size={size * 0.5} strokeWidth={3} />
      </span>
    );
  if (status === 'running')
    return (
      <svg {...s} viewBox="0 0 16 16" className="shrink-0 text-run">
        <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.5" />
        <path d="M8 1.75a6.25 6.25 0 0 1 6.25 6.25" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="origin-center animate-spin-slow" />
      </svg>
    );
  if (status === 'review' || status === 'waiting')
    return (
      <svg {...s} viewBox="0 0 16 16" className="shrink-0 text-wait">
        <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 4.5V8l2.2 1.6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  return (
    <svg {...s} viewBox="0 0 16 16" className="shrink-0 text-ink-4">
      <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2.2 2.2" />
    </svg>
  );
}

export function CimiMark({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <span
      style={{ width: size, height: size }}
      className={cn('inline-flex shrink-0 items-center justify-center rounded-[6px] bg-ink text-white', className)}
    >
      <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 10 10">
        <rect x="0" y="0" width="4" height="4" rx="1" fill="currentColor" />
        <rect x="6" y="0" width="4" height="4" rx="2" fill="currentColor" opacity="0.55" />
        <rect x="0" y="6" width="4" height="4" rx="1" fill="currentColor" opacity="0.55" />
        <rect x="6" y="6" width="4" height="4" rx="1" fill="#b9a6ff" />
      </svg>
    </span>
  );
}

export function Card({ children, className, onClick, as = 'div' }: { children: ReactNode; className?: string; onClick?: () => void; as?: 'div' | 'button' }) {
  const Comp = as;
  return (
    <Comp onClick={onClick} className={cn('rounded-[12px] bg-panel shadow-card', onClick && 'text-left transition-shadow hover:shadow-raise', className)}>
      {children}
    </Comp>
  );
}

export function Segmented<T extends string>({ value, options, onChange, size = 'md' }: { value: T; options: { value: T; label: ReactNode; count?: number }[]; onChange: (v: T) => void; size?: 'sm' | 'md' }) {
  return (
    <div className="inline-flex rounded-[9px] bg-fill p-[2px]">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'inline-flex items-center gap-1 rounded-[7px] font-medium transition-all',
            size === 'sm' ? 'h-6 px-2 text-[12px]' : 'h-7 px-2.5 text-[12.5px]',
            value === o.value ? 'bg-white text-ink shadow-[0_0_0_0.5px_rgb(0_0_0/0.08),0_1px_2px_rgb(0_0_0/0.06)]' : 'text-ink-3 hover:text-ink-2',
          )}
        >
          {o.label}
          {o.count !== undefined && <span className={cn('tabular-nums', value === o.value ? 'text-ink-3' : 'text-ink-4')}>{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={cn('relative h-4 w-[26px] shrink-0 rounded-full transition-colors', on ? 'bg-ink/85' : 'bg-fill-2')}
    >
      <span className={cn('absolute top-[2px] size-3 rounded-full bg-white shadow-sm transition-all', on ? 'left-3' : 'left-[2px]')} />
    </button>
  );
}

export function SectionLabel({ children, count, action, className }: { children: ReactNode; count?: number; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-center gap-1.5', className)}>
      <span className="caps uppercase">{children}</span>
      {count !== undefined && <span className="text-[11px] font-medium tabular-nums text-ink-4">{count}</span>}
      {action && <span className="ml-auto">{action}</span>}
    </div>
  );
}

export function EmptyState({ icon, title, note, action }: { icon: ReactNode; title: string; note?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <span className="mb-3 inline-flex size-9 items-center justify-center rounded-[10px] bg-fill text-ink-3">{icon}</span>
      <div className="text-[13px] font-medium text-ink">{title}</div>
      {note && <div className="mt-1 max-w-[240px] text-[12.5px] leading-relaxed text-ink-3">{note}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Avatar({ name, size = 24, tone = 'neutral' }: { name: string; size?: number; tone?: 'neutral' | 'cimi' }) {
  return (
    <span
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      className={cn('inline-flex shrink-0 items-center justify-center rounded-full font-semibold', tone === 'cimi' ? 'bg-cimi-soft text-cimi' : 'bg-[#efe9e1] text-[#7a5a36]')}
    >
      {name.slice(0, 1)}
    </span>
  );
}
