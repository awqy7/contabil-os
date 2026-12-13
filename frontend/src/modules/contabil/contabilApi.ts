import { isAxiosError } from 'axios';
import api from '../../services/api';

export type Money = number | string;
export type Natureza = 'D' | 'C';
export type GrupoConta =
  | 'ATIVO_CIRCULANTE'
  | 'ATIVO_NAO_CIRCULANTE'
  | 'PASSIVO_CIRCULANTE'
  | 'PASSIVO_NAO_CIRCULANTE'
  | 'PATRIMONIO_LIQUIDO'
  | 'RECEITA'
  | 'DESPESA';

export interface PlanoConta {
  id: number;
  codigo: string;
  nome: string;
  grupo: GrupoConta;
  natureza: Natureza;
  saldo_atual: Money;
}

export interface NovaContaPayload {
  codigo: string;
  nome: string;
  grupo: GrupoConta;
  natureza: Natureza;
}

export interface Partida {
  id: number;
  conta_id: number;
  tipo: Natureza;
  valor: Money;
  conta_codigo: string;
  conta_nome: string;
}

export interface Lancamento {
  id: number;
  data_lancamento: string;
  historico: string;
  usuario_id?: number | null;
  created_at?: string | null;
  partidas: Partida[];
}

export interface NovaPartidaPayload {
  conta_id: number;
  tipo: Natureza;
  valor: number;
}

export interface NovoLancamentoPayload {
  data_lancamento: string;
  historico: string;
  partidas: NovaPartidaPayload[];
}

export interface ContaSaldo {
  conta_id: number;
  codigo: string;
  nome: string;
  saldo: Money;
}

export interface DRE {
  receitas: ContaSaldo[];
  despesas: ContaSaldo[];
  total_receitas: Money;
  total_despesas: Money;
  resultado_liquido: Money;
  tipo_resultado: 'LUCRO' | 'PREJUIZO';
}

export interface GrupoBalanco {
  contas: ContaSaldo[];
  subtotal: Money;
}

export interface BalancoPatrimonial {
  ativo_circulante: GrupoBalanco;
  ativo_nao_circulante: GrupoBalanco;
  total_ativo: Money;
  passivo_circulante: GrupoBalanco;
  passivo_nao_circulante: GrupoBalanco;
  total_passivo: Money;
  patrimonio_liquido: GrupoBalanco;
  total_patrimonio_liquido: Money;
  total_passivo_e_pl: Money;
  equilibrado: boolean;
  diferenca: Money;
}

export interface Indicadores {
  liquidez_corrente: Money | null;
  liquidez_corrente_texto: string;
  endividamento_geral: Money;
  margem_liquida: Money;
  grau_imobilizacao: Money | null;
  grau_imobilizacao_texto: string;
}

export interface RazaoLinha {
  data: string;
  lancamento_id: number;
  historico: string;
  debito: Money;
  credito: Money;
  saldo_acumulado: Money;
}

export interface RazaoConta {
  conta_id: number;
  codigo: string;
  nome: string;
  grupo: GrupoConta;
  natureza: Natureza;
  linhas: RazaoLinha[];
  total_debitos: Money;
  total_creditos: Money;
  saldo_final: Money;
}

export interface UltimoLancamento {
  id: number;
  data_lancamento: string;
  historico: string;
  valor_total: Money;
}

export interface DashboardContabil {
  saldo_caixa: Money;
  saldo_bancos: Money;
  saldo_disponibilidades: Money;
  total_ativo: Money;
  total_passivo: Money;
  total_patrimonio_liquido: Money;
  equilibrado: boolean;
  total_receitas: Money;
  total_despesas: Money;
  resultado_liquido: Money;
  tipo_resultado: 'LUCRO' | 'PREJUIZO';
  indicadores: Indicadores;
  ultimos_lancamentos: UltimoLancamento[];
}

export interface PeriodoParams {
  data_inicio?: string;
  data_fim?: string;
}

export const contabilApi = {
  getPlanoContas: async (): Promise<PlanoConta[]> => {
    const response = await api.get<PlanoConta[]>('/api/contabil/plano-contas');
    return response.data;
  },

  criarConta: async (payload: NovaContaPayload): Promise<PlanoConta> => {
    const response = await api.post<PlanoConta>('/api/contabil/plano-contas', payload);
    return response.data;
  },

  getLancamentos: async (): Promise<Lancamento[]> => {
    const response = await api.get<Lancamento[]>('/api/contabil/lancamentos');
    return response.data;
  },

  criarLancamento: async (payload: NovoLancamentoPayload): Promise<Lancamento> => {
    const response = await api.post<Lancamento>('/api/contabil/lancamentos', payload);
    return response.data;
  },

  getDre: async (params?: PeriodoParams): Promise<DRE> => {
    const response = await api.get<DRE>('/api/contabil/dre', { params });
    return response.data;
  },

  getBalanco: async (): Promise<BalancoPatrimonial> => {
    const response = await api.get<BalancoPatrimonial>('/api/contabil/balanco-patrimonial');
    return response.data;
  },

  getRazao: async (contaId: number, params?: PeriodoParams): Promise<RazaoConta> => {
    const response = await api.get<RazaoConta>(`/api/contabil/razao/${contaId}`, { params });
    return response.data;
  },

  getDashboard: async (): Promise<DashboardContabil> => {
    const response = await api.get<DashboardContabil>('/api/contabil/dashboard');
    return response.data;
  },
};

export { toNumber } from '../../utils/formatters';

export function grupoLabel(grupo: string): string {
  const labels: Record<string, string> = {
    ATIVO_CIRCULANTE: 'Ativo Circulante',
    ATIVO_NAO_CIRCULANTE: 'Ativo Não Circulante',
    PASSIVO_CIRCULANTE: 'Passivo Circulante',
    PASSIVO_NAO_CIRCULANTE: 'Passivo Não Circulante',
    PATRIMONIO_LIQUIDO: 'Patrimônio Líquido',
    RECEITA: 'Receita',
    DESPESA: 'Despesa',
  };
  return labels[grupo] ?? grupo;
}

export function getApiErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === 'string' && detail.trim()) {
      return detail;
    }
    if (Array.isArray(detail)) {
      return detail
        .map((item) => (typeof item?.msg === 'string' ? item.msg : JSON.stringify(item)))
        .join(' ');
    }
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'Erro inesperado ao processar a requisição.';
}
