import {loaderScope} from "./work/node_modules/vibelang/loader-scope.mjs";
import {compileProjectSync} from './work/node_modules/vibelang/project.mjs';
import path from 'node:path';
for (const name of process.argv.slice(2)) {
 const project=path.resolve(name+'/tsconfig.json');
 console.log("Compile",project);
 const run=compileProjectSync({project,[loaderScope]:true,preserveJsx:"react",debug:console.log});
 console.log('diagnostics',run.errors?.slice(0,2));
}
