import {createBuilder} from './work/apps/app/node_modules/vite/dist/node/index.js';
import path from 'node:path';
const root=path.resolve('work/apps/app');
process.env.NODE_ENV="production";
const builder=await createBuilder({root,configFile:path.join(root,'vite.config.ts'),logLevel:'error',mode:'production',define:{"process.env.NODE_ENV":'"production"'},build:{minify:false,reportCompressedSize:false,outDir:path.resolve(process.argv[2]),emptyOutDir:true,sourcemap:false}});
await builder.build(builder.environments.client);
console.log('Built',process.argv[2]);
