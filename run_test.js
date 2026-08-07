import fs from 'fs';
const data = fs.readFileSync('src/lib/mockApi.ts', 'utf8');
console.log(data.substring(data.indexOf('if (url === \'/api/categories\')'), data.indexOf('const catMatch') + 200));
