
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
    let content = fs.readFileSync(file, 'utf8');
    let originalContent = content;

    // Pattern: @/modules/core/... -> @/modules/plataforma/...
    // Cases: with /, ", '
    
    // Explicitly target @/modules/core to avoid hitting @/core
    const regex1 = /@\/modules\/core\//g;
    const regex2 = /@\/modules\/core"/g;
    const regex3 = /@\/modules\/core'/g;

    content = content.replace(regex1, '@/modules/plataforma/');
    content = content.replace(regex2, '@/modules/plataforma"');
    content = content.replace(regex3, '@/modules/plataforma\'');

    if (content !== originalContent) {
        fs.writeFileSync(file, content, 'utf8');
        console.log(`Updated: ${file}`);
        count++;
    }
});

console.log(`Core->Plataforma Rename Update: ${count} files changed.`);
