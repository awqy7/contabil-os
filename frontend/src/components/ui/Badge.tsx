import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

type BadgeVariant =
  | 'neutral'
  | 'indigo'
  | 'debit'
  | 'credit'
  | 'success'
  | 'danger'
  | 'warning'
  | 'purple';

const variants: Record<BadgeVariant, string> = {
  neutral: 'bg-slate-100 text-slate-600 ring-slate-200',
  indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  debit: 'bg-rose-50 text-rose-700 ring-rose-200',
  credit: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  danger: 'bg-rose-50 text-rose-700 ring-rose-200',
  warning: 'bg-amber-50 text-amber-700 ring-amber-200',
  purple: 'bg-violet-50 text-violet-700 ring-violet-200',
};

export function Badge({
  children,
  variant = 'neutral',
  className,
}: {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold leading-5 ring-1 ring-inset',
        variants[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function NatureBadge({ natureza }: { natureza: 'D' | 'C' }) {
  return (
    <Badge variant={natureza === 'D' ? 'debit' : 'credit'} className="w-5 justify-center px-1">
      {natureza}
    </Badge>
  );
}
