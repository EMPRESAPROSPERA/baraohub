const fs = require('fs');
const path = 'd:/github/barao/baron-uni-nexus/_lab/sistemas-referencia/Divi/includes/builder-5/visual-builder/packages/icon-library/src/components/icon-font/iconList.json';

try {
    const data = fs.readFileSync(path, 'utf8');
    const icons = JSON.parse(data);
    
    const targets = ['desktop', 'tablet', 'phone', 'mobile', 'undo', 'redo', 'save', 'layer', 'library', 'close', 'menu', 'search', 'settings'];
    
    const found = {};
    
    icons.forEach(icon => {
        const text = (icon.searchTerms + ' ' + icon.name).toLowerCase();
        targets.forEach(target => {
            if (text.includes(target)) {
               if (!found[target]) found[target] = [];
               found[target].push({ name: icon.name, char: icon.decodedUnicode, style: icon.styles });
            }
        });
    });
    
    console.log(JSON.stringify(found, null, 2));
} catch (e) {
    console.error(e);
}
