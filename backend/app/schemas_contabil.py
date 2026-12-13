"""Schemas Pydantic do módulo contábil."""

from datetime import date, datetime
from decimal import Decimal
from enum import Enum
from typing import List, Literal, Optional

from pydantic import BaseModel, Field, field_validator

Natureza = Literal["D", "C"]
TipoPartida = Literal["D", "C"]


class GrupoConta(str, Enum):
    ATIVO_CIRCULANTE = "ATIVO_CIRCULANTE"
    ATIVO_NAO_CIRCULANTE = "ATIVO_NAO_CIRCULANTE"
    PASSIVO_CIRCULANTE = "PASSIVO_CIRCULANTE"
    PASSIVO_NAO_CIRCULANTE = "PASSIVO_NAO_CIRCULANTE"
    PATRIMONIO_LIQUIDO = "PATRIMONIO_LIQUIDO"
    RECEITA = "RECEITA"
    DESPESA = "DESPESA"


# =============================================================================
# PLANO DE CONTAS
# =============================================================================

class PlanoContasCreate(BaseModel):
    codigo: str = Field(..., max_length=20)
    nome: str = Field(..., max_length=150)
    grupo: GrupoConta
    natureza: Natureza

    @field_validator("codigo", "nome")
    @classmethod
    def nao_vazio(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Campo não pode ser vazio")
        return value


class PlanoContasRead(BaseModel):
    id: int
    codigo: str
    nome: str
    grupo: str
    natureza: str
    saldo_atual: Decimal


# =============================================================================
# LANÇAMENTOS / PARTIDAS
# =============================================================================

class PartidaCreate(BaseModel):
    conta_id: int
    tipo: TipoPartida
    valor: Decimal


class PartidaRead(BaseModel):
    id: int
    conta_id: int
    tipo: str
    valor: Decimal
    conta_codigo: str
    conta_nome: str


class LancamentoCreate(BaseModel):
    data_lancamento: date
    historico: str
    partidas: List[PartidaCreate]

    @field_validator("historico")
    @classmethod
    def historico_nao_vazio(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Histórico não pode ser vazio")
        return value


class LancamentoRead(BaseModel):
    id: int
    data_lancamento: date
    historico: str
    usuario_id: Optional[int] = None
    created_at: Optional[datetime] = None
    partidas: List[PartidaRead]


# =============================================================================
# DRE
# =============================================================================

class ContaSaldo(BaseModel):
    conta_id: int
    codigo: str
    nome: str
    saldo: Decimal


class DREResponse(BaseModel):
    receitas: List[ContaSaldo]
    despesas: List[ContaSaldo]
    total_receitas: Decimal
    total_despesas: Decimal
    resultado_liquido: Decimal
    tipo_resultado: Literal["LUCRO", "PREJUIZO"]


# =============================================================================
# BALANÇO PATRIMONIAL
# =============================================================================

class GrupoBalanco(BaseModel):
    contas: List[ContaSaldo]
    subtotal: Decimal


class BalancoPatrimonialResponse(BaseModel):
    ativo_circulante: GrupoBalanco
    ativo_nao_circulante: GrupoBalanco
    total_ativo: Decimal
    passivo_circulante: GrupoBalanco
    passivo_nao_circulante: GrupoBalanco
    total_passivo: Decimal
    patrimonio_liquido: GrupoBalanco
    total_patrimonio_liquido: Decimal
    total_passivo_e_pl: Decimal
    equilibrado: bool
    diferenca: Decimal


# =============================================================================
# INDICADORES
# =============================================================================

class IndicadoresResponse(BaseModel):
    liquidez_corrente: Optional[Decimal] = None
    liquidez_corrente_texto: str
    endividamento_geral: Decimal
    margem_liquida: Decimal
    grau_imobilizacao: Optional[Decimal] = None
    grau_imobilizacao_texto: str


# =============================================================================
# RAZÃO
# =============================================================================

class RazaoLinha(BaseModel):
    data: date
    lancamento_id: int
    historico: str
    debito: Decimal
    credito: Decimal
    saldo_acumulado: Decimal


class RazaoResponse(BaseModel):
    conta_id: int
    codigo: str
    nome: str
    grupo: str
    natureza: str
    linhas: List[RazaoLinha]
    total_debitos: Decimal
    total_creditos: Decimal
    saldo_final: Decimal


# =============================================================================
# DASHBOARD CONTÁBIL
# =============================================================================

class UltimoLancamento(BaseModel):
    id: int
    data_lancamento: date
    historico: str
    valor_total: Decimal


class DashboardContabilResponse(BaseModel):
    saldo_caixa: Decimal
    saldo_bancos: Decimal
    saldo_disponibilidades: Decimal
    total_ativo: Decimal
    total_passivo: Decimal
    total_patrimonio_liquido: Decimal
    equilibrado: bool
    total_receitas: Decimal
    total_despesas: Decimal
    resultado_liquido: Decimal
    tipo_resultado: Literal["LUCRO", "PREJUIZO"]
    indicadores: IndicadoresResponse
    ultimos_lancamentos: List[UltimoLancamento]
