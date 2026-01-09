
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
    "divi/responsive-width",
    "divi/caret-down",
    "divi/more",
    "divi/delete",
    "divi/search-enhancement",
    "divi/resize"
]

try:
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()

    # The file has structure: ... name:function(){return $d} ... $d="divi/add" ...
    # We want to find the component function component:function(){return Yd} for that name.
    
    for key in keys:
        print(f"--- Processing {key} ---")
        # 1. Find variable holding the key string
        # Pattern: VarName="key"
        # escaping / in key if needed? No, usually distinct.
        # Minified: x="divi/key"
        
        match_key_var = re.search(r'([a-zA-Z0-9_$]+)="' + re.escape(key) + '"', content)
        if match_key_var:
            key_var = match_key_var.group(1)
            print(f"Key Variable: {key_var}")
            
            # 2. Find usage in export object: name:function(){return key_var} ... component:function(){return comp_var}
            # Pattern: component:function\(\)\{return ([a-zA-Z0-9_$]+)\},name:function\(\)\{return key_var\}
            # OR name:function\(\)\{return key_var\},component:function\(\)\{return ([a-zA-Z0-9_$]+)\}
            
            # Try pattern 1
            pattern1 = r'component:function\(\)\{return ([a-zA-Z0-9_$]+)\},name:function\(\)\{return ' + re.escape(key_var) + r'\}'
            match_comp = re.search(pattern1, content)
            
            if not match_comp:
                # Try pattern 2
                pattern2 = r'name:function\(\)\{return ' + re.escape(key_var) + r'\},component:function\(\)\{return ([a-zA-Z0-9_$]+)\}'
                match_comp = re.search(pattern2, content)
            
            if match_comp:
                comp_var = match_comp.group(1)
                print(f"Component Variable: {comp_var}")
                
                # 3. Find definition of comp_var
                # Pattern: comp_var=(...)=>...createElement(...,{d:"PATH"})
                # We want to extract the path d="..." or the whole function to see if it's complex.
                
                # Searching for: comp_var=
                # But it might be comma separated: a=...,comp_var=...,c=...
                
                # Look for comp_var=
                comp_def_res = re.search(re.escape(comp_var) + r'=([^;]+)', content)
                if comp_def_res:
                    def_str = comp_def_res.group(1)
                    # Extract d="..."
                    d_match = re.search(r'd:"([^"]+)"', def_str)
                    if d_match:
                        print(f"SVG Path: {d_match.group(1)}")
                    else:
                        print("SVG Path not found in definition snippet (might be complex structure)")
                        print(f"Snippet: {def_str[:200]}...")
                else:
                    print("Definition not found")
            else:
                print("Component mapping not found")
        else:
            print("Key declaration not found")
        print("\n")

except Exception as e:
    print(f"Error: {e}")
