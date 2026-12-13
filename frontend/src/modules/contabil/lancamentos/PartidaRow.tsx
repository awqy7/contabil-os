import { Trash2 } from 'lucide-react';
import { Button, CurrencyInput } from '../../../components/ui';
import { cn } from '../../../utils/cn';
import { AccountCombobox } from '../AccountCombobox';
import type { Natureza, PlanoConta } from '../contabilApi';
import type { PartidaForm } from './types';

interface PartidaRowProps {
  partida: PartidaForm;
  index: number;
  planoContas: PlanoConta[];
  canRemove: boolean;
  onChangeConta: (contaId: string) => void;
  onChangeTipo: (tipo: Natureza) => void;
  onChangeValor: (valor: string) => void;
  onRemove: () => void;
}

/** Uma linha de partida dobrada: conta, natureza e valor. */
export function PartidaRow({
  partida,
  index,
  planoContas,
  canRemove,
  onChangeConta,
  onChangeTipo,
  onChangeValor,
  onRemove,
}: PartidaRowProps) {
  return (
    <div
      className={cn(
        'grid grid-cols-1 items-end gap-3 rounded-xl border bg-slate-50/60 p-3.5 lg:grid-cols-12',
        partida.tipo === 'D' ? 'border-rose-100/80' : 'border-emerald-100/80'
      )}
    >
      <div className="lg:col-span-5">
        <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wide text-slate-400">
          Conta contábil
        </label>
        <AccountCombobox contas={planoContas} value={partida.conta_id} onChange={onChangeConta} />
      </div>

      <div className="lg:col-span-2">
        <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wide text-slate-400">
          Natureza
        </label>
        <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => onChangeTipo('D')}
            className={cn(
              'h-8 rounded-md text-xs font-bold transition-colors',
              partida.tipo === 'D'
                ? 'bg-rose-600 text-white shadow-sm'
                : 'text-slate-500 hover:bg-slate-50'
            )}
            aria-pressed={partida.tipo === 'D'}
          >
            D
          </button>
          <button
            type="button"
            onClick={() => onChangeTipo('C')}
            className={cn(
              'h-8 rounded-md text-xs font-bold transition-colors',
              partida.tipo === 'C'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-500 hover:bg-slate-50'
            )}
            aria-pressed={partida.tipo === 'C'}
          >
            C
          </button>
        </div>
      </div>

      <div className="lg:col-span-3">
        <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wide text-slate-400">
          Valor
        </label>
        <CurrencyInput id={`valor-partida-${index}`} value={partida.valor} onChange={onChangeValor} />
      </div>

      <div className="flex justify-end lg:col-span-2">
        {canRemove ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onRemove}
            className="text-slate-400 hover:bg-rose-50 hover:text-rose-600"
            title="Remover partida"
            aria-label="Remover partida"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        ) : (
          <div className="hidden h-9 items-center text-[11px] text-slate-300 lg:flex">
            Linha {index + 1}
          </div>
        )}
      </div>
    </div>
  );
}
