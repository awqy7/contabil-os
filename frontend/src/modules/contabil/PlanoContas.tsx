import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpRight,
  FileText,
  Layers,
  Plus,
  Search,
  Wallet,
  X,
} from 'lucide-react';
import { MainLayout } from '../../components/layout/MainLayout';
import {
  Badge,
  Button,
  Card,
  ClickableRow,
  EmptyState,
  ErrorBanner,
  NatureBadge,
  PageHeader,
  TableSkeleton,
  Th,
  useToast,
} from '../../components/ui';
import {
  contabilApi,
  getApiErrorMessage,
  grupoLabel,
  type GrupoConta,
  type Natureza,
  type PlanoConta,
} from './contabilApi';
import { formatBRL, toNumber } from '../../utils/formatters';
import { cn } from '../../utils/cn';
import { normalizeText } from '../../utils/text';

const GRUPOS: GrupoConta[] = [
  'ATIVO_CIRCULANTE',
  'ATIVO_NAO_CIRCULANTE',
  'PASSIVO_CIRCULANTE',
  'PASSIVO_NAO_CIRCULANTE',
  'PATRIMONIO_LIQUIDO',
  'RECEITA',
  'DESPESA',
];

const grupoBadge: Record<
  GrupoConta,
  'indigo' | 'purple' | 'warning' | 'credit' | 'danger'
> = {
  ATIVO_CIRCULANTE: 'indigo',
  ATIVO_NAO_CIRCULANTE: 'purple',
  PASSIVO_CIRCULANTE: 'warning',
  PASSIVO_NAO_CIRCULANTE: 'warning',
  PATRIMONIO_LIQUIDO: 'purple',
  RECEITA: 'credit',
  DESPESA: 'danger',
};

const naturezaPadrao = (grupo: GrupoConta): Natureza =>
  grupo === 'ATIVO_CIRCULANTE' ||
  grupo === 'ATIVO_NAO_CIRCULANTE' ||
  grupo === 'DESPESA'
    ? 'D'
    : 'C';

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-xs">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-50 text-slate-500 ring-1 ring-inset ring-slate-100">
        {icon}
      </div>
      <div>
        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
          {label}
        </p>
        <p className="text-lg font-semibold text-slate-900 tabular-nums">{value}</p>
      </div>
    </div>
  );
}

export function PlanoContas() {
  const [contas, setContas] = useState<PlanoConta[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [busca, setBusca] = useState('');
  const [grupoFiltro, setGrupoFiltro] = useState<'TODOS' | GrupoConta>('TODOS');

  const [modalAberto, setModalAberto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [erroModal, setErroModal] = useState<string | null>(null);
  const [codigo, setCodigo] = useState('');
  const [nome, setNome] = useState('');
  const [grupo, setGrupo] = useState<GrupoConta>('ATIVO_CIRCULANTE');
  const [natureza, setNatureza] = useState<Natureza>('D');

  const navigate = useNavigate();
  const toast = useToast();

  const carregarContas = async () => {
    try {
      const lista = await contabilApi.getPlanoContas();
      setContas(lista);
      setErro(null);
    } catch (error) {
      const message = getApiErrorMessage(error);
      setErro(message);
      toast.error('Falha ao carregar o plano de contas', message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void carregarContas();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const contasFiltradas = useMemo(() => {
    const termo = normalizeText(busca.trim());
    return contas.filter((conta) => {
      const combinaGrupo = grupoFiltro === 'TODOS' || conta.grupo === grupoFiltro;
      const combinaBusca =
        !termo || normalizeText(`${conta.codigo} ${conta.nome}`).includes(termo);
      return combinaGrupo && combinaBusca;
    });
  }, [busca, contas, grupoFiltro]);

  const comSaldo = contas.filter((conta) => toNumber(conta.saldo_atual) !== 0).length;
  const gruposPresentes = new Set(contas.map((conta) => conta.grupo)).size;

  const abrirModal = () => {
    setCodigo('');
    setNome('');
    setGrupo('ATIVO_CIRCULANTE');
    setNatureza('D');
    setErroModal(null);
    setModalAberto(true);
  };

  const fecharModal = () => {
    if (submitting) return;
    setModalAberto(false);
    setErroModal(null);
  };

  const handleGrupoChange = (novoGrupo: GrupoConta) => {
    setGrupo(novoGrupo);
    setNatureza(naturezaPadrao(novoGrupo));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErroModal(null);

    if (!codigo.trim() || !nome.trim()) {
      setErroModal('Informe o código e o nome da conta.');
      return;
    }

    if (!/^\d+(\.\d+)*$/.test(codigo.trim())) {
      setErroModal('Use um código numérico com pontos, por exemplo 1.1.05.');
      return;
    }

    try {
      setSubmitting(true);
      await contabilApi.criarConta({
        codigo: codigo.trim(),
        nome: nome.trim(),
        grupo,
        natureza,
      });
      toast.success(
        'Conta criada com sucesso',
        `${codigo.trim()} · ${nome.trim()} foi adicionada ao plano de contas.`
      );
      setModalAberto(false);
      setLoading(true);
      await carregarContas();
    } catch (error) {
      const message = getApiErrorMessage(error);
      setErroModal(message);
      toast.error('Não foi possível criar a conta', message);
    } finally {
      setSubmitting(false);
    }
  };

  const limparFiltros = () => {
    setBusca('');
    setGrupoFiltro('TODOS');
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <PageHeader
          title="Plano de Contas"
          description="Estrutura contábil da empresa com saldos atualizados. Clique em uma conta para abrir o razão."
          backTo="/contabil/dashboard"
          backLabel="Voltar ao dashboard"
          actions={
            <Button onClick={abrirModal} leftIcon={<Plus className="h-4 w-4" />}>
              Nova Conta
            </Button>
          }
        />

        {erro && <ErrorBanner message={erro} />}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard
            label="Total de contas"
            value={String(contas.length)}
            icon={<FileText className="h-4 w-4" />}
          />
          <StatCard
            label="Contas com saldo"
            value={String(comSaldo)}
            icon={<Wallet className="h-4 w-4" />}
          />
          <StatCard
            label="Grupos contábeis"
            value={String(gruposPresentes)}
            icon={<Layers className="h-4 w-4" />}
          />
        </div>

        <Card padding="none" className="overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Contas Contábeis</h2>
              <p className="mt-0.5 text-sm text-slate-500">
                {contasFiltradas.length} de {contas.length} conta(s) exibida(s)
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={busca}
                  onChange={(event) => setBusca(event.target.value)}
                  placeholder="Buscar código ou nome..."
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-8 text-sm text-slate-800 transition-shadow placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:w-56"
                />
                {busca && (
                  <button
                    type="button"
                    onClick={() => setBusca('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600"
                    aria-label="Limpar busca"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <select
                value={grupoFiltro}
                onChange={(event) =>
                  setGrupoFiltro(event.target.value as 'TODOS' | GrupoConta)
                }
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 transition-shadow focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                aria-label="Filtrar por grupo"
              >
                <option value="TODOS">Todos os grupos</option>
                {GRUPOS.map((opcao) => (
                  <option key={opcao} value={opcao}>
                    {grupoLabel(opcao)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <TableSkeleton rows={6} columns={5} />
          ) : contas.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-6 w-6" />}
              title="Plano de contas vazio"
              description="Cadastre a primeira conta contábil para começar a registrar lançamentos."
              actionLabel="Criar conta"
              onAction={abrirModal}
            />
          ) : contasFiltradas.length === 0 ? (
            <EmptyState
              icon={<Search className="h-6 w-6" />}
              title="Nenhuma conta encontrada"
              description="Ajuste a busca ou o filtro de grupo para encontrar a conta desejada."
              actionLabel="Limpar filtros"
              onAction={limparFiltros}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/80">
                    <Th>Código</Th>
                    <Th>Nome da conta</Th>
                    <Th>Grupo</Th>
                    <Th align="center">Natureza</Th>
                    <Th align="right">Saldo atual</Th>
                    <Th className="w-8 px-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {contasFiltradas.map((conta, index) => (
                    <ClickableRow
                      key={conta.id}
                      onSelect={() => navigate(`/contabil/razao?conta_id=${conta.id}`)}
                      ariaLabel={`Abrir razão da conta ${conta.codigo} ${conta.nome}`}
                      className={cn(index % 2 === 1 ? 'bg-slate-50/50' : 'bg-white')}
                    >
                      <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-semibold text-slate-500 tabular-nums">
                        {conta.codigo}
                      </td>
                      <td className="px-5 py-3.5 text-sm text-slate-800">
                        <span className="transition-colors group-hover:text-indigo-600">
                          {conta.nome}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <Badge variant={grupoBadge[conta.grupo]}>
                          {grupoLabel(conta.grupo)}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <NatureBadge natureza={conta.natureza} />
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right text-sm font-semibold text-slate-900 tabular-nums">
                        {formatBRL(conta.saldo_atual)}
                      </td>
                      <td className="pr-3">
                        <ArrowUpRight className="ml-auto h-3.5 w-3.5 text-slate-300 group-hover:text-indigo-500" />
                      </td>
                    </ClickableRow>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      {modalAberto && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) fecharModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="nova-conta-titulo"
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-[palette-in_160ms_ease-out]"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-100">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <h2 id="nova-conta-titulo" className="text-base font-semibold text-slate-900">
                    Nova Conta Contábil
                  </h2>
                  <p className="text-xs text-slate-500">
                    Defina o código, o grupo e a natureza da conta.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={fecharModal}
                className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                aria-label="Fechar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-5">
              {erroModal && (
                <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>{erroModal}</p>
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-500">
                    Código
                  </label>
                  <input
                    type="text"
                    value={codigo}
                    onChange={(event) => setCodigo(event.target.value)}
                    placeholder="1.1.05"
                    autoFocus
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-800 tabular-nums transition-shadow placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <div className="col-span-2">
                  <label className="mb-1.5 block text-xs font-medium text-slate-500">
                    Nome
                  </label>
                  <input
                    type="text"
                    value={nome}
                    onChange={(event) => setNome(event.target.value)}
                    placeholder="Aplicações Financeiras"
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 transition-shadow placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-500">
                  Grupo
                </label>
                <select
                  value={grupo}
                  onChange={(event) => handleGrupoChange(event.target.value as GrupoConta)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 transition-shadow focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  {GRUPOS.map((opcao) => (
                    <option key={opcao} value={opcao}>
                      {grupoLabel(opcao)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-500">
                  Natureza
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNatureza('D')}
                    className={cn(
                      'flex h-10 items-center justify-center gap-2 rounded-lg border text-sm font-medium transition-colors',
                      natureza === 'D'
                        ? 'border-rose-200 bg-rose-50 text-rose-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    )}
                    aria-pressed={natureza === 'D'}
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded bg-rose-100 text-[11px] font-bold text-rose-700">
                      D
                    </span>
                    Devedora
                  </button>
                  <button
                    type="button"
                    onClick={() => setNatureza('C')}
                    className={cn(
                      'flex h-10 items-center justify-center gap-2 rounded-lg border text-sm font-medium transition-colors',
                      natureza === 'C'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    )}
                    aria-pressed={natureza === 'C'}
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded bg-emerald-100 text-[11px] font-bold text-emerald-700">
                      C
                    </span>
                    Credora
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <Button type="button" variant="secondary" onClick={fecharModal}>
                  Cancelar
                </Button>
                <Button type="submit" loading={submitting}>
                  Salvar conta
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </MainLayout>
  );
}
