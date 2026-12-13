import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowRight,
  ArrowUpCircle,
  ArrowUpRight,
  DollarSign,
  Package,
  Plus,
  ShoppingCart,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { MainLayout } from './layout/MainLayout';
import {
  Badge,
  Button,
  Card,
  DashboardSkeleton,
  EmptyState,
  PageHeader,
  useToast,
} from './ui';
import api from '../services/api';
import { formatBRL, formatDateBR } from '../utils/formatters';

interface DashboardStats {
  resumo: {
    total_clientes: number;
    total_fornecedores: number;
    total_materiais: number;
    total_usuarios: number;
  };
  vendas: {
    pedidos_total: number;
    pedidos_aprovados: number;
    pedidos_faturados: number;
    valor_faturado_mes: number;
  };
  compras: {
    pedidos_total: number;
    pedidos_aprovados: number;
  };
  financeiro: {
    contas_pagar_pendentes: number;
    valor_pagar_pendente: number;
    contas_receber_pendentes: number;
    valor_receber_pendente: number;
    contas_pagar_vencidas: number;
    contas_receber_vencidas: number;
  };
  estoque: {
    materiais_estoque_baixo: number;
  };
  pedidos_recentes: Array<{
    id: number;
    codigo: string;
    cliente_id: number;
    valor_total: number;
    status: string;
    created_at: string;
  }>;
}

type BadgeVariant = 'neutral' | 'indigo' | 'credit' | 'danger' | 'warning';

const statusConfig: Record<
  string,
  { label: string; variant: BadgeVariant }
> = {
  orcamento: { label: 'Orçamento', variant: 'neutral' },
  aprovado: { label: 'Aprovado', variant: 'credit' },
  faturado: { label: 'Faturado', variant: 'indigo' },
  cancelado: { label: 'Cancelado', variant: 'danger' },
};

function KpiCard({
  label,
  value,
  hint,
  icon,
  tone,
  to,
}: {
  label: string;
  value: string;
  hint: string;
  icon: ReactNode;
  tone: 'indigo' | 'emerald' | 'amber' | 'violet';
  to: string;
}) {
  const tones = {
    indigo: 'bg-indigo-50 text-indigo-600 ring-indigo-100',
    emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    amber: 'bg-amber-50 text-amber-600 ring-amber-100',
    violet: 'bg-violet-50 text-violet-600 ring-violet-100',
  };

  return (
    <Link to={to} className="group block">
      <Card className="h-full transition-all group-hover:-translate-y-0.5 group-hover:border-indigo-200 group-hover:shadow-md">
        <div className="flex items-start justify-between">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-lg ring-1 ring-inset ${tones[tone]}`}
          >
            {icon}
          </div>
          <ArrowUpRight className="h-4 w-4 text-slate-300 transition-colors group-hover:text-indigo-500" />
        </div>
        <p className="mt-4 text-sm text-slate-500">{label}</p>
        <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
          {value}
        </p>
        <p className="mt-1 text-xs text-slate-400">{hint}</p>
      </Card>
    </Link>
  );
}

export function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const toast = useToast();

  const fetchStats = async () => {
    try {
      setLoading(true);
      setErro(null);
      const response = await api.get<DashboardStats>('/dashboard/stats');
      setStats(response.data);
    } catch {
      const message = 'Não foi possível carregar os indicadores do ERP.';
      setErro(message);
      toast.error('Falha ao carregar o dashboard', message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <MainLayout>
      <div className="space-y-6">
        <PageHeader
          title="Visão Geral"
          description={`Bem-vindo, ${
            user?.full_name || user?.email || 'usuário'
          }. Acompanhe os principais indicadores do ERP.`}
          actions={
            <>
              <Link to="/contabil/dashboard">
                <Button
                  variant="secondary"
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Contabilidade
                </Button>
              </Link>
              <Link to="/contabil/lancamentos">
                <Button leftIcon={<Plus className="h-4 w-4" />}>
                  Novo Lançamento
                </Button>
              </Link>
            </>
          }
        />

        {erro && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <p className="font-medium">{erro}</p>
            </div>
            <Button variant="secondary" size="sm" onClick={fetchStats}>
              Tentar novamente
            </Button>
          </div>
        )}

        {loading ? (
          <DashboardSkeleton />
        ) : stats ? (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <KpiCard
                label="Clientes"
                value={String(stats.resumo.total_clientes)}
                hint="Cadastro comercial ativo"
                icon={<Users className="h-5 w-5" />}
                tone="indigo"
                to="/vendas/clientes"
              />
              <KpiCard
                label="Materiais"
                value={String(stats.resumo.total_materiais)}
                hint="Itens cadastrados no catálogo"
                icon={<Package className="h-5 w-5" />}
                tone="emerald"
                to="/materiais/produtos"
              />
              <KpiCard
                label="Faturado no mês"
                value={formatBRL(stats.vendas.valor_faturado_mes)}
                hint="Receita faturada no período"
                icon={<TrendingUp className="h-5 w-5" />}
                tone="amber"
                to="/vendas/pedidos"
              />
              <KpiCard
                label="Fornecedores"
                value={String(stats.resumo.total_fornecedores)}
                hint="Parceiros de compra cadastrados"
                icon={<ShoppingCart className="h-5 w-5" />}
                tone="violet"
                to="/compras/fornecedores"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Card>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                      <DollarSign className="h-4 w-4 text-emerald-600" />
                      Resumo financeiro
                    </h2>
                    <p className="mt-0.5 text-sm text-slate-500">
                      Pendências e vencimentos em aberto.
                    </p>
                  </div>
                  <Link
                    to="/financeiro"
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    Abrir <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="mt-4 space-y-2.5">
                  <Link
                    to="/financeiro/contas-pagar"
                    className="group flex items-center justify-between gap-4 rounded-xl border border-rose-100 bg-rose-50/50 p-3.5 transition-colors hover:border-rose-200 hover:bg-rose-50"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-rose-600 shadow-xs">
                        <ArrowUpCircle className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-sm font-medium text-slate-700">Contas a pagar</p>
                        <p className="text-xs text-slate-500">
                          {stats.financeiro.contas_pagar_pendentes} pendente(s)
                        </p>
                      </div>
                    </div>
                    <p className="text-sm font-semibold text-rose-700 tabular-nums">
                      {formatBRL(stats.financeiro.valor_pagar_pendente)}
                    </p>
                  </Link>

                  <Link
                    to="/financeiro/contas-receber"
                    className="group flex items-center justify-between gap-4 rounded-xl border border-emerald-100 bg-emerald-50/50 p-3.5 transition-colors hover:border-emerald-200 hover:bg-emerald-50"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-emerald-600 shadow-xs">
                        <ArrowDownCircle className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-sm font-medium text-slate-700">Contas a receber</p>
                        <p className="text-xs text-slate-500">
                          {stats.financeiro.contas_receber_pendentes} pendente(s)
                        </p>
                      </div>
                    </div>
                    <p className="text-sm font-semibold text-emerald-700 tabular-nums">
                      {formatBRL(stats.financeiro.valor_receber_pendente)}
                    </p>
                  </Link>

                  {(stats.financeiro.contas_pagar_vencidas > 0 ||
                    stats.financeiro.contas_receber_vencidas > 0) && (
                    <div className="flex items-start gap-2.5 rounded-lg border border-amber-100 bg-amber-50 p-3 text-sm text-amber-800">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      <div className="space-y-0.5 text-xs">
                        {stats.financeiro.contas_pagar_vencidas > 0 && (
                          <p>
                            {stats.financeiro.contas_pagar_vencidas} conta(s) a pagar
                            vencida(s)
                          </p>
                        )}
                        {stats.financeiro.contas_receber_vencidas > 0 && (
                          <p>
                            {stats.financeiro.contas_receber_vencidas} conta(s) a receber
                            vencida(s)
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </Card>

              <Card>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                      <TrendingUp className="h-4 w-4 text-indigo-600" />
                      Vendas e compras
                    </h2>
                    <p className="mt-0.5 text-sm text-slate-500">
                      Volume de pedidos e estágio operacional.
                    </p>
                  </div>
                  <Badge variant="neutral">
                    {stats.vendas.pedidos_total + stats.compras.pedidos_total} pedido(s)
                  </Badge>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  <div className="rounded-lg bg-indigo-50/60 p-3.5">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-indigo-500">
                      Vendas
                    </p>
                    <p className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">
                      {stats.vendas.pedidos_total}
                    </p>
                    <p className="text-[11px] text-slate-500">Pedidos totais</p>
                  </div>
                  <div className="rounded-lg bg-violet-50/60 p-3.5">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-violet-500">
                      Compras
                    </p>
                    <p className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">
                      {stats.compras.pedidos_total}
                    </p>
                    <p className="text-[11px] text-slate-500">Pedidos totais</p>
                  </div>
                  <div className="rounded-lg bg-emerald-50/60 p-3.5">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-emerald-600">
                      Faturados
                    </p>
                    <p className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">
                      {stats.vendas.pedidos_faturados}
                    </p>
                    <p className="text-[11px] text-slate-500">Pedidos de venda</p>
                  </div>
                  <div className="rounded-lg bg-amber-50/60 p-3.5">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-amber-600">
                      A aprovar
                    </p>
                    <p className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">
                      {stats.vendas.pedidos_aprovados}
                    </p>
                    <p className="text-[11px] text-slate-500">Aguardando faturamento</p>
                  </div>
                </div>

                {stats.estoque.materiais_estoque_baixo > 0 && (
                  <div className="mt-3 flex items-center gap-2 rounded-lg border border-orange-100 bg-orange-50 px-3 py-2.5 text-xs text-orange-800">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    {stats.estoque.materiais_estoque_baixo} material(is) com estoque
                    baixo
                  </div>
                )}
              </Card>
            </div>

            <Card padding="none" className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Pedidos de venda recentes
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-500">
                    Últimas movimentações comerciais registradas.
                  </p>
                </div>
                <Link
                  to="/vendas/pedidos"
                  className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                >
                  Ver todos <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {stats.pedidos_recentes.length === 0 ? (
                <EmptyState
                  icon={<ShoppingCart className="h-6 w-6" />}
                  title="Nenhum pedido recente"
                  description="Os pedidos de venda aparecerão aqui assim que forem registrados."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/80">
                        <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                          Código
                        </th>
                        <th className="px-5 py-3 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                          Valor
                        </th>
                        <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                          Status
                        </th>
                        <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                          Data
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {stats.pedidos_recentes.map((pedido, index) => {
                        const status = statusConfig[pedido.status] ?? {
                          label: pedido.status,
                          variant: 'neutral' as BadgeVariant,
                        };
                        return (
                          <tr
                            key={pedido.id}
                            className={
                              index % 2 === 1
                                ? 'bg-slate-50/50 transition-colors hover:bg-indigo-50/50'
                                : 'transition-colors hover:bg-indigo-50/50'
                            }
                          >
                            <td className="whitespace-nowrap px-5 py-3.5 text-sm font-medium text-slate-800">
                              {pedido.codigo}
                            </td>
                            <td className="whitespace-nowrap px-5 py-3.5 text-right text-sm font-semibold text-slate-900 tabular-nums">
                              {formatBRL(pedido.valor_total)}
                            </td>
                            <td className="px-5 py-3.5">
                              <Badge variant={status.variant}>{status.label}</Badge>
                            </td>
                            <td className="whitespace-nowrap px-5 py-3.5 text-sm text-slate-500 tabular-nums">
                              {pedido.created_at
                                ? formatDateBR(pedido.created_at)
                                : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </>
        ) : (
          <Card>
            <EmptyState
              icon={<TrendingUp className="h-6 w-6" />}
              title="Dashboard indisponível"
              description="Não foi possível obter os indicadores do ERP. Tente novamente em instantes."
              actionLabel="Tentar novamente"
              onAction={fetchStats}
            />
          </Card>
        )}
      </div>
    </MainLayout>
  );
}
