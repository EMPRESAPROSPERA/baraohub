
import os

def replace_in_file(filepath, target, replacement):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    
    if target in content:
        new_content = content.replace(target, replacement)
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(new_content)
        print(f"Updated: {filepath}")

# Define Replacements
replacements = [
    # Stock
    (".from('catalog_fiscal_data')", ".from('vw_mod_stock_catalog_fiscal_data')"),
    (".from('catalog_items')", ".from('vw_mod_stock_catalog_items')"),
    (".from('categories')", ".from('vw_mod_stock_categories')"),
    (".from('dof_cargas')", ".from('vw_mod_stock_dof_cargas')"),
    (".from('dof_files')", ".from('vw_mod_stock_dof_files')"),
    (".from('dof_lotes')", ".from('vw_mod_stock_dof_lotes')"),
    (".from('dof_saidas')", ".from('vw_mod_stock_dof_saidas')"),
    (".from('species')", ".from('vw_mod_stock_species')"),
    (".from('species_catalog')", ".from('vw_mod_stock_species_catalog')"),
    (".from('standard_lengths')", ".from('vw_mod_stock_standard_lengths')"),
    (".from('stock_balances')", ".from('vw_mod_stock_balances')"),
    (".from('stock_movements')", ".from('vw_mod_stock_movements')"),
    (".from('wood_types')", ".from('vw_mod_stock_wood_types')"),

    # Finance
    (".from('chart_categories')", ".from('vw_mod_finance_chart_categories')"),
    (".from('chart_of_accounts')", ".from('vw_mod_finance_chart_of_accounts')"),
    (".from('chart_subcategories')", ".from('vw_mod_finance_chart_subcategories')"),
    (".from('cost_centers')", ".from('vw_mod_finance_cost_centers')"),
    (".from('installments')", ".from('vw_mod_finance_installments')"),
    (".from('monthly_targets')", ".from('vw_mod_finance_monthly_targets')"),
    (".from('payment_configurations')", ".from('vw_mod_finance_payment_configurations')"),
    (".from('payment_methods')", ".from('vw_mod_finance_payment_methods')"),
    (".from('payment_rules')", ".from('vw_mod_finance_payment_rules')"),
    (".from('transactions')", ".from('vw_mod_finance_transactions')"),

    # CRM
    (".from('deals')", ".from('vw_mod_crm_deals')"),
    (".from('funnel_stages')", ".from('vw_mod_crm_funnel_stages')"),
    (".from('funnels')", ".from('vw_mod_crm_funnels')"),
    (".from('tags')", ".from('vw_mod_crm_tags')"),

    # Core
    (".from('company_n8n_integrations')", ".from('vw_core_company_n8n_integrations')"),
    (".from('profiles')", ".from('vw_core_profiles')"),
    (".from('user_roles')", ".from('vw_core_user_roles')"),
]

root_dir = "d:\\github\\barao\\baron-uni-nexus\\src"

for subdir, dirs, files in os.walk(root_dir):
    for file in files:
        if file.endswith(".ts") or file.endswith(".tsx"):
            filepath = os.path.join(subdir, file)
            for target, replacement in replacements:
                try:
                    replace_in_file(filepath, target, replacement)
                except Exception as e:
                    print(f"Error {filepath}: {e}")
