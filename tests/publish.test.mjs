import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { AxeBuilder } from "@axe-core/playwright";
import { open } from "./browser.mjs";
import { names, originals, phrase, secret } from "./private.mjs";

const site = "https://leonardotemporal.dev";

test("WEB-18 la página de error orienta en ambos idiomas y temas", async t => {
  const {page,errors,url} = await open(t);
  for(const theme of ["dark","light"]) {
    await page.goto(url);
    await page.evaluate(value=>localStorage.setItem("lt-theme",value),theme);
    for(const width of [320,1366]) {
      await page.setViewportSize({width,height:760});
      await page.goto(`${url}404.html`);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`${theme} ${width}`);
    }
    assert.deepEqual((await new AxeBuilder({page}).analyze()).violations.map(v=>v.id),[],theme);
  }
  assert.equal(await page.locator("h1").count(),1);
  for(const [lang,href] of [["es","/"],["en","/en/"]]) {
    await page.goto(`${url}404.html`);
    const link = page.locator(`main a[href="${href}"]`);
    assert.equal(await link.evaluate(a=>a.closest("[lang]").lang),lang);
    await link.click();
    assert.equal(new URL(page.url()).pathname,href);
    assert.equal(await page.locator("html").getAttribute("lang"),lang);
  }
  assert.deepEqual(errors,[]);
});

test("WEB-19 cada idioma declara su dirección y la equivalente", async t => {
  const {page,url} = await open(t);
  for(const path of ["","en/"]) {
    await page.goto(url+path);
    const links = await page.evaluate(()=>Object.fromEntries([...document.querySelectorAll('link[rel=canonical],link[rel=alternate]')].map(l=>[l.hreflang||"canonical",l.getAttribute("href")])));
    assert.deepEqual(links,{canonical:`${site}/${path}`,es:`${site}/`,en:`${site}/en/`,"x-default":`${site}/`});
    assert.equal(await page.locator('meta[property="og:url"]').getAttribute("content"),`${site}/${path}`);
    assert.equal(await page.locator('meta[property="og:title"]').getAttribute("content"),await page.title());
  }
  await page.goto(`${url}404.html`);
  assert.equal(await page.locator('link[rel=canonical]').count(),0);
  assert.equal(await page.locator('meta[name=robots]').getAttribute("content"),"noindex");
});

test("la disponibilidad pública dice solo desde cuándo", async () => {
  for(const name of ["index.html","en/index.html"]) {
    const html = await readFile(`portfolio/dist/${name}`,"utf8");
    assert.doesNotMatch(html,secret.text,name);
    assert.match(html,/enero de 2027|January 2027/,name);
  }
});

test("WEB-20 las cabeceras impiden incrustar el sitio y registrar la dirección técnica", async () => {
  const rules = {};
  let at;
  for(const line of (await readFile("portfolio/dist/_headers","utf8")).split(/\r?\n/).filter(l=>l.trim()&&!l.startsWith("#"))) {
    if(!/^\s/.test(line)) rules[at=line.trim()] = {};
    else rules[at][line.trim().split(":")[0].toLowerCase()] = line.slice(line.indexOf(":")+1).trim();
  }
  assert.equal(rules["/*"]["x-frame-options"],"DENY");
  assert.match(rules["/*"]["content-security-policy"],/frame-ancestors 'none'/);
  for(const host of ["https://:project.pages.dev/*","https://:version.:project.pages.dev/*"])
    assert.equal(rules[host]["x-robots-tag"],"noindex");
  assert.match(rules["/_astro/*"]["cache-control"],/immutable/);
});

test("WEB-3 WEB-12 el control revisa la página de error y las cabeceras, y exige ambas", async t => {
  const cwd = await mkdtemp(join(tmpdir(),"portfolio-publish-"));
  t.after(()=>rm(cwd,{recursive:true,force:true}));
  for(const p of originals)
    await cp(p,join(cwd,p),{recursive:true});
  const run = ()=>execFileSync(process.execPath,[resolve("tools/distribution.mjs")],{cwd,stdio:"pipe"});
  run();
  const email = (await readFile("profile/work-email.local.txt","utf8")).trim();
  for(const name of ["404.html","_headers","mark.svg"]) {
    const file = join(cwd,"portfolio/dist",name), original = await readFile(file,"utf8");
    for(const extra of [email,`<a href="mailto:${email}">${email}</a>`,"x@example.invalid","55 1234 5678","linkedin.com/","expediente",
      ...name==="404.html"?["x&commat;example.invalid","55&nbsp;1234&nbsp;5678"]:[],...name==="_headers"?["  X-A: 5512345678"]:[]]) {
      await writeFile(file,`${original}\n${extra}`);
      assert.throws(run,/contenido privado/,`${name}: ${extra}`);
    }
    if(name!=="mark.svg") {
      await writeFile(file,"");
      assert.throws(run,/incompleta/,`${name} vacío`);
    }
    if(name==="_headers") {
      await writeFile(file,Buffer.from(original+"\n  X-A: x@example.invalid","utf16le"));
      assert.throws(run,/contenido privado/,"UTF-16");
    }
    await rm(file);
    assert.throws(run,/incompleta/,name);
    await writeFile(file,original);
  }
  await writeFile(join(cwd,"portfolio/dist/.tensor-secrets.local"),"x");
  assert.throws(run,/fuera del manifiesto/);
});

test("WEB-8 sin la lista privada completa no hay publicación", async t => {
  const cwd = await mkdtemp(join(tmpdir(),"portfolio-words-"));
  t.after(()=>rm(cwd,{recursive:true,force:true}));
  for(const p of originals) await cp(p,join(cwd,p),{recursive:true});
  const run = ()=>execFileSync(process.execPath,[resolve("tools/distribution.mjs")],{cwd,stdio:"pipe"});
  run();
  const page = join(cwd,"portfolio/dist/en/omni-pos/index.html"), html = await readFile(page,"utf8");
  for(const extra of [...names,phrase,phrase.replace(" ","&nbsp;"),phrase.replace(/(.)$/,"<b>$1</b>")]) {
    await writeFile(page,html.replace("</body>",`<p>${extra}</p></body>`));
    assert.throws(run,/contenido privado/);
  }
  await writeFile(page,html);
  const list = join(cwd,originals.at(-1)), words = JSON.parse(await readFile(list,"utf8"));
  for(const broken of [{...words,anywhere:[]},{...words,text:undefined},{...words,text:[""]}]) {
    await writeFile(list,JSON.stringify(broken));
    assert.throws(run,/Lista privada incompleta/);
  }
  await rm(list);
  assert.throws(run,/private-words/);
});
