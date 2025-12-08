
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

files.forEach(file => {
  // Skip this script itself if it were in src (it's not, but safe guard)
  
  let content = fs.readFileSync(file, 'utf8');
  let originalContent = content;

  // Lumber
  content = content.replace(/@\/modules\/lumber\//g, '@/niches/lumber/');
  content = content.replace(/@\/modules\/lumber"/g, '@/niches/lumber"');
  content = content.replace(/@\/modules\/lumber'/g, "@/niches/lumber'");

  // Broker
  content = content.replace(/@\/modules\/broker\//g, '@/niches/broker/');
  content = content.replace(/@\/modules\/broker"/g, '@/niches/broker"');
  content = content.replace(/@\/modules\/broker'/g, "@/niches/broker'");

  // ERP-Lumber (Dissolved into Lumber)
  content = content.replace(/@\/modules\/erp-lumber\//g, '@/niches/lumber/');
  content = content.replace(/@\/modules\/erp-lumber"/g, '@/niches/lumber"');
  content = content.replace(/@\/modules\/erp-lumber'/g, "@/niches/lumber'");

  if (content !== originalContent) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`Updated: ${file}`);
    count++;
  }
});

console.log(`Total files updated: ${count}`);
