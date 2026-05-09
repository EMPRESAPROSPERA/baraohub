
import json

# Company IDs
MOVEIS_ID = "f7e8d9c0-1234-5678-9abc-def012345678"
MADEIRAS_ID = "ca5a72d0-55af-4367-bb99-255b2c43c580"

# Target Plan (Approved structure)
# Format: [code, name, type, parent_code, dre_group, cashflow_group, is_shared, hub_company_id, company_label, observation]
target_plan = [
    ["1", "RECEITAS OPERACIONAIS", "receita", None, "Receita Bruta", "Operacional", True, None, "Ambas", "Grupo principal"],
    ["1.1", "Venda de Mercadorias/Produtos", "receita", "1", "Receita Bruta", "Operacional", True, None, "Ambas", "Receita principal"],
    ["1.1.01", "Venda de Móveis", "receita", "1.1", "Receita Bruta", "Operacional", False, MOVEIS_ID, "Móveis", "Venda de móveis"],
    ["1.1.02", "Venda de Decoração/Acessórios", "receita", "1.1", "Receita Bruta", "Operacional", False, MOVEIS_ID, "Móveis", "Venda de decoração"],
    ["1.1.03", "Venda de Colchões", "receita", "1.1", "Receita Bruta", "Operacional", False, MOVEIS_ID, "Móveis", "Venda de colchões"],
    ["1.1.04", "Venda de Estofados", "receita", "1.1", "Receita Bruta", "Operacional", False, MOVEIS_ID, "Móveis", "Venda de estofados"],
    ["1.1.05", "Venda de Madeira Bruta", "receita", "1.1", "Receita Bruta", "Operacional", False, MADEIRAS_ID, "Madeiras", "Venda de madeira bruta"],
    ["1.1.06", "Venda de Madeira Beneficiada", "receita", "1.1", "Receita Bruta", "Operacional", False, MADEIRAS_ID, "Madeiras", "Venda de madeira beneficiada"],
    ["1.2", "Prestação de Serviços", "receita", "1", "Receita Bruta", "Operacional", True, None, "Ambas", "Serviços prestados"],
    ["1.2.01", "Serviço de Montagem", "receita", "1.2", "Receita Bruta", "Operacional", False, MOVEIS_ID, "Móveis", "Montagem de móveis"],
    ["1.2.10", "Serviço de Corte", "receita", "1.2", "Receita Bruta", "Operacional", False, MADEIRAS_ID, "Madeiras", "Corte de madeira"],
    ["1.2.11", "Serviço de Beneficiamento", "receita", "1.2", "Receita Bruta", "Operacional", False, MADEIRAS_ID, "Madeiras", "Beneficiamento de madeira"],
    ["1.2.12", "Serviço de Secagem/Tratamento", "receita", "1.2", "Receita Bruta", "Operacional", False, MADEIRAS_ID, "Madeiras", "Secagem/Tratamento"],
    ["1.3", "Outras Receitas Operacionais", "receita", "1", "Receita Bruta", "Operacional", True, None, "Ambas", "Recuperações e diversas"],
    ["1.3.01", "Receita de Frete", "receita", "1.3", "Receita Bruta", "Operacional", True, None, "Ambas", "Cobrança de frete"],
    ["1.4", "Deduções da Receita", "receita", "1", "Deduções", "Operacional", True, None, "Ambas", "Impostos e devoluções"],
    ["1.4.01", "Impostos sobre Vendas", "receita", "1.4", "Deduções", "Operacional", True, None, "Ambas", "Simples Nacional/ICMS"],
    ["1.4.02", "Devoluções de Vendas", "receita", "1.4", "Deduções", "Operacional", True, None, "Ambas", "Estorno de vendas"],
    ["1.4.03", "Descontos Concedidos", "receita", "1.4", "Deduções", "Operacional", True, None, "Ambas", "Descontos em nota"],

    ["2", "CUSTOS OPERACIONAIS (CPV/CSV)", "despesa", None, "Custos", "Operacional", True, None, "Ambas", "Custos diretos"],
    ["2.1", "Custo de Mercadorias p/ Revenda", "despesa", "2", "Custos", "Operacional", True, None, "Ambas", "CPV"],
    ["2.1.01", "Compra de Móveis p/ Revenda", "despesa", "2.1", "Custos", "Operacional", False, MOVEIS_ID, "Móveis", "Aquisição móveis"],
    ["2.1.05", "Compra de Madeira Bruta p/ Revenda", "despesa", "2.1", "Custos", "Operacional", False, MADEIRAS_ID, "Madeiras", "Aquisição madeira"],
    ["2.2", "Insumos e Matéria-Prima", "despesa", "2", "Custos", "Operacional", True, None, "Ambas", "Insumos produção"],
    ["2.3", "Mão de Obra Direta (Produção)", "despesa", "2", "Custos", "Operacional", True, None, "Ambas", "Equipe fábrica"],

    ["3", "DESPESAS OPERACIONAIS", "despesa", None, "Despesas", "Operacional", True, None, "Ambas", "Gastos gerais"],
    ["3.1", "Despesas com Pessoal", "despesa", "3", "Despesas", "Operacional", True, None, "Ambas", "Salários e encargos"],
    ["3.1.01", "Salários e Ordenados", "despesa", "3.1", "Despesas", "Operacional", True, None, "Ambas", "Folha mensal"],
    ["3.1.02", "Encargos Sociais (INSS/FGTS)", "despesa", "3.1", "Despesas", "Operacional", True, None, "Ambas", "Guias governo"],
    ["3.2", "Despesas Administrativas", "despesa", "3", "Despesas", "Operacional", True, None, "Ambas", "Estrutura"],
    ["3.2.01", "Aluguel e Condomínio", "despesa", "3.2", "Despesas", "Operacional", True, None, "Ambas", "Sede"],
    ["3.2.02", "Energia / Água / Internet", "despesa", "3.2", "Despesas", "Operacional", True, None, "Ambas", "Utilidades"],
    ["3.3", "Despesas Comerciais e Marketing", "despesa", "3", "Despesas", "Operacional", True, None, "Ambas", "Vendas"],
    ["3.3.01", "Comissões de Vendas", "despesa", "3.3", "Despesas", "Operacional", True, None, "Ambas", "Vendedores"],
    ["3.4", "Logística e Fretes", "despesa", "3", "Despesas", "Operacional", True, None, "Ambas", "Transporte"],

    ["4", "RESULTADO FINANCEIRO", "outros", None, "Financeiro", "Operacional", True, None, "Ambas", "Receitas/Desp fin"],
    ["4.1", "Receitas Financeiras", "receita", "4", "Financeiro", "Operacional", True, None, "Ambas", "Juros/Rendimentos"],
    ["4.2", "Despesas Financeiras", "despesa", "4", "Financeiro", "Operacional", True, None, "Ambas", "Tarifas/Juros pag"],

    ["5", "INVESTIMENTOS", "investimento", None, "Não Operacional", "Investimento", True, None, "Ambas", "Bens duráveis"],
    ["6", "EMPRÉSTIMOS E FINANCIAMENTOS", "outros", None, "Não Operacional", "Financiamento", True, None, "Ambas", "Principal"],

    ["10", "TRANSFERÊNCIAS", "transferencia", None, "Outros", "Transferência", True, None, "Ambas", "Mov. entre contas"],
    ["10.1", "Transferência entre Contas Próprias", "transferencia", "10", "Outros", "Transferência", True, None, "Ambas", "Interna"],

    ["13", "AJUSTES E OUTROS", "outros", None, "Outros", "Outros", True, None, "Ambas", "Classificações genéricas"],
    ["13.5", "Receita não class.", "receita", "13", "Outros", "Outros", True, None, "Ambas", "Segurança"],
    ["13.6", "Despesa não class.", "despesa", "13", "Outros", "Outros", True, None, "Ambas", "Segurança"]
]

# Fetch current data (mock for logic, will be replaced by actual data from read_query result)
current_data = [
    {"code": "1", "name": "1. Receitas", "type": "receita", "parent_id": None, "hub_company_id": MOVEIS_ID, "is_shared": False},
    {"code": "1.1", "name": "1.1 Receita de Vendas", "type": "receita", "parent_id": "...", "hub_company_id": MOVEIS_ID, "is_shared": False},
    {"code": "1.1.01", "name": "Venda de Móveis", "type": "receita", "parent_id": "...", "hub_company_id": MOVEIS_ID, "is_shared": False},
    # ... more from the previous tool call
]

# (Actual report generation logic will follow)
