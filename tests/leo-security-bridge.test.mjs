import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs/promises';
import ts from 'typescript';
async function moduleFor(file,stubs){const code=ts.transpileModule(await fs.readFile(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;const context=vm.createContext({Response,Request,Headers,URL,Number,Date,Promise,console});const mod=new vm.SourceTextModule(code,{context});await mod.link(async specifier=>{const exports=stubs[specifier];if(!exports)throw new Error('Missing mock '+specifier);return new vm.SyntheticModule(Object.keys(exports),function(){for(const [k,v]of Object.entries(exports))this.setExport(k,v)},{context})});await mod.evaluate();return mod.namespace}
const core=await import('../lib/leo-security.ts');
test('Shop bridge rejects requests without configured authorization before reading sessions',async()=>{const mod=await moduleFor(new URL('../app/api/leo-security/route.ts',import.meta.url),{'cloudflare:workers':{env:{}},'@/lib/auth':{importLegacySessions(){throw new Error('must not read sessions')}},'@/lib/leo-security':core});assert.equal((await mod.GET(new Request('https://alobeidiforcocuklar.win/api/leo-security'))).status,401)});
