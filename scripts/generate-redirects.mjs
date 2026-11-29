import { writeFileSync } from 'node:fs';

writeFileSync(
    new URL('../dist/_redirects', import.meta.url),
    '/* /index.html 200\n',
    'utf8'
);

console.log('Production SPA redirects generated.');
