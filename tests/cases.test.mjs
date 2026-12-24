import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { AxeBuilder } from "@axe-core/playwright";
import { open } from "./browser.mjs";
import { names, originals } from "./private.mjs";

const pages = { "tensor-node":["node","Tensor Node",6], "omni-pos":["pos","Omni POS",5], glowsync:["glowsync","GlowSync",5], "tensor-ledger":["ledger","Tensor Ledger",6] };
const slugs = Object.keys(pages);

test("WEB-24 cada proyecto destacado abre su página en el mismo idioma", async t => {
  const {page,errors,url} = await open(t);
  page.on("response",r=>{if(r.status()>=400) errors.push(`${r.status()} ${r.url()}`)});
  for(const lang of ["es","en"]) {
    const base = lang==="es" ? "" : "en/";
    for(const slug of slugs) {
      const [id,title] = pages[slug];
      await page.goto(url+base);
      await page.locator(`a[href="/${base}${slug}/"]`).click();
      await page.waitForURL(`${url}${base}${slug}/`);
      assert.equal(await page.locator("html").getAttribute("lang"),lang,id);
      assert.equal(await page.locator("h1").innerText(),title);
      const parts = await page.locator("main h2").allInnerTexts();
      assert.equal(parts.length,7,parts.join(" | "));
      assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"),`https://leonardotemporal.dev/${base}${slug}/`);
      assert.equal(await page.locator("a[download]").first().getAttribute("href"),`/cv/leonardo-${lang}.pdf`);
      // The language link keeps the visitor on the same project.
      assert.equal(await page.locator("header a[hreflang]").getAttribute("href"),lang==="es" ? `/en/${slug}/` : `/${slug}/`);
    }
    const seen = new Set();
    for(let i=0;i<slugs.length;i++) {
      seen.add(new URL(page.url()).pathname);
      const next = new URL(await page.locator("a.next").getAttribute("href"),page.url()).href;
      await page.locator("a.next").click();
      await page.waitForURL(next);
    }
    assert.equal(seen.size,slugs.length);
  }
  assert.deepEqual(errors,[]);
});

test("WEB-25 el dibujo acompaña cada paso", async t => {
  const {page:first,errors,url} = await open(t);
  // One page per project at the same time: each step has to settle before it is measured.
  for(const [width,height] of [[1366,860],[412,891],[320,640]]) await Promise.all(slugs.map(async slug=>{
    const page = await first.context().newPage();
    page.on("pageerror",error=>errors.push(error.message));
    page.setDefaultTimeout(8000);
    await page.setViewportSize({width,height});
    await page.goto(url+slug+"/");
    const words = await page.locator("h1").evaluate(h=>{const range=document.createRange();range.selectNodeContents(h);return [new Set([...range.getClientRects()].map(r=>r.top)).size,h.textContent.split(" ").length]});
    assert.ok(words[0]<=words[1],`${slug} ${width}: título sin palabras partidas`);
    const steps = page.locator(".step"), scene = page.locator(".scene"), count = pages[slug][2];
    assert.equal(await steps.count(),count,slug);
    const frames = new Set();
    for(let n=1;n<=count;n++) {
      await steps.nth(n-1).locator("h3").evaluate((h,phone)=>{const r=h.getBoundingClientRect();scrollBy({top:r.top-innerHeight*(phone ? .7 : .42),behavior:"instant"})},width<900);
      await page.locator(`.scene[data-step="${n}"]`).waitFor();
      assert.ok((await steps.nth(n-1).innerText()).length>80,`${slug} ${n}`);
      frames.add(await scene.evaluate(s=>[...s.querySelectorAll("[data-on]")].map(p=>+p.classList.contains("in")).join("")));
      // Nothing written in the drawing is cut off once it settles.
      await page.waitForFunction(()=>!document.querySelector(".scene").getAnimations({subtree:true}).some(a=>a.playState==="running"));
      assert.deepEqual(await scene.evaluate(s=>[...s.querySelectorAll("b,span,p,dt,dd,em,svg")].filter(e=>e.textContent.trim()||e.localName==="svg").filter(e=>e.checkVisibility({visibilityProperty:true})).filter(e=>{
        const r=e.getBoundingClientRect(), box=(e.closest(".layer,.paper,.behind,.visit")??s).getBoundingClientRect();
        return r.top<box.top-1||r.bottom>box.bottom+1||r.left<box.left-1||r.right>box.right+1;
      }).map(e=>e.textContent.trim())),[],`${slug} ${width} ${n} completo`);
      assert.ok(await scene.evaluate(s=>{
        const pace=s.querySelector(".pace").getBoundingClientRect().top, top=s.getBoundingClientRect().top;
        return [...s.querySelectorAll(".layer,.paper,.foot,.behind,.visit,.day,.talk .in")].filter(e=>e.checkVisibility({visibilityProperty:true})).every(e=>{const r=e.getBoundingClientRect();return r.top>=top&&r.bottom<=pace+1});
      }),`${slug} ${width} ${n} dentro del marco`);
      // The drawing stays in sight and never covers the step it explains.
      const [drawing,title] = await page.evaluate(n=>[document.querySelector(".scene"),document.querySelectorAll(".step h3")[n]].map(e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right}}),n-1);
      assert.ok(drawing.top>=0 && drawing.bottom<=height,`${slug} ${width} ${n} a la vista ${JSON.stringify(drawing)}`);
      assert.ok(title.top>=drawing.bottom || title.right<=drawing.left || title.left>=drawing.right,`${slug} ${width} ${n} sin tapar`);
    }
    assert.equal(frames.size,count,`${slug}: un cuadro distinto por paso`);
    assert.equal(await page.locator(".scene:not([aria-hidden=true])").count(),0);
    await page.close();
  }));
  assert.deepEqual(errors,[]);
});

test("WEB-26 sin animación y sin scripts se lee todo", async t => {
  const {page,url} = await open(t,{reducedMotion:"reduce"});
  for(const slug of slugs) {
    await page.goto(url+slug+"/");
    for(let n=1;n<=pages[slug][2];n++) {
      await page.locator(".step h3").nth(n-1).evaluate(h=>scrollBy({top:h.getBoundingClientRect().top-innerHeight*.42,behavior:"instant"}));
      await page.locator(`.scene[data-step="${n}"]`).waitFor();
      assert.equal(await page.locator(".scene").evaluate(s=>s.getAnimations({subtree:true}).length),0,`${slug} ${n}`);
    }
  }
  const plain = await open(t,{javaScriptEnabled:false});
  for(const slug of slugs) {
    await plain.page.goto(plain.url+slug+"/");
    for(const step of await plain.page.locator(".step").all()) assert.ok(await step.isVisible());
    assert.ok(await plain.page.locator(".scene .in").count()>0,`${slug}: dibujo final`);
  }
});

test("WEB-27 cada página dice cómo va el proyecto", async t => {
  const {page,url} = await open(t);
  const facts = {
    "tensor-node":[/publicado/i,/live/i], "omni-pos":[/en lanzamiento.*requiere conexión/is,/launching.*needs a connection/is],
    glowsync:[/datos de ejemplo.*no está publicado/is,/sample data.*not public/is], "tensor-ledger":[/laboratorio.*contador/is,/lab.*accountant/is],
  };
  for(const [slug,[es,en]] of Object.entries(facts)) for(const [path,fact] of [["",es],["en/",en]]) {
    await page.goto(url+path+slug+"/");
    assert.match(await page.locator("#today").innerText(),fact,path+slug);
  }
  // Selling needs a connection, so no page may announce the opposite.
  for(const path of ["","en/","omni-pos/","en/omni-pos/"]) {
    await page.goto(url+path);
    assert.doesNotMatch(await page.locator("body").evaluate(b=>b.textContent),/caiga la red|IndexedDB|network drops|sales wait|ventas esperan/i,path);
  }
});

test("WEB-28 las páginas de proyecto pasan por la misma compuerta", async t => {
  const cwd = await mkdtemp(join(tmpdir(),"portfolio-cases-"));
  t.after(()=>rm(cwd,{recursive:true,force:true}));
  const restore = async()=>{
    await rm(join(cwd,"portfolio"),{recursive:true,force:true});
    for(const p of originals) await cp(p,join(cwd,p),{recursive:true});
  };
  const run = ()=>execFileSync(process.execPath,[resolve("tools/distribution.mjs")],{cwd,stdio:"pipe"});
  await restore(); run();
  for(const base of ["","en/"]) for(const slug of slugs) {
    const file = join(cwd,"portfolio/dist",base,slug,"index.html"), html = await readFile(file,"utf8");
    for(const extra of ["+52 55 1234 5678","wa.me/","x@example.invalid","expediente"]) {
      await writeFile(file,html.replace("</body>",`<p>${extra}</p></body>`));
      assert.throws(run,/contenido privado/,`${base}${slug} ${extra}`);
    }
    await rm(file);
    assert.throws(run,/incompleta/,`${base}${slug}`);
    await writeFile(file,html);
  }
  // Contacts written so that they look different in the code and the same on the screen, on a project page and on a home page.
  const own = (await readFile("profile/work-email.local.txt","utf8")).trim(), profile = "https://www.linkedin.com/in/leonardo-temporal-8774a9458/";
  for(const path of ["omni-pos/index.html","en/index.html"]) {
    const file = join(cwd,"portfolio/dist",path), html = await readFile(file,"utf8");
    for(const extra of ["55–1234–5678","55·1234·5678","55/1234/5678","55&#8209;1234&#8209;5678","55\u200b1234\u200b5678","<b>55</b><i>12</i><b>345678</b>","55&nbsp;1234&#160;5678",
      "x&#64example.invalid","x&#x40zeta.invalid",own,`<a href="mailto:${own}">${own}</a>`,"lnkd.in/abc","t.me/abc","instagram.com/abc",
      `<a href="${profile}">x</a>`,'<a href="https://example.com/">x</a>','<img src="//example.com/x.png">','<a href="https://leonardotemporal.dev.example.com/">x</a>',...names]) {
      await writeFile(file,html.replace("</body>",`<p>${extra}</p></body>`));
      assert.throws(run,/contenido privado|enlace/i,`${path} ${extra}`);
    }
    await writeFile(file,html.replace(`href="${profile}"`,'href="/"'));
    assert.throws(run,/incompleta/i,`${path} sin LinkedIn`);
    await writeFile(file,html);
  }
  await writeFile(join(cwd,"portfolio/dist/omni-pos/notas.txt"),"x");
  assert.throws(run,/fuera del manifiesto/);
  await rm(join(cwd,"portfolio/dist/omni-pos/notas.txt"));
  const share = join(cwd,"portfolio/dist/share.png"), png = await readFile(share), tail = Buffer.from("....IDATnota....");
  tail.writeUInt32BE(4,0);
  await writeFile(share,Buffer.concat([png,tail]));
  assert.throws(run,/imagen/);
  await writeFile(share,png);
  run();
  await mkdir(join(cwd,"portfolio/dist/otro"));
  await writeFile(join(cwd,"portfolio/dist/otro/index.html"),await readFile(join(cwd,"portfolio/dist/index.html")));
  assert.throws(run,/fuera del manifiesto/);
});

test("WEB-4 WEB-24 páginas de proyecto legibles en ambos temas y anchos", async t => {
  const {page,errors,url} = await open(t);
  for(const slug of slugs) for(const base of ["","en/"]) {
    await page.goto(url+base+slug+"/");
    for(const width of [320,375,412,768,1366,2560]) {
      await page.setViewportSize({width,height:860});
      const wide = await page.evaluate(()=>[document.documentElement.scrollWidth<=innerWidth,Array.from(document.querySelectorAll("a,button,h1,h2,h3,p,dt,dd,.scene *"))
        .filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>innerWidth+1||r.left<-1)}).map(e=>e.className||e.tagName)]);
      assert.deepEqual(wide,[true,[]],`${base}${slug} ${width}`);
    }
    await page.setViewportSize({width:1366,height:860});
    for(let i=0;i<2;i++) {
      const before = await page.locator("html").getAttribute("data-theme");
      await page.locator("#theme").click();
      // The colours change one frame after the click and then fade: measure the ones that stay.
      await page.waitForFunction(old=>document.documentElement.getAttribute("data-theme")!==old,before);
      await page.waitForFunction(()=>!document.getAnimations().some(a=>a.playState==="running"));
      const {violations} = await new AxeBuilder({page}).analyze();
      assert.deepEqual(violations.map(v=>[v.id,v.nodes.map(n=>n.target)]),[],`${base}${slug}`);
    }
  }
  assert.deepEqual(errors,[]);
});
