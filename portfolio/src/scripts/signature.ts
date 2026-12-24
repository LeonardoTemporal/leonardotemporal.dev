import { createField, total, type Layout } from "./field";
import { dotsInText, shuffle } from "./ink";

/** The dots wait on a line and rise into the letters, from left to right. */
function writing(section: HTMLElement, canvas: HTMLCanvasElement): Layout {
  const origin = canvas.getBoundingClientRect(), words = [...section.querySelectorAll<HTMLElement>(".ink span")];
  const { dots, gap } = dotsInText(words, origin, total), to = shuffle(dots), ground = section.querySelector(".ink")!.getBoundingClientRect();
  const left = ground.left - origin.left, y = ground.bottom - origin.top;
  const from = to.map((dot, i) => ({ x: left + (dot.x - left) / Math.max(1, ground.width) * ground.width, y: y + i % 3 * 2, depth: .5 }));
  return { from, to, size: gap * .7, delay: i => Math.min(1, Math.max(0, (to[i].x - left) / ground.width)) * .8 + (i * .618 % 1) * .2 };
}

export function setupSignature(section: HTMLElement) {
  const canvas = section.querySelector("canvas")!, ink = section.querySelector(".ink")!;
  let field: ReturnType<typeof createField>;
  // Created on arrival: a visitor who never gets here does not pay for it. The two observers may report in either order.
  async function ready() {
    await document.fonts.ready;
    if (field) return field;
    field = createField({ canvas, layout: () => writing(section, canvas), sorts: false, seconds: 2.6, wave: 0, push: 30 });
    if (field) section.classList.add("dotted");
    return field;
  }
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) ready();
    else field?.go(false, true);
  }).observe(section);
  new IntersectionObserver(async ([entry]) => {
    if (entry.isIntersecting) (await ready())?.go(true);
  }, { threshold: .8 }).observe(ink);
}
