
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
    "wireframe"
];

try {
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n');

    duplicates.forEach(key => {
        let count = 0;
        lines.forEach((line, index) => {
            // Precise match for "key":
            if (line.trim().startsWith(`"${key}":`)) {
                console.log(`${key}:${index + 1}`);
                count++;
            }
        });
    });

} catch (err) {
    console.error(err);
}
