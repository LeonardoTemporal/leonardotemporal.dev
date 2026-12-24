import { createField, groups, held, total, type Dot, type Layout } from "./field";

const peak = (distance: number, width: number) => Math.exp(-((distance / width) ** 2));

/** A relief behind the name. The cases for a person come off it as a smaller wave beside the name, with the accepted failures in a row under them. On a phone, where side by side would squeeze both, they part one above the other. */
function relief(cover: HTMLElement, canvas: HTMLCanvasElement): Layout {
  const origin = canvas.getBoundingClientRect(), stage = cover.querySelector(".stage")!.getBoundingClientRect(), study = cover.querySelector(".study")!.getBoundingClientRect();
  const lines = Array.from(cover.querySelectorAll("h1 .line"), line => line.getBoundingClientRect());
  const narrow = stage.top >= lines[1].bottom - 1, width = origin.width, edge = stage.left - origin.left;
  const top = (narrow ? stage.top : lines[0].top) - origin.top, height = stage.bottom - origin.top - top;
  const area = narrow ? { x: 0, y: top, w: width, h: height * .92 } : { x: edge * .8, y: top, w: width - edge * 1.6, h: height };
  const rows = narrow ? 70 : 58, columns = Math.ceil(total / rows), first = Math.floor(groups[0] / rows);
  const ripple = (u: number, v: number) => 9 * Math.sin(11 * u + 5 * v);
  const from = Array.from({ length: total }, (_, i): Dot => {
    const u = Math.floor(i / rows) / (columns - 1), v = (i % rows) / (rows - 1);
    const rise = narrow
      ? .95 * peak(u - .34 - .24 * v, .23) + .60 * peak(u - 1 + .10 * v, .18)
      : .95 * peak(u - .40 - .22 * v, .17) + .62 * peak(u - .95 + .12 * v, .12) + .34 * peak(u - .04 + .05 * v, .13);
    return { x: area.x + area.w * u * (.90 + .10 * v), y: area.y + area.h * (.52 + .44 * v - .50 * rise) + ripple(u, v), depth: v };
  });
  const size = 3.5 * (narrow ? .62 : Math.min(1.8, .62 + width / 3200));
  let wrong = 0;
  if (narrow) {
    const to = from.map((_, i): Dot => {
      if (i >= total - groups[3]) return { x: edge + (wrong++ + .5) * (width - 2 * edge) / groups[3], y: top + height * .97, depth: 1 };
      const kept = i < groups[0], u = kept ? Math.floor(i / rows) / first : (Math.floor(i / rows) - first) / (columns - 1 - first), v = (i % rows) / (rows - 1);
      const rise = kept ? .95 * peak(u - .30 - .24 * v, .24) + .55 * peak(u - 1 + .10 * v, .19) : .90 * peak(u - .62 - .20 * v, .24) + .45 * peak(u + .02 - .08 * v, .20);
      return { x: width * u * (.90 + .10 * v), y: top + height * (kept ? .60 * (.50 + .46 * v - .50 * rise) : .56 + .35 * (.50 + .46 * v - .46 * rise)) + ripple(u, v) * .4, depth: kept ? v : .35 + .65 * v };
    });
    return { from, to, size };
  }
  const left = Math.max(...lines.map(line => line.right)) - origin.left + edge * .9;
  const wide = width - edge - left, tall = Math.max(140, study.top - origin.top - top - 64);
  const to = from.map((dot, i): Dot => {
    if (i < groups[0]) return { ...dot, x: area.x + (dot.x - area.x) * .955 };
    if (i >= total - groups[3]) {
      return { x: left + (wrong++ + .5) * wide / groups[3], y: top + tall + 22, depth: 1 };
    }
    const u = (Math.floor(i / rows) - first) / (columns - 1 - first), v = (i % rows) / (rows - 1);
    const rise = .92 * peak(u - .30 - .24 * v, .24) + .66 * peak(u - 1 + .10 * v, .20);
    return { x: left + wide * (u * (.86 + .14 * v) + .06 * v * (1 - u)), y: top + tall * (.50 + .46 * v - .44 * rise) + ripple(u, v) * .5, depth: .4 + .6 * v };
  });
  return { from, to, size, reach: size / 3.5 };
}

export function setupCover(cover: HTMLElement) {
  const control = cover.querySelector<HTMLInputElement>("#threshold")!, study = cover.querySelector<HTMLElement>(".study")!;
  const results = cover.querySelectorAll("#results dd"), rate = cover.querySelector("#accuracy strong")!, detail = cover.querySelector("#accuracy span")!;
  const canvas = cover.querySelector("canvas")!, en = document.documentElement.lang === "en";
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  control.closest<HTMLElement>("label")!.hidden = false;
  const number = (n: number) => Math.round(n).toLocaleString("en-US");
  let field: ReturnType<typeof createField>, shown = [0, 0, 0, 0], frame = 0, touched = false;

  function write(values: number[]) {
    shown = values;
    results.forEach((node, i) => { node.textContent = number(values[i]); });
    rate.textContent = `${values[3].toFixed(1)}${en ? "" : " "}%`;
  }
  /** Counts up to the results. Assistive technology waits for the last figure. */
  function show(seconds: number) {
    const on = control.checked, counts = on ? [groups[0], groups[3], held] : [groups[0] + groups[1], groups[2] + groups[3], 0];
    const judged = counts[0] + counts[1], goal = [...counts, 100 * counts[0] / judged], start = shown, began = performance.now();
    detail.textContent = on
      ? (en ? `right on ${number(counts[0])} of the ${number(judged)} it accepts` : `de acierto: ${number(counts[0])} de los ${number(judged)} que acepta`)
      : (en ? `right on ${number(counts[0])} of all ${number(judged)}, with no help` : `de acierto: ${number(counts[0])} de los ${number(judged)}, sin ayuda`);
    cancelAnimationFrame(frame);
    study.setAttribute("aria-busy", "true");
    const step = (now: number) => {
      const part = calm ? 1 : Math.min(1, Math.max(0, now - began) / 1000 / seconds), eased = 1 - (1 - part) ** 4;
      write(goal.map((value, i) => part === 1 ? value : start[i] + (value - start[i]) * eased));
      if (part < 1) frame = requestAnimationFrame(step);
      else study.setAttribute("aria-busy", "false");
    };
    if (calm) step(began);
    else frame = requestAnimationFrame(step);
  }
  control.addEventListener("change", () => { touched = true; show(.7); field?.go(control.checked); });
  show(2.4);
  document.fonts.ready.then(() => {
    field = createField({ canvas, layout: () => relief(cover, canvas), sorts: true, seconds: 1.5, wave: 13, push: 40 });
    if (touched || field?.still) { field?.go(control.checked, true); return; }
    // The model takes its turn by itself, once the dots have arrived and the visitor can see them.
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      setTimeout(() => { if (!touched) field?.go(control.checked); }, 1500);
    }, { threshold: .35 });
    seen.observe(cover.querySelector(".stage")!);
  });
}
