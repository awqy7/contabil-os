#!/usr/bin/env python
"""Script para popular dados iniciais (seed) do banco de dados"""

from app.db import SessionLocal, init_db
from app.models_modules import UnidadeMedida, LocalEstoque
from app.models_contabil import Empresa, PlanoContas

def seed_unidades_medida():
    """Popula tabela de unidades de medida com dados padrão"""
    db = SessionLocal()
    
    try:
        # Verificar se já existem unidades
        count = db.query(UnidadeMedida).count()
        if count > 0:
            print(f"⚠️  Já existem {count} unidades de medida. Pulando seed.")
            return
        
        unidades_padrao = [
            ("UN", "Unidade", "unidade", 0),
            ("PC", "Peça", "unidade", 0),
            ("CX", "Caixa", "unidade", 0),
            ("KG", "Quilograma", "peso", 1),
            ("G", "Grama", "peso", 1),
            ("T", "Tonelada", "peso", 1),
            ("L", "Litro", "volume", 1),
            ("ML", "Mililitro", "volume", 1),
            ("M", "Metro", "comprimento", 1),
            ("CM", "Centímetro", "comprimento", 1),
            ("M2", "Metro Quadrado", "area", 1),
            ("M3", "Metro Cúbico", "volume", 1),
            ("PAR", "Par", "unidade", 0),
            ("DZ", "Dúzia", "unidade", 0),
            ("FD", "Fardo", "unidade", 0),
        ]
        
        print("📦 Criando unidades de medida padrão...")
        
        for sigla, nome, tipo, permite_decimal in unidades_padrao:
            unidade = UnidadeMedida(
                sigla=sigla,
                nome=nome,
                tipo=tipo,
                permite_decimal=permite_decimal,
                ativa=1
            )
            db.add(unidade)
            print(f"  ✅ {sigla} - {nome}")
        
        db.commit()
        print(f"\n✅ {len(unidades_padrao)} unidades de medida criadas com sucesso!")
        
    except Exception as e:
        print(f"❌ Erro ao criar unidades: {e}")
        db.rollback()
    finally:
        db.close()


def seed_local_estoque_padrao():
    """Cria local de estoque padrão"""
    db = SessionLocal()
    
    try:
        # Verificar se já existe local
        count = db.query(LocalEstoque).count()
        if count > 0:
            print(f"⚠️  Já existem {count} locais de estoque. Pulando seed.")
            return
        
        print("🏢 Criando local de estoque padrão...")
        
        local_padrao = LocalEstoque(
            codigo="ALM-01",
            nome="Almoxarifado Central",
            tipo="almoxarifado",
            ativo=1,
            padrao=1  # Define como padrão
        )
        
        db.add(local_padrao)
        db.commit()
        
        print("✅ Local de estoque padrão criado: ALM-01 - Almoxarifado Central")
        
    except Exception as e:
        print(f"❌ Erro ao criar local de estoque: {e}")
        db.rollback()
    finally:
        db.close()


def seed_empresa_padrao():
    """Cria a empresa padrão do módulo contábil (idempotente)."""
    db = SessionLocal()

    try:
        empresa = db.query(Empresa).filter(
            Empresa.cnpj == "00.000.000/0001-00"
        ).first()

        if empresa:
            print(
                f"⚠️  Empresa padrão já existe: "
                f"{empresa.razao_social} (ID {empresa.id}). Pulando seed."
            )
            return

        print("🏢 Criando empresa padrão...")
        empresa = Empresa(
            razao_social="Empresa Modelo TADS Ltda",
            nome_fantasia="Empresa Modelo",
            cnpj="00.000.000/0001-00",
            ativo=True,
        )
        db.add(empresa)
        db.commit()
        db.refresh(empresa)
        print(f"✅ Empresa padrão criada: {empresa.razao_social} (ID {empresa.id})")

    except Exception as e:
        print(f"❌ Erro ao criar empresa padrão: {e}")
        db.rollback()
    finally:
        db.close()


def seed_plano_contas():
    """Insere as 15 contas padrão do plano de contas (idempotente)."""
    contas_padrao = [
        ("1.1.01", "Caixa", "ATIVO_CIRCULANTE", "D"),
        ("1.1.02", "Bancos Conta Movimento", "ATIVO_CIRCULANTE", "D"),
        ("1.1.03", "Contas a Receber", "ATIVO_CIRCULANTE", "D"),
        ("1.1.04", "Estoques de Mercadorias", "ATIVO_CIRCULANTE", "D"),
        ("1.2.01", "Veículos", "ATIVO_NAO_CIRCULANTE", "D"),
        ("1.2.02", "Máquinas e Equipamentos", "ATIVO_NAO_CIRCULANTE", "D"),
        ("2.1.01", "Fornecedores", "PASSIVO_CIRCULANTE", "C"),
        ("2.1.02", "Empréstimos e Financiamentos", "PASSIVO_CIRCULANTE", "C"),
        ("2.1.03", "Impostos a Pagar", "PASSIVO_CIRCULANTE", "C"),
        ("3.1.01", "Capital Social", "PATRIMONIO_LIQUIDO", "C"),
        ("3.1.02", "Lucros ou Prejuízos Acumulados", "PATRIMONIO_LIQUIDO", "C"),
        ("4.1.01", "Receita de Vendas", "RECEITA", "C"),
        ("5.1.01", "Custo das Mercadorias Vendidas (CMV)", "DESPESA", "D"),
        ("5.1.02", "Despesas Operacionais", "DESPESA", "D"),
        ("5.1.03", "Despesas Administrativas", "DESPESA", "D"),
    ]

    db = SessionLocal()

    try:
        empresa = db.query(Empresa).order_by(Empresa.id.asc()).first()
        if not empresa:
            print("❌ Empresa padrão não encontrada. Execute o seed da empresa antes.")
            return

        existentes = {
            conta.codigo
            for conta in db.query(PlanoContas)
            .filter(PlanoContas.empresa_id == empresa.id)
            .all()
        }

        print("📑 Criando plano de contas padrão...")
        criadas = 0
        for codigo, nome, grupo, natureza in contas_padrao:
            if codigo in existentes:
                continue
            db.add(
                PlanoContas(
                    empresa_id=empresa.id,
                    codigo=codigo,
                    nome=nome,
                    grupo=grupo,
                    natureza=natureza,
                )
            )
            criadas += 1
            print(f"  ✅ {codigo} - {nome} [{natureza}]")

        db.commit()
        print(
            f"\n✅ Plano de contas: {criadas} conta(s) criada(s); "
            f"{len(existentes)} já existia(m). Total: {len(contas_padrao)}."
        )

    except Exception as e:
        print(f"❌ Erro ao criar plano de contas: {e}")
        db.rollback()
    finally:
        db.close()


if __name__ == "__main__":
    print("🔧 Inicializando banco de dados...")
    init_db()
    print("✅ Banco de dados inicializado!\n")
    
    print("=" * 60)
    print("POPULANDO DADOS INICIAIS (SEED)")
    print("=" * 60)
    
    seed_empresa_padrao()
    print()
    seed_plano_contas()
    print()
    seed_unidades_medida()
    print()
    seed_local_estoque_padrao()
    
    print("\n" + "=" * 60)
    print("🎉 SEED CONCLUÍDO COM SUCESSO!")
    print("=" * 60)


def seed_fornecedores_teste():
    """Cria fornecedores de teste"""
    from app.models_modules import Fornecedor
    from app.helpers import gerar_codigo_fornecedor
    
    db = SessionLocal()
    
    print("\n🏢 Criando fornecedores de teste...")
    
    try:
        # Verificar se já existem fornecedores
        count = db.query(Fornecedor).count()
        if count > 0:
            print(f"⚠️  Já existem {count} fornecedores. Pulando seed.")
            return
        
        fornecedores = [
            {
                "nome": "Papelaria Central",
                "razao_social": "Papelaria Central Ltda",
                "cnpj": "12.345.678/0001-90",
                "email": "contato@papelariacentral.com.br",
                "telefone": "(11) 3456-7890",
                "endereco": "Rua dos Escritórios, 123",
                "cidade": "São Paulo",
                "estado": "SP",
                "cep": "01234-567"
            },
            {
                "nome": "TechSupply Informática",
                "razao_social": "TechSupply Comércio de Informática S/A",
                "cnpj": "98.765.432/0001-10",
                "email": "vendas@techsupply.com.br",
                "telefone": "(11) 2345-6789",
                "endereco": "Av. Tecnologia, 456",
                "cidade": "São Paulo",
                "estado": "SP",
                "cep": "01234-890"
            },
            {
                "nome": "Distribuidora Limpa Tudo",
                "razao_social": "Limpa Tudo Distribuidora Ltda ME",
                "cnpj": "11.222.333/0001-44",
                "email": "comercial@limpatudo.com.br",
                "telefone": "(11) 4567-8901",
                "endereco": "Rua da Limpeza, 789",
                "cidade": "São Paulo",
                "estado": "SP",
                "cep": "01234-000"
            }
        ]
        
        for forn_data in fornecedores:
            codigo = gerar_codigo_fornecedor(db)
            fornecedor = Fornecedor(
                codigo=codigo,
                **forn_data,
                ativo=1
            )
            db.add(fornecedor)
            db.flush()  # Flush para garantir código único
            print(f"  ✅ {codigo} - {forn_data['nome']}")
        
        db.commit()
        print(f"\n✅ {len(fornecedores)} fornecedores criados com sucesso!")
        
    except Exception as e:
        print(f"\n❌ Erro ao criar fornecedores: {e}")
        import traceback
        traceback.print_exc()
        db.rollback()
    finally:
        db.close()


def seed_materiais_teste():
    """Cria materiais de teste com estoque inicial"""
    from app.models_modules import Material, EstoquePorLocal, LocalEstoque, UnidadeMedida
    from app.helpers import gerar_codigo_material
    
    db = SessionLocal()
    
    print("\n📦 Criando materiais de teste...")
    
    try:
        # Buscar unidades de medida
        un = db.query(UnidadeMedida).filter(UnidadeMedida.sigla == "UN").first()
        kg = db.query(UnidadeMedida).filter(UnidadeMedida.sigla == "KG").first()
        
        # Buscar local padrão
        local_padrao = db.query(LocalEstoque).first()
        
        # Verificar se já existem materiais
        count = db.query(Material).count()
        if count > 0:
            print(f"⚠️  Já existem {count} materiais. Pulando seed.")
            return
        
        # Material 1
        mat1 = Material(
            codigo=gerar_codigo_material(db),
            nome="Caneta Azul",
            descricao="Caneta esferográfica azul",
            unidade_medida="UN",
            unidade_medida_id=un.id if un else None,
            estoque_minimo=10.0,
            estoque_maximo=100.0,
            estoque_atual=0.0,
            preco_medio=1.50,
            preco_venda=2.50,
            ativo=1
        )
        db.add(mat1)
        db.flush()
        
        # Adicionar estoque inicial no local padrão
        if local_padrao:
            estoque1 = EstoquePorLocal(
                material_id=mat1.id,
                local_id=local_padrao.id,
                quantidade=50.0
            )
            db.add(estoque1)
            mat1.estoque_atual = 50.0
        
        print(f"  ✅ {mat1.codigo} - {mat1.nome} (Estoque: 50 UN)")
        
        # Material 2
        mat2 = Material(
            codigo=gerar_codigo_material(db),
            nome="Papel A4",
            descricao="Resma de papel A4 - 500 folhas",
            unidade_medida="UN",
            unidade_medida_id=un.id if un else None,
            estoque_minimo=5.0,
            estoque_maximo=50.0,
            estoque_atual=0.0,
            preco_medio=25.00,
            preco_venda=35.00,
            ativo=1
        )
        db.add(mat2)
        db.flush()
        
        if local_padrao:
            estoque2 = EstoquePorLocal(
                material_id=mat2.id,
                local_id=local_padrao.id,
                quantidade=20.0
            )
            db.add(estoque2)
            mat2.estoque_atual = 20.0
        
        print(f"  ✅ {mat2.codigo} - {mat2.nome} (Estoque: 20 UN)")
        
        # Material 3
        mat3 = Material(
            codigo=gerar_codigo_material(db),
            nome="Café em Pó",
            descricao="Café torrado e moído - pacote 500g",
            unidade_medida="KG",
            unidade_medida_id=kg.id if kg else None,
            estoque_minimo=2.0,
            estoque_maximo=20.0,
            estoque_atual=0.0,
            preco_medio=15.00,
            preco_venda=20.00,
            ativo=1
        )
        db.add(mat3)
        db.flush()
        
        if local_padrao:
            estoque3 = EstoquePorLocal(
                material_id=mat3.id,
                local_id=local_padrao.id,
                quantidade=10.5
            )
            db.add(estoque3)
            mat3.estoque_atual = 10.5
        
        print(f"  ✅ {mat3.codigo} - {mat3.nome} (Estoque: 10.5 KG)")
        
        db.commit()
        print("\n✅ 3 materiais criados com sucesso!")
        
    except Exception as e:
        print(f"\n❌ Erro ao criar materiais: {e}")
        import traceback
        traceback.print_exc()
        db.rollback()
    finally:
        db.close()


# Executar seed de materiais se for main
if __name__ == "__main__":
    seed_fornecedores_teste()
    seed_materiais_teste()
