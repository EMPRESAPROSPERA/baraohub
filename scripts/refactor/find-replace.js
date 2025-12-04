import fs from 'fs';
import path from 'path';
import { glob } from 'glob';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function findReplace(pattern, oldStr, newStr, extensions = ['ts', 'tsx']) {
  const files = await glob(pattern);
  let totalReplacements = 0;
  
  for (const file of files) {
    if (!extensions.some(ext => file.endsWith(`.${ext}`))) continue;
    
    const content = fs.readFileSync(file, 'utf8');
    const newContent = content.replace(new RegExp(oldStr, 'g'), newStr);
    
    if (content !== newContent) {
      fs.writeFileSync(file, newContent);
      const count = (content.match(new RegExp(oldStr, 'g')) || []).length;
      totalReplacements += count;
      console.log(`✅ ${file}: ${count} replacements`);
    }
  }
  
  console.log(`\n📊 Total: ${totalReplacements} replacements across ${files.length} files`);
  return totalReplacements;
}

// Allow running directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length < 3) {
    console.log('Usage: node find-replace.js <pattern> <oldStr> <newStr>');
    process.exit(1);
  }
  findReplace(args[0], args[1], args[2]);
}
