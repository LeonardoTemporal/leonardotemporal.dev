import { test } from "node:test";
import assert from "node:assert/strict";
import { open } from "./browser.mjs";

test("WEB-17 cada etapa se explica con su salida, también por teclado",async t => {
  const {page,errors,url} = await open(t);
  for (const [path,words] of [["",[/riesgo/i,/encargo|archivos/i,/diff/i,/versión/i]],["en/",[/risk/i,/files/i,/diff/i,/version/i]]]) {
    await page.goto(url+path);
    const stages = page.locator("#agents [role=radio]"), panel = page.locator("#agents .agent-panel:visible");
    await stages.first().scrollIntoViewIfNeeded();
    await page.locator("#agents astro-island:not([ssr])").waitFor({state:"attached"});
    assert.equal(await stages.count(),4);
    await stages.first().focus();
    for (let i=0;i<4;i++) {
      if(i) await page.keyboard.press("ArrowDown");
      assert.equal(await stages.nth(i).getAttribute("aria-checked"),"true");
      assert.equal(await panel.count(),1);
      assert.match(await panel.innerText(),words[i]);
      assert.ok((await panel.locator("pre").innerText()).trim().length>10);
    }
    await stages.nth(1).click();
    assert.match(await panel.innerText(),words[1]);
    assert.ok(!/Assign to agent/.test(await page.locator("#agents").innerHTML()));
  }
  assert.deepEqual(errors,[]);
});
