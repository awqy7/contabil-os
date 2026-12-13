import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Boxes, ChevronDown, Landmark, LogOut, PlusCircle, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { auxiliaryNav as auxiliarItems, contabilNav as contabilItems } from '../../config/navigation';
import { cn } from '../../utils/cn';

export function Sidebar() {
  const [isOpen, setIsOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem('erp:sidebar-collapsed') === '1'
  );
  const [auxOpen, setAuxOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, hasAnyPermission } = useAuth();

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    localStorage.setItem('erp:sidebar-collapsed', collapsed ? '1' : '0');
  }, [collapsed]);

  useEffect(() => {
    const toggle = () => setIsOpen((current) => !current);
    const toggleCollapsed = () => setCollapsed((current) => !current);
    window.addEventListener('erp:toggle-sidebar', toggle);
    window.addEventListener('erp:toggle-sidebar-collapse', toggleCollapsed);
    return () => {
      window.removeEventListener('erp:toggle-sidebar', toggle);
      window.removeEventListener('erp:toggle-sidebar-collapse', toggleCollapsed);
    };
  }, []);

  const canSee = (permissions: string[]) => hasAnyPermission(permissions);

  const visibleContabil = contabilItems.filter((item) => canSee(item.permissions));
  const visibleAuxiliares = auxiliarItems.filter((item) => canSee(item.permissions));

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = (user?.full_name || user?.email || 'U')
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[2px] lg:hidden"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-slate-800/80 bg-slate-950 text-slate-200',
          'transition-[width,transform] duration-300 ease-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0',
          collapsed ? 'lg:w-[76px]' : 'lg:w-64',
          isOpen ? 'translate-x-0' : '-translate-x-full',
          'print:hidden'
        )}
      >
        <div
          className={cn(
            'flex items-center justify-between border-b border-slate-800/80 px-4 py-4',
            collapsed && 'lg:justify-center lg:px-2'
          )}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-950/50">
              <Landmark className="h-5 w-5" />
            </div>
            <div className={cn(collapsed && 'lg:hidden')}>
              <p className="text-[15px] font-semibold tracking-tight text-white">ERP Open</p>
              <p className="text-[11px] text-slate-500">Contabilidade & Gestão</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="rounded-md p-1.5 text-slate-400 hover:bg-white/5 hover:text-white lg:hidden"
            aria-label="Fechar menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className={cn('px-4 pt-4', collapsed && 'lg:px-2')}>
          <div
            className={cn(
              'flex items-center gap-2.5 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2.5',
              collapsed && 'lg:justify-center lg:px-1.5'
            )}
            title="Empresa Modelo · TADS Ltda"
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-800 text-[11px] font-bold text-indigo-300">
              EM
            </div>
            <div className={cn('min-w-0', collapsed && 'lg:hidden')}>
              <p className="truncate text-xs font-medium text-slate-200">Empresa Modelo</p>
              <p className="truncate text-[11px] text-slate-500">TADS Ltda</p>
            </div>
          </div>

          <Link
            to="/contabil/lancamentos"
            title="Novo Lançamento"
            className={cn(
              'mt-3 flex h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 text-sm font-semibold text-white shadow-lg shadow-indigo-950/40 transition-colors hover:bg-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400',
              collapsed && 'lg:px-0'
            )}
          >
            <PlusCircle className="h-4 w-4 shrink-0" />
            <span className={cn(collapsed && 'lg:hidden')}>Novo Lançamento</span>
          </Link>
        </div>

        <nav className="mt-6 flex-1 space-y-6 overflow-y-auto px-3 pb-4">
          {visibleContabil.length > 0 && (
            <div>
              <p
                className={cn(
                  'px-3 pb-2 text-[10px] font-semibold tracking-[0.16em] text-slate-500',
                  collapsed && 'lg:hidden'
                )}
              >
                CONTABILIDADE
              </p>
              <div className="space-y-0.5">
                {visibleContabil.map((item) => {
                  const Icon = item.icon;
                  const active =
                    location.pathname === item.path ||
                    location.pathname.startsWith(`${item.path}/`);
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      title={item.label}
                      className={cn(
                        'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors',
                        active
                          ? 'bg-indigo-500/15 text-white ring-1 ring-inset ring-indigo-400/25'
                          : 'text-slate-400 hover:bg-white/5 hover:text-slate-100',
                        collapsed && 'lg:justify-center lg:gap-0 lg:px-0'
                      )}
                    >
                      <Icon
                        className={cn(
                          'h-[18px] w-[18px] shrink-0',
                          active ? 'text-indigo-400' : 'text-slate-500 group-hover:text-slate-300'
                        )}
                      />
                      <span className={cn('min-w-0 flex-1 truncate', collapsed && 'lg:hidden')}>
                        {item.label}
                      </span>
                      {item.shortcut && (
                        <kbd
                          className={cn(
                            'rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] font-medium text-slate-400',
                            collapsed && 'lg:hidden'
                          )}
                        >
                          {item.shortcut}
                        </kbd>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {visibleAuxiliares.length > 0 && (
            <div className="border-t border-slate-800/80 pt-4">
              <button
                type="button"
                onClick={() => setAuxOpen((current) => !current)}
                title="Módulos ERP Auxiliares"
                className={cn(
                  'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[11px] font-semibold tracking-wide text-slate-500 transition-colors hover:bg-white/5 hover:text-slate-300',
                  collapsed && 'lg:justify-center lg:gap-1 lg:px-0'
                )}
                aria-expanded={auxOpen}
              >
                {collapsed && <Boxes className="hidden h-4 w-4 shrink-0 lg:block" />}
                <span className={cn('flex-1', collapsed && 'lg:hidden')}>
                  Módulos ERP Auxiliares
                </span>
                <span
                  className={cn(
                    'rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400',
                    collapsed && 'lg:hidden'
                  )}
                >
                  {visibleAuxiliares.length}
                </span>
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 transition-transform',
                    auxOpen && 'rotate-180'
                  )}
                />
              </button>

              {auxOpen && (
                <div className="mt-1 space-y-0.5">
                  {visibleAuxiliares.map((item) => {
                    const Icon = item.icon;
                    const active =
                      location.pathname === item.path ||
                      location.pathname.startsWith(`${item.path}/`);
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        title={item.label}
                        className={cn(
                          'flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors',
                          active
                            ? 'bg-white/10 text-white'
                            : 'text-slate-500 hover:bg-white/5 hover:text-slate-200',
                          collapsed && 'lg:justify-center lg:gap-0 lg:px-0'
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className={cn('truncate', collapsed && 'lg:hidden')}>
                          {item.label}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </nav>

        <div className="border-t border-slate-800/80 p-3">
          <div
            className={cn(
              'flex items-center gap-2.5 rounded-lg px-2 py-2',
              collapsed && 'lg:flex-col lg:gap-2 lg:px-0'
            )}
          >
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-500/15 text-[11px] font-bold text-indigo-300 ring-1 ring-inset ring-indigo-400/20"
              title={user?.full_name || user?.email || 'Usuário'}
            >
              {initials}
            </div>
            <div className={cn('min-w-0 flex-1', collapsed && 'lg:hidden')}>
              <p className="truncate text-xs font-medium text-slate-200">
                {user?.full_name || 'Administrador'}
              </p>
              <p className="truncate text-[11px] text-slate-500">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-white/5 hover:text-rose-400"
              title="Sair"
              aria-label="Sair"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
