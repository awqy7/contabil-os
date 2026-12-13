import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { cn } from '../../utils/cn';
import { normalizeText } from '../../utils/text';
import { formatBRL } from '../../utils/formatters';
import { Badge } from '../../components/ui/Badge';
import type { PlanoConta } from './contabilApi';

interface AccountComboboxProps {
  contas: PlanoConta[];
  value: string;
  onChange: (contaId: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export function AccountCombobox({
  contas,
  value,
  onChange,
  placeholder = 'Buscar conta por código ou nome...',
  disabled = false,
  className,
}: AccountComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlighted, setHighlighted] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const listboxId = useId();

  const selected = contas.find((conta) => String(conta.id) === value) ?? null;

  const filtered = useMemo(() => {
    const term = normalizeText(query.trim());
    if (!term) return contas;
    return contas.filter((conta) =>
      normalizeText(`${conta.codigo} ${conta.nome}`).includes(term)
    );
  }, [contas, query]);

  useEffect(() => {
    setHighlighted((current) => {
      if (filtered.length === 0) return 0;
      return Math.min(current, filtered.length - 1);
    });
  }, [filtered.length]);

  useEffect(() => {
    if (!open) return;
    optionRefs.current[highlighted]?.scrollIntoView({ block: 'nearest' });
  }, [highlighted, open]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const openDropdown = () => {
    if (disabled) return;
    setQuery('');
    const selectedIndex = selected
      ? contas.findIndex((conta) => conta.id === selected.id)
      : -1;
    setHighlighted(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
    window.setTimeout(() => inputRef.current?.focus(), 0);
  };

  const selectAccount = (conta: PlanoConta) => {
    onChange(String(conta.id));
    setOpen(false);
    setQuery('');
    inputRef.current?.blur();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setHighlighted((current) => Math.min(current + 1, Math.max(filtered.length - 1, 0)));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlighted((current) => Math.max(current - 1, 0));
    } else if (event.key === 'Enter') {
      if (open && filtered[highlighted]) {
        event.preventDefault();
        selectAccount(filtered[highlighted]);
      }
    } else if (event.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
    }
  };

  const displayValue = open
    ? query
    : selected
      ? `${selected.codigo} · ${selected.nome}`
      : '';

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      <div
        className={cn(
          'relative flex h-10 items-center rounded-lg border bg-white transition-shadow',
          open
            ? 'border-indigo-400 ring-2 ring-indigo-500/20'
            : 'border-slate-200 hover:border-slate-300',
          disabled && 'cursor-not-allowed bg-slate-50 opacity-70'
        )}
      >
        <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={
            open && filtered[highlighted]
              ? `${listboxId}-${filtered[highlighted].id}`
              : undefined
          }
          disabled={disabled}
          value={displayValue}
          placeholder={placeholder}
          onClick={openDropdown}
          onFocus={openDropdown}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            setHighlighted(0);
          }}
          onKeyDown={handleKeyDown}
          className={cn(
            'h-full w-full truncate rounded-lg bg-transparent pl-9 pr-9 text-sm outline-none',
            selected && !open ? 'font-medium text-slate-800' : 'text-slate-700',
            'placeholder:font-normal placeholder:text-slate-400'
          )}
        />
        <ChevronDown
          className={cn(
            'pointer-events-none absolute right-3 h-4 w-4 text-slate-400 transition-transform',
            open && 'rotate-180'
          )}
        />
      </div>

      {open && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute z-30 mt-1.5 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
        >
          <div className="max-h-64 overflow-y-auto p-1.5">
            {filtered.length === 0 ? (
              <p className="px-3 py-6 text-center text-sm text-slate-500">
                Nenhuma conta encontrada.
              </p>
            ) : (
              filtered.map((conta, index) => {
                const isSelected = String(conta.id) === value;
                const isHighlighted = index === highlighted;
                return (
                  <button
                    key={conta.id}
                    id={`${listboxId}-${conta.id}`}
                    ref={(element) => {
                      optionRefs.current[index] = element;
                    }}
                    type="button"
                    role="option"
                    tabIndex={-1}
                    aria-selected={isSelected}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setHighlighted(index)}
                    onClick={() => selectAccount(conta)}
                    className={cn(
                      'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left transition-colors',
                      isHighlighted ? 'bg-indigo-50' : 'hover:bg-slate-50'
                    )}
                  >
                    <span className="w-[72px] shrink-0 font-mono text-xs font-medium text-slate-500 tabular-nums">
                      {conta.codigo}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm text-slate-800">
                      {conta.nome}
                    </span>
                    <Badge variant={conta.natureza === 'D' ? 'debit' : 'credit'}>
                      {conta.natureza}
                    </Badge>
                    <span className="w-24 shrink-0 text-right text-xs text-slate-400 tabular-nums">
                      {formatBRL(conta.saldo_atual)}
                    </span>
                    <Check
                      className={cn(
                        'h-4 w-4 shrink-0 text-indigo-600',
                        isSelected ? 'opacity-100' : 'opacity-0'
                      )}
                    />
                  </button>
                );
              })
            )}
          </div>
          <div className="border-t border-slate-100 bg-slate-50/70 px-3 py-1.5 text-[11px] text-slate-400">
            ↑ ↓ para navegar · Enter para selecionar · Esc para fechar
          </div>
        </div>
      )}
    </div>
  );
}
