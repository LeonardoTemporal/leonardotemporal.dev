import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { cp, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { originals, secret } from "./private.mjs";

test("WEB-8 rechaza contactos adicionales en la distribución", async t => {
  const cwd = await mkdtemp(join(tmpdir(),"portfolio-local-"));
  t.after(()=>rm(cwd,{recursive:true,force:true}));
  for(const p of originals)
    await cp(p,join(cwd,p),{recursive:true});
  const run = ()=>execFileSync(process.execPath,[resolve("tools/distribution.mjs")],{cwd,stdio:"pipe"});
  run();
  const name = join(cwd,"portfolio/dist/index.html");
  const html = await readFile(name,"utf8");
  const email = (await readFile("profile/work-email.local.txt","utf8")).trim();
  for(const extra of ["+52 55 1234 5678","wa.me/", "linkedin.com/",email,"x@example.invalid"]) {
    await writeFile(name,html.replace("</body>",`<p>${extra}</p></body>`));
    assert.throws(run,/contenido privado/);
  }
});

test("WEB-3 distribución pública", async () => {
  const dir = "portfolio/dist";
  const names = await readdir(dir, {recursive:true});
  assert.equal(names.filter(n=>n.endsWith(".pdf")).length,2);
  for (const file of names) for (const word of [/private|expediente|master\.json|\.csv|\.docx/i,secret.file]) assert.doesNotMatch(file,word);
  for (const lang of ["es","en"]) {
    // WEB-5
    const address = (await readFile("profile/work-email.local.txt","utf8")).trim();
    const html = await readFile(join(dir,lang==="es"?"":"en","index.html"),"utf8");
    assert.ok(html.includes(`href="mailto:${address}"`));
    assert.ok(html.includes(`>${address}</a>`));
    assert.equal(html.split(address).length-1,2);
    assert.ok(!html.replaceAll(address,"").includes("@"));
    const name = `leonardo-${lang}.pdf`;
    assert.deepEqual(await readFile(join(dir,"cv",name)),await readFile(`resumes/generated/software/Leonardo-Temporal-software-${lang}.pdf`));
  }
});

test("WEB-1 WEB-2 WEB-4 perfil, interacción, teclado, contraste y reflujo", async t => {
  const server = spawn("python",["-u","-B","-m","http.server","0","--bind","127.0.0.1","--directory","portfolio/dist"]);
  t.after(()=>server.kill());
  const port = await new Promise((resolve,reject)=>{
    server.once("error",reject);
    server.once("exit",()=>reject(Error("No se pudo iniciar el servidor")));
    server.stdout.once("data",chunk=>resolve(chunk.toString().match(/port (\d+)/)[1]));
  });
  const browser = await chromium.launch({channel:"chrome"});
  t.after(()=>browser.close());
  const context = await browser.newContext();
  // Exercise both pages with uncached HTTP responses, including shared fonts and CSS.
  await context.route("**/*",route=>route.continue());
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror",error=>errors.push(error.message));
  page.on("response",r=>{if (!r.ok()) errors.push(`${r.status()} ${r.url()}`)});
  page.on("requestfailed",r=>errors.push(`${r.failure()?.errorText} ${r.url()}`));
  await page.goto(`http://127.0.0.1:${port}`);
  page.setDefaultTimeout(4000);
  for (const lang of ["es","en"]) {
    assert.equal(await page.locator("html").getAttribute("lang"),lang);
    assert.match(await page.locator("body").innerText(),/UNITEC/);
    // WEB-9
    const intro = page.locator(".intro");
    for (const tech of ["React","TypeScript","PostgreSQL"])
      assert.ok((await intro.innerText()).includes(tech),tech);
    assert.match(await intro.innerText(),lang==="es"
      ? /^Hablo con los clientes.*cómo evito reservas duplicadas y cómo un asistente/s
      : /^I talk with clients.*how I prevent double bookings and how a WhatsApp assistant/s);
    assert.doesNotMatch(await page.locator("body").innerText(),secret.text);
    const pdf = await page.locator("a[download]").first().getAttribute("href");
    assert.equal(pdf,`/cv/leonardo-${lang}.pdf`);
    assert.equal((await context.request.get(new URL(pdf,page.url()).href)).status(),200);
    // WEB-7
    const filter = page.locator("#threshold");
    const counts = page.locator("#results dd");
    const settled = ()=>page.locator('.study[aria-busy="false"]').waitFor();
    await settled();
    assert.equal(await filter.isChecked(),true);
    assert.deepEqual(await counts.allTextContents(),["3,454","18","1,805"]);
    assert.match(await page.locator("#accuracy").innerText(),lang==="es" ? /99\.5 %.*3,454.*3,472/s : /99\.5%.*3,454.*3,472/s);
    await filter.focus();
    await page.keyboard.press("Space");
    await settled();
    assert.deepEqual(await counts.allTextContents(),["4,533","744","0"]);
    assert.match(await page.locator("#accuracy").innerText(),lang==="es" ? /85\.9 %.*4,533.*5,277/s : /85\.9%.*4,533.*5,277/s);
    await page.keyboard.press("Space");
    await settled();
    assert.deepEqual(await counts.allTextContents(),["3,454","18","1,805"]);
    for (const w of [320,375,390,414,768,1366]) {
      await page.setViewportSize({width:w,height:860});
      for(let i=0;i<2;i++){
        await page.locator("#theme").click();
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${lang} ${w}`);
        assert.deepEqual(await page.evaluate(()=>Array.from(document.querySelectorAll("a,button,h1,h2,h3,summary,canvas"))
          .filter(e=>e.getBoundingClientRect().right>innerWidth+1||e.getBoundingClientRect().left< -1)
          .map(e=>e.tagName)),[]);
        if(w===1366) {
          const results = await new AxeBuilder({page}).analyze();
          assert.deepEqual(results.violations.map(v=>[v.id,v.nodes.map(n=>n.target)]),[]);
        }
      }
    }
    const cases = page.locator("main details");
    assert.equal(await cases.count(),7);
    for (const project of await cases.all()) {
      await project.locator("summary").focus();
      await page.keyboard.press("Enter");
      assert.equal(await project.evaluate(d=>d.open),true);
      await page.keyboard.press("Space");
      assert.equal(await project.evaluate(d=>d.open),false);
    }
    for (const id of ["node","glowsync"]) {
      await intro.locator(`a[href="#${id}"]`).click();
      await page.locator(`#${id}[open]`).waitFor();
      assert.equal(new URL(page.url()).hash,`#${id}`);
      await page.locator(`#${id} summary`).click();
      assert.equal(await page.locator(`#${id}`).evaluate(d=>d.open),false);
      await intro.locator(`a[href="#${id}"]`).click();
      await page.locator(`#${id}[open]`).waitFor();
    }
    // WEB-6
    for (const [id,pattern] of [["glowsync",/GiST/],["tickets",/solo documentación|documentation only/i]]) {
      await page.goto(new URL(`#${id}`,page.url()).href);
      await page.locator(`#${id}[open]`).waitFor();
      assert.match(await page.locator(`#${id}`).innerText(),pattern);
    }
    if(lang==="es") await page.locator("a[hreflang=en]").first().click();
  }
  assert.deepEqual(errors,[]);
});
