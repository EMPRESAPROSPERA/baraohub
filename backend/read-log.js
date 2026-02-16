const fs = require('fs');
const content = fs.readFileSync('generate_error.log', 'utf8');
console.log(content);
