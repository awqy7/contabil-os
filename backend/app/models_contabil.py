"""Modelos do módulo contábil.

Tabelas: empresas, plano_contas, lancamentos e partidas.
Valores monetários usam Numeric(15, 2) / Decimal — nunca Float.
"""

from datetime import datetime

from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from app.db import Base


class Empresa(Base):
    __tablename__ = "empresas"

    id = Column(Integer, primary_key=True, index=True)
    razao_social = Column(String(200), nullable=False)
    nome_fantasia = Column(String(200), nullable=False)
    cnpj = Column(String(18), unique=True, nullable=False)
    ativo = Column(Boolean, default=True)


class PlanoContas(Base):
    __tablename__ = "plano_contas"
    __table_args__ = (
        UniqueConstraint("empresa_id", "codigo", name="uq_empresa_codigo_conta"),
    )

    id = Column(Integer, primary_key=True, index=True)
    empresa_id = Column(Integer, ForeignKey("empresas.id"), nullable=False)
    codigo = Column(String(20), nullable=False, index=True)
    nome = Column(String(150), nullable=False)
    grupo = Column(String(30), nullable=False)
    natureza = Column(String(1), nullable=False)  # D = Devedora | C = Credora


class Lancamento(Base):
    __tablename__ = "lancamentos"

    id = Column(Integer, primary_key=True, index=True)
    empresa_id = Column(Integer, ForeignKey("empresas.id"), nullable=False)
    data_lancamento = Column(Date, nullable=False, index=True)
    historico = Column(Text, nullable=False)
    usuario_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    partidas = relationship(
        "Partida",
        back_populates="lancamento",
        cascade="all, delete-orphan",
    )


class Partida(Base):
    __tablename__ = "partidas"

    id = Column(Integer, primary_key=True, index=True)
    lancamento_id = Column(
        Integer,
        ForeignKey("lancamentos.id", ondelete="CASCADE"),
        nullable=False,
    )
    conta_id = Column(Integer, ForeignKey("plano_contas.id"), nullable=False)
    tipo = Column(String(1), nullable=False)  # D = Débito | C = Crédito
    valor = Column(Numeric(15, 2), nullable=False)

    lancamento = relationship("Lancamento", back_populates="partidas")
    conta = relationship("PlanoContas")
