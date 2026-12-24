import { test } from "node:test";
import assert from "node:assert/strict";
import { open, pixels } from "./browser.mjs";

/** The part of the cover above its texts, where only the name and the cases are drawn. */
const stage = page=>page.evaluate(()=>{
  const top = document.querySelector("h1").getBoundingClientRect().top, end = document.querySelector(".cover .stage").getBoundingClientRect().bottom;
  return {x:0,y:Math.round(top),width:innerWidth,height:Math.round(end-top)};
});
const noAcceleration = ()=>{
  const real = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function(kind,...rest) { return kind.startsWith("webgl") ? null : real.call(this,kind,...rest); };
};

async function sorts(page,settle) {
  await page.waitForTimeout(settle);
  const clip = await stage(page);
  const count = async ()=>({held:await pixels(page,clip,"--held"),bad:await pixels(page,clip,"--bad")});
  // The doubtful cases are already apart when the visitor starts reading.
  const helped = await count();
  assert.ok(helped.held>1500,`casos a revisión: ${helped.held}`);
  await page.locator("#threshold").focus();
  await page.keyboard.press("Space");
  await page.waitForTimeout(settle);
  const alone = await count();
  assert.equal(alone.held,0);
  assert.ok(alone.bad>200,`fallos visibles: ${alone.bad}`);
  assert.ok(helped.bad>0 && helped.bad<alone.bad*2,`fallos aceptados: ${helped.bad}`);
  await page.keyboard.press("Space");
  await page.waitForTimeout(settle);
  assert.ok((await count()).held>1500);
}

test("WEB-13 el umbral separa los casos del relieve",async t => {
  const {page,errors,url} = await open(t);
  await page.goto(url);
  await page.locator(".cover canvas").waitFor();
  await page.waitForTimeout(900);
  // Before the model decides, no case is shown as a failure.
  const clip = await stage(page);
  assert.deepEqual([await pixels(page,clip,"--bad"),await pixels(page,clip,"--held")],[0,0]);
  await sorts(page,3800);
  assert.deepEqual(errors,[]);
});

test("WEB-14 los mismos casos sin aceleración gráfica",async t => {
  const {page,errors,url} = await open(t);
  await page.addInitScript(noAcceleration);
  await page.goto(url);
  await sorts(page,300);
  assert.deepEqual(errors,[]);
});

test("WEB-14 los mismos casos con menos movimiento, sin animarse",async t => {
  const {page,errors,url} = await open(t,{reducedMotion:"reduce"});
  await page.goto(url);
  await sorts(page,300);
  const clip = await stage(page), still = await page.screenshot({clip});
  await page.mouse.move(700,300);
  await page.mouse.move(400,350);
  await page.waitForTimeout(250);
  assert.deepEqual(await page.screenshot({clip}),still);
  assert.deepEqual(errors,[]);
});

test("WEB-15 el nombre se forma al llegar al final",async t => {
  const {page,errors,url} = await open(t);
  await page.goto(url);
  await page.waitForTimeout(600);
  // Nothing is drawn while the visitor is at the top.
  assert.equal(await page.locator(".signature canvas").evaluate(c=>c.width),300);
  await page.evaluate(()=>scrollTo({top:document.documentElement.scrollHeight,behavior:"instant"}));
  const letters = ()=>page.evaluate(()=>{
    const r = document.querySelector(".signature .ink").getBoundingClientRect();
    return {x:Math.max(0,r.x),y:r.y,width:Math.min(innerWidth,r.width),height:r.height*.55};
  });
  await page.waitForFunction(()=>document.querySelector(".signature .ink").getBoundingClientRect().bottom<=innerHeight);
  const early = await pixels(page,await letters(),"--ok");
  await page.waitForTimeout(3600);
  const formed = await pixels(page,await letters(),"--ok");
  assert.ok(formed>4000 && formed>early*4,`puntos en las letras: ${early} → ${formed}`);
  assert.equal(await pixels(page,await letters(),"--bad"),0);
  // Leaving and coming back plays it again.
  await page.evaluate(()=>scrollTo({top:0,behavior:"instant"}));
  await page.waitForTimeout(300);
  await page.evaluate(()=>scrollTo({top:document.documentElement.scrollHeight,behavior:"instant"}));
  await page.waitForTimeout(100);
  assert.ok(await pixels(page,await letters(),"--ok")<formed/2);
  assert.deepEqual(errors,[]);
});

test("WEB-16 portada completa de 320 a 3440 píxeles",async t => {
  const {page,errors,url} = await open(t,{reducedMotion:"reduce"});
  for (const path of ["","en/"]) {
    await page.goto(url+path);
    for (const [width,height] of [[320,568],[360,740],[390,844],[430,932],[600,960],[768,1024],[844,390],[1024,768],[1280,720],[1366,768],[1440,900],[1920,1080],[2560,1440],[3440,1440]]) {
      await page.setViewportSize({width,height});
      await page.waitForTimeout(60);
      const problems = await page.evaluate(()=>{
        const found = [], cover = document.querySelector(".cover");
        if(document.documentElement.scrollWidth>innerWidth) found.push("horizontal scroll");
        const range = document.createRange();
        const box = selector=>{ range.selectNodeContents(document.querySelector(selector)); return [selector,range.getBoundingClientRect()]; };
        const boxes = ["header","h1",".who",".study"].map(box);
        for(const [name,r] of boxes) if(r.left<0||r.right>innerWidth+.5) found.push(`${name} cut`);
        for(let i=0;i<boxes.length;i++) for(let j=i+1;j<boxes.length;j++) {
          const [a,p] = boxes[i], [b,q] = boxes[j];
          if(Math.min(p.right,q.right)-Math.max(p.left,q.left)>1 && Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top)>1) found.push(`${a} over ${b}`);
        }
        const canvas = cover.querySelector("canvas").getBoundingClientRect(), area = cover.getBoundingClientRect();
        if(Math.abs(canvas.width-area.width)>1||Math.abs(canvas.height-area.height)>1) found.push("canvas size");
        return found;
      });
      assert.deepEqual(problems,[],`${path||"es"} ${width}x${height}`);
    }
  }
  assert.deepEqual(errors,[]);
});

test("WEB-29 un solo margen para el menú, los títulos y las secciones",async t => {
  const {page,errors,url} = await open(t,{reducedMotion:"reduce"});
  for (const path of ["","omni-pos/","en/tensor-node/"]) {
    await page.goto(url+path);
    for (const width of [320,412,768,1366,1920,2560,3440]) {
      await page.setViewportSize({width,height:900});
      const edges = await page.evaluate(()=>{
        const left = e=>{ const s = getComputedStyle(e); return e.getBoundingClientRect().left+parseFloat(s.paddingLeft); };
        return [...document.querySelectorAll("header,.cover,.opening,main>section,footer .end")].map(e=>Math.round(left(e)));
      });
      assert.ok(edges.length>5,path);
      assert.equal(new Set(edges).size,1,`${path||"es"} ${width}: ${edges}`);
    }
  }
  assert.deepEqual(errors,[]);
});

test("WEB-30 en un teléfono, el efecto se ve entero junto a su interruptor y sus cifras",async t => {
  const {page,errors,url} = await open(t,{reducedMotion:"reduce"});
  // The heights are what a browser leaves with its address bar in view.
  for (const path of ["","en/"]) for (const [width,height] of [[360,640],[390,664],[412,785],[430,740]]) {
    await page.setViewportSize({width,height});
    await page.goto(url+path);
    const [stage,control,results,header,nav] = await page.evaluate(()=>[".cover .stage",".control","#results","header","nav"].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:r.height}}));
    const room = height-header.height-(height-nav.top), at = `${path||"es"} ${width}x${height}`;
    assert.ok(control.top>=stage.bottom && results.top>=control.bottom,`${at}: el interruptor va debajo de la onda`);
    assert.ok(results.bottom-stage.top<=room,`${at}: ocupa ${Math.round(results.bottom-stage.top)} de ${Math.round(room)}`);
    await page.evaluate(()=>scrollTo({top:document.querySelector(".cover .stage").getBoundingClientRect().top+scrollY-document.querySelector("header").offsetHeight,behavior:"instant"}));
    await page.waitForTimeout(150);
    // Sorted, both waves take the width of the screen; the doubtful cases are not squeezed at one side.
    const half = {y:Math.round(header.height)+1,width:width/2,height:Math.floor(stage.height)};
    for (const token of ["--ok","--held"]) for (const x of [0,width/2]) {
      const seen = await pixels(page,{x,...half},token);
      assert.ok(seen>200,`${at}: ${token} desde ${x}, ${seen}`);
    }
  }
  assert.deepEqual(errors,[]);
});

test("WEB-31 los puntos se apartan justo donde está el cursor",async t => {
  for (const [width,height,x,y] of [[1366,860,300,500],[2560,1440,560,840]]) {
    const {page,errors,url} = await open(t,{viewport:{width,height}});
    await page.goto(url);
    await page.waitForTimeout(6500);
    // How many dots there are in a square under the cursor, and in the ones over and under it.
    const side = Math.round(width/38), around = [-2,-1,0,1,2].map(n=>n*side);
    const dots = async dy=>side*side-await pixels(page,{x:x-side/2,y:y+dy-side/2,width:side,height:side},"--base");
    const before = [], left = [];
    for (const dy of around) before.push(await dots(dy));
    assert.ok(Math.min(...before)>20,`hay puntos en toda la zona: ${before}`);
    for (const [i,dy] of around.entries()) {
      for (let n=0;n<14;n++) { await page.mouse.move(x+n%2,y); await page.waitForTimeout(40); }
      left.push(await dots(dy)/before[i]);
    }
    assert.ok(left[2]<.35,`${width}: bajo el cursor queda ${left.map(n=>n.toFixed(2))}`);
    // Centred: as much is cleared over the cursor as under it.
    const cleared = left.map(n=>Math.max(0,1-n));
    for (const far of [1,2]) assert.ok(Math.abs(cleared[2-far]-cleared[2+far])<.35,`${width}: el hueco no está centrado: ${left.map(n=>n.toFixed(2))}`);
    assert.deepEqual(errors,[]);
  }
});

/** Keeps what the page sends to the graphics card: the two layouts and the size of the dots. */
const listen = ()=>{
  const seen = window.sent = {}, names = new WeakMap(), {getUniformLocation,uniform1f,bufferData} = WebGL2RenderingContext.prototype;
  Object.assign(WebGL2RenderingContext.prototype,{
    getUniformLocation(program,name) { const at = getUniformLocation.call(this,program,name); if(at) names.set(at,name); return at; },
    uniform1f(at,value) { if(names.get(at)==="u_size") { seen.size = value; seen.sheets = seen.next; } uniform1f.call(this,at,value); },
    bufferData(target,data,use) { if(data.length===5277*3) seen.next = [...(seen.next??[]).slice(-1),Array.from(data)]; bufferData.call(this,target,data,use); },
  });
};
/** Share of dots, by fourths of the width, that touch their nearest one. */
function touching(sheet,size,from,to) {
  const dots = []; for(let i=from;i<to;i++) dots.push(sheet.slice(i*3,i*3+3));
  const cells = new Map(), key = (x,y)=>`${Math.floor(x/6)},${Math.floor(y/6)}`, right = Math.max(...dots.map(d=>d[0]));
  for(const d of dots) { const k = key(d[0],d[1]); if(!cells.has(k)) cells.set(k,[]); cells.get(k).push(d); }
  const count = [0,0,0,0], touch = [0,0,0,0];
  for(const d of dots) {
    let near = 6;
    for(const a of [-6,0,6]) for(const b of [-6,0,6]) for(const e of cells.get(key(d[0]+a,d[1]+b))??[]) if(e!==d) near = Math.min(near,Math.hypot(e[0]-d[0],e[1]-d[1]));
    const part = Math.min(3,Math.floor(d[0]/right*4));
    count[part]++; if(near<size*(.62+.63*d[2])) touch[part]++;
  }
  return count.map((n,i)=>Math.round(100*touch[i]/n));
}

test("WEB-32 en un teléfono los productos se ven como puntos y no como líneas",async t => {
  const {page,errors,url} = await open(t,{viewport:{width:412,height:785}});
  await page.addInitScript(listen);
  for (const [width,height] of [[360,640],[390,664],[412,785],[430,740]]) {
    await page.setViewportSize({width,height});
    await page.goto(url);
    await page.waitForFunction(()=>window.sent.sheets?.length===2);
    const {size,sheets:[together,apart]} = await page.evaluate(()=>window.sent);
    for (const [name,sheet,from,to] of [["unida",together,0,5277],["aciertos",apart,0,3454],["a revisión",apart,3454,5259]]) {
      const share = touching(sheet,size,from,to);
      assert.ok(Math.max(...share)<=8,`${width}: ${name}, se tocan ${share} %`);
    }
  }
  assert.deepEqual(errors,[]);
});
