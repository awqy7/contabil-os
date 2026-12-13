import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Keyboard,
  Package,
  Plus,
  Receipt,
  ShoppingCart,
  Truck,
  Zap,
} from 'lucide-react';
import { MainLayout } from '../../components/layout/MainLayout';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ErrorBanner,
  PageHeader,
  TableSkeleton,
  Th,
  inputClass,
  useToast,
} from '../../components/ui';
import { AccountCombobox } from './AccountCombobox';
import { BalanceMeter } from './lancamentos/BalanceMeter';
import { PartidaRow } from './lancamentos/PartidaRow';
import type { PartidaForm } from './lancamentos/types';
import {
  contabilApi,
  getApiErrorMessage,
  type Lancamento,
  type PlanoConta,
} from './contabilApi';
import { formatBRL, formatDateBR, todayISO, toNumber } from '../../utils/formatters';

interface Preset {
  label: string;
  historico: string;
  debito: string;
  credito: string;
  icon: typeof ShoppingCart;
}

const presets: Preset[] = [
  {
    label: 'Venda à Vista',
    historico: 'Venda de mercadorias à vista',
    debito: '1.1.01',
    credito: '4.1.01',
    icon: ShoppingCart,
  },
  {
    label: 'Compra / CMV à Vista',
    historico: 'Custo de mercadoria vendida / compra à vista',
    debito: '5.1.01',
    credito: '1.1.01',
    icon: Package,
  },
  {
    label: 'Compra de Estoque',
    historico: 'Aquisição de mercadorias para estoque',
    debito: '1.1.04',
    credito: '1.1.01',
    icon: Truck,
  },
  {
    label: 'Despesa Operacional',
    historico: 'Pagamento de despesa operacional',
    debito: '5.1.02',
    credito: '1.1.01',
    icon: Receipt,
  },
];

const partidasIniciais = (): PartidaForm[] => [
  { conta_id: '', tipo: 'D', valor: '' },
  { conta_id: '', tipo: 'C', valor: '' },
];

export function LancamentosContabeis() {
  const [planoContas, setPlanoContas] = useState<PlanoConta[]>([]);
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([]);
  const [dataLancamento, setDataLancamento] = useState(todayISO());
  const [historico, setHistorico] = useState('');
  const [partidas, setPartidas] = useState<PartidaForm[]>(partidasIniciais);
  const [segundaEditada, setSegundaEditada] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const formRef = useRef<HTMLFormElement>(null);
  const toast = useToast();

  useEffect(() => {
    void carregarDados();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (loading) return;
    const timer = window.setTimeout(() => {
      document.getElementById('valor-partida-0')?.focus();
    }, 120);
    return () => window.clearTimeout(timer);
  }, [loading, searchParams]);

  const carregarDados = async () => {
    try {
      const [contas, lista] = await Promise.all([
        contabilApi.getPlanoContas(),
        contabilApi.getLancamentos(),
      ]);
      setPlanoContas(contas);
      setLancamentos(lista);
      setErro(null);
    } catch (error) {
      const message = getApiErrorMessage(error);
      setErro(message);
      toast.error('Falha ao carregar lançamentos', message);
    } finally {
      setLoading(false);
    }
  };

  const atualizarPartida = (index: number, campo: keyof PartidaForm, valor: string) => {
    setPartidas((atuais) =>
      atuais.map((partida, posicao) =>
        posicao === index ? { ...partida, [campo]: valor } : partida
      )
    );
  };

  // Espelha o valor da primeira partida na segunda até a segunda ser editada.
  const atualizarValor = (index: number, valor: string) => {
    if (index > 0) setSegundaEditada(true);
    setPartidas((atuais) => {
      const proximas = atuais.map((partida, posicao) =>
        posicao === index ? { ...partida, valor } : partida
      );
      if (index === 0 && !segundaEditada && proximas.length >= 2) {
        proximas[1] = { ...proximas[1], valor };
      }
      return proximas;
    });
  };

  const adicionarPartida = () => {
    setSegundaEditada(true);
    setPartidas((atuais) => [...atuais, { conta_id: '', tipo: 'D', valor: '' }]);
  };

  const removerPartida = (index: number) => {
    if (partidas.length <= 2) return;
    setPartidas((atuais) => atuais.filter((_, posicao) => posicao !== index));
  };

  const aplicarPreset = (preset: Preset) => {
    const debito = planoContas.find((conta) => conta.codigo === preset.debito);
    const credito = planoContas.find((conta) => conta.codigo === preset.credito);

    if (!debito || !credito) {
      toast.warning(
        'Contas padrão não encontradas',
        `O plano de contas atual não possui ${preset.debito} ou ${preset.credito}.`
      );
      return;
    }

    setHistorico(preset.historico);
    setPartidas([
      { conta_id: String(debito.id), tipo: 'D', valor: '' },
      { conta_id: String(credito.id), tipo: 'C', valor: '' },
    ]);
    setSegundaEditada(false);
    setErro(null);

    window.setTimeout(() => {
      document.getElementById('valor-partida-0')?.focus();
    }, 60);
  };

  const totalDebitos = partidas
    .filter((partida) => partida.tipo === 'D')
    .reduce((total, partida) => total + toNumber(partida.valor), 0);

  const totalCreditos = partidas
    .filter((partida) => partida.tipo === 'C')
    .reduce((total, partida) => total + toNumber(partida.valor), 0);

  const handleSubmit = async (event?: FormEvent) => {
    event?.preventDefault();
    setErro(null);

    if (!historico.trim()) {
      const message = 'Informe o histórico do lançamento.';
      setErro(message);
      toast.warning('Histórico obrigatório', message);
      return;
    }

    if (partidas.some((partida) => !partida.conta_id)) {
      const message = 'Selecione a conta contábil em todas as partidas.';
      setErro(message);
      toast.warning('Conta obrigatória', message);
      return;
    }

    try {
      setSubmitting(true);
      await contabilApi.criarLancamento({
        data_lancamento: dataLancamento,
        historico: historico.trim(),
        partidas: partidas.map((partida) => ({
          conta_id: Number(partida.conta_id),
          tipo: partida.tipo,
          valor: toNumber(partida.valor),
        })),
      });

      toast.success(
        'Lançamento registrado',
        'As partidas foram contabilizadas e os saldos atualizados.'
      );
      setHistorico('');
      setDataLancamento(todayISO());
      setPartidas(partidasIniciais());
      setSegundaEditada(false);
      await carregarDados();
    } catch (error) {
      const message = getApiErrorMessage(error);
      setErro(message);
      toast.error('Lançamento bloqueado', message);
    } finally {
      setSubmitting(false);
    }
  };

  const totalLancamento = (lancamento: Lancamento) =>
    lancamento.partidas
      .filter((partida) => partida.tipo === 'D')
      .reduce((total, partida) => total + toNumber(partida.valor), 0);

  return (
    <MainLayout>
      <div className="space-y-6">
        <PageHeader
          title="Novo Lançamento Contábil"
          description="Registre partidas dobradas com validação de balanceamento em tempo real."
          backTo="/contabil/dashboard"
          backLabel="Voltar ao dashboard"
        />

        {erro && <ErrorBanner title="Não foi possível registrar o lançamento" message={erro} />}

        <form
          ref={formRef}
          onSubmit={handleSubmit}
          onKeyDown={(event) => {
            if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
              event.preventDefault();
              formRef.current?.requestSubmit();
            }
          }}
          className="space-y-5"
        >
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                  <Zap className="h-4 w-4 text-indigo-600" />
                  Modelos rápidos
                </h2>
                <p className="mt-0.5 text-sm text-slate-500">
                  Preencha as contas e o histórico com um clique. Depois informe o valor.
                </p>
              </div>
              <Badge variant="indigo">1 clique</Badge>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {presets.map((preset) => {
                const Icon = preset.icon;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => aplicarPreset(preset)}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 shadow-xs transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </Card>

          <Card className="space-y-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-500">
                  Data do lançamento
                </label>
                <input
                  type="date"
                  value={dataLancamento}
                  onChange={(event) => setDataLancamento(event.target.value)}
                  className={inputClass}
                  required
                />
              </div>
              <div className="md:col-span-2">
                <label className="mb-1.5 block text-xs font-medium text-slate-500">
                  Histórico
                </label>
                <input
                  type="text"
                  value={historico}
                  onChange={(event) => setHistorico(event.target.value)}
                  placeholder="Ex.: Venda de mercadorias à vista"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Partidas</h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Débitos em rosa, créditos em verde. Mínimo de 2 partidas.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={adicionarPartida}
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                >
                  Adicionar partida
                </Button>
              </div>

              {partidas.map((partida, index) => (
                <PartidaRow
                  key={index}
                  partida={partida}
                  index={index}
                  planoContas={planoContas}
                  canRemove={partidas.length > 2}
                  onChangeConta={(contaId) => atualizarPartida(index, 'conta_id', contaId)}
                  onChangeTipo={(tipo) => atualizarPartida(index, 'tipo', tipo)}
                  onChangeValor={(valor) => atualizarValor(index, valor)}
                  onRemove={() => removerPartida(index)}
                />
              ))}
            </div>

            <BalanceMeter totalDebitos={totalDebitos} totalCreditos={totalCreditos} />

            <div className="flex flex-col items-start justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
              <p className="flex items-center gap-1.5 text-xs text-slate-400">
                <Keyboard className="h-3.5 w-3.5" />
                O botão permanece ativo mesmo desbalanceado. A API valida e devolve o motivo.
              </p>
              <div className="flex w-full items-center gap-2 sm:w-auto">
                <span className="hidden text-[11px] text-slate-400 sm:inline">
                  Ctrl + Enter
                </span>
                <Button
                  type="submit"
                  loading={submitting}
                  className="w-full sm:w-auto"
                  leftIcon={!submitting ? <ArrowRight className="h-4 w-4" /> : undefined}
                >
                  Registrar Lançamento
                </Button>
              </div>
            </div>
          </Card>
        </form>

        <Card padding="none" className="overflow-hidden">
          <CardHeader
            title="Lançamentos registrados"
            description="Histórico com todas as partidas que compõem cada lançamento."
            actions={<Badge variant="neutral">{lancamentos.length} lançamento(s)</Badge>}
            className="border-b border-slate-100 px-5 py-4"
          />

          {loading ? (
            <TableSkeleton rows={4} columns={4} />
          ) : lancamentos.length === 0 ? (
            <EmptyState
              title="Nenhum lançamento registrado"
              description="As contas começam com saldo R$ 0,00. Use um modelo rápido acima para criar o primeiro lançamento."
              actionLabel="Criar primeiro lançamento"
              onAction={() => document.getElementById('valor-partida-0')?.focus()}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/80">
                    <Th>Data</Th>
                    <Th>Histórico</Th>
                    <Th>Partidas</Th>
                    <Th align="right">Valor</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lancamentos.map((lancamento) => (
                    <tr
                      key={lancamento.id}
                      className="align-top transition-colors hover:bg-slate-50/60"
                    >
                      <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-500 tabular-nums">
                        {formatDateBR(lancamento.data_lancamento)}
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-800">
                        {lancamento.historico}
                        <p className="mt-1 text-[11px] text-slate-400">#{lancamento.id}</p>
                      </td>
                      <td className="px-5 py-4">
                        <div className="space-y-1.5">
                          {lancamento.partidas.map((partida) => (
                            <div
                              key={partida.id}
                              className="flex flex-wrap items-center gap-2 text-xs"
                            >
                              <Badge
                                variant={partida.tipo === 'D' ? 'debit' : 'credit'}
                                className="w-5 justify-center px-1"
                              >
                                {partida.tipo}
                              </Badge>
                              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                                {partida.conta_codigo}
                              </span>
                              <span className="text-slate-600">{partida.conta_nome}</span>
                              <span className="font-medium text-slate-800 tabular-nums">
                                {formatBRL(partida.valor)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right text-sm font-semibold text-slate-900 tabular-nums">
                        {formatBRL(totalLancamento(lancamento))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </MainLayout>
  );
}
