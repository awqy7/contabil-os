import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarDays,
  Filter,
  Printer,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { MainLayout } from '../../components/layout/MainLayout';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  CardSkeleton,
  ClickableRow,
  DateInput,
  ErrorBanner,
  PageHeader,
  PeriodShortcuts,
  TableSkeleton,
  isInvalidPeriod,
  periodLabel,
  useToast,
} from '../../components/ui';
import {
  contabilApi,
  getApiErrorMessage,
  type ContaSaldo,
  type DRE as DRETipo,
} from './contabilApi';
import { formatBRL, formatPercent, toNumber } from '../../utils/formatters';
import { cn } from '../../utils/cn';

function LinhaResultado({
  conta,
  variante,
  onAbrir,
}: {
  conta: ContaSaldo;
  variante: 'receita' | 'despesa';
  onAbrir: (contaId: number) => void;
}) {
  return (
    <ClickableRow
      onSelect={() => onAbrir(conta.conta_id)}
      ariaLabel={`Abrir razão da conta ${conta.codigo} ${conta.nome}`}
    >
      <td className="w-8 py-2.5 pl-4 text-center">
        <span
          className={cn(
            'inline-flex h-5 w-5 items-center justify-center rounded-md text-xs font-bold',
            variante === 'receita'
              ? 'bg-emerald-50 text-emerald-600'
              : 'bg-rose-50 text-rose-600'
          )}
        >
          {variante === 'receita' ? '+' : '−'}
        </span>
      </td>
      <td className="w-[78px] px-2 py-2.5 font-mono text-xs text-slate-400 tabular-nums">
        {conta.codigo}
      </td>
      <td className="px-2 py-2.5 text-sm text-slate-700">
        <span className="group-hover:text-indigo-600">{conta.nome}</span>
      </td>
      <td
        className={cn(
          'whitespace-nowrap px-4 py-2.5 text-right text-sm font-medium tabular-nums',
          variante === 'receita' ? 'text-emerald-700' : 'text-rose-700'
        )}
      >
        {formatBRL(conta.saldo)}
      </td>
      <td className="w-8 pr-3 text-right">
        <ArrowUpRight className="ml-auto h-3.5 w-3.5 text-slate-300 group-hover:text-indigo-500" />
      </td>
    </ClickableRow>
  );
}

function ResumoCard({
  label,
  value,
  hint,
  sign,
  tone,
  icon,
}: {
  label: string;
  value: string;
  hint: string;
  sign: string;
  tone: 'credit' | 'debit';
  icon: ReactNode;
}) {
  return (
    <div
      className={cn(
        'rounded-xl border bg-white p-5 shadow-xs',
        tone === 'credit' ? 'border-emerald-100' : 'border-rose-100'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              'inline-flex h-6 w-6 items-center justify-center rounded-md text-sm font-bold',
              tone === 'credit' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
            )}
          >
            {sign}
          </span>
          <p className="text-sm font-medium text-slate-500">{label}</p>
        </div>
        {icon}
      </div>
      <p className="mt-3 text-2xl font-semibold text-slate-900 tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-slate-400">{hint}</p>
    </div>
  );
}

/** Faixa de grupo do demonstrativo, com o total já destacado. */
function GrupoResultado({
  label,
  sign,
  total,
  tone,
}: {
  label: string;
  sign: string;
  total: string;
  tone: 'credit' | 'debit';
}) {
  return (
    <tr className={tone === 'credit' ? 'bg-emerald-50/60' : 'bg-rose-50/60'}>
      <td colSpan={5} className="px-4 py-2.5">
        <div className="flex items-center justify-between gap-3">
          <p
            className={cn(
              'flex items-center gap-2 text-xs font-bold uppercase tracking-wide',
              tone === 'credit' ? 'text-emerald-700' : 'text-rose-700'
            )}
          >
            <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-white text-sm shadow-xs">
              {sign}
            </span>
            {label}
          </p>
          <p
            className={cn(
              'text-sm font-bold tabular-nums',
              tone === 'credit' ? 'text-emerald-700' : 'text-rose-700'
            )}
          >
            {total}
          </p>
        </div>
      </td>
    </tr>
  );
}

export function DRE() {
  const [dre, setDre] = useState<DRETipo | null>(null);
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const navigate = useNavigate();
  const toast = useToast();

  const consultar = async (inicio: string, fim: string) => {
    try {
      setLoading(true);
      setErro(null);
      setDataInicio(inicio);
      setDataFim(fim);

      const dados = await contabilApi.getDre({
        data_inicio: inicio || undefined,
        data_fim: fim || undefined,
      });
      setDre(dados);
    } catch (error) {
      const message = getApiErrorMessage(error);
      setDre(null);
      setErro(message);
      toast.error('Falha ao gerar a DRE', message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    consultar('', '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const aplicarPersonalizado = (event: FormEvent) => {
    event.preventDefault();
    if (isInvalidPeriod({ inicio: dataInicio, fim: dataFim })) {
      toast.warning('Período inválido', 'A data inicial não pode ser maior que a final.');
      return;
    }
    consultar(dataInicio, dataFim);
  };

  const totalReceitas = dre ? toNumber(dre.total_receitas) : 0;
  const totalDespesas = dre ? toNumber(dre.total_despesas) : 0;
  const resultado = dre ? toNumber(dre.resultado_liquido) : 0;
  const lucro = resultado > 0;
  const prejuizo = resultado < 0;
  const margem = totalReceitas > 0 ? (resultado / totalReceitas) * 100 : 0;
  const semMovimento =
    dre !== null &&
    dre.receitas.every((conta) => toNumber(conta.saldo) === 0) &&
    dre.despesas.every((conta) => toNumber(conta.saldo) === 0);

  const abrirConta = (contaId: number) => {
    navigate(`/contabil/razao?conta_id=${contaId}`);
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <PageHeader
          title="DRE — Demonstrativo do Resultado"
          description="Receitas, custos e despesas do período, com resultado líquido e drill-down por conta."
          backTo="/contabil/dashboard"
          backLabel="Voltar ao dashboard"
          actions={
            <Button
              variant="secondary"
              onClick={() => window.print()}
              leftIcon={<Printer className="h-4 w-4" />}
            >
              Imprimir
            </Button>
          }
        />

        <Card className="no-print">
          <form onSubmit={aplicarPersonalizado} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <CalendarDays className="h-4 w-4 text-indigo-600" />
                  Período de apuração
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Selecione um atalho ou informe um intervalo personalizado.
                </p>
              </div>

              <PeriodShortcuts
                value={{ inicio: dataInicio, fim: dataFim }}
                onChange={({ inicio, fim }) => consultar(inicio, fim)}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-12">
              <div className="sm:col-span-4">
                <DateInput label="Data inicial" value={dataInicio} onChange={setDataInicio} />
              </div>
              <div className="sm:col-span-4">
                <DateInput label="Data final" value={dataFim} onChange={setDataFim} />
              </div>
              <div className="flex items-end sm:col-span-4">
                <Button
                  type="submit"
                  variant="secondary"
                  className="w-full"
                  leftIcon={<Filter className="h-4 w-4" />}
                >
                  Aplicar período
                </Button>
              </div>
            </div>
          </form>
        </Card>

        {erro && <ErrorBanner message={erro} />}

        {loading ? (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </div>
            <Card padding="none" className="overflow-hidden">
              <TableSkeleton rows={5} columns={4} />
            </Card>
          </div>
        ) : dre ? (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <ResumoCard
                label="Receitas"
                sign="+"
                value={formatBRL(dre.total_receitas)}
                hint="Entradas que aumentam o resultado"
                tone="credit"
                icon={<TrendingUp className="h-4 w-4 text-emerald-500" />}
              />
              <ResumoCard
                label="Custos e despesas"
                sign="−"
                value={formatBRL(dre.total_despesas)}
                hint="Saídas que reduzem o resultado"
                tone="debit"
                icon={<TrendingDown className="h-4 w-4 text-rose-500" />}
              />
              <div
                className={cn(
                  'rounded-xl border-2 p-5 shadow-xs',
                  lucro
                    ? 'border-emerald-200 bg-emerald-50/60'
                    : prejuizo
                      ? 'border-rose-200 bg-rose-50/60'
                      : 'border-slate-200 bg-slate-50/60'
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'inline-flex h-6 w-6 items-center justify-center rounded-md bg-white text-sm font-bold shadow-xs',
                        lucro
                          ? 'text-emerald-600'
                          : prejuizo
                            ? 'text-rose-600'
                            : 'text-slate-500'
                      )}
                    >
                      =
                    </span>
                    <p className="text-sm font-medium text-slate-600">Resultado líquido</p>
                  </div>
                  <Badge variant={lucro ? 'success' : prejuizo ? 'danger' : 'neutral'}>
                    {lucro ? 'Lucro' : prejuizo ? 'Prejuízo' : 'Sem resultado'}
                  </Badge>
                </div>
                <p
                  className={cn(
                    'mt-3 text-2xl font-semibold tabular-nums',
                    lucro
                      ? 'text-emerald-700'
                      : prejuizo
                        ? 'text-rose-700'
                        : 'text-slate-700'
                  )}
                >
                  {formatBRL(dre.resultado_liquido)}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Margem líquida de {formatPercent(margem)}
                </p>
              </div>
            </div>

            {semMovimento && (
              <div className="flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-700">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <p>
                  Nenhuma movimentação de receita ou despesa no período selecionado. As
                  contas abaixo aparecem com saldo zerado.
                </p>
              </div>
            )}

            <Card padding="none" className="overflow-hidden print-card">
              <CardHeader
                title="Demonstrativo do período"
                description="Clique em uma conta para consultar o livro razão."
                actions={
                  <Badge variant="indigo">
                    {periodLabel({ inicio: dataInicio, fim: dataFim })}
                  </Badge>
                }
                className="border-b border-slate-100 px-5 py-4"
              />

              <div className="overflow-x-auto">
                <table className="w-full">
                  <tbody className="divide-y divide-slate-100">
                    <GrupoResultado
                      label="Receitas"
                      sign="+"
                      total={formatBRL(dre.total_receitas)}
                      tone="credit"
                    />

                    {dre.receitas.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-4 text-center text-sm text-slate-400">
                          Nenhuma conta de receita cadastrada.
                        </td>
                      </tr>
                    ) : (
                      dre.receitas.map((conta) => (
                        <LinhaResultado
                          key={conta.conta_id}
                          conta={conta}
                          variante="receita"
                          onAbrir={abrirConta}
                        />
                      ))
                    )}

                    <GrupoResultado
                      label="Custos e despesas"
                      sign="−"
                      total={formatBRL(dre.total_despesas)}
                      tone="debit"
                    />

                    {dre.despesas.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-4 text-center text-sm text-slate-400">
                          Nenhuma conta de despesa cadastrada.
                        </td>
                      </tr>
                    ) : (
                      dre.despesas.map((conta) => (
                        <LinhaResultado
                          key={conta.conta_id}
                          conta={conta}
                          variante="despesa"
                          onAbrir={abrirConta}
                        />
                      ))
                    )}
                  </tbody>
                  <tfoot>
                    <tr
                      className={cn(
                        'border-t-2',
                        lucro
                          ? 'border-emerald-200 bg-emerald-50'
                          : prejuizo
                            ? 'border-rose-200 bg-rose-50'
                            : 'border-slate-200 bg-slate-50'
                      )}
                    >
                      <td colSpan={3} className="px-4 py-4">
                        <div className="flex items-center justify-end gap-2 text-right">
                          <span
                            className={cn(
                              'inline-flex h-6 w-6 items-center justify-center rounded bg-white text-sm font-bold shadow-xs',
                              lucro
                                ? 'text-emerald-600'
                                : prejuizo
                                  ? 'text-rose-600'
                                  : 'text-slate-500'
                            )}
                          >
                            =
                          </span>
                          <span
                            className={cn(
                              'text-xs font-bold uppercase tracking-wide',
                              lucro
                                ? 'text-emerald-700'
                                : prejuizo
                                  ? 'text-rose-700'
                                  : 'text-slate-600'
                            )}
                          >
                            Resultado líquido do período
                          </span>
                        </div>
                      </td>
                      <td
                        className={cn(
                          'whitespace-nowrap px-4 py-4 text-right text-base font-bold tabular-nums',
                          lucro
                            ? 'text-emerald-700'
                            : prejuizo
                              ? 'text-rose-700'
                              : 'text-slate-700'
                        )}
                      >
                        {formatBRL(dre.resultado_liquido)}
                      </td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>

              <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-3">
                <p className="text-[11px] text-slate-400">
                  Resultado apurado pelo regime de competência · valores em Reais (R$).
                </p>
              </div>
            </Card>
          </>
        ) : null}
      </div>
    </MainLayout>
  );
}
