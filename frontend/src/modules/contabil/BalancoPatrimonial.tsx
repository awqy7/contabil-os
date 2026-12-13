import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Landmark,
  Printer,
  Scale,
  Wallet,
} from 'lucide-react';
import { MainLayout } from '../../components/layout/MainLayout';
import {
  Badge,
  Button,
  Card,
  CardSkeleton,
  ClickableRow,
  ErrorBanner,
  PageHeader,
  useToast,
} from '../../components/ui';
import {
  contabilApi,
  getApiErrorMessage,
  type BalancoPatrimonial as BalancoTipo,
  type GrupoBalanco,
} from './contabilApi';
import { formatBRL, todayISO, formatDateBR } from '../../utils/formatters';
import { cn } from '../../utils/cn';

interface GrupoConfig {
  headerClass: string;
  dotClass: string;
}

const configuracoes: Record<string, GrupoConfig> = {
  ativoCirculante: {
    headerClass: 'bg-indigo-50/80 text-indigo-900',
    dotClass: 'bg-indigo-500',
  },
  ativoNaoCirculante: {
    headerClass: 'bg-violet-50/80 text-violet-900',
    dotClass: 'bg-violet-500',
  },
  passivoCirculante: {
    headerClass: 'bg-amber-50/80 text-amber-900',
    dotClass: 'bg-amber-500',
  },
  passivoNaoCirculante: {
    headerClass: 'bg-orange-50/80 text-orange-900',
    dotClass: 'bg-orange-500',
  },
  patrimonioLiquido: {
    headerClass: 'bg-emerald-50/80 text-emerald-900',
    dotClass: 'bg-emerald-500',
  },
};

function GrupoBalancoTabela({
  titulo,
  grupo,
  config,
  onAbrirConta,
}: {
  titulo: string;
  grupo: GrupoBalanco;
  config: GrupoConfig;
  onAbrirConta: (contaId: number) => void;
}) {
  return (
    <Card padding="none" className="overflow-hidden print-card">
      <div
        className={cn(
          'flex items-center justify-between gap-3 border-b border-slate-200/70 px-4 py-3',
          config.headerClass
        )}
      >
        <div className="flex items-center gap-2">
          <span className={cn('h-2 w-2 rounded-full', config.dotClass)} />
          <h3 className="text-sm font-semibold">{titulo}</h3>
        </div>
        <span className="text-xs font-semibold tabular-nums">
          {formatBRL(grupo.subtotal)}
        </span>
      </div>

      <table className="w-full">
        <tbody className="divide-y divide-slate-100">
          {grupo.contas.length === 0 ? (
            <tr>
              <td className="px-4 py-5 text-center text-sm text-slate-400">
                Sem contas neste grupo
              </td>
            </tr>
          ) : (
            grupo.contas.map((conta, index) => (
              <ClickableRow
                key={conta.conta_id}
                onSelect={() => onAbrirConta(conta.conta_id)}
                ariaLabel={`Abrir razão da conta ${conta.codigo} ${conta.nome}`}
                className={cn(index % 2 === 1 ? 'bg-slate-50/60' : 'bg-white')}
              >
                <td className="w-[76px] whitespace-nowrap px-4 py-2.5 font-mono text-xs font-medium text-slate-400 tabular-nums">
                  {conta.codigo}
                </td>
                <td className="px-2 py-2.5 text-sm text-slate-700">
                  <span className="transition-colors group-hover:text-indigo-600">
                    {conta.nome}
                  </span>
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right text-sm font-medium text-slate-900 tabular-nums">
                  {formatBRL(conta.saldo)}
                </td>
                <td className="w-8 pr-3 text-right">
                  <ArrowUpRight className="ml-auto h-3.5 w-3.5 text-slate-300" />
                </td>
              </ClickableRow>
            ))
          )}
        </tbody>
      </table>
    </Card>
  );
}

function TotalCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: string;
  icon: ReactNode;
  tone: 'indigo' | 'violet';
}) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-4 rounded-xl border-2 p-4 shadow-xs',
        tone === 'indigo'
          ? 'border-indigo-100 bg-indigo-50/60'
          : 'border-violet-100 bg-violet-50/60'
      )}
    >
      <div>
        <p
          className={cn(
            'text-[11px] font-semibold uppercase tracking-wide',
            tone === 'indigo' ? 'text-indigo-500' : 'text-violet-500'
          )}
        >
          {label}
        </p>
        <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">{value}</p>
      </div>
      <div
        className={cn(
          'flex h-10 w-10 items-center justify-center rounded-lg bg-white shadow-xs',
          tone === 'indigo' ? 'text-indigo-600' : 'text-violet-600'
        )}
      >
        {icon}
      </div>
    </div>
  );
}

export function BalancoPatrimonial() {
  const [balanco, setBalanco] = useState<BalancoTipo | null>(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const navigate = useNavigate();
  const toast = useToast();

  useEffect(() => {
    let active = true;

    contabilApi
      .getBalanco()
      .then((dados) => {
        if (active) setBalanco(dados);
      })
      .catch((error) => {
        if (!active) return;
        const message = getApiErrorMessage(error);
        setErro(message);
        toast.error('Falha ao carregar o balanço', message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const abrirConta = (contaId: number) => {
    navigate(`/contabil/razao?conta_id=${contaId}`);
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <PageHeader
          title="Balanço Patrimonial"
          description={`Posição patrimonial em ${formatDateBR(todayISO())}. Clique em uma conta para abrir o livro razão.`}
          backTo="/contabil/dashboard"
          backLabel="Voltar ao dashboard"
          actions={
            <>
              <Button
                variant="secondary"
                onClick={() => navigate('/contabil/dre')}
                leftIcon={<Scale className="h-4 w-4" />}
              >
                Ver DRE
              </Button>
              <Button
                variant="secondary"
                onClick={() => window.print()}
                leftIcon={<Printer className="h-4 w-4" />}
              >
                Imprimir
              </Button>
            </>
          }
        />

        {erro && <ErrorBanner message={erro} />}

        {loading ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </div>
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <CardSkeleton />
              <CardSkeleton />
            </div>
          </div>
        ) : balanco ? (
          <>
            <div
              className={cn(
                'overflow-hidden rounded-2xl border bg-white shadow-xs print-card',
                balanco.equilibrado ? 'border-emerald-200' : 'border-rose-200'
              )}
            >
              <div
                className={cn(
                  'flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5',
                  balanco.equilibrado
                    ? 'border-emerald-100 bg-emerald-50/70'
                    : 'border-rose-100 bg-rose-50/70'
                )}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-lg bg-white shadow-xs',
                      balanco.equilibrado ? 'text-emerald-600' : 'text-rose-600'
                    )}
                  >
                    {balanco.equilibrado ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <AlertTriangle className="h-4 w-4" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Equação patrimonial
                    </p>
                    <p className="text-xs text-slate-500">
                      Ativo = Passivo + Patrimônio Líquido
                    </p>
                  </div>
                </div>
                <Badge variant={balanco.equilibrado ? 'success' : 'danger'}>
                  {balanco.equilibrado ? (
                    <>
                      <CheckCircle2 className="h-3 w-3" /> Balanceado
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-3 w-3" /> Diferença de{' '}
                      {formatBRL(balanco.diferenca)}
                    </>
                  )}
                </Badge>
              </div>

              <div className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                <div className="p-5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-indigo-500">
                    Ativo total
                  </p>
                  <p className="mt-1.5 text-2xl font-semibold text-slate-900 tabular-nums">
                    {formatBRL(balanco.total_ativo)}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">Bens e direitos</p>
                </div>
                <div className="p-5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-600">
                    Passivo total
                  </p>
                  <p className="mt-1.5 text-2xl font-semibold text-slate-900 tabular-nums">
                    {formatBRL(balanco.total_passivo)}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">Obrigações com terceiros</p>
                </div>
                <div className="p-5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-600">
                    Patrimônio líquido
                  </p>
                  <p className="mt-1.5 text-2xl font-semibold text-slate-900 tabular-nums">
                    {formatBRL(balanco.total_patrimonio_liquido)}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Capital próprio e resultados
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 print:grid-cols-2 lg:grid-cols-2">
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Wallet className="h-4 w-4 text-indigo-600" />
                  <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                    Ativo
                  </h2>
                </div>

                <GrupoBalancoTabela
                  titulo="Ativo Circulante"
                  grupo={balanco.ativo_circulante}
                  config={configuracoes.ativoCirculante}
                  onAbrirConta={abrirConta}
                />
                <GrupoBalancoTabela
                  titulo="Ativo Não Circulante"
                  grupo={balanco.ativo_nao_circulante}
                  config={configuracoes.ativoNaoCirculante}
                  onAbrirConta={abrirConta}
                />

                <TotalCard
                  label="Total do Ativo"
                  value={formatBRL(balanco.total_ativo)}
                  icon={<Wallet className="h-5 w-5" />}
                  tone="indigo"
                />
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Landmark className="h-4 w-4 text-amber-600" />
                  <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                    Passivo e Patrimônio Líquido
                  </h2>
                </div>

                <GrupoBalancoTabela
                  titulo="Passivo Circulante"
                  grupo={balanco.passivo_circulante}
                  config={configuracoes.passivoCirculante}
                  onAbrirConta={abrirConta}
                />
                <GrupoBalancoTabela
                  titulo="Passivo Não Circulante"
                  grupo={balanco.passivo_nao_circulante}
                  config={configuracoes.passivoNaoCirculante}
                  onAbrirConta={abrirConta}
                />
                <GrupoBalancoTabela
                  titulo="Patrimônio Líquido"
                  grupo={balanco.patrimonio_liquido}
                  config={configuracoes.patrimonioLiquido}
                  onAbrirConta={abrirConta}
                />

                <TotalCard
                  label="Total do Passivo + PL"
                  value={formatBRL(balanco.total_passivo_e_pl)}
                  icon={<Landmark className="h-5 w-5" />}
                  tone="violet"
                />
              </div>
            </div>

            <p className="text-center text-[11px] text-slate-400 print:mt-4">
              Balanço gerado em {formatDateBR(todayISO())} · valores expressos em Reais (R$).
            </p>
          </>
        ) : null}
      </div>
    </MainLayout>
  );
}
