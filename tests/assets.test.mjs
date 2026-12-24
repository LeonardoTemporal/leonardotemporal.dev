import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cp, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { names, originals } from "./private.mjs";

test("WEB-12 rechaza contactos y datos privados en scripts y hojas de estilo", async t => {
  const cwd = await mkdtemp(join(tmpdir(),"portfolio-assets-"));
  t.after(()=>rm(cwd,{recursive:true,force:true}));
  for(const p of originals)
    await cp(p,join(cwd,p),{recursive:true});
  const run = ()=>execFileSync(process.execPath,[resolve("tools/distribution.mjs")],{cwd,stdio:"pipe"});
  const assets = join(cwd,"portfolio/dist/_astro");
  const email = (await readFile("profile/work-email.local.txt","utf8")).trim();
  const css = (await readdir(assets)).find(n=>n.endsWith(".css"));
  const original = await readFile(join(assets,css),"utf8");
  const script = join(assets,"Profile.astro_astro_type_script_index_0_lang.Ab12Cd34.js");
  // A plain bundle passes: decorators, media queries and ordinary numbers are not contacts.
  await writeFile(script,"const a=4294967295,b='@media print',c={x:0.16666,y:5277};export{a,b,c}");
  run();
  for(const extra of [email,"x@example.invalid","x%40example.invalid","x\\u0040example.invalid","mailto:x","tel:+525512345678","+52 55 1234 5678",
    "55-1234-5678","'5512345678'","wa.me/","linkedin.com/","expediente",...names,"C:\\Users\\x","C:/Users/x"]) {
    await writeFile(script,`const a=${JSON.stringify(extra)}`);
    assert.throws(run,/contenido privado/,`script: ${extra}`);
    await writeFile(script,"export{}");
    await writeFile(join(assets,css),`${original}/* ${extra} */`);
    assert.throws(run,/contenido privado/,`css: ${extra}`);
    await writeFile(join(assets,css),original);
  }
  run();
  for(const name of ["Profile.Ab12Cd34.js.map","notes.txt"]) {
    await writeFile(join(assets,name),"{}");
    assert.throws(run,/fuera del manifiesto/,name);
    await rm(join(assets,name));
  }
});
