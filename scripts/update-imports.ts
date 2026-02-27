/**
 * Script para atualizar imports em todos os módulos
 * 
 * Substituições:
 * - @/hooks/useCompanyScope → @/core/hooks/useCompanyScope
 * - @/hooks/useCurrentCompany → @/core/hooks/useCurrentCompany
 * - @/hooks/useUserCompany → @/core/hooks/useUserCompany
 * - @/hooks/useScopes → @/core/hooks/useScopes
 * - @/hooks/useScopeOptions → @/core/hooks/useScopeOptions
 * - @/lib/constants/companies → @/core/constants/companies
 * - @/types (Negocio, Stage) → tipos locais dos módulos
 */

import { readFile, readdir, writeFile } from 'fs/promises';
import { join } from 'path';
import { glob } from 'glob';

const replacements = [
  {
    from: /from ['"]@\/hooks\/useCompanyScope['"]/g,
    to: "from '@/core/hooks/useCompanyScope'"
  },
  {
    from: /from ['"]@\/hooks\/useCurrentCompany['"]/g,
    to: "from '@/core/hooks/useCurrentCompany'"
  },
  {
    from: /from ['"]@\/hooks\/useUserCompany['"]/g,
    to: "from '@/core/hooks/useUserCompany'"
  },
  {
    from: /from ['"]@\/hooks\/useScopes['"]/g,
    to: "from '@/core/hooks/useScopes'"
  },
  {
    from: /from ['"]@\/hooks\/useScopeOptions['"]/g,
    to: "from '@/core/hooks/useScopeOptions'"
  },
  {
    from: /from ['"]@\/lib\/constants\/companies['"]/g,
    to: "from '@/core/constants/companies'"
  }
];

async function updateImports() {
  const files = await glob('src/modules/**/*.{ts,tsx}', {
    ignore: ['**/node_modules/**', '**/*.d.ts']
  });

  let updatedCount = 0;

  for (const file of files) {
    try {
      let content = await readFile(file, 'utf-8');
      let modified = false;

      for (const { from, to } of replacements) {
        if (from.test(content)) {
          content = content.replace(from, to);
          modified = true;
        }
      }

      if (modified) {
        await writeFile(file, content, 'utf-8');
        updatedCount++;
        console.log(`✅ Updated: ${file}`);
      }
    } catch (error) {
      console.error(`❌ Error updating ${file}:`, error);
    }
  }

  console.log(`\n✨ Updated ${updatedCount} files`);
}

updateImports().catch(console.error);





