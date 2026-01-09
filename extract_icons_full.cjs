
const fs = require('fs');
const path = require('path');

const filePath = String.raw`d:\github\barao\baron-uni-nexus\_lab\sistemas-referencia\Divi\includes\builder-5\visual-builder\build\icon-library.js`;
const outputPath = String.raw`d:\github\barao\baron-uni-nexus\extracted_icons_full.json`;

const keys = [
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
    "divi/delete",
    "divi/search-enhancement",
    "divi/resize",
    "divi/responsive-width",
    "divi/frame",
    "divi/wireframe",
    "divi/zoom",
    "divi/plus"
];

try {
    const content = fs.readFileSync(filePath, 'utf8');
    const results = {};

    keys.forEach(key => {
        // 1. Find key variable
        // var="divi/key"
        const keyRegex = new RegExp(`([a-zA-Z0-9_$]+)="${key.replace('/', '\\/')}"`);
        const keyMatch = content.match(keyRegex);

        if (!keyMatch) {
            results[key] = { error: "Key variable not found" };
            return;
        }

        const keyVar = keyMatch[1];

        // 2. Find component variable
        const nameDefStr = `name:function(){return ${keyVar}}`;
        const nameDefIdx = content.indexOf(nameDefStr);

        if (nameDefIdx === -1) {
            results[key] = { error: "Name definition not found" };
            return;
        }

        const chunk = content.substring(nameDefIdx - 200, nameDefIdx + 200);
        const compRegex = /component:function\(\)\{return ([a-zA-Z0-9_$]+)\}/;
        const compMatch = chunk.match(compRegex);

        if (!compMatch) {
            results[key] = { error: "Component definition not found in chunk" };
            return;
        }

        const compVar = compMatch[1];

        // 3. Find component definition
        const defIdx = content.indexOf(`${compVar}=`);
        if (defIdx === -1) {
            results[key] = { error: "Definition assignment not found" };
            return;
        }

        // Extract a larger chunk to be safe, but then parse specifically for d="..."
        // 10000 chars should cover even complex icons
        const defChunk = content.substring(defIdx, defIdx + 10000);

        // Find all "d" attributes in this chunk (could be multiple paths)
        // We look for d:"..."
        // Simple regex for d:"..."
        // Note: minified might be d:"..." or d:'...'

        const paths = [];
        const pathRegex = /d:"([^"]+)"/g;
        let match;

        // We only want paths that belong to this component definition.
        // It's hard to verify scope with regex, but usually the definition is self contained function.
        // We will stop if we hit a new variable assignment that looks like a new component `x=` 
        // But minified code is tricky.
        // Let's just grab the first few paths found, usually icons have 1-3 paths.

        // Better: look for createElement("path",{...})

        let subChunk = defChunk;
        // Ensure we don't run into another component. 
        // A component usually ends with `),varname=` or similar.
        // Let's cap at 2000 chars which is reasonable for a single icon.
        subChunk = subChunk.substring(0, 3000);

        while ((match = pathRegex.exec(subChunk)) !== null) {
            paths.push(match[1]);
        }

        results[key] = {
            compVar: compVar,
            paths: paths,
            // Include snippet for manual verify if needed
            snippetHead: defChunk.substring(0, 100)
        };
    });

    fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
    console.log("Full Extraction complete.");

} catch (err) {
    console.error("Error:", err);
}
