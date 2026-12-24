import { lstat, readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

const allowed = /^(?:(?:en\/)?(?:(?:tensor-node|omni-pos|glowsync|tensor-ledger)\/)?index\.html|404\.html|_headers|mark\.svg|share\.png|cv\/leonardo-(es|en)\.pdf|_astro\/(?:[\w-]+(?:\.[\w-]+)*\.(?:css|js)|archivo\.[\w-]+\.woff2))$/;
const projects = ["tensor-node","omni-pos","glowsync","tensor-ledger"].flatMap(name=>[name,`en/${name}`]);
const required = new Set(["index.html","en/index.html",...projects.map(name=>`${name}/index.html`),"cv/leonardo-es.pdf","cv/leonardo-en.pdf","mark.svg","404.html","_headers","share.png"]);
// Names and phrases that must never be published are listed in a private file, so that this one does not publish them. Without the list there is no release.
const words = JSON.parse(await readFile("profile/private-words.local.json","utf8"));
const [names,phrases] = [words.anywhere,words.text].map(list=>{
  if (!Array.isArray(list) || !list.length || list.some(word=>typeof word !== "string" || !word.trim())) throw Error("Lista privada incompleta");
  return RegExp(list.join("|"),"i");
});
// Bundled code legitimately holds "@" and long numbers, so it is searched for contacts in their usual written forms.
const assetTraces = [
  /expediente|master\.json|[a-z]:[\\/]+users[\\/]/i,
  /mailto:|\btel:\+?\d|wa\.me|linkedin\.com/i,
  /[\w.+-](?:@|%40|\\+u0040|\\+x40|&#(?:x0*40|0*64);)[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}/i,
  /\+52[\s().-]*\d|(?<![\d.])\d{2,3}[\s.-]\d{3,4}[\s.-]\d{4}(?!\d)|["'`]\+?\d{10,13}["'`]/,
  names,
];
// Every address a page may point to. Anything else, even without a private word in it, stops the release.
const linkable = /^https:\/\/(?:leonardotemporal\.dev\/|github\.com\/LeonardoTemporal$|(?:www|node|commerce|gachalabs)\.tensorlabsai\.com\/$)/;
/** What a visitor reads: entities decoded, tags and invisible characters removed, and every dash, dot or slash between figures made equal. */
const visible = html => html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi," ").replace(/<[^>]*>/g,"")
  .replace(/&#x([\da-f]+);?/gi,(_,n)=>String.fromCodePoint(parseInt(n,16))).replace(/&#(\d+);?/g,(_,n)=>String.fromCodePoint(+n))
  .replace(/&(?:nbsp|ensp|emsp|thinsp);/gi," ").replace(/&commat;/gi,"@").replace(/[\p{Cf}\u034f]/gu,"").replace(/[\p{Pd}·•∙‧/⁄_|]/gu,"-").replace(/\p{Zs}/gu," ");
const base = "portfolio/dist";
const linkedin = 'href="https://www.linkedin.com/in/leonardo-temporal-8774a9458/"';
const email = (await readFile("profile/work-email.local.txt","utf8")).trim();
if (!/^[A-Za-z0-9.]+@gmail\.com$/.test(email)) throw Error("Correo profesional inválido");
for (const path of await readdir(base,{recursive:true})) {
  const file = join(base,path);
  const stat = await lstat(file);
  const key = path.replaceAll("\\","/");
  if (stat.isDirectory() && ["en","cv","_astro",...projects].includes(key)) continue;
  if (!stat.isFile() || !allowed.test(key)) throw Error("Archivo fuera del manifiesto público");
  required.delete(key);
  const data = await readFile(file);
  if (key.endsWith(".pdf")) {
    const lang = key.endsWith("-es.pdf") ? "es" : "en";
    const original = await readFile(`resumes/generated/software/Leonardo-Temporal-software-${lang}.pdf`);
    if (!data.equals(original)) throw Error("CV distinto al general");
  }
  if (/\.(?:js|css|svg)$|^_headers$/.test(key) && assetTraces.some(trace=>trace.test(data.toString()))) {
    throw Error("Contacto o posible contenido privado en un recurso del sitio");
  }
  if (key === "share.png") {
    // Only picture data: no comments, dates, author or location.
    for (let at = 8; at < data.length; at += data.readUInt32BE(at) + 12)
      if (data.toString("latin1",at + 4,at + 8) === "IEND" ? at + 12 !== data.length : !["IHDR","sRGB","gAMA","pHYs","IDAT"].includes(data.toString("latin1",at + 4,at + 8))) throw Error("La imagen para compartir contiene datos añadidos");
  }
  // Header values reach every visitor, so only plain text without long numbers is accepted.
  if (key === "_headers") {
    const rules = data.toString();
    if (/[^\t\r\n\x20-\x7e]|\d{10}/.test(rules)) throw Error("Contacto o posible contenido privado en las cabeceras");
    if (!rules.includes("frame-ancestors 'none'") || !rules.includes("noindex")) throw Error("Distribución incompleta: cabeceras");
  }
  if (key.endsWith(".html")) {
    const html = data.toString().replace(/&(?:nbsp|ensp|emsp|thinsp);|&#(?:0*160|x0*a0);/gi," ");
    if (key === "404.html" && !(html.includes('href="/"') && html.includes('href="/en/"'))) throw Error("Distribución incompleta: página de error");
    const contact = `href="mailto:${email}">${email}</a>`;
    // Every page links to one profile, once; the error page to none.
    const rest = key === "404.html" ? html : html.replace(contact,"").replace(linkedin,"");
    const phone = /(?:\d[\s().+-]*){10}/.test(rest.replace(/<path\b[^>]*\sd="[Mm][\dA-Za-z.,\s+-]+"/g,""));
    if (key !== "404.html" && !html.includes(linkedin)) throw Error("Distribución incompleta: perfil de LinkedIn");
    const read = visible(rest);
    // The error page is the only one without the contact link, so there any address is a stray one.
    const missing = key === "404.html" ? html.includes(contact) : !html.includes(contact);
    if (missing || phone || /(?:\d[\s().+-]*){10}|@|\b(?:lnkd\.in|t\.me|wa\.me|instagram\.com|facebook\.com|whatsapp\.com)\b/i.test(read) || names.test(read) || phrases.test(read) || names.test(rest) || /expediente|master\.json|[a-z]:[\\/]users[\\/]|@|mailto:|tel:|wa\.me|linkedin\.com|&commat;|&#(?:x0*40|0*64);|%40/i.test(rest)) {
      throw Error("Contacto incorrecto o posible contenido privado en el sitio");
    }
    const links = [...rest.matchAll(/\b(?:href|src|srcset|action|content|poster|data)=["']?\s*((?:[a-z][\w+.-]*:|\/\/)[^"'\s>]*)/gi)].map(([,to])=>to);
    if (links.some(to=>!linkable.test(to))) throw Error("Un enlace del sitio apunta a una dirección no autorizada");
  }
}
if (required.size) throw Error("Distribución incompleta");
console.log("Manifiesto de la distribución y versiones de CV comprobados.");
