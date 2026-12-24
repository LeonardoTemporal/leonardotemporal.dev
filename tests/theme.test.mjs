import { test } from "node:test";
import assert from "node:assert/strict";
import { open } from "./browser.mjs";

const theme = page=>page.evaluate(()=>document.documentElement.dataset.theme ?? "dark");
const sweeping = page=>page.evaluate(()=>document.getAnimations().some(a=>a.effect?.pseudoElement?.startsWith("::view-transition-new")
  && a.animationName !== "none" && a.effect.getComputedTiming().duration > 0 && a.animationName?.startsWith("theme")));

test("WEB-10 el tema nuevo entra en diagonal desde la esquina superior izquierda", async t => {
  const {page,errors,url} = await open(t);
  await page.goto(url);
  const corner = (x,y)=>page.screenshot({clip:{x,y,width:6,height:6},animations:"allow"});
  const before = {start:await corner(0,0),end:await corner(1354,848)};
  await page.locator("#theme").click();
  await page.waitForFunction(()=>document.getAnimations().some(a=>a.animationName?.startsWith("theme")));
  // Freeze the sweep part-way: one corner already shows the new theme, the opposite one still the old.
  await page.evaluate(()=>{ for (const a of document.getAnimations()) if (a.animationName?.startsWith("theme")) { a.pause(); a.currentTime = 420; } });
  assert.notDeepEqual(await corner(0,0),before.start);
  assert.deepEqual(await corner(1354,848),before.end);
  await page.evaluate(()=>{ for (const a of document.getAnimations()) if (a.animationName?.startsWith("theme")) a.finish(); });
  await page.waitForFunction(()=>!document.getAnimations().some(a=>a.animationName?.startsWith("theme")));
  assert.equal(await theme(page),"light");
  assert.notDeepEqual(await corner(1354,848),before.end);
  assert.deepEqual(errors,[]);
});

test("WEB-10 cambio inmediato con menos movimiento o sin soporte", async t => {
  const calm = await open(t,{reducedMotion:"reduce"});
  await calm.page.goto(calm.url);
  await calm.page.locator("#theme").click();
  assert.equal(await theme(calm.page),"light");
  assert.equal(await sweeping(calm.page),false);
  const old = await open(t);
  await old.page.addInitScript(()=>{ delete Document.prototype.startViewTransition; });
  await old.page.goto(old.url);
  await old.page.locator("#theme").click();
  assert.equal(await theme(old.page),"light");
  await old.page.reload();
  assert.equal(await theme(old.page),"light");
  assert.deepEqual([...calm.errors,...old.errors],[]);
});

test("WEB-11 una segunda pulsación durante el barrido se atiende", async t => {
  const {page,errors,url} = await open(t);
  await page.goto(url);
  const box = await page.locator("#theme").boundingBox();
  const at = [box.x+box.width/2,box.y+box.height/2];
  await page.mouse.click(...at);
  await page.waitForFunction(()=>document.getAnimations().some(a=>a.animationName?.startsWith("theme")));
  assert.equal(await theme(page),"light");
  await page.mouse.click(...at);
  await page.waitForFunction(()=>(document.documentElement.dataset.theme ?? "dark")==="dark",null,{timeout:500});
  // Two presses before the first frame cancel each other out.
  await page.mouse.dblclick(...at);
  await page.waitForTimeout(100);
  assert.equal(await theme(page),"dark");
  // The keyboard follows the same path.
  await page.locator("#theme").focus();
  await page.keyboard.press("Enter");
  await page.waitForFunction(()=>document.documentElement.dataset.theme==="light",null,{timeout:500});
  assert.equal(await page.locator("#theme").getAttribute("aria-pressed"),"true");
  assert.deepEqual(errors,[]);
});
