import { CheckCircle2 } from 'lucide-react';
import { Badge } from '../../../components/ui';
import { cn } from '../../../utils/cn';
import { formatBRL } from '../../../utils/formatters';

/** Termômetro de partidas: totais, barras e status de balanceamento. */
export function BalanceMeter({
  totalDebitos,
  totalCreditos,
}: {
  totalDebitos: number;
  totalCreditos: number;
}) {
  const diferenca = totalDebitos - totalCreditos;
  const semValores = totalDebitos === 0 && totalCreditos === 0;
  const balanceado = Math.abs(diferenca) < 0.005 && totalDebitos > 0;
  const maxTotal = Math.max(totalDebitos, totalCreditos, 1);
  const percentualDebitos = (totalDebitos / maxTotal) * 100;
  const percentualCreditos = (totalCreditos / maxTotal) * 100;

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-700">Termômetro de balanceamento</p>
          <p className="mt-0.5 text-xs text-slate-400">
            Débitos e créditos precisam ter o mesmo valor para contabilizar.
          </p>
        </div>
        <Badge
          variant={balanceado ? 'success' : semValores ? 'neutral' : 'danger'}
          className="px-2.5 py-1"
        >
          {balanceado ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" /> Partidas balanceadas
            </>
          ) : semValores ? (
            'Aguardando valores'
          ) : (
            `Desbalanceado: ${formatBRL(Math.abs(diferenca))}`
          )}
        </Badge>
      </div>

      <div className="mt-4 space-y-2.5">
        <div>
          <div className="mb-1 flex items-center justify-between gap-3 text-xs">
            <span className="font-medium text-rose-600">Total Débitos (D)</span>
            <span className="font-semibold text-slate-700 tabular-nums">
              {formatBRL(totalDebitos)}
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-200/70">
            <div
              className="h-full rounded-full bg-rose-500 transition-all duration-300"
              style={{ width: `${semValores ? 0 : percentualDebitos}%` }}
            />
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between gap-3 text-xs">
            <span className="font-medium text-emerald-600">Total Créditos (C)</span>
            <span className="font-semibold text-slate-700 tabular-nums">
              {formatBRL(totalCreditos)}
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-200/70">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${semValores ? 0 : percentualCreditos}%` }}
            />
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-200/70 pt-3 text-center">
        <div>
          <p className="text-[10px] uppercase tracking-wide text-slate-400">Débitos</p>
          <p className="text-sm font-semibold text-rose-600 tabular-nums">
            {formatBRL(totalDebitos)}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wide text-slate-400">Créditos</p>
          <p className="text-sm font-semibold text-emerald-600 tabular-nums">
            {formatBRL(totalCreditos)}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wide text-slate-400">Diferença</p>
          <p
            className={cn(
              'text-sm font-semibold tabular-nums',
              balanceado ? 'text-emerald-600' : 'text-slate-700'
            )}
          >
            {formatBRL(diferenca)}
          </p>
        </div>
      </div>
    </div>
  );
}
