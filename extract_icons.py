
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
        
    for key in keys:
        print(f"--- Searching for {key} ---")
        index = content.find(key)
        if index != -1:
            # Print a chunk starting from the key
            # Looking for pattern: key",Component=({color:e="..."})=>...createElement("path",{d:"..."})
            chunk = content[index:index+1000]
            print(chunk)
        else:
            print("Not found")
        print("\n")

except Exception as e:
    print(f"Error: {e}")
