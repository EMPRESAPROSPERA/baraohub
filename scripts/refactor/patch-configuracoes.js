import fs from 'fs';
import { fileURLToPath } from 'url';

const FILE_PATH = 'src/modules/sistema/configuracoes/pages/Configuracoes.tsx';

export function patchConfiguracoes() {
  let content = fs.readFileSync(FILE_PATH, 'utf8');
  
  const target = '{/* Card de Seleção de Sistema - Exclusivo para Admin */}';
  const insertion = `{isAdmin && (
            <div className="mb-6">
              <BusinessTypeSelector />
            </div>
          )}
          `;
          
  if (content.includes(target) && !content.includes('<BusinessTypeSelector />')) {
    content = content.replace(target, `${insertion}${target}`);
    fs.writeFileSync(FILE_PATH, content);
    console.log('✅ BusinessTypeSelector inserted successfully');
  } else {
    console.log('⚠️ Target not found or component already inserted');
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  patchConfiguracoes();
}
