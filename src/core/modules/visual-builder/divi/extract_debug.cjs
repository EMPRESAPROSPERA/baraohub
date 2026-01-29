const fs = require('fs');
const path = 'd:/github/barao/baron-uni-nexus/_lab/sistemas-referencia/Divi/includes/builder-5/visual-builder/build/icon-library.js';

try {
    const content = fs.readFileSync(path, 'utf8');
    const output = [];

    // Variables we want to inspect deeply
    const targetVars = ['ru', 'fu', '_g', 'Yd', 'hr', 'mr', 'la', 'ma', 'Wu']; // Included desktop vars for reference

    targetVars.forEach(v => {
        // Find all occurrences of "v=" or "v =" or "function v"
        // Most patterns: v=({
        
        let idx = content.indexOf(`${v}=({`);
        if (idx !== -1) {
            output.push({
                var: v,
                type: 'assignment',
                snippet: content.substring(idx, idx + 1000)
            });
        } else {
            // Try with spaces
            idx = content.indexOf(`${v} = ({`);
            if (idx !== -1) {
                output.push({
                    var: v,
                    type: 'assignment_space',
                    snippet: content.substring(idx, idx + 1000)
                });
            } else {
                // Try function definition?
                // Just find first occurrence? No, too many.
                output.push({ var: v, error: 'Not found as assignment' });
            }
        }
    });

    // Also just dump context around specific strings to find their variables
    const targetStrings = [
        'divi/settings',
        'divi/gear',
        'divi/layers',
        'divi/library',
        'divi/save',
        'divi/search',
        'divi/wireframe',
        'divi/add'
    ];

    targetStrings.forEach(s => {
        const idx = content.indexOf(s);
        if (idx !== -1) {
            // Get context before and after - expanded to capture full SVG
            const start = Math.max(0, idx - 100);
            const end = Math.min(content.length, idx + 3000);
            output.push({
                string: s,
                context: content.substring(start, end)
            });
        } else {
            output.push({ string: s, error: 'Not found' });
        }
    });

    fs.writeFileSync('src/core/modules/visual-builder/divi/extracted_debug.json', JSON.stringify(output, null, 2));
    console.log('Done writing debug to extracted_debug.json');

} catch (e) {
    console.error(e);
}
