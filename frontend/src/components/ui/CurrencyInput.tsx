import { forwardRef } from 'react';
import type { InputHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';
import { digitsToDecimal, formatBRL, normalizeDecimal } from '../../utils/formatters';

interface CurrencyInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> {
  /** Valor decimal canônico, por exemplo "10000.00". */
  value: string | number;
  /** Recebe um valor limpo, por exemplo "10000.00". */
  onChange: (value: string) => void;
}

/**
 * Input monetário brasileiro: formata enquanto digita e entrega o decimal limpo.
 * Substitui inputs numéricos com setas nativas.
 */
export const CurrencyInput = forwardRef<HTMLInputElement, CurrencyInputProps>(
  function CurrencyInput({ value, onChange, className, placeholder = 'R$ 0,00', ...props }, ref) {
    const normalized = normalizeDecimal(value);
    const display = normalized ? formatBRL(normalized) : '';

    return (
      <input
        ref={ref}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={display}
        placeholder={placeholder}
        onChange={(event) => onChange(digitsToDecimal(event.target.value))}
        className={cn(
          'h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-right text-sm font-medium text-slate-900 tabular-nums',
          'placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20',
          'transition-shadow',
          className
        )}
        {...props}
      />
    );
  }
);
