
const fs = require('fs');
const filePath = String.raw`d:\github\barao\baron-uni-nexus\src\core\modules\visual-builder\divi\includes\builder-5\visual-builder\packages\ui-library\src\DiviIconsData.ts`;

const duplicates = [
    "settings-enhancement",
    "portability-enhancement",
    "save-enhancement",
    "more",
    "modal-undo-enhancement",
    "modal-redo-enhancement",
    "search-enhancement",
    "responsive-width",
    "wireframe",
    "delete"
];

try {
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n');

    duplicates.forEach(key => {
        console.log(`--- Searching for ${key} ---`);
        lines.forEach((line, index) => {
            if (line.includes(`"${key}":`)) {
                console.log(`Found at line ${index + 1}: ${line.trim()}`);
            }
        });
    });

} catch (err) {
    console.error(err);
}
