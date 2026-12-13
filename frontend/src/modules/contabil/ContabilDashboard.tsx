import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Landmark,
  Minus,
  Plus,
  Scale,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { MainLayout } from '../../components/layout/MainLayout';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DashboardSkeleton,
  EmptyState,
  ErrorBanner,
  PageHeader,
  Th,
  useToast,
} from '../../components/ui';
import {
  contabilApi,
  getApiErrorMessage,
  type DashboardContabil,
  type PlanoConta,
} from './contabilApi';
import {
  formatBRL,
  formatDateBR,
  formatNumber,
  formatPercent,
  toNumber,
} from '../../utils/formatters';

function BarraComparativa({
  label,
  value,
  max,
  colorClass,
}: {
  label: string;
  value: number;
  max: number;
  colorClass: string;
}) {
  const percentual = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <span className="text-sm text-slate-500">{label}</span>
        <span className="text-sm font-semibold text-slate-900 tabular-nums">
          {formatBRL(value)}
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all duration-700 ${colorClass}`}
          style={{ width: `${percentual}%` }}
        />
      </div>
    </div>
  );
}

function Indicador({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 text-[11px] text-slate-400">{hint}</p>}
    </div>
  );
}

export function ContabilDashboard() {
  const [data, setData] = useState<DashboardContabil | null>(null);
  const [contas, setContas] = useState<PlanoConta[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    Promise.all([contabilApi.getDashboard(), contabilApi.getPlanoContas()])
      .then(([dashboard, plano]) => {
        if (!active) return;
        setData(dashboard);
        setContas(plano);
      })
      .catch((error) => {
        if (!active) return;
        const message = getApiErrorMessage(error);
        setErro(message);
        toast.error('Não foi possível carregar o dashboard', message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [toast]);

  const caixa = contas.find((conta) => conta.codigo === '1.1.01');
  const bancos = contas.find((conta) => conta.codigo === '1.1.02');

  const resultado = data ? toNumber(data.resultado_liquido) : 0;
  const lucro = resultado > 0;
  const prejuizo = resultado < 0;
  const totalAtivo = data ? toNumber(data.total_ativo) : 0;
  const totalPassivo = data ? toNumber(data.total_passivo) : 0;
  const totalPl = data ? toNumber(data.total_patrimonio_liquido) : 0;
  const totalReceitas = data ? toNumber(data.total_receitas) : 0;
  const totalDespesas = data ? toNumber(data.total_despesas) : 0;
  const maxPatrimonial = Math.max(totalAtivo, totalPassivo + totalPl, 1);
  const maxResultado = Math.max(totalReceitas, totalDespesas, 1);

  return (
    <MainLayout>
      <div className="space-y-6">
        <PageHeader
          title="Dashboard Patrimonial"
          description="Visão consolidada do patrimônio, resultado e indicadores da empresa."
          actions={
            <Link to="/contabil/lancamentos">
              <Button leftIcon={<Plus className="h-4 w-4" />}>Novo Lançamento</Button>
            </Link>
          }
        />

        {erro && <ErrorBanner message={erro} />}

        {loading ? (
          <DashboardSkeleton />
        ) : data ? (
          <>
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 p-6 text-white shadow-lg shadow-indigo-900/15">
              <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-violet-400/20 blur-3xl" />
              <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 ring-1 ring-inset ring-white/20">
                    <Wallet className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-sm text-indigo-100">Saldo consolidado de disponibilidades</p>
                    <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">
                      {formatBRL(data.saldo_disponibilidades)}
                    </p>
                    <p className="mt-1 text-xs text-indigo-200">Caixa + Bancos</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Link
                    to={caixa ? `/contabil/razao?conta_id=${caixa.id}` : '/contabil/razao'}
                    className="group flex min-w-[180px] items-center justify-between gap-4 rounded-xl bg-white/10 px-4 py-3 ring-1 ring-inset ring-white/15 transition-colors hover:bg-white/15"
                  >
                    <div>
                      <p className="text-[11px] text-indigo-100">1.1.01 · Caixa</p>
                      <p className="mt-0.5 text-lg font-semibold tabular-nums">
                        {formatBRL(data.saldo_caixa)}
                      </p>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-indigo-200 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </Link>

                  <Link
                    to={bancos ? `/contabil/razao?conta_id=${bancos.id}` : '/contabil/razao'}
                    className="group flex min-w-[180px] items-center justify-between gap-4 rounded-xl bg-white/10 px-4 py-3 ring-1 ring-inset ring-white/15 transition-colors hover:bg-white/15"
                  >
                    <div>
                      <p className="text-[11px] text-indigo-100">1.1.02 · Bancos</p>
                      <p className="mt-0.5 text-lg font-semibold tabular-nums">
                        {formatBRL(data.saldo_bancos)}
                      </p>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-indigo-200 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <Link to="/contabil/balanco" className="group">
                <Card className="h-full transition-all group-hover:-translate-y-0.5 group-hover:border-indigo-200 group-hover:shadow-md">
                  <div className="flex items-start justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-100">
                      <BarChart3 className="h-5 w-5" />
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-slate-300 transition-colors group-hover:text-indigo-500" />
                  </div>
                  <p className="mt-4 text-sm text-slate-500">Ativo Total</p>
                  <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
                    {formatBRL(data.total_ativo)}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">Ver balanço patrimonial</p>
                </Card>
              </Link>

              <Link to="/contabil/balanco" className="group">
                <Card className="h-full transition-all group-hover:-translate-y-0.5 group-hover:border-amber-200 group-hover:shadow-md">
                  <div className="flex items-start justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600 ring-1 ring-inset ring-amber-100">
                      <Scale className="h-5 w-5" />
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-slate-300 transition-colors group-hover:text-amber-500" />
                  </div>
                  <p className="mt-4 text-sm text-slate-500">Passivo Total</p>
                  <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
                    {formatBRL(data.total_passivo)}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">Obrigações com terceiros</p>
                </Card>
              </Link>

              <Link to="/contabil/balanco" className="group">
                <Card className="h-full transition-all group-hover:-translate-y-0.5 group-hover:border-violet-200 group-hover:shadow-md">
                  <div className="flex items-start justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-50 text-violet-600 ring-1 ring-inset ring-violet-100">
                      <Landmark className="h-5 w-5" />
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-slate-300 transition-colors group-hover:text-violet-500" />
                  </div>
                  <p className="mt-4 text-sm text-slate-500">Patrimônio Líquido</p>
                  <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
                    {formatBRL(data.total_patrimonio_liquido)}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">Capital e resultados acumulados</p>
                </Card>
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <Link to="/contabil/dre" className="group lg:col-span-1">
                <Card
                  className={`h-full border-2 transition-all group-hover:-translate-y-0.5 group-hover:shadow-md ${
                    lucro
                      ? 'border-emerald-200 bg-emerald-50/50 group-hover:border-emerald-300'
                      : prejuizo
                        ? 'border-rose-200 bg-rose-50/50 group-hover:border-rose-300'
                        : 'border-slate-200 bg-slate-50/60 group-hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <p className="text-sm font-medium text-slate-600">Resultado apurado (DRE)</p>
                    {lucro ? (
                      <TrendingUp className="h-5 w-5 text-emerald-600" />
                    ) : prejuizo ? (
                      <TrendingDown className="h-5 w-5 text-rose-600" />
                    ) : (
                      <Minus className="h-5 w-5 text-slate-400" />
                    )}
                  </div>
                  <p
                    className={`mt-3 text-3xl font-semibold tracking-tight tabular-nums ${
                      lucro
                        ? 'text-emerald-700'
                        : prejuizo
                          ? 'text-rose-700'
                          : 'text-slate-700'
                    }`}
                  >
                    {formatBRL(data.resultado_liquido)}
                  </p>
                  <Badge
                    variant={lucro ? 'success' : prejuizo ? 'danger' : 'neutral'}
                    className="mt-3"
                  >
                    {lucro ? 'Lucro líquido' : prejuizo ? 'Prejuízo líquido' : 'Sem resultado'}
                  </Badge>

                  <div className="mt-5 space-y-2 border-t border-slate-200/70 pt-4 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-500">Receitas</span>
                      <span className="font-medium text-slate-900 tabular-nums">
                        {formatBRL(data.total_receitas)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-500">Despesas</span>
                      <span className="font-medium text-slate-900 tabular-nums">
                        {formatBRL(data.total_despesas)}
                      </span>
                    </div>
                  </div>
                  <p className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-indigo-600">
                    Abrir DRE <ArrowRight className="h-3.5 w-3.5" />
                  </p>
                </Card>
              </Link>

              <Card className="lg:col-span-2">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                      <Activity className="h-4 w-4 text-indigo-600" />
                      Indicadores financeiros
                    </h2>
                    <p className="mt-0.5 text-sm text-slate-500">
                      Calculados a partir do balanço e da DRE atuais.
                    </p>
                  </div>
                  <Badge variant={data.equilibrado ? 'success' : 'danger'}>
                    {data.equilibrado ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <AlertTriangle className="h-3 w-3" />
                    )}
                    {data.equilibrado ? 'Equilibrado' : 'Desequilibrado'}
                  </Badge>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <Indicador
                    label="Liquidez corrente"
                    value={
                      data.indicadores.liquidez_corrente === null
                        ? 'N/A'
                        : formatNumber(data.indicadores.liquidez_corrente)
                    }
                    hint={
                      data.indicadores.liquidez_corrente === null
                        ? data.indicadores.liquidez_corrente_texto
                        : 'Ativo circulante / Passivo circulante'
                    }
                  />
                  <Indicador
                    label="Margem líquida"
                    value={formatPercent(data.indicadores.margem_liquida)}
                    hint="Resultado / Receitas"
                  />
                  <Indicador
                    label="Endividamento geral"
                    value={formatPercent(data.indicadores.endividamento_geral)}
                    hint="Passivo / Ativo total"
                  />
                  <Indicador
                    label="Grau de imobilização"
                    value={
                      data.indicadores.grau_imobilizacao === null
                        ? 'N/A'
                        : formatPercent(data.indicadores.grau_imobilizacao)
                    }
                    hint={
                      data.indicadores.grau_imobilizacao === null
                        ? data.indicadores.grau_imobilizacao_texto
                        : 'Ativo não circulante / PL'
                    }
                  />
                </div>

                <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-slate-600">Equação patrimonial</p>
                    <p className="text-sm font-semibold text-slate-900 tabular-nums">
                      {formatBRL(data.total_ativo)} = {formatBRL(data.total_passivo)} +{' '}
                      {formatBRL(data.total_patrimonio_liquido)}
                    </p>
                  </div>
                </div>
              </Card>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Card>
                <h2 className="text-base font-semibold text-slate-900">Ativo vs Passivo + PL</h2>
                <div className="mt-5 space-y-5">
                  <BarraComparativa
                    label="Ativo"
                    value={totalAtivo}
                    max={maxPatrimonial}
                    colorClass="bg-indigo-500"
                  />
                  <BarraComparativa
                    label="Passivo + Patrimônio Líquido"
                    value={totalPassivo + totalPl}
                    max={maxPatrimonial}
                    colorClass="bg-violet-500"
                  />
                </div>
              </Card>

              <Card>
                <h2 className="text-base font-semibold text-slate-900">Receitas vs Despesas</h2>
                <div className="mt-5 space-y-5">
                  <BarraComparativa
                    label="Receitas"
                    value={totalReceitas}
                    max={maxResultado}
                    colorClass="bg-emerald-500"
                  />
                  <BarraComparativa
                    label="Despesas"
                    value={totalDespesas}
                    max={maxResultado}
                    colorClass="bg-rose-500"
                  />
                </div>
              </Card>
            </div>

            <Card padding="none" className="overflow-hidden">
              <CardHeader
                title="Últimos lançamentos"
                description="Movimentações mais recentes registradas no razão."
                actions={
                  <Link
                    to="/contabil/lancamentos"
                    className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    Ver todos <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                }
                className="border-b border-slate-100 px-5 py-4"
              />

              {data.ultimos_lancamentos.length === 0 ? (
                <EmptyState
                  title="Nenhum lançamento registrado"
                  description="Comece registrando a primeira movimentação contábil para acompanhar o patrimônio."
                  actionLabel="Registrar lançamento"
                  onAction={() => navigate('/contabil/lancamentos')}
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/80">
                        <Th>Data</Th>
                        <Th>Histórico</Th>
                        <Th align="right">Valor</Th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.ultimos_lancamentos.map((lancamento) => (
                        <tr key={lancamento.id} className="transition-colors hover:bg-slate-50/70">
                          <td className="whitespace-nowrap px-5 py-3.5 text-sm text-slate-500 tabular-nums">
                            {formatDateBR(lancamento.data_lancamento)}
                          </td>
                          <td className="px-5 py-3.5 text-sm text-slate-800">
                            {lancamento.historico}
                            <span className="ml-2 text-[11px] text-slate-400">
                              #{lancamento.id}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-5 py-3.5 text-right text-sm font-medium text-slate-900 tabular-nums">
                            {formatBRL(lancamento.valor_total)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </>
        ) : null}
      </div>
    </MainLayout>
  );
}
