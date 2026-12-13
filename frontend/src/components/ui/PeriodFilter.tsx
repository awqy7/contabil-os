import { firstDayOfMonthISO, formatDateBR, todayISO } from '../../utils/formatters';
import { Button } from './Button';

export interface Periodo {
  inicio: string;
  fim: string;
}

/** Estilo padrão dos campos de texto e data do sistema. */
export const inputClass =
  'h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 tabular-nums transition-shadow placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20';

export function DateInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium text-slate-500">{label}</label>
      <input
        type="date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
      />
    </div>
  );
}

/** Atalhos de período: Hoje, Este mês e Todo o período. */
export function PeriodShortcuts({
  value,
  onChange,
}: {
  value: Periodo;
  onChange: (periodo: Periodo) => void;
}) {
  const hoje = todayISO();
  const opcoes: Array<{ label: string } & Periodo> = [
    { label: 'Hoje', inicio: hoje, fim: hoje },
    { label: 'Este mês', inicio: firstDayOfMonthISO(), fim: hoje },
    { label: 'Todo o período', inicio: '', fim: '' },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2">
      {opcoes.map((opcao) => (
        <Button
          key={opcao.label}
          type="button"
          size="sm"
          variant={value.inicio === opcao.inicio && value.fim === opcao.fim ? 'primary' : 'secondary'}
          onClick={() => onChange({ inicio: opcao.inicio, fim: opcao.fim })}
        >
          {opcao.label}
        </Button>
      ))}
    </div>
  );
}

/** Descreve o período para badges e relatórios. */
export function periodLabel({ inicio, fim }: Periodo): string {
  const hoje = todayISO();
  if (!inicio && !fim) return 'Todo o período';
  if (inicio === hoje && fim === hoje) return 'Hoje';
  if (inicio === firstDayOfMonthISO() && fim === hoje) return 'Este mês';
  if (inicio && fim) return `${formatDateBR(inicio)} — ${formatDateBR(fim)}`;
  if (inicio) return `A partir de ${formatDateBR(inicio)}`;
  return `Até ${formatDateBR(fim)}`;
}

export function isInvalidPeriod({ inicio, fim }: Periodo): boolean {
  return Boolean(inicio && fim && inicio > fim);
}
