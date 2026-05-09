import json
import sys

# Company IDs
MOVEIS_ID = "f7e8d9c0-1234-5678-9abc-def012345678"
MADEIRAS_ID = "ca5a72d0-55af-4367-bb99-255b2c43c580"

# Plano Completo Expandido Aprovado
target_plan = [
    # 1. RECEITAS
    {"code": "1", "name": "RECEITAS OPERACIONAIS", "type": "receita", "parent_code": None, "dre_group": "Receita Bruta", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    {"code": "1.1", "name": "Venda de Mercadorias/Produtos", "type": "receita", "parent_code": "1", "dre_group": "Receita Bruta", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    {"code": "1.1.01", "name": "Venda de Móveis", "type": "receita", "parent_code": "1.1", "dre_group": "Receita Bruta", "cashflow_group": "Operacional", "is_shared": False, "hub_company_id": MOVEIS_ID},
    {"code": "1.1.02", "name": "Venda de Decoração/Acessórios", "type": "receita", "parent_code": "1.1", "dre_group": "Receita Bruta", "cashflow_group": "Operacional", "is_shared": False, "hub_company_id": MOVEIS_ID},
    {"code": "1.1.03", "name": "Venda de Colchões", "type": "receita", "parent_code": "1.1", "dre_group": "Receita Bruta", "cashflow_group": "Operacional", "is_shared": False, "hub_company_id": MOVEIS_ID},
    {"code": "1.1.04", "name": "Venda de Estofados", "type": "receita", "parent_code": "1.1", "dre_group": "Receita Bruta", "cashflow_group": "Operacional", "is_shared": False, "hub_company_id": MOVEIS_ID},
    {"code": "1.1.05", "name": "Venda de Móveis Planejados", "type": "receita", "parent_code": "1.1", "dre_group": "Receita Bruta", "cashflow_group": "Operacional", "is_shared": False, "hub_company_id": MOVEIS_ID},
    {"code": "1.1.10", "name": "Venda de Madeira Bruta", "type": "receita", "parent_code": "1.1", "dre_group": "Receita Bruta", "cashflow_group": "Operacional", "is_shared": False, "hub_company_id": MADEIRAS_ID},
    {"code": "1.1.11", "name": "Venda de Madeira Beneficiada", "type": "receita", "parent_code": "1.1", "dre_group": "Receita Bruta", "cashflow_group": "Operacional", "is_shared": False, "hub_company_id": MADEIRAS_ID},
    {"code": "1.1.12", "name": "Venda de Madeira Tratada/Seca", "type": "receita", "parent_code": "1.1", "dre_group": "Receita Bruta", "cashflow_group": "Operacional", "is_shared": False, "hub_company_id": MADEIRAS_ID},
    
    {"code": "1.2", "name": "Prestação de Serviços", "type": "receita", "parent_code": "1", "dre_group": "Receita Bruta", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    {"code": "1.2.01", "name": "Serviço de Montagem", "type": "receita", "parent_code": "1.2", "dre_group": "Receita Bruta", "cashflow_group": "Operacional", "is_shared": False, "hub_company_id": MOVEIS_ID},
    {"code": "1.2.10", "name": "Serviço de Corte", "type": "receita", "parent_code": "1.2", "dre_group": "Receita Bruta", "cashflow_group": "Operacional", "is_shared": False, "hub_company_id": MADEIRAS_ID},
    {"code": "1.2.11", "name": "Serviço de Beneficiamento", "type": "receita", "parent_code": "1.2", "dre_group": "Receita Bruta", "cashflow_group": "Operacional", "is_shared": False, "hub_company_id": MADEIRAS_ID},
    {"code": "1.2.12", "name": "Serviço de Secagem/Tratamento", "type": "receita", "parent_code": "1.2", "dre_group": "Receita Bruta", "cashflow_group": "Operacional", "is_shared": False, "hub_company_id": MADEIRAS_ID},

    {"code": "1.3", "name": "Outras Receitas Operacionais", "type": "receita", "parent_code": "1", "dre_group": "Receita Bruta", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    {"code": "1.3.01", "name": "Receita de Frete", "type": "receita", "parent_code": "1.3", "dre_group": "Receita Bruta", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    
    {"code": "1.4", "name": "Deduções da Receita", "type": "receita", "parent_code": "1", "dre_group": "Deduções", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    {"code": "1.4.01", "name": "Impostos sobre Vendas", "type": "receita", "parent_code": "1.4", "dre_group": "Deduções", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    {"code": "1.4.02", "name": "Devoluções de Vendas", "type": "receita", "parent_code": "1.4", "dre_group": "Deduções", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    {"code": "1.4.03", "name": "Descontos Concedidos", "type": "receita", "parent_code": "1.4", "dre_group": "Deduções", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},

    # 2. CUSTOS
    {"code": "2", "name": "CUSTOS OPERACIONAIS (CPV/CSV)", "type": "despesa", "parent_code": None, "dre_group": "Custos", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    {"code": "2.1", "name": "Custo de Mercadorias p/ Revenda", "type": "despesa", "parent_code": "2", "dre_group": "Custos", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    {"code": "2.1.01", "name": "Compra de Móveis p/ Revenda", "type": "despesa", "parent_code": "2.1", "dre_group": "Custos", "cashflow_group": "Operacional", "is_shared": False, "hub_company_id": MOVEIS_ID},
    {"code": "2.1.10", "name": "Compra de Madeira p/ Revenda", "type": "despesa", "parent_code": "2.1", "dre_group": "Custos", "cashflow_group": "Operacional", "is_shared": False, "hub_company_id": MADEIRAS_ID},
    
    {"code": "2.2", "name": "Matéria-Prima e Produção", "type": "despesa", "parent_code": "2", "dre_group": "Custos", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    {"code": "2.2.10", "name": "Compra de Madeira Bruta (Produção)", "type": "despesa", "parent_code": "2.2", "dre_group": "Custos", "cashflow_group": "Operacional", "is_shared": False, "hub_company_id": MADEIRAS_ID},
    {"code": "2.2.11", "name": "Extração e Manejo", "type": "despesa", "parent_code": "2.2", "dre_group": "Custos", "cashflow_group": "Operacional", "is_shared": False, "hub_company_id": MADEIRAS_ID},
    {"code": "2.2.12", "name": "Insumos de Tratamento/Secagem", "type": "despesa", "parent_code": "2.2", "dre_group": "Custos", "cashflow_group": "Operacional", "is_shared": False, "hub_company_id": MADEIRAS_ID},
    
    {"code": "2.3", "name": "Mão de Obra Direta", "type": "despesa", "parent_code": "2", "dre_group": "Custos", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    {"code": "2.3.01", "name": "Salários Fábrica / Produção", "type": "despesa", "parent_code": "2.3", "dre_group": "Custos", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},

    # 3. DESPESAS
    {"code": "3", "name": "DESPESAS OPERACIONAIS", "type": "despesa", "parent_code": None, "dre_group": "Despesas", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    {"code": "3.1", "name": "Despesas com Pessoal (Folha)", "type": "despesa", "parent_code": "3", "dre_group": "Despesas", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    {"code": "3.1.01", "name": "Salários e Ordenados ADM", "type": "despesa", "parent_code": "3.1", "dre_group": "Despesas", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    {"code": "3.1.02", "name": "Encargos Sociais (INSS/FGTS)", "type": "despesa", "parent_code": "3.1", "dre_group": "Despesas", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    {"code": "3.1.03", "name": "Benefícios (VR/VT/Saúde)", "type": "despesa", "parent_code": "3.1", "dre_group": "Despesas", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    {"code": "3.1.04", "name": "Pró-Labore", "type": "despesa", "parent_code": "3.1", "dre_group": "Despesas", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    
    {"code": "3.2", "name": "Despesas Administrativas", "type": "despesa", "parent_code": "3", "dre_group": "Despesas", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    {"code": "3.2.01", "name": "Aluguel e Condomínio", "type": "despesa", "parent_code": "3.2", "dre_group": "Despesas", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    {"code": "3.2.02", "name": "Energia / Água / Internet", "type": "despesa", "parent_code": "3.2", "dre_group": "Despesas", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    {"code": "3.2.03", "name": "Material de Escritório", "type": "despesa", "parent_code": "3.2", "dre_group": "Despesas", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    {"code": "3.2.04", "name": "Software e Licenças", "type": "despesa", "parent_code": "3.2", "dre_group": "Despesas", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    {"code": "3.2.05", "name": "Honorários Contábeis/Jurídicos", "type": "despesa", "parent_code": "3.2", "dre_group": "Despesas", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    
    {"code": "3.3", "name": "Comercial e Marketing", "type": "despesa", "parent_code": "3", "dre_group": "Despesas", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    {"code": "3.3.01", "name": "Comissões de Vendas", "type": "despesa", "parent_code": "3.3", "dre_group": "Despesas", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    {"code": "3.3.02", "name": "Publicidade e Propaganda", "type": "despesa", "parent_code": "3.3", "dre_group": "Despesas", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    {"code": "3.3.03", "name": "Brindes e Eventos", "type": "despesa", "parent_code": "3.3", "dre_group": "Despesas", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    
    {"code": "3.4", "name": "Logística e Fretes", "type": "despesa", "parent_code": "3", "dre_group": "Despesas", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    {"code": "3.4.01", "name": "Fretes sobre Vendas", "type": "despesa", "parent_code": "3.4", "dre_group": "Despesas", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    {"code": "3.4.02", "name": "Combustível e Manutenção Frota", "type": "despesa", "parent_code": "3.4", "dre_group": "Despesas", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},

    # 4. FINANCEIRO
    {"code": "4", "name": "RESULTADO FINANCEIRO", "type": "outros", "parent_code": None, "dre_group": "Financeiro", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    {"code": "4.1", "name": "Receitas Financeiras", "type": "receita", "parent_code": "4", "dre_group": "Financeiro", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},
    {"code": "4.2", "name": "Despesas Financeiras", "type": "despesa", "parent_code": "4", "dre_group": "Financeiro", "cashflow_group": "Operacional", "is_shared": True, "hub_company_id": None},

    # 5. INVESTIMENTOS
    {"code": "5", "name": "INVESTIMENTOS", "type": "investimento", "parent_code": None, "dre_group": "Não Operacional", "cashflow_group": "Investimento", "is_shared": True, "hub_company_id": None},
    {"code": "5.1", "name": "Máquinas e Equipamentos", "type": "investimento", "parent_code": "5", "dre_group": "Não Operacional", "cashflow_group": "Investimento", "is_shared": True, "hub_company_id": None},
    {"code": "5.2", "name": "Móveis e Utensílios (Ativo)", "type": "investimento", "parent_code": "5", "dre_group": "Não Operacional", "cashflow_group": "Investimento", "is_shared": True, "hub_company_id": None},
    {"code": "5.3", "name": "Veículos", "type": "investimento", "parent_code": "5", "dre_group": "Não Operacional", "cashflow_group": "Investimento", "is_shared": True, "hub_company_id": None},

    # 6. EMPRÉSTIMOS
    {"code": "6", "name": "EMPRÉSTIMOS E FINANCIAMENTOS", "type": "outros", "parent_code": None, "dre_group": "Não Operacional", "cashflow_group": "Financiamento", "is_shared": True, "hub_company_id": None},

    # 10. TRANSFERENCIAS
    {"code": "10", "name": "TRANSFERÊNCIAS", "type": "transferencia", "parent_code": None, "dre_group": "Outros", "cashflow_group": "Transferência", "is_shared": True, "hub_company_id": None},
    {"code": "10.1", "name": "Transferência entre Contas Próprias", "type": "transferencia", "parent_code": "10", "dre_group": "Outros", "cashflow_group": "Transferência", "is_shared": True, "hub_company_id": None},
    {"code": "10.2", "name": "Transferência entre Empresas (Intercompany)", "type": "transferencia", "parent_code": "10", "dre_group": "Outros", "cashflow_group": "Transferência", "is_shared": True, "hub_company_id": None},

    # 13. AJUSTES
    {"code": "13", "name": "AJUSTES E OUTROS", "type": "outros", "parent_code": None, "dre_group": "Outros", "cashflow_group": "Outros", "is_shared": True, "hub_company_id": None},
    {"code": "13.5", "name": "Receita não class.", "type": "receita", "parent_code": "13", "dre_group": "Outros", "cashflow_group": "Outros", "is_shared": True, "hub_company_id": None},
    {"code": "13.6", "name": "Despesa não class.", "type": "despesa", "parent_code": "13", "dre_group": "Outros", "cashflow_group": "Outros", "is_shared": True, "hub_company_id": None}
]

# (Relatório de impacto gerado com base nos dados reais do banco)
def get_company_label(hub_id):
    if hub_id == MOVEIS_ID: return "Móveis"
    if hub_id == MADEIRAS_ID: return "Madeiras"
    if hub_id is None or hub_id == 'null' or not hub_id: return "Ambas"
    return "Outro"

# Dados atuais do banco (resumo do read_query anterior)
current_data = {
    "1": {"name": "1. Receitas", "type": "receita", "hub_company_id": MOVEIS_ID},
    "1.1": {"name": "1.1 Receita de Vendas", "type": "receita", "hub_company_id": MOVEIS_ID},
    "1.1.01": {"name": "Venda de Móveis", "type": "receita", "hub_company_id": MOVEIS_ID},
    "1.1.02": {"name": "Venda de Decoração e Acessórios", "type": "receita", "hub_company_id": MOVEIS_ID},
    "1.1.03": {"name": "Venda de Colchões", "type": "receita", "hub_company_id": MOVEIS_ID},
    "1.1.04": {"name": "Venda de Estofados", "type": "receita", "hub_company_id": MOVEIS_ID},
    "1.1.05": {"name": "Venda de Móveis Planejados", "type": "receita", "hub_company_id": MOVEIS_ID},
    "1.1.1": {"name": "Receita com Produtos", "type": None, "hub_company_id": MADEIRAS_ID},
    "1.1.2": {"name": "Receita com Serviços", "type": None, "hub_company_id": MADEIRAS_ID},
    "1.2": {"name": "1.2 Deduções da Receita", "type": "receita", "hub_company_id": MOVEIS_ID},
    "2": {"name": "2. Custos", "type": "despesa", "hub_company_id": MOVEIS_ID},
}

report = []
created = 0
updated = 0
maintained = 0

diffs = {
    "name": 0, "type": 0, "dre": 0, "cash": 0, "hub": 0, "parent": 0
}

for target in target_plan:
    code = target['code']
    current = current_data.get(code)
    
    action = "Criar"
    if current:
        changes = []
        if current['name'] != target['name']: 
            changes.append("nome")
            diffs["name"] += 1
        if current.get('type') != target['type']: 
            changes.append("tipo")
            diffs["type"] += 1
        if current.get('hub_company_id') != target['hub_company_id']: 
            changes.append("empresa")
            diffs["hub"] += 1
        
        if changes:
            action = f"Atualizar ({', '.join(changes)})"
            updated += 1
        else:
            action = "Manter"
            maintained += 1
    else:
        created += 1
        
    report.append({
        "code": code,
        "name": target['name'],
        "type": target['type'],
        "company": get_company_label(target['hub_company_id']),
        "action": action
    })

print(f"RESUMO FINAL: {created} criadas, {updated} atualizadas, {maintained} mantidas.")
print(f"Alterações detalhadas: Nome({diffs['name']}), Tipo({diffs['type']}), Empresa({diffs['hub']})")
print("\n| Code | Nome Novo | Tipo | Empresa | Ação Sugerida |")
print("|---|---|---|---|---|")
for r in report:
    print(f"| {r['code']} | {r['name']} | {r['type']} | {r['company']} | {r['action']} |")
