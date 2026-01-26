
import os

def replace_in_file(filepath, target, replacement):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    
    if target in content:
        new_content = content.replace(target, replacement)
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(new_content)
        print(f"Updated: {filepath}")

# Define Replacements (Targeting .from('TABLE') to avoid variable rename)
replacements = [
    # Core
    (".from('core_companies')", ".from('vw_core_companies')"),
    (".from('core_modules')", ".from('vw_core_modules')"),
    (".from('core_settings')", ".from('vw_core_settings')"), # Some might still be raw
    (".from('core_units')", ".from('vw_core_units')"),
    (".from('core_profiles')", ".from('vw_core_profiles')"),
    (".from('core_user_roles')", ".from('vw_core_user_roles')"),
    (".from('core_audit_logs')", ".from('vw_core_audit_logs')"),
    (".from('core_hub_companies')", ".from('vw_core_hub_companies')"),
    
    # Commercial / Mod
    (".from('mod_comercial_dates')", ".from('vw_mod_comercial_dates')"), # Example generic
    (".from('mod_comercial_crm_deals')", ".from('vw_mod_comercial_crm_deals')"),
    (".from('mod_comercial_crm_funnels')", ".from('vw_mod_comercial_crm_funnels')"),
    (".from('mod_comercial_crm_tasks')", ".from('vw_mod_comercial_crm_tasks')"),
    (".from('mod_comercial_proposals')", ".from('vw_mod_comercial_proposals')"),
    (".from('mod_comercial_proposal_items')", ".from('vw_mod_comercial_proposal_items')"),
    (".from('mod_comercial_contacts')", ".from('vw_mod_comercial_contacts')"),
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
