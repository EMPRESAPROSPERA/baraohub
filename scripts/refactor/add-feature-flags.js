import fs from 'fs';
import { glob } from 'glob';
import { fileURLToPath } from 'url';

const FLAGS_MAP = {
  'erp/estoque': 'lumber.estoque',
  'erp/producao': 'lumber.producao',
  'erp/fornecedores': 'lumber.fornecedores',
  'erp/logistica': 'lumber.logistica',
  'precificacao': 'lumber.precificacao',
  'sistema/home': 'core.home',
  'marketing': 'core.marketing',
  'crm/comercial': 'core.crm',
  // Add others as needed
};

export async function addFeatureFlags() {
  const files = await glob('src/modules/**/config/module.config.ts');
  
  for (const file of files) {
    let content = fs.readFileSync(file, 'utf8');
    
    // Determine flag based on path
    const pathParts = file.replace(/\\/g, '/').split('/');
    // pathParts: ['src', 'modules', 'erp', 'estoque', 'config', 'module.config.ts']
    // We want 'erp/estoque'
    
    let key = '';
    if (pathParts.includes('erp')) {
      const idx = pathParts.indexOf('erp');
      key = `erp/${pathParts[idx+1]}`;
    } else if (pathParts.includes('precificacao')) {
      key = 'precificacao';
    } else if (pathParts.includes('sistema')) {
      const idx = pathParts.indexOf('sistema');
      key = `sistema/${pathParts[idx+1]}`;
    } else if (pathParts.includes('marketing')) {
      key = 'marketing';
    } else if (pathParts.includes('crm')) {
       const idx = pathParts.indexOf('crm');
       key = `crm/${pathParts[idx+1]}`;
    }

    const flag = FLAGS_MAP[key];
    
    if (flag && !content.includes('featureFlag:')) {
      // Insert before 'menu:'
      if (content.includes('menu:')) {
        content = content.replace(/(\s*)menu:/, `\n$1featureFlag: '${flag}',\n$1menu:`);
        fs.writeFileSync(file, content);
        console.log(`✅ Added ${flag} to ${file}`);
      } else {
        console.log(`⚠️ 'menu:' not found in ${file}`);
      }
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  addFeatureFlags();
}
