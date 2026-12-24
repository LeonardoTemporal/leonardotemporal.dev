import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { open } from "./browser.mjs";
import { originals } from "./private.mjs";

const linkedin = "https://www.linkedin.com/in/leonardo-temporal-8774a9458/";

test("WEB-5 LinkedIn enlazado una vez por idioma y ningún otro perfil", async t => {
  const cwd = await mkdtemp(join(tmpdir(),"portfolio-linkedin-"));
  t.after(()=>rm(cwd,{recursive:true,force:true}));
  for(const p of originals)
    await cp(p,join(cwd,p),{recursive:true});
  const run = ()=>execFileSync(process.execPath,[resolve("tools/distribution.mjs")],{cwd,stdio:"pipe"});
  run();
  for(const name of ["index.html","en/index.html"]) {
    const file = join(cwd,"portfolio/dist",name), html = await readFile(file,"utf8");
    assert.equal(html.split(`href="${linkedin}"`).length,2,name);
    for(const other of [`<a href="${linkedin}">x</a>`,'<a href="https://www.linkedin.com/in/otra-persona/">x</a>']) {
      await writeFile(file,html.replace("</body>",`${other}</body>`));
      assert.throws(run,/contenido privado/,other);
    }
    await writeFile(file,html);
  }
  await writeFile(join(cwd,"portfolio/dist/404.html"),(await readFile(join(cwd,"portfolio/dist/404.html"),"utf8")).replace("</body>",`<a href="${linkedin}">x</a></body>`));
  assert.throws(run,/contenido privado/);
});

test("WEB-21 imagen para compartir, sin datos añadidos", async t => {
  const {page,url} = await open(t);
  for(const path of ["","en/"]) {
    await page.goto(url+path);
    const meta = name=>page.locator(`meta[property="${name}"],meta[name="${name}"]`).getAttribute("content");
    assert.equal(await meta("og:image"),"https://leonardotemporal.dev/share.png");
    assert.equal(await meta("twitter:card"),"summary_large_image");
    assert.match(await meta("og:image:alt"),/Leonardo Temporal/);
  }
  const png = await readFile("portfolio/dist/share.png");
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1200,630]);
  assert.ok(png.length<600_000,`${png.length} bytes`);
  const cwd = await mkdtemp(join(tmpdir(),"portfolio-share-"));
  t.after(()=>rm(cwd,{recursive:true,force:true}));
  for(const p of originals)
    await cp(p,join(cwd,p),{recursive:true});
  const note = Buffer.from("....tEXtComment\0nota....");
  note.writeUInt32BE(note.length-12,0);
  await writeFile(join(cwd,"portfolio/dist/share.png"),Buffer.concat([png.subarray(0,33),note,png.subarray(33)]));
  assert.throws(()=>execFileSync(process.execPath,[resolve("tools/distribution.mjs")],{cwd,stdio:"pipe"}),/imagen/);
});

test("WEB-22 en un teléfono, primero la persona y su CV", async t => {
  const {page,errors,url} = await open(t,{reducedMotion:"reduce"});
  for(const path of ["","en/"]) for(const [width,height] of [[360,740],[390,844],[430,932]]) {
    await page.setViewportSize({width,height});
    await page.goto(url+path);
    const [name,cv,study] = await page.evaluate(()=>["h1",".who .primary",".study"].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return {top:r.top,bottom:r.bottom}}));
    assert.ok(name.bottom<cv.top && cv.bottom<=height && cv.bottom<study.top,`${path||"es"} ${width}: ${JSON.stringify([name,cv,study])}`);
  }
  assert.deepEqual(errors,[]);
});

test("WEB-23 cuatro proyectos destacados con un dibujo que se anima y termina", async t => {
  const {page,errors,url} = await open(t);
  await page.goto(url);
  assert.deepEqual(await page.locator("details.featured").evaluateAll(d=>d.map(x=>x.id)),["node","pos","glowsync","ledger"]);
  for(const id of ["node","pos","glowsync","ledger"]) {
    const art = page.locator(`#${id} .art`);
    const running = ()=>art.evaluate(a=>a.getAnimations({subtree:true}).filter(x=>x.playState==="running").length);
    await art.evaluate(a=>a.scrollIntoView({block:"center",behavior:"instant"}));
    await page.waitForTimeout(350);
    assert.ok(await running()>0,`${id} se anima`);
    assert.ok(await art.evaluate(a=>Math.max(...a.getAnimations({subtree:true}).map(x=>x.effect.getComputedTiming().endTime)))<=7000,`${id} termina`);
  }
  // The drawing says nothing that the text does not: it stays out of the accessible name.
  assert.equal(await page.locator("details.featured .art:not([aria-hidden=true])").count(),0);
  assert.deepEqual(errors,[]);
});

test("WEB-23 los dibujos quedan completos y quietos con menos movimiento", async t => {
  const {page,url} = await open(t,{reducedMotion:"reduce"});
  await page.goto(url);
  for(const id of ["node","pos","glowsync","ledger"]) {
    const art = page.locator(`#${id} .art`);
    await art.evaluate(a=>a.scrollIntoView({block:"center",behavior:"instant"}));
    await page.waitForTimeout(150);
    assert.equal(await art.evaluate(a=>a.getAnimations({subtree:true}).length),0,id);
  }
});
