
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
    (".from('clientes')", ".from('vw_mod_crm_customers')"),
    (".from('bank_accounts')", ".from('vw_mod_finance_bank_accounts')"),
    (".from('quotes')", ".from('vw_mod_crm_quotes')"),
    (".from('quote_items')", ".from('vw_mod_crm_quote_items')") 
    # Add usage of 'catalog_items' if found (grep said no)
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
