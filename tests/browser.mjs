import { spawn } from "node:child_process";
import { chromium } from "playwright";

/** Serves the built site on a free port and opens a page on it; both close with the test. */
export async function open(t,options={}) {
  const server = spawn("python",["-u","-B","-m","http.server","0","--bind","127.0.0.1","--directory","portfolio/dist"]);
  t.after(()=>server.kill());
  const port = await new Promise((done,reject)=>{
    server.once("error",reject);
    server.stdout.once("data",chunk=>done(chunk.toString().match(/port (\d+)/)[1]));
  });
  const browser = await chromium.launch({channel:"chrome"});
  t.after(()=>browser.close());
  const context = await browser.newContext({viewport:{width:1366,height:860},...options});
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on("pageerror",error=>errors.push(error.message));
  return {page,errors,url:`http://127.0.0.1:${port}/`};
}

/** Counts the pixels of a screenshot region that show one theme colour, such as "--held". */
export async function pixels(page,clip,token) {
  const png = (await page.screenshot({clip,animations:"allow"})).toString("base64");
  return page.evaluate(async ([png,token])=>{
    const picture = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
    const ctx = Object.assign(document.createElement("canvas"),{width:picture.width,height:picture.height}).getContext("2d");
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(token);
    ctx.fillRect(0,0,1,1);
    const [r,g,b] = ctx.getImageData(0,0,1,1).data;
    ctx.drawImage(picture,0,0);
    const all = ctx.getImageData(0,0,picture.width,picture.height).data;
    let n = 0;
    for(let i=0;i<all.length;i+=4) if(Math.abs(all[i]-r)+Math.abs(all[i+1]-g)+Math.abs(all[i+2]-b)<48) n++;
    return n;
  },[png,token]);
}
