import { glob } from 'glob';
import fs from 'fs';
import { fileURLToPath } from 'url';

export async function validateImports() {
  const files = await glob('src/**/*.{ts,tsx}');
  const errors = [];
  
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    
    // Check for old imports that should not exist
    const badPatterns = [
      /@\/modules\/sistema\/dashboard/,
      /@\/modules\/crm\/comercial\/crm/,  // Should be @/modules/crm
    ];
    
    badPatterns.forEach(pattern => {
      if (pattern.test(content)) {
        errors.push({
          file,
          issue: `Contains old import pattern: ${pattern}`
        });
      }
    });
  }
  
  if (errors.length > 0) {
    console.error('❌ Import validation failed:');
    errors.forEach(e => console.error(`  ${e.file}: ${e.issue}`));
    process.exit(1);
  }
  
  console.log('✅ All imports valid');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  validateImports();
}
