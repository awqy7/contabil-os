import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, BookOpen, CalendarDays, Filter, Printer } from 'lucide-react';
import { MainLayout } from '../../components/layout/MainLayout';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DateInput,
  EmptyState,
  ErrorBanner,
  PageHeader,
  PeriodShortcuts,
  TableSkeleton,
  Th,
  isInvalidPeriod,
  periodLabel,
  useToast,
} from '../../components/ui';
import { AccountCombobox } from './AccountCombobox';
import {
  contabilApi,
  getApiErrorMessage,
  grupoLabel,
  type PlanoConta,
  type RazaoConta as RazaoContaTipo,
} from './contabilApi';
import { formatBRL, formatDateBR } from '../../utils/formatters';
import { cn } from '../../utils/cn';

export function RazaoConta() {
  const [planoContas, setPlanoContas] = useState<PlanoConta[]>([]);
  const [contaId, setContaId] = useState('');
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const [periodo, setPeriodo] = useState({ inicio: '', fim: '' });
  const [razao, setRazao] = useState<RazaoContaTipo | null>(null);
  const [loadingContas, setLoadingContas] = useState(true);
  const [loadingRazao, setLoadingRazao] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const contaSelecionada =
    planoContas.find((conta) => String(conta.id) === contaId) ?? null;

  useEffect(() => {
    let active = true;

    contabilApi
      .getPlanoContas()
      .then((contas) => {
        if (active) setPlanoContas(contas);
      })
      .catch((error) => {
        if (!active) return;
        const message = getApiErrorMessage(error);
        setErro(message);
        toast.error('Falha ao carregar o plano de contas', message);
      })
      .finally(() => {
        if (active) setLoadingContas(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Seleciona a conta da URL (drill-down) ou a conta padrão de Caixa.
  useEffect(() => {
    if (!planoContas.length) return;
    const parametro = searchParams.get('conta_id');
    const encontrada =
      (parametro ? planoContas.find((conta) => String(conta.id) === parametro) : undefined) ??
      planoContas.find((conta) => conta.codigo === '1.1.01') ??
      planoContas[0];
    if (encontrada) setContaId(String(encontrada.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planoContas, searchParams]);

  useEffect(() => {
    if (!contaId) return;
    let active = true;
    setLoadingRazao(true);
    setErro(null);

    contabilApi
      .getRazao(Number(contaId), {
        data_inicio: periodo.inicio || undefined,
        data_fim: periodo.fim || undefined,
      })
      .then((dados) => {
        if (active) setRazao(dados);
      })
      .catch((error) => {
        if (!active) return;
        const message = getApiErrorMessage(error);
        setRazao(null);
        setErro(message);
        toast.error('Falha ao carregar o razão', message);
      })
      .finally(() => {
        if (active) setLoadingRazao(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contaId, periodo]);

  const aplicarPeriodo = (inicio: string, fim: string) => {
    setDataInicio(inicio);
    setDataFim(fim);
    setPeriodo({ inicio, fim });
  };

  const handleFiltrar = (event: FormEvent) => {
    event.preventDefault();
    if (isInvalidPeriod({ inicio: dataInicio, fim: dataFim })) {
      toast.warning('Período inválido', 'A data inicial não pode ser maior que a final.');
      return;
    }
    aplicarPeriodo(dataInicio, dataFim);
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <PageHeader
          title="Extrato / Livro Razão"
          description="Movimentações analíticas por conta contábil, com saldo acumulado linha a linha."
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
          <form onSubmit={handleFiltrar} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <label className="mb-1.5 block text-xs font-medium text-slate-500">
                  Conta contábil
                </label>
                <AccountCombobox
                  contas={planoContas}
                  value={contaId}
                  onChange={setContaId}
                  disabled={loadingContas}
                  placeholder={
                    loadingContas
                      ? 'Carregando contas...'
                      : 'Buscar conta por código ou nome...'
                  }
                />
              </div>

              <div className="lg:col-span-3">
                <DateInput label="Data inicial" value={dataInicio} onChange={setDataInicio} />
              </div>

              <div className="lg:col-span-3">
                <DateInput label="Data final" value={dataFim} onChange={setDataFim} />
              </div>

              <div className="flex items-end lg:col-span-1">
                <Button
                  type="submit"
                  className="w-full"
                  title="Aplicar filtros"
                  aria-label="Aplicar filtros"
                >
                  <Filter className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
              <span className="mr-1 inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-slate-400">
                <CalendarDays className="h-3.5 w-3.5" />
                Período
              </span>
              <PeriodShortcuts
                value={periodo}
                onChange={({ inicio, fim }) => aplicarPeriodo(inicio, fim)}
              />
            </div>
          </form>
        </Card>

        {erro && <ErrorBanner message={erro} />}

        {contaSelecionada && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Conta selecionada
              </p>
              <p className="mt-2 flex items-center gap-2 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {contaSelecionada.codigo}
                <Badge variant={contaSelecionada.natureza === 'D' ? 'debit' : 'credit'}>
                  {contaSelecionada.natureza}
                </Badge>
              </p>
              <p className="mt-1 truncate text-sm text-slate-600" title={contaSelecionada.nome}>
                {contaSelecionada.nome}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                {grupoLabel(contaSelecionada.grupo)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Saldo final
              </p>
              <p className="mt-2 text-xl font-semibold text-slate-900 tabular-nums">
                {razao ? formatBRL(razao.saldo_final) : '—'}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                {periodo.inicio || periodo.fim
                  ? 'Saldo do período filtrado'
                  : 'Saldo acumulado total'}
              </p>
            </div>

            <div className="rounded-xl border border-rose-100 bg-rose-50/50 p-5 shadow-xs">
              <p className="text-xs font-medium uppercase tracking-wide text-rose-500">
                Total de débitos
              </p>
              <p className="mt-2 text-xl font-semibold text-rose-700 tabular-nums">
                {razao ? formatBRL(razao.total_debitos) : '—'}
              </p>
              <p className="mt-1 text-[11px] text-rose-400">Movimentações a débito</p>
            </div>

            <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-5 shadow-xs">
              <p className="text-xs font-medium uppercase tracking-wide text-emerald-600">
                Total de créditos
              </p>
              <p className="mt-2 text-xl font-semibold text-emerald-700 tabular-nums">
                {razao ? formatBRL(razao.total_creditos) : '—'}
              </p>
              <p className="mt-1 text-[11px] text-emerald-500">Movimentações a crédito</p>
            </div>
          </div>
        )}

        <Card padding="none" className="overflow-hidden print-card">
          <CardHeader
            title={
              <>
                <BookOpen className="mr-2 inline h-4 w-4 text-indigo-600" />
                Livro Razão
              </>
            }
            description={
              razao
                ? `${razao.codigo} · ${razao.nome}`
                : 'Selecione uma conta para visualizar as movimentações.'
            }
            actions={
              <>
                <Badge variant={periodo.inicio || periodo.fim ? 'indigo' : 'neutral'}>
                  {periodLabel(periodo)}
                </Badge>
                {razao && <Badge variant="neutral">{razao.linhas.length} linha(s)</Badge>}
              </>
            }
            className="border-b border-slate-100 px-5 py-4"
          />

          {loadingContas || loadingRazao ? (
            <TableSkeleton rows={5} columns={5} />
          ) : !contaSelecionada ? (
            <EmptyState
              icon={<BookOpen className="h-6 w-6" />}
              title="Nenhuma conta selecionada"
              description="Escolha uma conta contábil no filtro acima para consultar o livro razão."
            />
          ) : !razao || razao.linhas.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-6 w-6" />}
              title="Nenhuma movimentação no período"
              description="Não há partidas lançadas para esta conta no intervalo selecionado. Ajuste o período ou registre um novo lançamento."
              actionLabel="Novo lançamento"
              onAction={() => navigate('/contabil/lancamentos')}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/80">
                    <Th>Data</Th>
                    <Th>Histórico</Th>
                    <Th align="right">Débito</Th>
                    <Th align="right">Crédito</Th>
                    <Th align="right">Saldo</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {razao.linhas.map((linha, index) => (
                    <tr
                      key={`${linha.lancamento_id}-${index}`}
                      onClick={() => navigate('/contabil/lancamentos')}
                      className="cursor-pointer transition-colors odd:bg-white even:bg-slate-50/50 hover:bg-indigo-50/50"
                      title="Abrir lançamentos"
                    >
                      <td className="whitespace-nowrap px-5 py-3.5 text-sm text-slate-500 tabular-nums">
                        {formatDateBR(linha.data)}
                      </td>
                      <td className="px-5 py-3.5 text-sm text-slate-800">
                        <div className="flex items-center gap-2">
                          <span className="min-w-0 truncate">{linha.historico}</span>
                          <span className="shrink-0 text-[11px] text-slate-400">
                            #{linha.lancamento_id}
                          </span>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                        </div>
                      </td>
                      <td
                        className={cn(
                          'whitespace-nowrap px-5 py-3.5 text-right text-sm tabular-nums',
                          Number(linha.debito) > 0
                            ? 'font-medium text-rose-600'
                            : 'text-slate-300'
                        )}
                      >
                        {Number(linha.debito) > 0 ? formatBRL(linha.debito) : '—'}
                      </td>
                      <td
                        className={cn(
                          'whitespace-nowrap px-5 py-3.5 text-right text-sm tabular-nums',
                          Number(linha.credito) > 0
                            ? 'font-medium text-emerald-600'
                            : 'text-slate-300'
                        )}
                      >
                        {Number(linha.credito) > 0 ? formatBRL(linha.credito) : '—'}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right text-sm font-semibold text-slate-900 tabular-nums">
                        {formatBRL(linha.saldo_acumulado)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-200 bg-slate-50/80">
                    <td
                      colSpan={2}
                      className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500"
                    >
                      Totais do período
                    </td>
                    <td className="px-5 py-3 text-right text-sm font-bold text-rose-600 tabular-nums">
                      {formatBRL(razao.total_debitos)}
                    </td>
                    <td className="px-5 py-3 text-right text-sm font-bold text-emerald-600 tabular-nums">
                      {formatBRL(razao.total_creditos)}
                    </td>
                    <td className="px-5 py-3 text-right text-sm font-bold text-slate-900 tabular-nums">
                      {formatBRL(razao.saldo_final)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </Card>
      </div>
    </MainLayout>
  );
}
