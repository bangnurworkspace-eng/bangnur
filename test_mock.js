import fs from 'fs';
const data = fs.readFileSync('src/lib/mockApi.ts', 'utf8');
console.log(data.length);
