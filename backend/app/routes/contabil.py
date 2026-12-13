"""Rotas do módulo contábil (prefixo /api/contabil)."""

from datetime import date
from decimal import Decimal
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db import get_session
from app.dependencies import get_current_user, require_permission
from app.models import User
from app.schemas_contabil import (
    BalancoPatrimonialResponse,
    DashboardContabilResponse,
    DREResponse,
    IndicadoresResponse,
    LancamentoCreate,
    LancamentoRead,
    PlanoContasCreate,
    PlanoContasRead,
    RazaoResponse,
)
from app.services import contabil_service

router = APIRouter()


# =============================================================================
# PLANO DE CONTAS
# =============================================================================

@router.get("/plano-contas", response_model=List[PlanoContasRead])
def listar_plano_contas(
    session: Session = Depends(get_session),
    _: bool = Depends(require_permission("contabil:read")),
):
    """Lista o plano de contas com o saldo atual de cada conta."""
    empresa = contabil_service.obter_empresa(session)
    return contabil_service.listar_plano_contas(session, empresa.id)


@router.post("/plano-contas", response_model=PlanoContasRead, status_code=201)
def criar_conta_contabil(
    payload: PlanoContasCreate,
    session: Session = Depends(get_session),
    _: bool = Depends(require_permission("contabil:create")),
):
    """Cadastra uma nova conta contábil."""
    empresa = contabil_service.obter_empresa(session)
    conta = contabil_service.criar_conta(session, empresa.id, payload)
    return {
        "id": conta.id,
        "codigo": conta.codigo,
        "nome": conta.nome,
        "grupo": conta.grupo,
        "natureza": conta.natureza,
        "saldo_atual": Decimal("0.00"),
    }


# =============================================================================
# LANÇAMENTOS
# =============================================================================

@router.get("/lancamentos", response_model=List[LancamentoRead])
def listar_lancamentos(
    session: Session = Depends(get_session),
    _: bool = Depends(require_permission("contabil:read")),
):
    """Lista os lançamentos com suas partidas detalhadas."""
    empresa = contabil_service.obter_empresa(session)
    return contabil_service.listar_lancamentos(session, empresa.id)


@router.post("/lancamentos", response_model=LancamentoRead, status_code=201)
def criar_lancamento(
    payload: LancamentoCreate,
    session: Session = Depends(get_session),
    usuario: User = Depends(get_current_user),
    _: bool = Depends(require_permission("contabil:create")),
):
    """Registra um lançamento contábil balanceado."""
    empresa = contabil_service.obter_empresa(session)

    try:
        lancamento = contabil_service.criar_lancamento(
            session,
            empresa.id,
            payload,
            usuario_id=usuario.id,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return contabil_service.serializar_lancamento(lancamento)


# =============================================================================
# DRE
# =============================================================================

@router.get("/dre", response_model=DREResponse)
def obter_dre(
    data_inicio: Optional[date] = None,
    data_fim: Optional[date] = None,
    session: Session = Depends(get_session),
    _: bool = Depends(require_permission("contabil:read")),
):
    """Demonstração do Resultado do Exercício por período."""
    empresa = contabil_service.obter_empresa(session)
    return contabil_service.montar_dre(
        session,
        empresa.id,
        data_inicio=data_inicio,
        data_fim=data_fim,
    )


# =============================================================================
# BALANÇO PATRIMONIAL
# =============================================================================

@router.get("/balanco-patrimonial", response_model=BalancoPatrimonialResponse)
def obter_balanco_patrimonial(
    session: Session = Depends(get_session),
    _: bool = Depends(require_permission("contabil:read")),
):
    """Balanço patrimonial com fechamento automático da equação fundamental."""
    empresa = contabil_service.obter_empresa(session)
    return contabil_service.montar_balanco(session, empresa.id)


# =============================================================================
# INDICADORES
# =============================================================================

@router.get("/indicadores", response_model=IndicadoresResponse)
def obter_indicadores(
    session: Session = Depends(get_session),
    _: bool = Depends(require_permission("contabil:read")),
):
    """Indicadores financeiros calculados a partir do balanço e da DRE."""
    empresa = contabil_service.obter_empresa(session)
    balanco = contabil_service.montar_balanco(session, empresa.id)
    dre = contabil_service.montar_dre(session, empresa.id)
    return contabil_service.montar_indicadores(balanco, dre)


# =============================================================================
# RAZÃO
# =============================================================================

@router.get("/razao/{conta_id}", response_model=RazaoResponse)
def obter_razao(
    conta_id: int,
    data_inicio: Optional[date] = None,
    data_fim: Optional[date] = None,
    session: Session = Depends(get_session),
    _: bool = Depends(require_permission("contabil:read")),
):
    """Livro razão de uma conta com saldo acumulado linha a linha."""
    return contabil_service.montar_razao(
        session,
        conta_id,
        data_inicio=data_inicio,
        data_fim=data_fim,
    )


# =============================================================================
# DASHBOARD
# =============================================================================

@router.get("/dashboard", response_model=DashboardContabilResponse)
def obter_dashboard(
    session: Session = Depends(get_session),
    _: bool = Depends(require_permission("contabil:read")),
):
    """Consolida os principais números contábeis em uma única resposta."""
    empresa = contabil_service.obter_empresa(session)
    return contabil_service.montar_dashboard(session, empresa.id)
