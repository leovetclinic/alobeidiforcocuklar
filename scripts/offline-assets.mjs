import {readdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const root=resolve('dist/client');
const assets=(await readdir(resolve(root,'assets'))).filter(n=>/\.(js|css|woff2?)$/.test(n)).map(n=>'/assets/'+n);
await writeFile(resolve(root,'offline-assets.json'),JSON.stringify({assets}));
console.log(`Offline asset manifest: ${assets.length} files`);
