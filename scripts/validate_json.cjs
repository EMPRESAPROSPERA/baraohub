const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '../src/lib/divi/module-metadata.json');

try {
    console.log('Reading file...');
    const content = fs.readFileSync(FILE, 'utf8');
    console.log('Parsing JSON...');
    const data = JSON.parse(content);
    console.log('JSON is valid.');
    console.log('Keys:', Object.keys(data).length);
    console.log('Sample (accordion):', data['accordion'] ? 'Found' : 'Missing');
} catch (e) {
    console.error('JSON Validation Failed:', e.message);
}
