
const fs = require('fs');
const path = require('path');

const filePath = String.raw`d:\github\barao\baron-uni-nexus\_lab\sistemas-referencia\Divi\includes\builder-5\visual-builder\build\icon-library.js`;
const outputPath = String.raw`d:\github\barao\baron-uni-nexus\extracted_icons.json`;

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
            results[key] = "Key variable not found";
            return;
        }

        const keyVar = keyMatch[1];

        // 2. Find component variable
        // name:function(){return keyVar},component:function(){return compVar}
        // or swapped

        // We'll search for the block containing name returns keyVar
        // name:function\(\)\{return keyKey\}\

        const nameDefStr = `name:function(){return ${keyVar}}`;
        const nameDefIdx = content.indexOf(nameDefStr);

        if (nameDefIdx === -1) {
            results[key] = "Name definition not found";
            return;
        }

        // Search in proximity for component definition
        const chunk = content.substring(nameDefIdx - 200, nameDefIdx + 200);

        const compRegex = /component:function\(\)\{return ([a-zA-Z0-9_$]+)\}/;
        const compMatch = chunk.match(compRegex);

        if (!compMatch) {
            results[key] = "Component definition not found in chunk";
            return;
        }

        const compVar = compMatch[1];

        // 3. Find component definition
        // compVar=...

        const defIdx = content.indexOf(`${compVar}=`);
        if (defIdx === -1) {
            results[key] = "Definition assignment not found";
            return;
        }

        // Extract a generous chunk to ensure we get the SVG path
        // We look for createElement("path", {d:"..."}) or similar
        // Just grab 1000 chars
        const defChunk = content.substring(defIdx, defIdx + 1000);

        results[key] = {
            compVar: compVar,
            snippet: defChunk
        };
    });

    fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
    console.log("Extraction complete.");

} catch (err) {
    console.error("Error:", err);
}
