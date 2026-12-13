import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

/** Célula de cabeçalho padronizada. */
export function Th({
  children,
  align = 'left',
  className,
}: {
  children?: ReactNode;
  align?: 'left' | 'right' | 'center';
  className?: string;
}) {
  return (
    <th
      className={cn(
        'px-5 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400',
        align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left',
        className
      )}
    >
      {children}
    </th>
  );
}

/** Linha de tabela que abre outra tela (drill-down para o razão). */
export function ClickableRow({
  children,
  onSelect,
  ariaLabel,
  className,
}: {
  children: ReactNode;
  onSelect: () => void;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <tr
      tabIndex={0}
      role="link"
      aria-label={ariaLabel}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect();
        }
      }}
      className={cn(
        'group cursor-pointer transition-colors hover:bg-indigo-50/60 focus:bg-indigo-50/60 focus:outline-none',
        className
      )}
    >
      {children}
    </tr>
  );
}
