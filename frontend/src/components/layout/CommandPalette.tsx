import { useEffect, useMemo, useRef, useState, type ComponentType, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ListChecks, Loader2, PlusCircle, Search } from 'lucide-react';
import { auxiliaryNav, contabilNav } from '../../config/navigation';
import { cn } from '../../utils/cn';
import { formatBRL } from '../../utils/formatters';
import { contabilApi, type PlanoConta } from '../../modules/contabil/contabilApi';

type IconComponent = ComponentType<{ className?: string }>;
type PaletteGroup = 'Ações' | 'Telas' | 'Contas';

interface PaletteItem {
  id: string;
  label: string;
  hint?: string;
  group: PaletteGroup;
  icon: IconComponent;
  path?: string;
  searchTerms?: string;
}

const actionItems: PaletteItem[] = [
  {
    id: 'new-entry',
    label: 'Criar Novo Lançamento Contábil',
    hint: 'Abrir o formulário de partidas dobradas',
    group: 'Ações',
    icon: PlusCircle,
    path: '/contabil/lancamentos?focus=1',
    searchTerms: 'novo lancamento contabil criar partida debito credito',
  },
];

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [contas, setContas] = useState<PlanoConta[]>([]);
  const [loadingContas, setLoadingContas] = useState(false);
  const [erroContas, setErroContas] = useState<string | null>(null);
  const loadedRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  // Telas vêm da mesma fonte da sidebar, para os dois nunca divergirem.
  const screens = useMemo<PaletteItem[]>(
    () =>
      [...contabilNav, ...auxiliaryNav]
        .filter((item) => !item.hideInPalette)
        .map((item) => ({
          id: `tela-${item.path}`,
          label: item.label,
          hint: item.hint,
          group: 'Telas' as const,
          icon: item.icon,
          path: item.path,
        })),
    []
  );

  const accountItems = useMemo<PaletteItem[]>(
    () =>
      contas.map((conta) => ({
        id: `conta-${conta.id}`,
        label: `${conta.codigo} · ${conta.nome}`,
        hint: `Saldo ${formatBRL(conta.saldo_atual)} · Abrir razão`,
        group: 'Contas',
        icon: ListChecks,
        path: `/contabil/razao?conta_id=${conta.id}`,
        searchTerms: `${conta.codigo} ${conta.nome}`,
      })),
    [contas]
  );

  const items = useMemo(() => [...actionItems, ...screens, ...accountItems], [accountItems, screens]);

  const filtered = useMemo(() => {
    const term = normalize(query.trim());
    if (!term) return items;
    return items.filter((item) => normalize(`${item.label} ${item.hint ?? ''} ${item.searchTerms ?? ''}`).includes(term));
  }, [items, query]);

  useEffect(() => {
    if (!open) return;
    setSelectedIndex(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 30);
    return () => window.clearTimeout(timer);
  }, [open, query]);

  useEffect(() => {
    setSelectedIndex((current) =>
      filtered.length === 0 ? 0 : Math.min(current, filtered.length - 1)
    );
  }, [filtered.length]);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    if (!open || loadedRef.current) return;
    loadedRef.current = true;
    setLoadingContas(true);
    contabilApi
      .getPlanoContas()
      .then((data) => {
        setContas(data);
        setErroContas(null);
      })
      .catch(() => {
        setErroContas('Não foi possível carregar as contas.');
        loadedRef.current = false;
      })
      .finally(() => setLoadingContas(false));
  }, [open]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((current) => !current);
        return;
      }

      if (event.key === 'Escape' && open) {
        event.preventDefault();
        setOpen(false);
        return;
      }

      if (
        !open &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        event.key.toLowerCase() === 'n' &&
        !isTypingTarget(event.target)
      ) {
        event.preventDefault();
        navigate('/contabil/lancamentos?focus=1');
      }
    };

    const handleOpenEvent = () => setOpen(true);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('erp:open-command-palette', handleOpenEvent);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('erp:open-command-palette', handleOpenEvent);
    };
  }, [navigate, open]);

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  const execute = (item: PaletteItem) => {
    close();
    if (item.path) navigate(item.path);
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setSelectedIndex((current) => Math.min(current + 1, Math.max(filtered.length - 1, 0)));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setSelectedIndex((current) => Math.max(current - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (filtered[selectedIndex]) execute(filtered[selectedIndex]);
    }
  };

  if (!open) return null;

  const groups: PaletteGroup[] = ['Ações', 'Telas', 'Contas'];

  return (
    <div
      className="fixed inset-0 z-[90] flex items-start justify-center bg-slate-950/40 p-4 pt-[12vh] backdrop-blur-sm sm:pt-[16vh]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-[palette-in_160ms_ease-out]"
      >
        <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Buscar tela, ação ou conta contábil..."
            className="h-8 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
            aria-label="Buscar tela, ação ou conta"
          />
          <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
            ESC
          </kbd>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-slate-500">
              Nenhum resultado para “{query}”.
            </p>
          ) : (
            groups.map((group) => {
              const groupItems = filtered
                .map((item, index) => ({ item, index }))
                .filter(({ item }) => item.group === group);
              if (groupItems.length === 0) return null;

              return (
                <div key={group} className="mb-2 last:mb-0">
                  <p className="px-2.5 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                    {group}
                    {group === 'Contas' && loadingContas && (
                      <Loader2 className="ml-1 inline h-3 w-3 animate-spin" />
                    )}
                  </p>
                  {groupItems.map(({ item, index }) => {
                    const Icon = item.icon;
                    const selected = index === selectedIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setSelectedIndex(index)}
                        onClick={() => execute(item)}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors',
                          selected ? 'bg-indigo-50' : 'hover:bg-slate-50'
                        )}
                      >
                        <span
                          className={cn(
                            'flex h-7 w-7 shrink-0 items-center justify-center rounded-md',
                            selected
                              ? 'bg-indigo-100 text-indigo-600'
                              : 'bg-slate-100 text-slate-500'
                          )}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-slate-800">
                            {item.label}
                          </span>
                          {item.hint && (
                            <span className="block truncate text-[11px] text-slate-400">
                              {item.hint}
                            </span>
                          )}
                        </span>
                        <span className="text-[10px] text-slate-400">↵</span>
                      </button>
                    );
                  })}
                </div>
              );
            })
          )}

          {erroContas && (
            <p className="px-3 py-2 text-xs text-rose-600">{erroContas}</p>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-4 py-2 text-[11px] text-slate-400">
          <span>↑ ↓ navegar · ↵ abrir · Esc fechar</span>
          <span className="hidden sm:inline">
            Atalhos: <kbd className="font-sans text-slate-500">Ctrl K</kbd> ·{' '}
            <kbd className="font-sans text-slate-500">N</kbd>
          </span>
        </div>
      </div>
    </div>
  );
}
