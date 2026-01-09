
import re

file_path = r"d:\github\barao\baron-uni-nexus\_lab\sistemas-referencia\Divi\includes\builder-5\visual-builder\build\icon-library.js"

keys = [
    "divi/settings-enhancement",
    "divi/desktop-enhancement",
    "divi/tablet-enhancement",
    "divi/phone-enhancement",
    "divi/modal-undo-enhancement",
    "divi/modal-redo-enhancement",
    "divi/clock-enhancement",
    "divi/portability-enhancement",
    "divi/save-enhancement",
    "divi/more",
    "divi/caret-down",
    "divi/delete"
]

try:
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()

    for key in keys:
        print(f"=== {key} ===")
        # 1. key -> var
        # Match x="divi/key"
        m1 = re.search(r'([a-zA-Z0-9_$]+)="' + re.escape(key) + '"', content)
        if not m1:
            print("Key var not found")
            continue
        key_var = m1.group(1)
        
        # 2. var -> comp
        # Pattern: component:function(){return COMP} ... name:function(){return KEYVAR}
        # or swapped
        # We need to be careful with regex greedy match.
        
        # Find the block where name returns key_var
        # name:function(){return key_var}
        name_def = r'name:function\(\)\{return ' + re.escape(key_var) + r'\}'
        
        # Look around name_def for component:function(){return X}
        # The objects are usually {component:...,name:...} or {name:...,component:...}
        
        # Let's search for a small chunk containing name_def
        idx = content.find(f'name:function(){{return {key_var}}}')
        if idx == -1:
            print("Name def not found")
            continue
            
        # Look backwards and forwards 200 chars for component def
        chunk = content[idx-100:idx+100]
        
        # Extract component var from chunk
        # component:function(){return VAR}
        m2 = re.search(r'component:function\(\)\{return ([a-zA-Z0-9_$]+)\}', chunk)
        if not m2:
            print(f"Component var not found in chunk: {chunk}")
            continue
            
        comp_var = m2.group(1)
        print(f"Component Var: {comp_var}")
        
        # 3. comp definition
        # SEARCH for "comp_var=..."
        # Note: it might be "export var comp_var=..." or just "...,comp_var=..."
        # Simply find the first assignment in the file?
        # Minified vars are reused? No, usually top level const/let or massive var statement.
        
        # Use regex to find assignment
        # We need to escape $ if present
        comp_assign_re = re.escape(comp_var) + r'=([^;]+)'
        
        # The file is huge, regex might be slow or hit memory limits if applied to whole content with greedy match.
        # But `[^;]+` is non-greedy enough (stop at semi-colon or comma?) 
        # Actually minified var decls are comma separated. `var a=1,b=2,c=3;`
        # So stop at `,` or `;` or `}`? `}` is commonly end of function.
        # Let's just find the index and print 500 chars.
        
        c_idx = content.find(f'{comp_var}=')
        if c_idx == -1:
             # Try space
             c_idx = content.find(f'{comp_var} =')
             
        if c_idx != -1:
            print(f"--- DEFINITION SNIPPET ---")
            print(content[c_idx:c_idx+600])
        else:
            print("Definition index not found")
            
        print("\n")
        
except Exception as e:
    print(f"Error: {e}")
