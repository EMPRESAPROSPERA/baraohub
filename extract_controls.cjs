
const fs = require('fs');
const path = require('path');

const filePath = String.raw`d:\github\barao\baron-uni-nexus\_lab\sistemas-referencia\Divi\includes\builder-5\visual-builder\build\icon-library.js`;
const outputPath = String.raw`d:\github\barao\baron-uni-nexus\extracted_controls.json`;

const controlsToExtract = [
    'move',
    'drag',
    'add',
    'delete',
    'settings-enhancement', // Already extracted but good to re-ensure
    'desktop-responsive',
    'tablet-responsive',
    'phone-responsive',
    'responsive-width',
    'search-enhancement', // Zoom
    'moon',
    'sun',
    'clock-enhancement', // History
    'portability-enhancement',
    'caret-down',
    'library',
    'layers',
    'modal-undo-enhancement',
    'modal-redo-enhancement',
    'more', // Three dots
    'divi-library-save', // Check this key
    'layout' // For row change structure
];

try {
    const content = fs.readFileSync(filePath, 'utf8');
    const results = {};

    controlsToExtract.forEach(key => {
        // 1. Find key variable
        // var="divi/key"
        const searchKey = `divi/${key}`; // Prepend "divi/" for the search
        const keyRegex = new RegExp(`([a-zA-Z0-9_$]+)="${searchKey.replace('/', '\\/')}"`);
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

        const defChunk = content.substring(defIdx, defIdx + 10000);

        const paths = [];
        const pathRegex = /d:"([^"]+)"/g;
        let match;

        // Cap search range
        let subChunk = defChunk.substring(0, 3000);

        while ((match = pathRegex.exec(subChunk)) !== null) {
            paths.push(match[1]);
        }

        results[key] = {
            compVar: compVar,
            paths: paths
        };
    });

    fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
    console.log("Controls Extraction complete.");

} catch (err) {
    console.error("Error:", err);
}
