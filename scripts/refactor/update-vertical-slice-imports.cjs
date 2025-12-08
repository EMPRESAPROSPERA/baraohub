
const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '../../');
const srcDir = path.join(projectRoot, 'src');

function getAllFiles(dirPath, arrayOfFiles) {
    const files = fs.readdirSync(dirPath);
    arrayOfFiles = arrayOfFiles || [];
    files.forEach(function(file) {
        if (fs.statSync(dirPath + "/" + file).isDirectory()) {
            if (file !== 'node_modules' && file !== '.git') {
                arrayOfFiles = getAllFiles(dirPath + "/" + file, arrayOfFiles);
            }
        } else {
            if (file.endsWith('.ts') || file.endsWith('.tsx') || file.endsWith('.json')) {
                arrayOfFiles.push(path.join(dirPath, "/", file));
            }
        }
    });
    return arrayOfFiles;
}

const files = getAllFiles(srcDir);
let count = 0;

const AREA_MAP = {
    'comercial': ['vendas', 'crm', 'marketing', 'pos-venda', 'indicacoes', 'disparo'],
    'financeiro': ['financeiro', 'precificacao'],
    'operacional': ['estoque', 'estoque-erp', 'logistica', 'producao', 'fornecedores'],
    'gestao': ['gestao', 'rh', 'indicadores', 'parceiros'],
    'core': ['home', 'sistema', 'configuracoes', 'integracoes', 'atendimento']
};

files.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');
    let originalContent = content;

    // Iterate over Area Map to replace old imports with new Area paths
    for (const [area, modules] of Object.entries(AREA_MAP)) {
        modules.forEach(mod => {
            // Patterns to replace:
            // 1. @/modules/MOD -> @/modules/AREA/MOD
            // 2. @/modules/_base/MOD -> @/modules/AREA/MOD/_base
            // 3. @/modules/nicho/madereira/modulo/MOD -> @/modules/AREA/MOD/nicho/madereira
            // 4. @/modules/nicho/corretora/modulo/MOD -> @/modules/AREA/MOD/nicho/corretora

            // Prioritize most specific first to avoid partial matches

            // Niche Madereira
            content = content.replace(new RegExp(`@/modules/nicho/madereira/modulo/${mod}`, 'g'), `@/modules/${area}/${mod}/nicho/madereira`);
            
            // Niche Corretora
            content = content.replace(new RegExp(`@/modules/nicho/corretora/modulo/${mod}`, 'g'), `@/modules/${area}/${mod}/nicho/corretora`);

            // _base
            content = content.replace(new RegExp(`@/modules/_base/${mod}`, 'g'), `@/modules/${area}/${mod}/_base`);

            // Root Facade (Wait, if @/modules/MOD still points to Facade, and Facade index.ts is moved)
            // Facade was at src/modules/MOD/index.ts -> Moved to src/modules/AREA/MOD/index.ts
            // So import @/modules/MOD/index should become @/modules/AREA/MOD/index
            // And @/modules/MOD (implicit index) -> @/modules/AREA/MOD
            // BUT careful with matching submodule files e.g. @/modules/MOD/components
            
            // Replaces @/modules/MOD/ -> @/modules/AREA/MOD/
            // Replaces @/modules/MOD" -> @/modules/AREA/MOD"
            // Replaces @/modules/MOD' -> @/modules/AREA/MOD'
            
            // We use a regex that matches start of path
            content = content.replace(new RegExp(`@/modules/${mod}/`, 'g'), `@/modules/${area}/${mod}/`);
            content = content.replace(new RegExp(`@/modules/${mod}"`, 'g'), `@/modules/${area}/${mod}"`);
            content = content.replace(new RegExp(`@/modules/${mod}'`, 'g'), `@/modules/${area}/${mod}'`);
        });
    }

    if (content !== originalContent) {
        fs.writeFileSync(file, content, 'utf8');
        console.log(`Updated: ${file}`);
        count++;
    }
});

console.log(`Vertical Slice Update: ${count} files changed.`);
