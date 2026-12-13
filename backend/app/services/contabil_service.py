"""Regras de negócio do módulo contábil.

Toda aritmética monetária é feita com decimal.Decimal. Os valores são
persistidos em colunas Numeric(15, 2).
"""

from datetime import date
from decimal import Decimal, ROUND_HALF_UP
from typing import Dict, List, Optional, Tuple

from fastapi import HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session, selectinload

from app.models_contabil import Empresa, Lancamento, Partida, PlanoContas

ZERO = Decimal("0.00")
CENTAVO = Decimal("0.01")


def to_decimal(value) -> Decimal:
    """Converte qualquer valor numérico/None em Decimal com 2 casas."""
    if value is None:
        return ZERO
    if isinstance(value, Decimal):
        return value.quantize(CENTAVO, rounding=ROUND_HALF_UP)
    return Decimal(str(value)).quantize(CENTAVO, rounding=ROUND_HALF_UP)


def arredondar(value: Decimal) -> Decimal:
    return to_decimal(value)


def obter_empresa(db: Session, empresa_id: Optional[int] = None) -> Empresa:
    if empresa_id is not None:
        empresa = db.query(Empresa).filter(Empresa.id == empresa_id).first()
    else:
        empresa = db.query(Empresa).order_by(Empresa.id.asc()).first()

    if not empresa:
        raise HTTPException(status_code=404, detail="Nenhuma empresa cadastrada")
    return empresa


# =============================================================================
# SALDOS
# =============================================================================

def _saldos_por_conta(
    db: Session,
    empresa_id: int,
    data_inicio: Optional[date] = None,
    data_fim: Optional[date] = None,
) -> Dict[int, Decimal]:
    """Retorna {conta_id: saldo} respeitando a natureza de cada conta.

    - Natureza D: débitos - créditos
    - Natureza C: créditos - débitos
    """
    query = (
        db.query(Partida.conta_id, Partida.tipo, func.sum(Partida.valor))
        .join(Lancamento, Lancamento.id == Partida.lancamento_id)
        .filter(Lancamento.empresa_id == empresa_id)
    )

    if data_inicio is not None:
        query = query.filter(Lancamento.data_lancamento >= data_inicio)
    if data_fim is not None:
        query = query.filter(Lancamento.data_lancamento <= data_fim)

    rows = query.group_by(Partida.conta_id, Partida.tipo).all()

    agregado: Dict[int, Dict[str, Decimal]] = {}
    for conta_id, tipo, total in rows:
        if tipo not in ("D", "C"):
            continue
        valores = agregado.setdefault(conta_id, {"D": ZERO, "C": ZERO})
        valores[tipo] += to_decimal(total)

    contas = (
        db.query(PlanoContas)
        .filter(PlanoContas.empresa_id == empresa_id)
        .all()
    )

    saldos: Dict[int, Decimal] = {}
    for conta in contas:
        valores = agregado.get(conta.id, {"D": ZERO, "C": ZERO})
        if conta.natureza == "C":
            saldo = valores["C"] - valores["D"]
        else:
            saldo = valores["D"] - valores["C"]
        saldos[conta.id] = to_decimal(saldo)

    return saldos


def listar_plano_contas(db: Session, empresa_id: int) -> List[dict]:
    saldos = _saldos_por_conta(db, empresa_id)
    contas = (
        db.query(PlanoContas)
        .filter(PlanoContas.empresa_id == empresa_id)
        .order_by(PlanoContas.codigo.asc())
        .all()
    )

    return [
        {
            "id": conta.id,
            "codigo": conta.codigo,
            "nome": conta.nome,
            "grupo": conta.grupo,
            "natureza": conta.natureza,
            "saldo_atual": saldos.get(conta.id, ZERO),
        }
        for conta in contas
    ]


def criar_conta(db: Session, empresa_id: int, dados) -> PlanoContas:
    codigo = dados.codigo.strip()
    nome = dados.nome.strip()

    existente = (
        db.query(PlanoContas)
        .filter(
            PlanoContas.empresa_id == empresa_id,
            PlanoContas.codigo == codigo,
        )
        .first()
    )
    if existente:
        raise HTTPException(
            status_code=400,
            detail=f"Código de conta '{codigo}' já cadastrado para esta empresa",
        )

    conta = PlanoContas(
        empresa_id=empresa_id,
        codigo=codigo,
        nome=nome,
        grupo=dados.grupo.value,
        natureza=dados.natureza,
    )
    db.add(conta)
    db.commit()
    db.refresh(conta)
    return conta


# =============================================================================
# LANÇAMENTOS
# =============================================================================

def validar_lancamento(partidas) -> Tuple[Decimal, Decimal]:
    """Valida as partidas e devolve (total_debitos, total_creditos)."""
    if len(partidas) < 2:
        raise ValueError("O lançamento deve conter pelo menos 2 partidas.")

    tipos = set()
    total_debitos = ZERO
    total_creditos = ZERO

    for partida in partidas:
        valor = to_decimal(partida.valor)
        if valor <= ZERO:
            raise ValueError(
                "O valor de cada partida deve ser maior que R$ 0,00."
            )

        tipos.add(partida.tipo)
        if partida.tipo == "D":
            total_debitos += valor
        else:
            total_creditos += valor

    if "D" not in tipos or "C" not in tipos:
        raise ValueError(
            "O lançamento deve conter pelo menos uma partida de débito (D) "
            "e uma de crédito (C)."
        )

    if total_debitos != total_creditos:
        raise ValueError(
            "Lançamento desbalanceado: "
            f"Total de Débitos (R$ {total_debitos:.2f}) é diferente do "
            f"Total de Créditos (R$ {total_creditos:.2f}). "
            f"Diferença: R$ {abs(total_debitos - total_creditos):.2f}"
        )

    return total_debitos, total_creditos


def criar_lancamento(
    db: Session,
    empresa_id: int,
    dados,
    usuario_id: Optional[int] = None,
) -> Lancamento:
    validar_lancamento(dados.partidas)

    conta_ids = {partida.conta_id for partida in dados.partidas}
    contas = (
        db.query(PlanoContas)
        .filter(
            PlanoContas.empresa_id == empresa_id,
            PlanoContas.id.in_(conta_ids),
        )
        .all()
    )
    encontradas = {conta.id for conta in contas}
    if conta_ids - encontradas:
        faltantes = ", ".join(str(cid) for cid in sorted(conta_ids - encontradas))
        raise ValueError(f"Conta contábil não encontrada: {faltantes}")

    lancamento = Lancamento(
        empresa_id=empresa_id,
        data_lancamento=dados.data_lancamento,
        historico=dados.historico.strip(),
        usuario_id=usuario_id,
    )

    try:
        db.add(lancamento)
        db.flush()

        for partida in dados.partidas:
            db.add(
                Partida(
                    lancamento_id=lancamento.id,
                    conta_id=partida.conta_id,
                    tipo=partida.tipo,
                    valor=to_decimal(partida.valor),
                )
            )

        db.commit()
        db.refresh(lancamento)
        return lancamento
    except Exception:
        db.rollback()
        raise


def serializar_lancamento(lancamento: Lancamento) -> dict:
    return {
        "id": lancamento.id,
        "data_lancamento": lancamento.data_lancamento,
        "historico": lancamento.historico,
        "usuario_id": lancamento.usuario_id,
        "created_at": lancamento.created_at,
        "partidas": [
            {
                "id": partida.id,
                "conta_id": partida.conta_id,
                "tipo": partida.tipo,
                "valor": to_decimal(partida.valor),
                "conta_codigo": partida.conta.codigo,
                "conta_nome": partida.conta.nome,
            }
            for partida in lancamento.partidas
        ],
    }


def listar_lancamentos(db: Session, empresa_id: int) -> List[dict]:
    lancamentos = (
        db.query(Lancamento)
        .options(selectinload(Lancamento.partidas).selectinload(Partida.conta))
        .filter(Lancamento.empresa_id == empresa_id)
        .order_by(
            Lancamento.data_lancamento.desc(),
            Lancamento.id.desc(),
        )
        .all()
    )

    return [serializar_lancamento(lancamento) for lancamento in lancamentos]


# =============================================================================
# DRE
# =============================================================================

def montar_dre(
    db: Session,
    empresa_id: int,
    data_inicio: Optional[date] = None,
    data_fim: Optional[date] = None,
) -> dict:
    saldos = _saldos_por_conta(db, empresa_id, data_inicio, data_fim)
    contas = (
        db.query(PlanoContas)
        .filter(PlanoContas.empresa_id == empresa_id)
        .order_by(PlanoContas.codigo.asc())
        .all()
    )

    receitas = [
        {
            "conta_id": conta.id,
            "codigo": conta.codigo,
            "nome": conta.nome,
            "saldo": saldos.get(conta.id, ZERO),
        }
        for conta in contas
        if conta.grupo == "RECEITA"
    ]
    despesas = [
        {
            "conta_id": conta.id,
            "codigo": conta.codigo,
            "nome": conta.nome,
            "saldo": saldos.get(conta.id, ZERO),
        }
        for conta in contas
        if conta.grupo == "DESPESA"
    ]

    total_receitas = to_decimal(sum((item["saldo"] for item in receitas), ZERO))
    total_despesas = to_decimal(sum((item["saldo"] for item in despesas), ZERO))
    resultado_liquido = to_decimal(total_receitas - total_despesas)

    return {
        "receitas": receitas,
        "despesas": despesas,
        "total_receitas": total_receitas,
        "total_despesas": total_despesas,
        "resultado_liquido": resultado_liquido,
        "tipo_resultado": "LUCRO" if resultado_liquido >= ZERO else "PREJUIZO",
    }


# =============================================================================
# BALANÇO PATRIMONIAL
# =============================================================================

def _grupo_balanco(contas: List[PlanoContas], saldos: Dict[int, Decimal], grupos: Tuple[str, ...]) -> dict:
    itens = [
        {
            "conta_id": conta.id,
            "codigo": conta.codigo,
            "nome": conta.nome,
            "saldo": saldos.get(conta.id, ZERO),
        }
        for conta in contas
        if conta.grupo in grupos
    ]
    subtotal = to_decimal(sum((item["saldo"] for item in itens), ZERO))
    return {"contas": itens, "subtotal": subtotal}


def montar_balanco(db: Session, empresa_id: int) -> dict:
    saldos = _saldos_por_conta(db, empresa_id)
    contas = (
        db.query(PlanoContas)
        .filter(PlanoContas.empresa_id == empresa_id)
        .order_by(PlanoContas.codigo.asc())
        .all()
    )

    ativo_circulante = _grupo_balanco(contas, saldos, ("ATIVO_CIRCULANTE",))
    ativo_nao_circulante = _grupo_balanco(contas, saldos, ("ATIVO_NAO_CIRCULANTE",))
    passivo_circulante = _grupo_balanco(contas, saldos, ("PASSIVO_CIRCULANTE",))
    passivo_nao_circulante = _grupo_balanco(contas, saldos, ("PASSIVO_NAO_CIRCULANTE",))
    patrimonio_liquido = _grupo_balanco(contas, saldos, ("PATRIMONIO_LIQUIDO",))

    # Resultado acumulado da DRE (todas as receitas - todas as despesas).
    total_receitas = to_decimal(
        sum(
            (saldos.get(conta.id, ZERO) for conta in contas if conta.grupo == "RECEITA"),
            ZERO,
        )
    )
    total_despesas = to_decimal(
        sum(
            (saldos.get(conta.id, ZERO) for conta in contas if conta.grupo == "DESPESA"),
            ZERO,
        )
    )
    resultado_liquido = to_decimal(total_receitas - total_despesas)

    # Fechamento automático da equação fundamental: o resultado do exercício
    # é incorporado ao saldo de 3.1.02 - Lucros ou Prejuízos Acumulados.
    for item in patrimonio_liquido["contas"]:
        if item["codigo"] == "3.1.02":
            item["saldo"] = to_decimal(item["saldo"] + resultado_liquido)
            break

    patrimonio_liquido["subtotal"] = to_decimal(
        sum((item["saldo"] for item in patrimonio_liquido["contas"]), ZERO)
    )

    total_ativo = to_decimal(
        ativo_circulante["subtotal"] + ativo_nao_circulante["subtotal"]
    )
    total_passivo = to_decimal(
        passivo_circulante["subtotal"] + passivo_nao_circulante["subtotal"]
    )
    total_patrimonio_liquido = patrimonio_liquido["subtotal"]
    total_passivo_e_pl = to_decimal(total_passivo + total_patrimonio_liquido)
    diferenca = to_decimal(total_ativo - total_passivo_e_pl)

    return {
        "ativo_circulante": ativo_circulante,
        "ativo_nao_circulante": ativo_nao_circulante,
        "total_ativo": total_ativo,
        "passivo_circulante": passivo_circulante,
        "passivo_nao_circulante": passivo_nao_circulante,
        "total_passivo": total_passivo,
        "patrimonio_liquido": patrimonio_liquido,
        "total_patrimonio_liquido": total_patrimonio_liquido,
        "total_passivo_e_pl": total_passivo_e_pl,
        "equilibrado": total_ativo == total_passivo_e_pl,
        "diferenca": diferenca,
    }


# =============================================================================
# INDICADORES
# =============================================================================

def montar_indicadores(balanco: dict, dre: dict) -> dict:
    ativo_circulante = balanco["ativo_circulante"]["subtotal"]
    passivo_circulante = balanco["passivo_circulante"]["subtotal"]
    ativo_nao_circulante = balanco["ativo_nao_circulante"]["subtotal"]
    total_ativo = balanco["total_ativo"]
    total_passivo = balanco["total_passivo"]
    total_patrimonio_liquido = balanco["total_patrimonio_liquido"]
    total_receitas = dre["total_receitas"]
    resultado_liquido = dre["resultado_liquido"]

    # Liquidez corrente — nunca dividir por zero.
    if passivo_circulante > ZERO:
        liquidez_corrente = arredondar(ativo_circulante / passivo_circulante)
        liquidez_texto = f"{liquidez_corrente:.2f}"
    else:
        liquidez_corrente = None
        liquidez_texto = "N/A (Sem Passivo Circulante)"

    endividamento_geral = (
        arredondar((total_passivo / total_ativo) * Decimal("100"))
        if total_ativo > ZERO
        else ZERO
    )

    margem_liquida = (
        arredondar((resultado_liquido / total_receitas) * Decimal("100"))
        if total_receitas > ZERO
        else ZERO
    )

    if total_patrimonio_liquido > ZERO:
        grau_imobilizacao = arredondar(
            (ativo_nao_circulante / total_patrimonio_liquido) * Decimal("100")
        )
        grau_texto = f"{grau_imobilizacao:.2f}"
    else:
        grau_imobilizacao = None
        grau_texto = "N/A (Sem Patrimônio Líquido)"

    return {
        "liquidez_corrente": liquidez_corrente,
        "liquidez_corrente_texto": liquidez_texto,
        "endividamento_geral": endividamento_geral,
        "margem_liquida": margem_liquida,
        "grau_imobilizacao": grau_imobilizacao,
        "grau_imobilizacao_texto": grau_texto,
    }


# =============================================================================
# RAZÃO
# =============================================================================

def montar_razao(
    db: Session,
    conta_id: int,
    data_inicio: Optional[date] = None,
    data_fim: Optional[date] = None,
) -> dict:
    conta = db.query(PlanoContas).filter(PlanoContas.id == conta_id).first()
    if not conta:
        raise HTTPException(status_code=404, detail="Conta contábil não encontrada")

    query = (
        db.query(Partida, Lancamento)
        .join(Lancamento, Lancamento.id == Partida.lancamento_id)
        .filter(
            Partida.conta_id == conta_id,
            Lancamento.empresa_id == conta.empresa_id,
        )
    )

    if data_inicio is not None:
        query = query.filter(Lancamento.data_lancamento >= data_inicio)
    if data_fim is not None:
        query = query.filter(Lancamento.data_lancamento <= data_fim)

    registros = query.order_by(
        Lancamento.data_lancamento.asc(),
        Partida.id.asc(),
    ).all()

    linhas = []
    saldo_acumulado = ZERO
    total_debitos = ZERO
    total_creditos = ZERO

    for partida, lancamento in registros:
        valor = to_decimal(partida.valor)
        debito = valor if partida.tipo == "D" else ZERO
        credito = valor if partida.tipo == "C" else ZERO

        total_debitos += debito
        total_creditos += credito

        if partida.tipo == conta.natureza:
            saldo_acumulado += valor
        else:
            saldo_acumulado -= valor
        saldo_acumulado = to_decimal(saldo_acumulado)

        linhas.append(
            {
                "data": lancamento.data_lancamento,
                "lancamento_id": lancamento.id,
                "historico": lancamento.historico,
                "debito": debito,
                "credito": credito,
                "saldo_acumulado": saldo_acumulado,
            }
        )

    return {
        "conta_id": conta.id,
        "codigo": conta.codigo,
        "nome": conta.nome,
        "grupo": conta.grupo,
        "natureza": conta.natureza,
        "linhas": linhas,
        "total_debitos": to_decimal(total_debitos),
        "total_creditos": to_decimal(total_creditos),
        "saldo_final": to_decimal(saldo_acumulado),
    }


# =============================================================================
# DASHBOARD
# =============================================================================

def montar_dashboard(db: Session, empresa_id: int) -> dict:
    saldos = _saldos_por_conta(db, empresa_id)
    contas = (
        db.query(PlanoContas)
        .filter(PlanoContas.empresa_id == empresa_id)
        .all()
    )
    contas_por_codigo = {conta.codigo: conta for conta in contas}

    conta_caixa = contas_por_codigo.get("1.1.01")
    conta_bancos = contas_por_codigo.get("1.1.02")

    saldo_caixa = saldos.get(conta_caixa.id, ZERO) if conta_caixa else ZERO
    saldo_bancos = saldos.get(conta_bancos.id, ZERO) if conta_bancos else ZERO
    saldo_disponibilidades = to_decimal(saldo_caixa + saldo_bancos)

    balanco = montar_balanco(db, empresa_id)
    dre = montar_dre(db, empresa_id)
    indicadores = montar_indicadores(balanco, dre)

    lancamentos = (
        db.query(Lancamento)
        .options(selectinload(Lancamento.partidas))
        .filter(Lancamento.empresa_id == empresa_id)
        .order_by(
            Lancamento.data_lancamento.desc(),
            Lancamento.id.desc(),
        )
        .limit(5)
        .all()
    )

    ultimos_lancamentos = []
    for lancamento in lancamentos:
        valor_total = to_decimal(
            sum(
                (
                    to_decimal(partida.valor)
                    for partida in lancamento.partidas
                    if partida.tipo == "D"
                ),
                ZERO,
            )
        )
        ultimos_lancamentos.append(
            {
                "id": lancamento.id,
                "data_lancamento": lancamento.data_lancamento,
                "historico": lancamento.historico,
                "valor_total": valor_total,
            }
        )

    return {
        "saldo_caixa": saldo_caixa,
        "saldo_bancos": saldo_bancos,
        "saldo_disponibilidades": saldo_disponibilidades,
        "total_ativo": balanco["total_ativo"],
        "total_passivo": balanco["total_passivo"],
        "total_patrimonio_liquido": balanco["total_patrimonio_liquido"],
        "equilibrado": balanco["equilibrado"],
        "total_receitas": dre["total_receitas"],
        "total_despesas": dre["total_despesas"],
        "resultado_liquido": dre["resultado_liquido"],
        "tipo_resultado": dre["tipo_resultado"],
        "indicadores": indicadores,
        "ultimos_lancamentos": ultimos_lancamentos,
    }
