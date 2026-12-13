import { Link, useLocation } from 'react-router-dom';
import { Menu, PanelLeft, Plus, Search } from 'lucide-react';

const rotas: Array<{ prefixo: string; secao: string; titulo: string }> = [
  { prefixo: '/contabil/dashboard', secao: 'Contabilidade', titulo: 'Dashboard' },
  { prefixo: '/contabil/lancamentos', secao: 'Contabilidade', titulo: 'Lançamentos' },
  { prefixo: '/contabil/razao', secao: 'Contabilidade', titulo: 'Livro Razão' },
  { prefixo: '/contabil/balanco', secao: 'Contabilidade', titulo: 'Balanço' },
  { prefixo: '/contabil/dre', secao: 'Contabilidade', titulo: 'DRE' },
  { prefixo: '/contabil/plano-contas', secao: 'Contabilidade', titulo: 'Plano de Contas' },
  { prefixo: '/compras', secao: 'Compras', titulo: 'Compras' },
  { prefixo: '/financeiro', secao: 'Financeiro', titulo: 'Financeiro' },
  { prefixo: '/materiais', secao: 'Materiais', titulo: 'Materiais e Estoque' },
  { prefixo: '/vendas', secao: 'Vendas', titulo: 'Vendas' },
  { prefixo: '/users', secao: 'Administração', titulo: 'Usuários' },
  { prefixo: '/dev', secao: 'Administração', titulo: 'Dev Tools' },
  { prefixo: '/reports', secao: 'Administração', titulo: 'Relatórios' },
  { prefixo: '/dashboard', secao: 'ERP', titulo: 'Visão Geral' },
];

export function Topbar() {
  const location = useLocation();
  const rota =
    rotas.find(
      (item) =>
        location.pathname === item.prefixo ||
        location.pathname.startsWith(`${item.prefixo}/`)
    ) ?? { secao: 'ERP Open', titulo: 'Visão Geral' };

  const openPalette = () => {
    window.dispatchEvent(new CustomEvent('erp:open-command-palette'));
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur print:hidden">
      <div className="flex h-16 items-center gap-2 px-4 sm:gap-3 sm:px-6">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('erp:toggle-sidebar'))}
          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 lg:hidden"
          aria-label="Abrir menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={() =>
            window.dispatchEvent(new CustomEvent('erp:toggle-sidebar-collapse'))
          }
          className="hidden rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 lg:inline-flex"
          title="Recolher ou expandir menu"
          aria-label="Recolher ou expandir menu"
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        <div className="hidden items-center gap-2 text-xs text-slate-400 sm:flex">
          <span className="font-medium text-slate-500">{rota.secao}</span>
          <span className="text-slate-300">/</span>
          <span className="truncate text-slate-500">{rota.titulo}</span>
        </div>

        <div className="flex flex-1 justify-center px-1 sm:px-4">
          <button
            type="button"
            onClick={openPalette}
            className="group flex h-9 w-full max-w-md items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/80 px-3 text-left text-sm text-slate-400 transition-all hover:border-slate-300 hover:bg-white hover:shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30"
            aria-label="Buscar tela ou conta"
          >
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <span className="min-w-0 flex-1 truncate">Buscar tela ou conta...</span>
            <kbd className="hidden shrink-0 items-center gap-0.5 rounded border border-slate-200 bg-white px-1.5 py-0.5 font-sans text-[10px] font-medium text-slate-400 sm:inline-flex">
              Ctrl K
            </kbd>
          </button>
        </div>

        <Link
          to="/contabil/lancamentos"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Novo Lançamento</span>
        </Link>
      </div>
    </header>
  );
}
